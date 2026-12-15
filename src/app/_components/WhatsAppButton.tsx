import type React from "react";
import { WhatsAppIcon } from "./icons/social/WhatsAppIcon";
import { motion } from "framer-motion";
import { captureAnalyticsEvent } from "./analytics/posthogEvents";

interface WhatsAppButtonProps {
  phoneNumber: string;
  message?: string;
  className?: string;
}

export const WhatsAppButton: React.FC<WhatsAppButtonProps> = ({
  phoneNumber,
  message = "Hello! I'm interested in Le Bambou Gorilla Lodge",
  className = "",
}) => {
  const formattedPhone = phoneNumber.replace(/\D/g, "");
  const whatsappUrl = `https://wa.me/${formattedPhone}?text=${encodeURIComponent(message)}`;

  return (
    <motion.a
      href={whatsappUrl}
      target="_blank"
      rel="noopener noreferrer"
      className={`WhatsAppButton flex items-center justify-center gap-2 bg-[#ebf8f7] text-[#2c2c2c] py-2.5 px-4 rounded-md hover:bg-white transition-colors ${className}`}
      aria-label="Chat on WhatsApp"
      onClick={() =>
        captureAnalyticsEvent("whatsapp_click", {
          placement: "footer",
        })}
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
      transition={{ type: "spring", stiffness: 400, damping: 17 }}
    >
      <span className="text-[#128C7E]">
        <WhatsAppIcon />
      </span>
      <span>Chat on WhatsApp</span>
    </motion.a>
  );
}; 
