"use client";

import type React from "react";
import { useState, useTransition } from "react";
import { sendContactEmail } from "~/server/actions/contact";
import {
  captureAnalyticsEvent,
  captureAnalyticsException,
} from "./analytics/posthogEvents";

export const ContactForm = () => {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [isPending, startTransition] = useTransition();
  const [submitStatus, setSubmitStatus] = useState<
    "idle" | "success" | "error"
  >("idle");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitStatus("idle");
    captureAnalyticsEvent("contact_form_submit_attempt", {
      message_length: message.length,
    });

    startTransition(async () => {
      // A dropped connection or a stale page after a deploy rejects the call;
      // show the usual error instead of letting it reach the error page.
      const result = await sendContactEmail({ name, email, message }).catch(
        (error: unknown) => ({
          success: false as const,
          error: error instanceof Error ? error.message : String(error),
        }),
      );
      if (result.success) {
        captureAnalyticsEvent("contact_form_submitted", {
          message_length: message.length,
        });
        setSubmitStatus("success");
        setName("");
        setEmail("");
        setMessage("");
        setTimeout(() => setSubmitStatus("idle"), 5000);
      } else {
        captureAnalyticsEvent("contact_form_error");
        captureAnalyticsException(new Error(result.error), {
          source: "contact_form",
        });
        setSubmitStatus("error");
        setTimeout(() => setSubmitStatus("idle"), 5000);
      }
    });
  };

  return (
    <>
      <form onSubmit={handleSubmit} className="ph-no-capture space-y-6">
        <div>
          <label htmlFor="Contact-05-name" className="block mb-2 font-medium">
            Name
          </label>
          <input
            type="text"
            id="Contact-05-name"
            name="Contact-05-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-4 py-3 border border-gray-300 rounded-md focus:outline-hidden focus:ring-2 focus:ring-button"
            maxLength={256}
            placeholder="Your name"
            required
          />
        </div>
        <div>
          <label htmlFor="Contact-05-email" className="block mb-2 font-medium">
            Email
          </label>
          <input
            type="email"
            id="Contact-05-email"
            name="Contact-05-email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-4 py-3 border border-gray-300 rounded-md focus:outline-hidden focus:ring-2 focus:ring-button"
            maxLength={256}
            placeholder="Your email"
            required
          />
        </div>
        <div>
          <label
            htmlFor="Contact-05-message"
            className="block mb-1 font-medium"
          >
            Message
          </label>
          <textarea
            id="Contact-05-message"
            name="Contact-05-message"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="w-full px-4 py-3 border border-gray-300 rounded-md focus:outline-hidden focus:ring-2 focus:ring-button h-32"
            maxLength={5000}
            placeholder="Type your message..."
            required
          >
          </textarea>
        </div>
        <div>
          <button
            type="submit"
            disabled={isPending}
            className="px-6 py-3 bg-button text-white rounded-md w-full hover:bg-[#2c2c2c] transition duration-300 disabled:opacity-50"
          >
            {isPending ? "Sending..." : "Send message"}
          </button>
        </div>
      </form>
      {submitStatus === "success" && (
        <div className="success-message mt-4">
          <p className="text-green-600">
            Thank you! Your submission has been received!
          </p>
        </div>
      )}
      {submitStatus === "error" && (
        <div className="error-message mt-4">
          <p className="text-red-600">
            Oops! Something went wrong while submitting the form.
          </p>
        </div>
      )}
    </>
  );
};
