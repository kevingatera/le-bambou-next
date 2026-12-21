"use server";

import "server-only";
import { z } from "zod";
import dns from "dns";
import { promisify } from "util";
import { isEmail } from "validator";
import { db } from "~/server/db";
import { bookings } from "~/server/db/schema";
import {
  type BookingEmailData,
  sendBookingConfirmationEmails,
} from "~/server/utils/emailUtils";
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

// The form sends counts for the chosen services only, so the record is partial:
// z.record over the service enum would require a count for every service.
const bookingSchema = z.object({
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
  serviceCounts: z.partialRecord(serviceIdEnum, z.number().int().min(1).max(100)).optional(),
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

export async function createBooking(input: unknown) {
  const parsed = bookingSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false as const,
      error: parsed.error.issues.map((issue) => issue.message).join("; "),
    };
  }

  const data = parsed.data;

  try {
    const validEmail = await isEmailValid(data.guestEmail);
    if (!validEmail) {
      throw new Error("Invalid email address");
    }

    const serviceCounts: Record<string, number> = {};
    for (const [serviceId, count] of Object.entries(data.serviceCounts ?? {})) {
      if (count !== undefined) serviceCounts[serviceId] = count;
    }

    const booking = await db.insert(bookings).values({
      roomSelections: data.roomSelections,
      checkIn: data.checkIn,
      checkOut: data.checkOut,
      isFlexibleDates: data.isFlexibleDates,
      guestName: data.guestName,
      guestEmail: data.guestEmail,
      adults: data.adults,
      children05: data.children05,
      children616: data.children616,
      isEastAfricanResident: data.isEastAfricanResident,
      selectedServices: data.selectedServices,
      serviceCounts: data.serviceCounts ? serviceCounts : null,
      message: data.message,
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
              (new Date(data.checkOut).getTime() -
                new Date(data.checkIn).getTime()) /
                (1000 * 60 * 60 * 24),
            ),
          ),
          rooms_total: data.roomSelections.reduce(
            (total, selection) => total + selection.count,
            0,
          ),
          room_types: data.roomSelections.map((selection) => selection.type),
          services_count: data.selectedServices.length,
          flexible_dates: data.isFlexibleDates,
          east_african_resident: data.isEastAfricanResident,
          adults: data.adults,
          children: data.children05 + data.children616,
        },
      );
    }

    await sendBookingConfirmationEmails({
      ...(createdBooking as BookingEmailData),
      serviceCounts: createdBooking?.serviceCounts ?? undefined,
    });

    return { success: true as const };
  } catch (error) {
    console.error("Error creating booking", error);
    return {
      success: false as const,
      error: error instanceof Error ? error.message : "Error creating booking",
    };
  }
}
