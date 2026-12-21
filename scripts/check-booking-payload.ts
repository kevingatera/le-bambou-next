// Fails when the server would refuse a booking the form builds, so a schema change
// can't silently stop every reservation again (all bookings failed for about five
// hours on 2026-12-21 when the extras rule demanded a count for every extra).
// Usage: pnpm exec tsx scripts/check-booking-payload.ts
import { buildBookingPayload, type BookingFormState } from "~/app/_utils/bookingPayload";
import { addDaysISO, toISODate } from "~/app/_utils/dates";
import { bookingSchema } from "~/server/bookingSchema";
import { additionalServices } from "~/types/booking";

const today = toISODate(new Date());
const base: BookingFormState = {
  roomSelections: [{ type: "Double", count: 1, boardType: "fullBoard" }],
  checkIn: addDaysISO(today, 30),
  checkOut: addDaysISO(today, 33),
  isFlexibleDates: false,
  guestName: "Test Guest",
  guestEmail: "guest@example.com",
  adults: 2,
  children05: 0,
  children616: 0,
  isEastAfricanResident: false,
  selectedServices: [],
  serviceCounts: {},
  message: "",
};

const allIds = additionalServices.map((service) => service.id);
const [first, second] = allIds as [string, string, ...string[]];
const cases: [string, BookingFormState][] = [
  ["no extras", base],
  ["one extra, quantity untouched", { ...base, selectedServices: [first] }],
  ["one extra with a quantity", { ...base, selectedServices: [first], serviceCounts: { [first]: 3 } }],
  ["every extra", { ...base, selectedServices: allIds, serviceCounts: Object.fromEntries(allIds.map((id) => [id, 2])) }],
  ["a quantity left over from an unticked extra", { ...base, selectedServices: [second], serviceCounts: { [first]: 4 } }],
  ["check-in today, flexible dates, children, resident, several rooms", {
    ...base,
    checkIn: today,
    checkOut: addDaysISO(today, 1),
    isFlexibleDates: true,
    children05: 1,
    children616: 2,
    isEastAfricanResident: true,
    roomSelections: [
      { type: "Family", count: 1, boardType: "halfBoard" },
      { type: "Twin", count: 2, boardType: "bedAndBreakfast" },
    ],
    message: "Arriving late",
  }],
];

const failures: string[] = [];
for (const [label, state] of cases) {
  const result = bookingSchema.safeParse(buildBookingPayload(state));
  if (!result.success) {
    failures.push(`${label}: ${result.error.issues.map((issue) => `${issue.path.join(".")} ${issue.message}`).join("; ")}`);
  }
}

if (failures.length) {
  console.error(`The server would refuse bookings the form sends:\n${failures.map((f) => `  ${f}`).join("\n")}`);
  process.exit(1);
}
console.log(`Booking payload OK: the server accepts all ${cases.length} form shapes.`);
