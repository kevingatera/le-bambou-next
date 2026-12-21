import { z } from "zod";
import { additionalServices, roomTypes } from "~/types/booking";
import { addDaysISO, isValidISODate, toISODate } from "~/app/_utils/dates";

const roomTypeEnum = z.enum(roomTypes);
const boardTypeEnum = z.enum(["fullBoard", "halfBoard", "bedAndBreakfast"]);
const serviceIdEnum = z.enum(additionalServices.map((s) => s.id) as [string, ...string[]]);
const isoDate = z.string().refine(isValidISODate, "Use a YYYY-MM-DD date");

// What the server accepts for a booking. scripts/check-booking-payload.ts runs the
// form's own payloads through it, so the two can't drift apart unnoticed.
export const bookingSchema = z.object({
  roomSelections: z.array(z.object({
    type: roomTypeEnum,
    count: z.number().int().positive(),
    boardType: boardTypeEnum,
  })),
  checkIn: isoDate,
  checkOut: isoDate,
  isFlexibleDates: z.boolean(),
  guestName: z.string(),
  guestEmail: z.string().email(),
  adults: z.number().int().positive(),
  children05: z.number().int().nonnegative(),
  children616: z.number().int().nonnegative(),
  isEastAfricanResident: z.boolean(),
  selectedServices: z.array(serviceIdEnum),
  // The form sends counts for the chosen services only, so the record is partial:
  // z.record over the service enum would require a count for every service.
  serviceCounts: z
    .partialRecord(serviceIdEnum, z.number().int().min(1).max(100))
    .transform((counts) =>
      Object.fromEntries(
        Object.entries(counts).filter((entry): entry is [string, number] => entry[1] !== undefined),
      ),
    )
    .optional(),
  message: z.string(),
}).superRefine((input, ctx) => {
  // The guest's "today" can be a day behind the server's in UTC.
  if (input.checkIn < addDaysISO(toISODate(new Date()), -1)) {
    ctx.addIssue({ code: "custom", path: ["checkIn"], message: "Check-in is in the past" });
  }
  if (input.checkOut <= input.checkIn) {
    ctx.addIssue({ code: "custom", path: ["checkOut"], message: "Check-out must be after check-in" });
  }
});
