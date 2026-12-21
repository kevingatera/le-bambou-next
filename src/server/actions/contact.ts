"use server";

import "server-only";
import { z } from "zod";
import {
  lodgeInboxAddress,
  sendLodgeEmail,
} from "~/server/utils/emailDelivery";
import { escapeHtml } from "~/server/utils/escapeHtml";

const contactSchema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  message: z.string().min(1),
});

export async function sendContactEmail(input: unknown) {
  const parsed = contactSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false as const,
      error: parsed.error.issues.map((issue) => issue.message).join("; "),
    };
  }

  const { name, email, message } = parsed.data;

  try {
    await sendLodgeEmail({
      to: lodgeInboxAddress,
      replyTo: email,
      subject: `New Contact Form Submission from ${name.replace(/[\r\n]+/g, " ")}`,
      text: `Name: ${name}\nEmail: ${email}\nMessage: ${message}`,
      html: `
          <h2>New Contact Form Submission</h2>
          <p><strong>Name:</strong> ${escapeHtml(name)}</p>
          <p><strong>Email:</strong> ${escapeHtml(email)}</p>
          <p><strong>Message:</strong></p>
          <p>${escapeHtml(message)}</p>
        `,
    });
    return { success: true as const };
  } catch (error) {
    console.error("Error sending email:", error);
    return { success: false as const, error: "Failed to send email" };
  }
}
