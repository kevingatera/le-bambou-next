"use client";

import type React from "react";
import { useEffect, useRef, useState } from "react";
import { BookingSection } from "./BookingSection";
import {
  getStoredBookingData,
  setStoredBookingData,
} from "~/app/_utils/localStorage";
import { captureAnalyticsEvent } from "../analytics/posthogEvents";
import { DatePicker } from "../DatePicker";
import { addDaysISO, keepBookableDates, todayISO } from "~/app/_utils/dates";
import { MAX_GUESTS_PER_FIELD } from "~/types/booking";

const fieldClass =
  "w-full px-3 py-2 border border-gray-300 rounded-md text-sm bg-white focus:outline-hidden focus:ring-2 focus:ring-[#2c2c2c] focus:border-transparent";

const GuestSelect: React.FC<{
  id: string;
  value: number;
  min: number;
  onChange: (value: number) => void;
}> = ({ id, value, min, onChange }) => (
  <div className="relative">
    <select
      id={id}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      className={`${fieldClass} appearance-none pr-7 text-[#2c2c2c]`}
    >
      {Array.from({ length: MAX_GUESTS_PER_FIELD + 1 - min }, (_, i) => i + min).map((n) => (
        <option key={n} value={n}>{n}</option>
      ))}
    </select>
    <svg aria-hidden="true" className="pointer-events-none absolute right-2 top-1/2 h-4 w-4 -translate-y-1/2 text-button" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M6 9l6 6 6-6" />
    </svg>
  </div>
);

export const BookingCallToActionWithReservationSection = () => {
  const [checkIn, setCheckIn] = useState("");
  const [checkOut, setCheckOut] = useState("");
  const [adults, setAdults] = useState(1);
  const [children05, setChildren05] = useState(0);
  const [children616, setChildren616] = useState(0);
  const [isBookingModalOpen, setIsBookingModalOpen] = useState(false);
  const [isDismissed, setIsDismissed] = useState(false);
  const callToActionRef = useRef<HTMLElement>(null);
  const [isSticky, setIsSticky] = useState(false);
  const lastStickyDismissedRef = useRef(false);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const [navbarHeight, setNavbarHeight] = useState(0);
  const STICKY_TOP_OFFSET_PX = 16; // extra buffer before sticking to avoid flicker on tiny scrolls
  const [sectionMaxHeight, setSectionMaxHeight] = useState<number>(0);
  const [openPicker, setOpenPicker] = useState<"checkIn" | "checkOut" | null>(null);

  const chooseCheckIn = (value: string) => {
    setCheckIn(value);
    if (!checkOut || checkOut <= value) {
      setCheckOut("");
      setOpenPicker("checkOut");
    }
  };

  useEffect(() => {
    const storedData = getStoredBookingData();
    if (storedData) {
      const dates = keepBookableDates(storedData.checkIn || "", storedData.checkOut || "");
      setCheckIn(dates.checkIn);
      setCheckOut(dates.checkOut);
      setAdults(storedData.adults || 1);
      setChildren05(storedData.children05 || 0);
      setChildren616(storedData.children616 || 0);
    }
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isBookingModalOpen) {
        closeBookingModal();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isBookingModalOpen]);

  useEffect(() => {
    // Measure navbar height for precise threshold and update on resize
    const measureNav = () => {
      const nav = document.getElementById("navigation-bar");
      if (nav) setNavbarHeight(nav.getBoundingClientRect().height);
    };
    const measureSection = () => {
      if (callToActionRef.current) {
        // Measure full content height for smooth max-height transitions
        setSectionMaxHeight(callToActionRef.current.scrollHeight);
      }
    };
    measureNav();
    measureSection();
    window.addEventListener("resize", measureNav);
    window.addEventListener("resize", measureSection);
    // Re-measure after images/fonts settle
    window.setTimeout(measureSection, 50);
    return () => {
      window.removeEventListener("resize", measureNav);
      window.removeEventListener("resize", measureSection);
    };
  }, []);

  useEffect(() => {
    if (!sentinelRef.current) return;
    const element = sentinelRef.current;
    // rootMargin top is negative so the sentinel is considered "out" a bit earlier
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        const nextSticky = !entry.isIntersecting;
        if (nextSticky !== isSticky) {
          setIsSticky(nextSticky);
          if (nextSticky) {
            setIsDismissed(lastStickyDismissedRef.current);
          } else {
            setIsDismissed(false);
          }
        }
      },
      {
        root: null,
        rootMargin: `${-(navbarHeight + STICKY_TOP_OFFSET_PX)}px 0px 0px 0px`,
        threshold: 0,
      },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [navbarHeight, isSticky]);

  const handleBookNow = (e: React.FormEvent) => {
    e.preventDefault();
    // The date fields are buttons, so the browser can't require them.
    if (!checkIn || !checkOut) {
      setOpenPicker(checkIn ? "checkOut" : "checkIn");
      return;
    }
    captureAnalyticsEvent("booking_bar_submit", {
      has_check_in: Boolean(checkIn),
      has_check_out: Boolean(checkOut),
      adults,
      children: children05 + children616,
    });
    setStoredBookingData({
      checkIn,
      checkOut,
      adults,
      children05,
      children616,
    });
    setIsBookingModalOpen(true);
    document.body.classList.add("overflow-hidden");
  };

  const closeBookingModal = () => {
    setIsBookingModalOpen(false);
    document.body.classList.remove("overflow-hidden");
  };

  const dismissBookingBar = () => {
    if (isSticky) {
      setIsDismissed(true);
      lastStickyDismissedRef.current = true; // remember user's sticky preference
    }
  };

  const restoreBookingBar = () => {
    setIsDismissed(false);
    lastStickyDismissedRef.current = false; // remember user's sticky preference
  };

  return (
    <>
      {isDismissed && isSticky && (
        <div className="fixed right-0 top-1/2 transform -translate-y-1/2 z-50 md:hidden transition-transform duration-300 ease-out">
          <button
            onClick={restoreBookingBar}
            className="bg-[rgba(121,98,90,1)] text-white px-3 py-4 rounded-l-lg shadow-md hover:bg-[rgba(121,98,90,0.8)] transition-opacity duration-300"
            aria-label="Restore booking bar"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
        </div>
      )}
      {/* Sentinel used to determine when the section reaches the top of the viewport. Invisible, no layout impact. */}
      <div ref={sentinelRef} className="h-0" />
      <section
        id="booking-call-to-action-with-reservation-section"
        ref={callToActionRef}
        className={`${isSticky ? "bg-[rgba(121,98,90,1)] shadow-md" : "bg-[rgba(121,98,90,.89)]"} sticky top-0 z-50 overflow-hidden transition-[max-height] duration-300 ease-in-out`}
        style={{ maxHeight: isSticky && isDismissed ? 0 : sectionMaxHeight || undefined }}
        aria-hidden={isSticky && isDismissed}
      >
        <div className={`container mx-auto md:px-4 relative transition-all duration-300 ease-in-out ${isSticky && isDismissed ? "opacity-0 -translate-y-2" : "opacity-100 translate-y-0"}`}>
          {isSticky && (
            <button
              onClick={dismissBookingBar}
              className="absolute right-4 top-4 md:hidden bg-[rgba(121,98,90,0.8)] text-white p-2 rounded-full hover:bg-[rgba(121,98,90,1)] transition-colors duration-200"
              aria-label="Dismiss booking bar"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
          <form
            onSubmit={handleBookNow}
            className="rounded-lg p-6 pb-7 max-w-4xl mx-auto"
          >
            <div className="grid grid-cols-4 md:grid-cols-6 lg:grid-cols-9 gap-4">
              <div className="col-span-2 md:col-span-2">
                <label
                  id="bar-checkIn-label"
                  htmlFor="bar-checkIn"
                  className="block text-sm text-white font-medium mb-1 mx-1"
                >
                  Check-in
                </label>
<DatePicker
                  id="bar-checkIn"
                  labelId="bar-checkIn-label"
                  title="Check-in"
                  value={checkIn}
                  onChange={chooseCheckIn}
                  min={todayISO()}
                  rangeStart={checkIn}
                  rangeEnd={checkOut}
                  placeholder="Add date"
                  open={openPicker === "checkIn"}
                  onOpenChange={(open) => setOpenPicker(open ? "checkIn" : null)}
                  className="text-sm"
                  compact
                />
              </div>
              <div className="col-span-2 md:col-span-2">
                <label
                  id="bar-checkOut-label"
                  htmlFor="bar-checkOut"
                  className="block text-sm text-white font-medium mb-1 mx-1"
                >
                  Check-out
                </label>
<DatePicker
                  id="bar-checkOut"
                  labelId="bar-checkOut-label"
                  title="Check-out"
                  value={checkOut}
                  onChange={setCheckOut}
                  min={addDaysISO(checkIn || todayISO(), 1)}
                  rangeStart={checkIn}
                  rangeEnd={checkOut}
                  placeholder="Add date"
                  open={openPicker === "checkOut"}
                  onOpenChange={(open) => setOpenPicker(open ? "checkOut" : null)}
                  className="text-sm"
                  compact
                />
              </div>
              <div className="col-span-1 md:col-span-2 lg:col-span-1">
                <label
                  htmlFor="bar-adults"
                  className="block text-sm text-white font-medium mb-1 mx-1"
                >
                  Adults
                </label>
<GuestSelect id="bar-adults" value={adults} min={1} onChange={setAdults} />
              </div>
              <div className="col-span-1 md:col-span-2 lg:col-span-1">
                <label
                  htmlFor="bar-children05"
                  className="block text-sm text-white font-medium mb-1 mx-1"
                >
                  Kids 0-5
                </label>
<GuestSelect id="bar-children05" value={children05} min={0} onChange={setChildren05} />
              </div>
              <div className="col-span-1 md:col-span-2 lg:col-span-1">
                <label
                  htmlFor="bar-children616"
                  className="block text-sm text-white font-medium mb-1 mx-1"
                >
                  Kids 6-16
                </label>
<GuestSelect id="bar-children616" value={children616} min={0} onChange={setChildren616} />
              </div>
              <div className="text-center content-end col-span-4 md:col-span-2 lg:col-span-2">
                <button
                  type="submit"
                  className="w-full px-6 py-2 bg-button text-white rounded-md hover:bg-[#2c2c2c] transition duration-300"
                >
                  Book
                </button>
              </div>
            </div>
          </form>
        </div>
        {isBookingModalOpen && (
          <div
            className="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
            onClick={closeBookingModal}
          >
            <div
              className="bg-[#d7dfde] p-6 rounded-lg max-w-3xl w-full max-h-dvh md:max-h-[90dvh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                onClick={closeBookingModal}
                className="float-right text-4xl"
                aria-label="Close booking"
              >
                &times;
              </button>
              <BookingSection
                initialRoomType={null}
                onClose={closeBookingModal}
                initialCheckIn={checkIn}
                initialCheckOut={checkOut}
                initialAdults={adults}
                initialChildren05={children05}
                initialChildren616={children616}
              />
            </div>
          </div>
        )}
      </section>
    </>
  );
};
