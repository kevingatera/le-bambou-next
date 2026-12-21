"use server";

import "server-only";
import dns from "dns";
import { promisify } from "util";
import { isEmail } from "validator";
import { db } from "~/server/db";
import { bookings } from "~/server/db/schema";
import {
  type BookingEmailData,
  sendBookingConfirmationEmails,
} from "~/server/utils/emailUtils";
import { bookingSchema } from "~/server/bookingSchema";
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

export async function createBooking(input: unknown) {
  const parsed = bookingSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false as const,
      error: parsed.error.issues.map((issue) => issue.message).join("; "),
    };
  }

  const data = parsed.data;

  if (!(await isEmailValid(data.guestEmail))) {
    return { success: false as const, error: "Invalid email address" };
  }

  try {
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
      serviceCounts: data.serviceCounts ?? null,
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
    // The details (SQL, guest values) stay in the server log, not the browser.
    console.error("Error creating booking", error);
    return { success: false as const, error: "Error creating booking" };
  }
}
