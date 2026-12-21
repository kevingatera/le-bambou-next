import { z } from "zod";
import { createTRPCRouter, publicProcedure } from "~/server/api/trpc";
import { bookings } from "~/server/db/schema";
import {
  type BookingEmailData,
  sendBookingConfirmationEmails,
} from "~/server/utils/emailUtils";
import dns from "dns";
import { promisify } from "util";
import { isEmail } from "validator";
import { additionalServices, roomTypes } from "~/types/booking";
import { addDaysISO, isValidISODate, toISODate } from "~/app/_utils/dates";
import { captureServerAnalyticsEvent } from "~/server/utils/posthogServer";

const resolveMx = promisify(dns.resolveMx);

async function isEmailValid(email: string): Promise<boolean> {
  if (!isEmail(email)) return false;
  try {
    const domain = email.split("@")[1];
    if (!domain) return false;
    const mxRecords = await resolveMx(domain);
    return mxRecords.length > 0;
  } catch {
    return false;
  }
}

const roomTypeEnum = z.enum(roomTypes);
const boardTypeEnum = z.enum(["fullBoard", "halfBoard", "bedAndBreakfast"]);
const serviceIdEnum = z.enum(additionalServices.map((s) => s.id) as [string, ...string[]]);
const isoDate = z.string().refine(isValidISODate, "Use a YYYY-MM-DD date");

export const bookingRouter = createTRPCRouter({
  create: publicProcedure
    .input(z.object({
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
    }))
    .mutation(async ({ ctx, input }) => {
      try {
        const isValid = await isEmailValid(input.guestEmail);
        if (!isValid) {
          throw new Error("Invalid email address");
        }

        const booking = await ctx.db.insert(bookings).values({
          roomSelections: input.roomSelections,
          checkIn: input.checkIn,
          checkOut: input.checkOut,
          isFlexibleDates: input.isFlexibleDates,
          guestName: input.guestName,
          guestEmail: input.guestEmail,
          adults: input.adults,
          children05: input.children05,
          children616: input.children616,
          isEastAfricanResident: input.isEastAfricanResident,
          selectedServices: input.selectedServices,
          serviceCounts: input.serviceCounts ?? null,
          message: input.message,
        }).returning();

        const createdBooking = booking[0];
        if (createdBooking) {
          await captureServerAnalyticsEvent(
            "booking_created",
            `booking:${createdBooking.id}`,
            {
              booking_id: createdBooking.id,
              nights: Math.max(
                0,
                Math.ceil(
                  (new Date(input.checkOut).getTime() -
                    new Date(input.checkIn).getTime()) /
                    (1000 * 60 * 60 * 24),
                ),
              ),
              rooms_total: input.roomSelections.reduce(
                (total, selection) => total + selection.count,
                0,
              ),
              room_types: input.roomSelections.map((selection) => selection.type),
              services_count: input.selectedServices.length,
              flexible_dates: input.isFlexibleDates,
              east_african_resident: input.isEastAfricanResident,
              adults: input.adults,
              children: input.children05 + input.children616,
            },
          );
        }

        // Send confirmation emails
        await sendBookingConfirmationEmails({
          ...(createdBooking as BookingEmailData),
          serviceCounts: createdBooking?.serviceCounts ?? undefined,
        });

        return createdBooking;
      } catch (error) {
        console.error("Error creating booking", error);
        throw new Error(
          error instanceof Error ? error.message : "Error creating booking",
        );
      }
    }),

  getAvailableRooms: publicProcedure
    .input(z.object({
      checkIn: z.string(),
      checkOut: z.string(),
    }))
    .query(async ({ ctx, input }) => {
      const { checkIn, checkOut } = input;

      // Get all bookings that overlap with the requested dates
      const overlappingBookings = await ctx.db.query.bookings.findMany({
        where: (bookings, { and, lte, gte }) =>
          and(
            lte(bookings.checkIn, checkOut),
            gte(bookings.checkOut, checkIn)
          ),
      });

      // Get total room inventory
      const allRooms = await ctx.db.query.rooms.findMany();

      // Calculate booked rooms by type from overlapping bookings
      const bookedCounts: Record<string, number> = {};
      overlappingBookings.forEach(booking => {
        booking.roomSelections.forEach(selection => {
          bookedCounts[selection.type] = (bookedCounts[selection.type] ?? 0) + selection.count;
        });
      });

      // Calculate available rooms by type
      const availableRooms = allRooms.filter(room => {
        const booked = bookedCounts[room.type] ?? 0;
        return room.availableCount > booked;
      });

      return availableRooms;
    }),
});
