import { type RoomSelection } from "~/types/booking";

export interface BookingFormState {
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
  serviceCounts: Record<string, number>;
  message: string;
}

// What the booking form sends to the server. Counts go only for chosen extras,
// defaulting to one when the guest never touched the quantity.
export function buildBookingPayload(state: BookingFormState) {
  return {
    roomSelections: state.roomSelections,
    checkIn: state.checkIn,
    checkOut: state.checkOut,
    isFlexibleDates: state.isFlexibleDates,
    guestName: state.guestName,
    guestEmail: state.guestEmail,
    adults: state.adults,
    children05: state.children05,
    children616: state.children616,
    isEastAfricanResident: state.isEastAfricanResident,
    selectedServices: state.selectedServices,
    serviceCounts: Object.fromEntries(
      state.selectedServices.map((id) => [id, state.serviceCounts[id] ?? 1]),
    ),
    message: state.message,
  };
}
