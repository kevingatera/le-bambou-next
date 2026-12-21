"use client";

import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
  useMemo,
  useTransition,
} from "react";
import { type BookingEmailData } from "~/server/utils/emailUtils";
import {
  captureAnalyticsEvent,
  captureAnalyticsException,
} from "~/app/_components/analytics/posthogEvents";
import { createBooking } from "~/server/actions/booking";
import { buildBookingPayload } from "~/app/_utils/bookingPayload";
import {
  additionalServices,
  MAX_GUESTS_PER_FIELD,
  roomCapacities,
  roomPrices,
  type RoomSelection,
  type RoomType,
  roomTypes as availableRoomTypesList,
} from "~/types/booking";
import type { BoardType } from "~/types/booking";
import { DatePicker } from "~/app/_components/DatePicker";
import {
  addDaysISO,
  formatDisplayDate,
  keepBookableDates,
  nightsBetween,
  parseISODate,
  todayISO,
} from "~/app/_utils/dates";

const steps = [
  "Dates & Guests",
  "Room Selection",
  "Additional Services",
  "Guest Details",
  "Review & Book",
] as const;

type Step = typeof steps[number];

interface BookingSectionProps {
  mode?: "page" | "modal";
  initialRoomType?: RoomType | null;
  onClose?: () => void;
  initialCheckIn?: string;
  initialCheckOut?: string;
  initialAdults?: number;
  initialChildren05?: number;
  initialChildren616?: number;
}

interface FormFieldProps {
  label: string;
  id: string;
  type: string;
  value: string | number;
  onChange: (value: string) => void;
  required?: boolean;
  error?: string;
  min?: string;
}

const FormField: React.FC<FormFieldProps> = (
  { label, id, type, value, onChange, required = false, error, min },
) => {
  return (
    <div className="mb-4">
      <label htmlFor={id} className="block mb-1 font-medium">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      <input
        type={type}
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        min={min}
        className={`w-full px-3 py-2 bg-white border ${error ? "border-red-500" : "border-gray-300"
          } rounded-md focus:outline-hidden focus:border-button focus:ring-2 focus:ring-button/30`}
        required={required}
      />
      {error && <p className="mt-1 text-sm text-red-500">{error}</p>}
    </div>
  );
};

const Stepper: React.FC<{
  id: string;
  value: number;
  min: number;
  max?: number;
  onChange: (value: number) => void;
  label: string;
}> = ({ id, value, min, max = MAX_GUESTS_PER_FIELD, onChange, label }) => (
  <div className="flex items-center" role="group" aria-labelledby={`${id}-label`}>
    <button
      type="button"
      onClick={() => onChange(Math.max(min, value - 1))}
      disabled={value <= min}
      aria-label={`One fewer: ${label}`}
      className="flex h-11 w-11 items-center justify-center rounded-l-md border border-gray-300 bg-white text-lg text-[#2c2c2c] transition hover:bg-button/10 disabled:cursor-default disabled:text-gray-300 disabled:hover:bg-white"
    >
      −
    </button>
    <output
      id={id}
      aria-live="polite"
      className="flex h-11 min-w-12 flex-1 items-center justify-center border-y border-gray-300 bg-white px-3 text-[#2c2c2c]"
    >
      {value}
    </output>
    <button
      type="button"
      onClick={() => onChange(Math.min(max, value + 1))}
      disabled={value >= max}
      aria-label={`One more: ${label}`}
      className="flex h-11 w-11 items-center justify-center rounded-r-md border border-gray-300 bg-white text-lg text-[#2c2c2c] transition hover:bg-button/10 disabled:cursor-default disabled:text-gray-300 disabled:hover:bg-white"
    >
      +
    </button>
  </div>
);

const secondaryButtonClass =
  "px-6 py-2 border border-button text-button rounded-md hover:bg-button/10 transition duration-300";

export const BookingSection: React.FC<BookingSectionProps> = ({
  mode = "modal",
  initialRoomType = null,
  onClose = () => {
    // Intentionally empty: default no-op function for onClose
  },
  initialCheckIn = "",
  initialCheckOut = "",
  initialAdults = 1,
  initialChildren05 = 0,
  initialChildren616 = 0,
}) => {
  const [roomSelections, setRoomSelections] = useState<RoomSelection[]>(
    initialRoomType
      ? [{ type: initialRoomType, count: 1, boardType: "fullBoard" }]
      : [{ type: "Double", count: 1, boardType: "fullBoard" }],
  );
  const [checkIn, setCheckIn] = useState(initialCheckIn);
  const [checkOut, setCheckOut] = useState(initialCheckOut);
  const [isFlexibleDates, setIsFlexibleDates] = useState(false);
  const [guestName, setGuestName] = useState("");
  const [guestEmail, setGuestEmail] = useState("");
  const [adults, setAdults] = useState(initialAdults);
  const [children05, setChildren05] = useState(initialChildren05);
  const [children616, setChildren616] = useState(initialChildren616);
  const [isEastAfricanResident, setIsEastAfricanResident] = useState(false);
  const [selectedServices, setSelectedServices] = useState<string[]>([]);
  const [message, setMessage] = useState("");
  const [isPending, startTransition] = useTransition();
  const [submitStatus, setSubmitStatus] = useState<
    "idle" | "success" | "error"
  >("idle");
  const [currentStep, setCurrentStep] = useState<Step>("Dates & Guests");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serviceCounts, setServiceCounts] = useState<Record<string, number>>({});
  // The saved draft is only written back once it has been read, or the empty
  // first render would overwrite it before it loads.
  const [draftLoaded, setDraftLoaded] = useState(false);

  const totalGuests = adults + children05 + children616;

  const adjustRoomSelections = useCallback(() => {
    // If totalGuests is 0, reset to a sensible default.
    if (totalGuests === 0) {
      setRoomSelections(
        initialRoomType
          ? [{ type: initialRoomType, count: 1, boardType: "fullBoard" }]
          : [{ type: "Double", count: 1, boardType: "fullBoard" }],
      );
      return;
    }

    const currentCapacity = roomSelections.reduce((acc, room) => {
      return acc + (roomCapacities[room.type] * room.count);
    }, 0);

    // Only auto-adjust if there are no rooms selected OR current rooms can't hold all guests.
    if (roomSelections.length > 0 && currentCapacity >= totalGuests) {
      return; // User's manual selection is sufficient, so keep it.
    }

    // Auto-assignment logic:
    let remainingGuests = totalGuests;
    const newSelections: RoomSelection[] = [];
    const MAX_ROOMS_AUTO_ASSIGN = 5; // Safety break to prevent excessive rooms

    while (remainingGuests > 0 && newSelections.length < MAX_ROOMS_AUTO_ASSIGN) {
      if (remainingGuests >= 4) {
        newSelections.push({ type: "Family", count: 1, boardType: "fullBoard" });
        remainingGuests -= 4;
      } else if (remainingGuests === 3) {
        newSelections.push({ type: "Triple", count: 1, boardType: "fullBoard" });
        remainingGuests -= 3;
      } else if (remainingGuests === 2) {
        newSelections.push({ type: "Double", count: 1, boardType: "fullBoard" }); // Default to Double for 2 guests
        remainingGuests -= 2;
      } else { // remainingGuests === 1
        newSelections.push({ type: "Single", count: 1, boardType: "fullBoard" });
        remainingGuests -= 1;
      }
    }

    if (newSelections.length === 0 && totalGuests > 0) {
      setRoomSelections([{ type: "Double", count: 1, boardType: "fullBoard" }]);
    } else {
      setRoomSelections(newSelections);
    }

  }, [totalGuests, roomSelections, initialRoomType]);

  useEffect(() => {
    // Load saved data from localStorage when component mounts
    const savedData = localStorage.getItem("bookingFormData");
    if (savedData) {
      const parsedData = JSON.parse(savedData) as Partial<BookingEmailData>;
      setRoomSelections(
        parsedData.roomSelections ??
        [{ type: "Double", count: 1, boardType: "fullBoard" }],
      );
      const savedDates = keepBookableDates(
        parsedData.checkIn ?? "",
        parsedData.checkOut ?? "",
      );
      setCheckIn(savedDates.checkIn);
      setCheckOut(savedDates.checkOut);
      setIsFlexibleDates(parsedData.isFlexibleDates ?? false);
      setGuestName(parsedData.guestName ?? "");
      setGuestEmail(parsedData.guestEmail ?? "");
      setAdults(parsedData.adults ?? 1);
      setChildren05(parsedData.children05 ?? 0);
      setChildren616(parsedData.children616 ?? 0);
      setIsEastAfricanResident(parsedData.isEastAfricanResident ?? false);
      // Drop services saved before they were taken off the menu.
      setSelectedServices(
        (parsedData.selectedServices ?? []).filter((id) =>
          additionalServices.some((s) => s.id === id),
        ),
      );
      setMessage(parsedData.message ?? "");
    }
    setDraftLoaded(true);
  }, []);

  useEffect(() => {
    if (!draftLoaded) return;
    // Save form data to localStorage whenever it changes
    const formData = {
      roomSelections,
      checkIn,
      checkOut,
      isFlexibleDates,
      guestName,
      guestEmail,
      adults,
      children05,
      children616,
      isEastAfricanResident,
      selectedServices,
      message,
    };
    localStorage.setItem("bookingFormData", JSON.stringify(formData));
  }, [
    draftLoaded,
    roomSelections,
    checkIn,
    checkOut,
    isFlexibleDates,
    guestName,
    guestEmail,
    adults,
    children05,
    children616,
    isEastAfricanResident,
    selectedServices,
    message,
  ]);

  useEffect(() => {
    adjustRoomSelections();
  }, [adjustRoomSelections]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitStatus("idle");

    // Validate dates before submitting – compare only the calendar date, not the current time
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const checkInDate = parseISODate(checkIn);
    const checkOutDate = parseISODate(checkOut);

    if (checkInDate < today) {
      captureAnalyticsEvent("booking_validation_error", {
        field: "check_in",
        step: currentStep,
      });
      setErrors((prev) => ({
        ...prev,
        checkIn: "Check-in date cannot be in the past",
      }));
      return;
    }

    const minCheckOut = new Date(checkInDate);
    minCheckOut.setDate(minCheckOut.getDate() + 1);

    if (checkOutDate < minCheckOut) {
      captureAnalyticsEvent("booking_validation_error", {
        field: "check_out",
        step: currentStep,
      });
      setErrors((prev) => ({
        ...prev,
        checkOut: "Check-out date must be at least one day after check-in",
      }));
      return;
    }

    // Proceed if validations pass
    captureAnalyticsEvent("booking_submit_attempt", {
      nights: numberOfNights,
      rooms_total: roomSelections.reduce(
        (total, selection) => total + selection.count,
        0,
      ),
      room_types: roomSelections.map((selection) => selection.type),
      services_count: selectedServices.length,
      flexible_dates: isFlexibleDates,
      east_african_resident: isEastAfricanResident,
      adults,
      children: children05 + children616,
    });

    startTransition(async () => {
      // A dropped connection or a stale page after a deploy rejects the call;
      // show the usual error instead of letting it reach the error page.
      const result = await createBooking(
        buildBookingPayload({
          roomSelections,
          checkIn,
          checkOut,
          isFlexibleDates,
          guestName,
          guestEmail,
          adults,
          children05,
          children616,
          isEastAfricanResident,
          selectedServices,
          serviceCounts,
          message,
        }),
      ).catch((error: unknown) => ({
        success: false as const,
        error: error instanceof Error ? error.message : String(error),
      }));
      if (result.success) {
        captureAnalyticsEvent("booking_submitted", {
          nights: numberOfNights,
          rooms_total: roomSelections.reduce(
            (total, selection) => total + selection.count,
            0,
          ),
          room_types: roomSelections.map((selection) => selection.type),
          services_count: selectedServices.length,
          flexible_dates: isFlexibleDates,
          east_african_resident: isEastAfricanResident,
          adults,
          children: children05 + children616,
        });
        setSubmitStatus("success");
        // Clear localStorage when booking is successful
        localStorage.removeItem("bookingFormData");
        // Reset form fields
        setRoomSelections([{ type: "Double", count: 1, boardType: "fullBoard" }]);
        setCheckIn("");
        setCheckOut("");
        setIsFlexibleDates(false);
        setGuestName("");
        setGuestEmail("");
        setAdults(1);
        setChildren05(0);
        setChildren616(0);
        setIsEastAfricanResident(false);
        setSelectedServices([]);
        setMessage("");
        // Auto-close after 10 seconds instead of 5
        setTimeout(() => {
          setSubmitStatus("idle");
          onClose();
        }, 15000);
      } else {
        captureAnalyticsEvent("booking_error", {
          step: currentStep,
          nights: numberOfNights,
          rooms_total: roomSelections.reduce(
            (total, selection) => total + selection.count,
            0,
          ),
        });
        captureAnalyticsException(new Error(result.error), {
          source: "booking_form",
        });
        setSubmitStatus("error");
        setTimeout(() => setSubmitStatus("idle"), 10000);
      }
    });
  };

  const numberOfNights = useMemo(() => {
    if (!checkIn || !checkOut) return 0;
    return nightsBetween(checkIn, checkOut);
  }, [checkIn, checkOut]);

  // Initialize transport days whenever nights change
  useEffect(() => {
    if (numberOfNights > 0 && !serviceCounts.transportFullDay) {
      setServiceCounts(prev => ({ ...prev, transportFullDay: numberOfNights }));
    }
  }, [numberOfNights, serviceCounts.transportFullDay]);

  const transportServiceId = "transportFullDay";
  const [transportRemoved, setTransportRemoved] = useState(false);

  // Auto-select transportation based on days unless user removed it
  useEffect(() => {
    if (numberOfNights > 0 && !transportRemoved && !selectedServices.includes(transportServiceId)) {
      setSelectedServices((prev) => [...prev, transportServiceId]);
    }
  }, [numberOfNights, transportRemoved, selectedServices]);

  const guestBasedServiceIds = useMemo(() => ["boatTour", "bisokeHiking", "goldenMonkey", "gorillaPermit"], []);

  // Reset service counts when services are deselected or newly selected
  useEffect(() => {
    const newCounts = { ...serviceCounts };
    let changed = false;

    // Remove counts for unselected services
    Object.keys(newCounts).forEach(serviceId => {
      if (!selectedServices.includes(serviceId)) {
        delete newCounts[serviceId];
        changed = true;
      }
    });

    // Add default counts for newly selected services
    selectedServices.forEach(serviceId => {
      if (!newCounts[serviceId]) {
        if (serviceId === "transportFullDay") {
          newCounts[serviceId] = numberOfNights;
        } else if (guestBasedServiceIds.includes(serviceId)) {
          newCounts[serviceId] = totalGuests;
        } else {
          newCounts[serviceId] = 1;
        }
        changed = true;
      }
    });

    if (changed) {
      setServiceCounts(newCounts);
    }
  }, [selectedServices, serviceCounts, numberOfNights, totalGuests, guestBasedServiceIds]);

  // Ensure guest-based service counts stay in sync when guest numbers change
  useEffect(() => {
    if (totalGuests < 1) return;

    const newCounts: Record<string, number> = {};
    let changed = false;

    guestBasedServiceIds.forEach(serviceId => {
      if (selectedServices.includes(serviceId)) {
        const current = serviceCounts[serviceId] ?? 0;
        if (current !== totalGuests) {
          newCounts[serviceId] = totalGuests;
          changed = true;
        }
      }
    });

    if (changed) {
      setServiceCounts(prev => ({ ...prev, ...newCounts }));
    }
  }, [totalGuests, selectedServices, serviceCounts, guestBasedServiceIds]);

  // Prevent body scroll when modal is open
  useEffect(() => {
    if (mode === "modal") {
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = "auto";
      };
    }
  }, [mode]);

  const handleServiceChange = (serviceId: string) => {
    setSelectedServices((prev) => {
      if (prev.includes(serviceId)) {
        if (serviceId === transportServiceId) setTransportRemoved(true);
        return prev.filter((id) => id !== serviceId);
      } else {
        if (serviceId === transportServiceId) setTransportRemoved(false);
        return [...prev, serviceId];
      }
    });
  };

  const handleUpdateRoomBoardType = (type: RoomType, newBoardType: BoardType) => {
    setRoomSelections(prev => prev.map(room =>
      room.type === type ? { ...room, boardType: newBoardType } : room
    ));
  };

  const handleAddOrIncrementRoom = (type: RoomType, boardTypeForNew: BoardType = "fullBoard") => {
    setRoomSelections((prev) => {
      const existingRoom = prev.find((room) => room.type === type);
      if (existingRoom) {
        return prev.map((r) =>
          r.type === type ? { ...r, count: r.count + 1 } : r
        );
      } else {
        return [...prev, { type, count: 1, boardType: boardTypeForNew }];
      }
    });
  };

  const handleRemoveOrDecrementRoom = (type: RoomType) => {
    setRoomSelections((prev) => {
      const updatedRooms = prev
        .map((room) =>
          room.type === type ? { ...room, count: room.count - 1 } : room,
        )
        .filter((room) => room.count > 0);
      return updatedRooms.length
        ? updatedRooms
        : [{ type: "Double", count: 1, boardType: "fullBoard" }];
    });
  };

  const handleChangeRoomType = (oldType: RoomType, newType: RoomType) => {
    if (oldType === newType) return;

    setRoomSelections(prev => {
      const roomToChange = prev.find(r => r.type === oldType);
      if (!roomToChange) return prev;

      // Filter out the old room type entry
      const filteredSelections = prev.filter(r => r.type !== oldType);

      const existingNewTypeRoom = filteredSelections.find(r => r.type === newType);

      if (existingNewTypeRoom) {
        // New type already exists, so merge counts and board type
        return filteredSelections.map(r =>
          r.type === newType
            ? { ...r, count: r.count + roomToChange.count, boardType: roomToChange.boardType }
            : r
        );
      } else {
        // New type doesn't exist, so just add the changed room
        return [...filteredSelections, { ...roomToChange, type: newType }];
      }
    });
  };

  const validateStep = (step: Step): boolean => {
    const newErrors: Record<string, string> = {};

    switch (step) {
      case "Dates & Guests":
        if (!checkIn) newErrors.checkIn = "Choose a check-in date";
        else if (checkIn < todayISO()) newErrors.checkIn = "Choose a check-in date from today on";
        if (!checkOut) newErrors.checkOut = "Choose a check-out date";
        else if (checkIn && checkOut <= checkIn) newErrors.checkOut = "Choose a check-out date after check-in";
        if (!adults || adults < 1) {
          newErrors.adults = "At least one adult is required";
        }
        break;
      case "Guest Details":
        if (!guestName.trim()) newErrors.guestName = "Guest name is required";
        if (!guestEmail.trim()) {
          newErrors.guestEmail = "Guest email is required";
        } else if (!/\S+@\S+\.\S+/.test(guestEmail)) {
          newErrors.guestEmail = "Invalid email format";
        }
        break;
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = () => {
    const currentIndex = steps.indexOf(currentStep);
    if (currentIndex < steps.length - 1 && validateStep(currentStep)) {
      const nextStep = steps[currentIndex + 1];
      if (nextStep) {
        setCurrentStep(nextStep);
      }
    }
  };

  const handlePrevious = () => {
    const currentIndex = steps.indexOf(currentStep);
    if (currentIndex > 0) {
      const previousStep = steps[currentIndex - 1];
      if (previousStep) {
        setCurrentStep(previousStep);
      }
    }
  };

  const handleStepClick = (step: Step) => {
    setCurrentStep(step);
  };

  const renderStepContent = () => {
    switch (currentStep) {
      case "Dates & Guests":
        return (
          <>
            <DateAndGuestsForm
              checkIn={checkIn}
              setCheckIn={setCheckIn}
              checkOut={checkOut}
              setCheckOut={setCheckOut}
              isFlexibleDates={isFlexibleDates}
              setIsFlexibleDates={setIsFlexibleDates}
              adults={adults}
              setAdults={setAdults}
              children05={children05}
              setChildren05={setChildren05}
              children616={children616}
              setChildren616={setChildren616}
              errors={errors}
            />
            <button
              type="button"
              onClick={handleNext}
              className="mt-4 px-6 py-2 bg-button text-white rounded-md hover:bg-[#2c2c2c] transition duration-300"
            >
              Next
            </button>
          </>
        );
      case "Room Selection":
        return (
          <>
            <RoomSelectionForm
              roomSelections={roomSelections}
              onAddOrIncrement={handleAddOrIncrementRoom}
              onRemoveOrDecrement={handleRemoveOrDecrementRoom}
              onUpdateBoardType={handleUpdateRoomBoardType}
              onChangeRoomType={handleChangeRoomType}
              availableRoomTypes={availableRoomTypesList}
            />
            <div className="mt-4 flex flex-col md:flex-row md:justify-between md:space-x-4 space-y-4 md:space-y-0">
              <button
                type="button"
                onClick={handlePrevious}
                className={secondaryButtonClass}
              >
                Previous
              </button>
              <button
                type="button"
                onClick={handleNext}
                className="px-6 py-2 bg-button text-white rounded-md hover:bg-[#2c2c2c] transition duration-300"
              >
                Next
              </button>
            </div>
          </>
        );
      case "Additional Services":
        return (
          <>
            <AdditionalServicesForm
              selectedServices={selectedServices}
              handleServiceChange={handleServiceChange}
              message={message}
              setMessage={setMessage}
              serviceCounts={serviceCounts}
              setServiceCounts={setServiceCounts}
            />
            <div className="mt-4 flex flex-col md:flex-row md:justify-between md:space-x-4 space-y-4 md:space-y-0">
              <button
                type="button"
                onClick={handlePrevious}
                className={secondaryButtonClass}
              >
                Previous
              </button>
              <button
                type="button"
                onClick={handleNext}
                className="px-6 py-2 bg-button text-white rounded-md hover:bg-[#2c2c2c] transition duration-300"
              >
                Next
              </button>
            </div>
          </>
        );
      case "Guest Details":
        return (
          <>
            <GuestDetailsForm
              guestName={guestName}
              setGuestName={setGuestName}
              guestEmail={guestEmail}
              setGuestEmail={setGuestEmail}
              isEastAfricanResident={isEastAfricanResident}
              setIsEastAfricanResident={setIsEastAfricanResident}
              errors={errors}
            />
            <div className="mt-4 flex flex-col md:flex-row md:justify-between md:space-x-4 space-y-4 md:space-y-0">
              <button
                type="button"
                onClick={handlePrevious}
                className={secondaryButtonClass}
              >
                Previous
              </button>
              <button
                type="button"
                onClick={handleNext}
                className="px-6 py-2 bg-button text-white rounded-md hover:bg-[#2c2c2c] transition duration-300"
              >
                Next
              </button>
            </div>
          </>
        );
      case "Review & Book":
        return (
          // The inner scroller fits the review into the modal. On the page it clipped the
          // room summary, so there the page scrolls instead.
          <div className={mode === "modal" ? "flex h-[calc(100vh-16rem)] flex-col" : "flex flex-col"}>
            <div className={mode === "modal" ? "flex-1 overflow-y-auto pr-2" : ""}>
              <ReviewBooking
                roomSelections={roomSelections}
                checkIn={checkIn}
                checkOut={checkOut}
                isFlexibleDates={isFlexibleDates}
                guestName={guestName}
                guestEmail={guestEmail}
                adults={adults}
                children05={children05}
                children616={children616}
                isEastAfricanResident={isEastAfricanResident}
                selectedServices={selectedServices}
                message={message}
                serviceCounts={serviceCounts}
              />
            </div>
            <div className="sticky bottom-0 bg-[#d7dfde] border-t border-gray-300 pt-4">
              {/* Grand Total */}
              <div className="bg-white border border-gray-300 p-3 rounded-md mb-4">
                <div className="flex justify-between items-center">
                  <span className="text-xl font-bold">Grand Total:</span>
                  <span className="text-xl font-bold text-button">
                    ${(() => {
                      const nights = Math.max(1, nightsBetween(checkIn, checkOut));
                      const roomTotal = roomSelections.reduce((total, room) => {
                        const pricePerNight = roomPrices[room.type][room.boardType];
                        return total + pricePerNight * room.count * nights;
                      }, 0);
                      const servicesTotal = selectedServices.reduce((total, serviceId) => {
                        const service = additionalServices.find((s) => s.id === serviceId);
                        if (!service) return total;
                        const count = serviceCounts[serviceId] ?? 1;
                        return total + service.price * count;
                      }, 0);
                      return roomTotal + servicesTotal;
                    })()}
                  </span>
                </div>
              </div>
              <div className="flex flex-col md:flex-row md:justify-between md:items-center md:space-x-4 space-y-4 md:space-y-0">
                <button
                  type="button"
                  onClick={handlePrevious}
                  className={secondaryButtonClass}
                >
                  Previous
                </button>
                <button
                  type="button"
                  onClick={handleSubmit}
                  disabled={isPending}
                  className="px-6 py-2 bg-button text-white rounded-md hover:bg-[#2c2c2c] transition duration-300 disabled:opacity-50"
                >
                  {isPending ? "Booking..." : "Confirm Booking"}
                </button>
              </div>
            </div>
          </div>
        );
    }
  };

  const isPage = mode === "page";
  const sectionClassName = isPage
    ? "px-4 pt-6 pb-0 sm:px-6 md:px-8 md:pt-8 lg:pt-10"
    : "mx-auto max-w-[calc(100vw-2rem)] md:max-w-[calc(100vw-4rem)]";
  const containerClassName = isPage
    ? "container mx-auto max-w-7xl px-4 pb-6 sm:px-4 md:px-8 md:pb-8 lg:px-16"
    : "container mx-auto max-w-7xl px-4 py-2 sm:px-4 md:px-8 lg:px-16";
  const formClassName = isPage
    ? "ph-no-capture space-y-6"
    : "ph-no-capture space-y-4";

  return (
    <section
      id="booking-section"
      className={sectionClassName}
    >
      <div className={containerClassName}>
        {submitStatus === "success" ? (
          <BookingSuccessOverlay onDismiss={() => {
            setSubmitStatus("idle");
            onClose();
          }} />
        ) : (
          <>
            {mode === "modal" ? (
              <h2 className="text-[#2c2c2c] mt-0 mb-4 text-3xl font-normal leading-snug">
                Book Your Stay
              </h2>
            ) : (
              <h1 className="text-[#2c2c2c] mt-0 mb-4 text-3xl font-normal leading-snug">
                Book Your Stay
              </h1>
            )}
            <Breadcrumbs
              steps={steps}
              currentStep={currentStep}
              onStepClick={handleStepClick}
            />
            <form onSubmit={handleSubmit} className={formClassName}>
              {renderStepContent()}
            </form>
            {submitStatus === "error" && (
              <div className="error-message mt-4">
                <p className="text-red-600">
                  Oops! Something went wrong while processing your booking.
                </p>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
};

const Breadcrumbs: React.FC<
  {
    steps: readonly string[];
    currentStep: string;
    onStepClick: (step: Step) => void;
  }
> = ({ steps, currentStep, onStepClick }) => {
  const currentStepRef = useRef<HTMLLIElement | null>(null);

  useEffect(() => {
    if (currentStepRef.current) {
      currentStepRef.current.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
      });
    }
  }, [currentStep]);

  return (
    <nav className="mb-4">
      {/* Wraps on phones: a one-line trail cut off the later steps. */}
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm whitespace-nowrap">
        {steps.map((step, index) => {
          const isCompleted = index < steps.indexOf(currentStep);
          const isCurrent = step === currentStep;
          return (
            <React.Fragment key={step}>
              {index > 0 && <span className="text-gray-300 mx-2">/</span>}
              <li
                ref={isCurrent ? currentStepRef : null}
                className={`
                  ${isCurrent
                    ? "text-button font-semibold"
                    : isCompleted
                      ? "text-gray-600 cursor-pointer hover:text-button"
                      : "text-gray-400"
                  }
                  transition duration-300
                `}
                onClick={() => isCompleted && onStepClick(step as Step)}
              >
                {step}
              </li>
            </React.Fragment>
          );
        })}
      </ol>
    </nav>
  );
};

const DateAndGuestsForm: React.FC<{
  checkIn: string;
  setCheckIn: (value: string) => void;
  checkOut: string;
  setCheckOut: (value: string) => void;
  isFlexibleDates: boolean;
  setIsFlexibleDates: (value: boolean) => void;
  adults: number;
  setAdults: (value: number) => void;
  children05: number;
  setChildren05: (value: number) => void;
  children616: number;
  setChildren616: (value: number) => void;
  errors: Record<string, string>;
}> = ({
  checkIn,
  setCheckIn,
  checkOut,
  setCheckOut,
  isFlexibleDates,
  setIsFlexibleDates,
  adults,
  setAdults,
  children05,
  setChildren05,
  children616,
  setChildren616,
  errors,
}) => {
    const today = todayISO();
    const checkOutMin = checkIn ? addDaysISO(checkIn, 1) : addDaysISO(today, 1);
    const [openPicker, setOpenPicker] = useState<"checkIn" | "checkOut" | null>(null);

    const chooseCheckIn = (value: string) => {
      setCheckIn(value);
      // A check-out on or before the new check-in no longer makes sense.
      if (!checkOut || checkOut <= value) {
        setCheckOut("");
        setOpenPicker("checkOut");
      }
    };

    const nights = checkIn && checkOut ? nightsBetween(checkIn, checkOut) : 0;

    return (
      <div className="space-y-4">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1">
            <label id="checkIn-label" htmlFor="checkIn" className="block mb-1 font-medium">
              Check-in Date <span className="text-red-500">*</span>
            </label>
            <DatePicker
              id="checkIn"
              labelId="checkIn-label"
              title="Check-in"
              value={checkIn}
              onChange={chooseCheckIn}
              min={today}
              rangeStart={checkIn}
              rangeEnd={checkOut}
              open={openPicker === "checkIn"}
              onOpenChange={(open) => setOpenPicker(open ? "checkIn" : null)}
              invalid={!!errors.checkIn}
            />
            {errors.checkIn && <p className="mt-1 text-sm text-red-500">{errors.checkIn}</p>}
          </div>
          <div className="flex-1">
            <label id="checkOut-label" htmlFor="checkOut" className="block mb-1 font-medium">
              Check-out Date <span className="text-red-500">*</span>
            </label>
            <DatePicker
              id="checkOut"
              labelId="checkOut-label"
              title="Check-out"
              value={checkOut}
              onChange={setCheckOut}
              min={checkOutMin}
              rangeStart={checkIn}
              rangeEnd={checkOut}
              open={openPicker === "checkOut"}
              onOpenChange={(open) => setOpenPicker(open ? "checkOut" : null)}
              invalid={!!errors.checkOut}
            />
            {errors.checkOut && <p className="mt-1 text-sm text-red-500">{errors.checkOut}</p>}
          </div>
        </div>
        {nights > 0 && (
          <p className="text-sm text-gray-600">
            {nights} {nights === 1 ? "night" : "nights"}
          </p>
        )}
        <div className="flex items-center">
          <input
            type="checkbox"
            id="isFlexibleDates"
            checked={isFlexibleDates}
            onChange={(e) => setIsFlexibleDates(e.target.checked)}
            className="mr-2 h-4 w-4 accent-button"
          />
          <label htmlFor="isFlexibleDates">
            I&apos;m flexible with these dates
          </label>
        </div>

        <fieldset className="m-0 min-w-0 border-0 p-0">
          <legend className="block mb-1 font-medium">Number of Guests</legend>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <span id="adults-label" className="block mb-1 text-sm text-gray-700">
                Adults <span className="text-red-500">*</span>
              </span>
              <Stepper id="adults" label="adults" value={adults} min={1} onChange={setAdults} />
              {errors.adults && <p className="mt-1 text-sm text-red-500">{errors.adults}</p>}
            </div>
            <div>
              <span id="children05-label" className="block mb-1 text-sm text-gray-700">
                Children 0 - 5 years
              </span>
              <Stepper id="children05" label="children 0 to 5" value={children05} min={0} onChange={setChildren05} />
            </div>
            <div>
              <span id="children616-label" className="block mb-1 text-sm text-gray-700">
                Children 6 - 16 years
              </span>
              <Stepper id="children616" label="children 6 to 16" value={children616} min={0} onChange={setChildren616} />
            </div>
          </div>
        </fieldset>
      </div>
    );
  };

const GuestDetailsForm: React.FC<{
  guestName: string;
  setGuestName: (value: string) => void;
  guestEmail: string;
  setGuestEmail: (value: string) => void;
  isEastAfricanResident: boolean;
  setIsEastAfricanResident: (value: boolean) => void;
  errors: Record<string, string>;
}> = ({
  guestName,
  setGuestName,
  guestEmail,
  setGuestEmail,
  isEastAfricanResident,
  setIsEastAfricanResident,
  errors,
}) => {
    return (
      <div className="space-y-4">
        <FormField
          label="Guest Name"
          id="guestName"
          type="text"
          value={guestName}
          onChange={setGuestName}
          required
          error={errors.guestName}
        />
        <FormField
          label="Guest Email"
          id="guestEmail"
          type="email"
          value={guestEmail}
          onChange={setGuestEmail}
          required
          error={errors.guestEmail}
        />
        <div>
          <label className="block mb-1 font-medium">Citizenship</label>
          <div className="flex items-center">
            <input
              type="checkbox"
              id="isEastAfricanResident"
              checked={isEastAfricanResident}
              onChange={(e) => setIsEastAfricanResident(e.target.checked)}
              className="mr-2 h-4 w-4 accent-button"
            />
            <label htmlFor="isEastAfricanResident">East African Resident</label>
          </div>
        </div>
      </div>
    );
  };

const RoomSelectionForm: React.FC<{
  roomSelections: RoomSelection[];
  onAddOrIncrement: (type: RoomType, boardTypeForNew?: BoardType) => void;
  onRemoveOrDecrement: (type: RoomType) => void;
  onUpdateBoardType: (type: RoomType, boardType: BoardType) => void;
  onChangeRoomType: (oldType: RoomType, newType: RoomType) => void;
  availableRoomTypes: readonly RoomType[];
}> = ({ roomSelections, onAddOrIncrement, onRemoveOrDecrement, onUpdateBoardType, onChangeRoomType, availableRoomTypes }) => {
  const [editingRoomKey, setEditingRoomKey] = useState<string | null>(null);

  return (
    <div>
      <h4 className="text-lg font-medium mb-2 text-gray-700">Room Selection:</h4>
      <div className="space-y-4">
        {roomSelections.map((room, index) => (
          <div
            key={`${room.type}-${index}`}
            className="flex flex-wrap items-center justify-between space-x-2 p-4 bg-gray-50 rounded-md"
          >
            {/* Conditionally render text/button or select dropdown */}
            <div className="mb-2 md:mb-0 md:mr-2 min-w-[180px]">
              {editingRoomKey === `${room.type}-${index}` ? (
                <select
                  value={room.type}
                  onChange={(e) => {
                    onChangeRoomType(room.type, e.target.value as RoomType);
                    setEditingRoomKey(null); // Revert to text display
                  }}
                  onBlur={() => setEditingRoomKey(null)} // Revert if clicked away
                  className="w-full p-2 border border-gray-300 rounded-md bg-white focus:outline-hidden focus:ring-2 focus:ring-button/30 focus:border-button"
                  autoFocus
                >
                  {availableRoomTypes.map(rt => (
                    <option key={rt} value={rt}>
                      {rt} Bed Room
                    </option>
                  ))}
                </select>
              ) : (
                <div className="flex items-center">
                  <span className="font-medium text-gray-700">{room.type} Bed Room</span>
                  <button
                    type="button"
                    onClick={() => setEditingRoomKey(`${room.type}-${index}`)}
                    className="ml-3 text-sm text-button hover:text-button-dark font-medium focus:outline-hidden underline"
                  >
                    Change
                  </button>
                </div>
              )}
            </div>

            <div className="shrink-0 space-y-2">
              <select
                value={room.boardType}
                onChange={(e) =>
                  onUpdateBoardType(room.type, e.target.value as BoardType)}
                className="w-full p-2 border border-gray-300 rounded-md bg-white focus:outline-hidden focus:ring-2 focus:ring-button/30 focus:border-button"
              >
                <option value="fullBoard">
                  Full Board (${roomPrices[room.type].fullBoard})
                </option>
                <option value="halfBoard">
                  Half Board (${roomPrices[room.type].halfBoard})
                </option>
                <option value="bedAndBreakfast">
                  Bed & Breakfast (${roomPrices[room.type].bedAndBreakfast})
                </option>
              </select>
              <div className="flex items-center">
                <button
                  type="button"
                  onClick={() => onRemoveOrDecrement(room.type)}
                  aria-label={`One fewer ${room.type} room`}
                  className="min-h-11 min-w-11 rounded-l-md border border-gray-300 bg-white px-3 text-lg text-[#2c2c2c] hover:bg-button/10"
                >
                  -
                </button>
                <span className="flex min-h-11 min-w-11 items-center justify-center border-y border-gray-300 bg-white px-3">
                  {room.count}
                </span>
                <button
                  type="button"
                  onClick={() => onAddOrIncrement(room.type, room.boardType)}
                  aria-label={`One more ${room.type} room`}
                  className="min-h-11 min-w-11 rounded-r-md border border-gray-300 bg-white px-3 text-lg text-[#2c2c2c] hover:bg-button/10"
                >
                  +
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
      <div className="pt-4 border-t border-gray-300">
        <h4 className="text-lg font-medium mb-2 text-gray-700">
          Add another room type:
        </h4>
        <div className="flex flex-wrap gap-2">
          {availableRoomTypes.map((rt) => {
            const isSelected = roomSelections.some(s => s.type === rt);
            if (isSelected) {
              return null;
            }
            return (
              <button
                key={rt}
                type="button"
                onClick={() => onAddOrIncrement(rt, "fullBoard")}
                className="px-4 py-2 bg-button text-white rounded-md hover:bg-[#2c2c2c] focus:outline-hidden focus:ring-2 focus:ring-button/40 focus:ring-offset-1 transition duration-150"
              >
                Add {rt} Room
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

const AdditionalServicesForm: React.FC<{
  selectedServices: string[];
  handleServiceChange: (serviceId: string) => void;
  message: string;
  setMessage: (value: string) => void;
  serviceCounts: Record<string, number>;
  setServiceCounts: (counts: Record<string, number>) => void;
}> = ({ selectedServices, handleServiceChange, message, setMessage, serviceCounts, setServiceCounts }) => {

  const updateServiceCount = (serviceId: string, count: number) => {
    setServiceCounts({ ...serviceCounts, [serviceId]: Math.max(1, count) });
  };

  return (
    <div className="space-y-4">
      <div>
        <p className="block mb-2 font-medium">Additional Services</p>
        <div className="divide-y divide-gray-300 border-y border-gray-300">
          {additionalServices.map((service) => {
            const isSelected = selectedServices.includes(service.id);
            const count = serviceCounts[service.id] ?? 1;
            const unit = service.id === "transportFullDay" ? "per day" : "each";
            return (
              <div key={service.id} className="flex items-center justify-between gap-3 py-2.5">
                <label htmlFor={service.id} className="flex flex-1 items-start gap-3 select-none cursor-pointer">
                  <input
                    type="checkbox"
                    id={service.id}
                    checked={isSelected}
                    onChange={() => handleServiceChange(service.id)}
                    className="mt-1 h-4 w-4 shrink-0 accent-button"
                  />
                  <span>
                    <span className="block text-[#2c2c2c]">{service.name}</span>
                    <span className="block text-sm text-gray-600">
                      ${service.price} {unit}
                      {isSelected && count > 1 ? ` · $${service.price * count} total` : ""}
                    </span>
                  </span>
                </label>

                {service.allowQuantity && (
                  <span
                    className={`inline-flex shrink-0 items-center transition-opacity duration-200 ${isSelected ? "opacity-100" : "opacity-0 pointer-events-none"}`}
                    aria-hidden={!isSelected}
                  >
                    <button
                      type="button"
                      onClick={() => updateServiceCount(service.id, count - 1)}
                      aria-label={`One fewer: ${service.name}`}
                      className="flex h-10 w-10 items-center justify-center rounded-l-md border border-gray-300 bg-white text-[#2c2c2c] hover:bg-button/10"
                      disabled={!isSelected}
                      tabIndex={isSelected ? 0 : -1}
                    >
                      −
                    </button>
                    <span className="flex h-10 min-w-10 items-center justify-center border-y border-gray-300 bg-white px-2 text-sm">
                      {count}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateServiceCount(service.id, count + 1)}
                      aria-label={`One more: ${service.name}`}
                      className="flex h-10 w-10 items-center justify-center rounded-r-md border border-gray-300 bg-white text-[#2c2c2c] hover:bg-button/10"
                      disabled={!isSelected}
                      tabIndex={isSelected ? 0 : -1}
                    >
                      +
                    </button>
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>
      <div>
        <label htmlFor="message" className="block mb-1 font-medium">
          Additional Message
        </label>
        <textarea
          id="message"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          className="w-full px-3 py-2 bg-white border border-gray-300 rounded-md focus:outline-hidden focus:border-button focus:ring-2 focus:ring-button/30 h-32"
          placeholder="Any special requests or information you'd like to add to your reservation..."
        >
        </textarea>
      </div>
    </div>
  );
};

const ReviewBooking: React.FC<{
  roomSelections: RoomSelection[];
  checkIn: string;
  checkOut: string;
  isFlexibleDates: boolean;
  guestName: string;
  guestEmail: string;
  adults: number;
  children05: number;
  children616: number;
  isEastAfricanResident: boolean;
  selectedServices: string[];
  message: string;
  serviceCounts: Record<string, number>;
}> = ({
  roomSelections,
  checkIn,
  checkOut,
  isFlexibleDates,
  guestName,
  guestEmail,
  adults,
  children05,
  children616,
  isEastAfricanResident,
  selectedServices,
  message,
  serviceCounts
}) => {
    const calculateRoomTotal = () => {
      const nights = Math.max(1, nightsBetween(checkIn, checkOut));
      return roomSelections.reduce((total, room) => {
        const pricePerNight = roomPrices[room.type][room.boardType];
        return total + pricePerNight * room.count * nights;
      }, 0);
    };

    const calculateServicesTotal = () => {
      return selectedServices.reduce((total, serviceId) => {
        const service = additionalServices.find((s) => s.id === serviceId);
        if (!service) return total;
        const count = serviceCounts[serviceId] ?? 1;
        return total + service.price * count;
      }, 0);
    };

    const numberOfDays = Math.max(1, nightsBetween(checkIn, checkOut));

    return (
      <div className="space-y-3">
        <h3 className="text-xl font-semibold mb-3">Booking Summary</h3>
        <div className="space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="bg-gray-50 p-3 rounded-md">
              <h4 className="font-medium text-gray-700 mb-1 text-sm">Guest Information</h4>
              <div className="space-y-0.5 text-xs">
                <p><span className="font-medium">Name:</span> {guestName}</p>
                <p><span className="font-medium">Email:</span> {guestEmail}</p>
                <p><span className="font-medium">Guests:</span> {adults} Adults{children05 > 0 ? `, ${children05} Children (0-5)` : ''}{children616 > 0 ? `, ${children616} Children (6-16)` : ''}</p>
                <p><span className="font-medium">East African Resident:</span> {isEastAfricanResident ? "Yes" : "No"}</p>
              </div>
            </div>
            <div className="bg-gray-50 p-3 rounded-md">
              <h4 className="font-medium text-gray-700 mb-1 text-sm">Stay Details</h4>
              <div className="space-y-0.5 text-xs">
                <p><span className="font-medium">Check-in:</span> {formatDisplayDate(checkIn)}</p>
                <p><span className="font-medium">Check-out:</span> {formatDisplayDate(checkOut)}</p>
                <p><span className="font-medium">Nights:</span> {numberOfDays}</p>
                <p><span className="font-medium">Flexible Dates:</span> {isFlexibleDates ? "Yes" : "No"}</p>
              </div>
            </div>
          </div>
          <div className="bg-gray-50 p-3 rounded-md">
            <h4 className="font-medium text-gray-700 mb-1 text-sm">Room Selection</h4>
            <div className="space-y-1 text-xs">
              {roomSelections.map((room, index) => (
                <div key={index} className="flex justify-between">
                  <span>{room.count} × {room.type} Bed ({boardTypeLabels[room.boardType]})</span>
                  <span>${roomPrices[room.type][room.boardType] * numberOfDays * room.count}</span>
                </div>
              ))}
              <div className="border-t pt-1 mt-1 font-medium flex justify-between text-sm">
                <span>Room Total:</span>
                <span>${calculateRoomTotal()}</span>
              </div>
            </div>
          </div>
          {selectedServices.length > 0 && (
            <div className="bg-gray-50 p-3 rounded-md">
              <h4 className="font-medium text-gray-700 mb-1 text-sm">Additional Services</h4>
              <div className="space-y-1 text-xs">
                {selectedServices.map((serviceId) => {
                  const service = additionalServices.find((s) => s.id === serviceId);
                  if (!service) return null;
                  const count = serviceCounts[serviceId] ?? 1;
                  return (
                    <div key={serviceId} className="flex justify-between">
                      <span>{service.name}{count > 1 ? ` (x${count})` : ''}</span>
                      <span>${service.price * count}</span>
                    </div>
                  );
                })}
                <div className="border-t pt-1 mt-1 font-medium flex justify-between text-sm">
                  <span>Services Total:</span>
                  <span>${calculateServicesTotal()}</span>
                </div>
              </div>
            </div>
          )}
          {message && (
            <div className="bg-gray-50 p-3 rounded-md">
              <h4 className="font-medium text-gray-700 mb-1 text-sm">Additional Message</h4>
              <p className="text-xs">{message}</p>
            </div>
          )}
        </div>
      </div>
    );
  };

const boardTypeLabels: Record<BoardType, string> = {
  fullBoard: "Full Board",
  halfBoard: "Half Board",
  bedAndBreakfast: "Bed & Breakfast",
};

const BookingSuccessOverlay: React.FC<{ onDismiss: () => void }> = ({ onDismiss }) => {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] px-4">
      <div className="bg-white rounded-lg shadow-lg p-8 max-w-md w-full text-center">
        {/* Success Icon */}
        <div className="w-16 h-16 bg-button/15 rounded-full flex items-center justify-center mx-auto mb-6">
          <svg className="w-8 h-8 text-button" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
        </div>

        {/* Success Message */}
        <h3 className="text-2xl font-bold text-gray-900 mb-4">Booking Confirmed!</h3>
        <p className="text-gray-600 mb-6">
          Thank you for your booking. We&apos;ve sent a confirmation email with all the details.
          We&apos;re looking forward to welcoming you to Le Bambou Gorilla Lodge!
        </p>

        {/* Additional Info */}
        <div className="bg-gray-50 rounded-md p-4 mb-6 text-sm text-gray-700">
          <p className="font-medium mb-2">What happens next?</p>
          <ul className="text-left space-y-1">
            <li>• Check your email for booking confirmation</li>
            <li>• Payment details will be sent separately</li>
            <li>• We&apos;ll contact you if we need any additional information</li>
          </ul>
        </div>

        {/* Dismiss Button */}
        <button
          type="button"
          onClick={onDismiss}
          className="w-full px-6 py-3 bg-button text-white rounded-md hover:bg-[#2c2c2c] transition duration-300 font-medium"
        >
          Close
        </button>
      </div>
    </div>
  );
};
