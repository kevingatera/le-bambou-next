"use client";

import React from "react";
import Image from "next/image";
import { HeroDecor } from "~/app/_components/seasonal/HeroDecor";

export const HeroSection = ({
  kwitaIzinaYear,
}: {
  kwitaIzinaYear?: number;
}) => {
  const heroImage = "/images/DSC_3675.jpg";

  const scrollToEvent = () => {
    const eventSection = document.getElementById("kwita-izina-event");
    if (eventSection) {
      eventSection.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <section className="relative flex min-h-[calc(100dvh-5rem)] items-center overflow-hidden bg-gray-700 sm:min-h-[calc(100dvh-6rem)]">
      <Image
        src={heroImage}
        alt="Le Bambou bamboo-lined lodge entrance"
        fill={true}
        className="object-cover opacity-70"
        quality={75}
        loading="eager"
        priority={true}
      />

      <HeroDecor />

      {/* Kwita Izina Event Callout - Bottom Center Button */}
      {kwitaIzinaYear && (
        <div className="absolute right-0 bottom-8 left-0 z-20 flex animate-bounce-subtle justify-center">
          <button
            onClick={scrollToEvent}
            className="group flex items-center gap-2.5 rounded-full bg-[#7d8f5f] px-8 py-4 text-base text-white shadow-lg transition-all duration-300 hover:bg-[#6b7c50] hover:shadow-xl"
          >
            <span className="relative flex h-3.5 w-3.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-75"></span>
              <span className="relative inline-flex h-3.5 w-3.5 rounded-full bg-white"></span>
            </span>
            <span className="text-lg font-bold">
              Kwita Izina {kwitaIzinaYear}
            </span>
            <svg
              className="h-5 w-5 rotate-90 transition-transform group-hover:translate-y-1"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M9 5l7 7-7 7"
              />
            </svg>
          </button>
        </div>
      )}

      <div className="relative mx-auto w-full max-w-[calc(100vw-2rem)] px-2 sm:max-w-[calc(100vw-4rem)] sm:px-0">
        <div className="relative mx-auto max-w-[720px] rounded-[22px] bg-[rgba(121,98,90,0.78)] px-6 pt-3 pb-6 text-center backdrop-blur-[3px] sm:px-10 sm:pt-4 sm:pb-8 christmas:bg-[rgba(12,40,26,0.86)] christmas:pb-[4.5rem] christmas:shadow-[0_0_0_1.5px_#d9b45f,0_18px_50px_rgba(0,0,0,0.4)] sm:christmas:pb-24">
          <h1 className="mb-5 text-[2.35rem] leading-[0.98] font-normal text-[#ebf8f7] sm:text-[3.1rem]">
            Welcome to Le Bambou Gorilla Lodge
          </h1>
          <p className="mx-auto mb-0 max-w-[34ch] text-base leading-7 text-[#ebf8f7] sm:text-[1.1rem]">
            At the heart of the Volcanoes National Park.
          </p>
          <div className="mt-4 hidden christmas:block">
            <svg
              aria-hidden="true"
              viewBox="0 0 260 28"
              className="mx-auto h-7 w-[220px] text-[#d9b45f] sm:w-[260px]"
            >
              <path
                d="M0 14h92M168 14h92"
                stroke="currentColor"
                strokeWidth="1.2"
              />
              <path
                d="M130 0l2.6 9.2 6.4-4-4 6.4 9.2 2.4-9.2 2.4 4 6.4-6.4-4L130 28l-2.6-9.2-6.4 4 4-6.4-9.2-2.4 9.2-2.4-4-6.4 6.4 4z"
                fill="currentColor"
              />
            </svg>
            <p className="mt-1 mb-0 font-[Great_Vibes,Merriweather,serif] text-[min(1.95rem,7.4vw)] leading-[1.25] whitespace-nowrap text-[#ecc977] [word-spacing:0.14em] sm:text-[3.5rem]">
              Noheli Nziza from Kinigi
            </p>
            {/* A plain img, so nothing is preloaded out of season. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/seasonal/bow.webp"
              alt=""
              className="pointer-events-none absolute bottom-0 left-1/2 w-[260px] max-w-none -translate-x-1/2 translate-y-[56%] sm:w-[380px]"
            />
          </div>
        </div>
      </div>
    </section>
  );
};
