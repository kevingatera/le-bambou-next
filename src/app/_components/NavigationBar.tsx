"use client";

import type React from "react";
import { useCallback, useEffect, useLayoutEffect, useState } from "react";
import { DropdownArrow } from "~/app/_components/icons/DropDownArrow";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import { captureAnalyticsEvent } from "./analytics/posthogEvents";

const CustomLink = (
  { href, children, className, onHashNavigate }: {
    href: string;
    children: React.ReactNode;
    className?: string;
    onHashNavigate: (hash: string) => void;
  },
) => {
  const router = useRouter();
  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    if (href === "/stay#Rooms") {
      captureAnalyticsEvent("booking_nav_click", {
        href,
        placement: "navigation",
      });
    }
    router.push(href);
    if (href.includes("#")) {
      const hash = href.split("#")[1];
      onHashNavigate(`#${hash}`);
    }
  };

  return (
    <Link
      href={href}
      onClick={handleClick}
      className={className}
      scroll={false}
    >
      {children}
    </Link>
  );
};

export const NavigationBar = () => {
  const [hoveredDropdown, setHoveredDropdown] = useState<string | null>(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [mobileSubMenuOpen, setMobileSubMenuOpen] = useState<string | null>(
    null,
  );
  const pathname = usePathname();
  const [activeHash, setActiveHash] = useState("");
  const [isScrolled, setIsScrolled] = useState(false);

  // Effect to toggle body scroll
  useEffect(() => {
    if (isMobileMenuOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "auto";
    }
    return () => {
      document.body.style.overflow = "auto"; // Clean up on unmount
    };
  }, [isMobileMenuOpen]);

  const isActive = useCallback((href: string) => {
    const [pathname1] = href.split("#");
    const [pathname2] = pathname.split("#");
    return pathname1 === pathname2;
  }, [pathname]);

  useEffect(() => {
    // Check if the current pathname matches any of the dropdowns
    const activeDropdown = ["stay", "explore"].find((dropdown) =>
      isActive(`/${dropdown}`)
    );
    setMobileSubMenuOpen(activeDropdown ?? null);
  }, [pathname, isActive]);

  useEffect(() => {
    // Update active hash on client-side only
    setActiveHash(window.location.hash);

    const handleHashChange = () => {
      setActiveHash(window.location.hash);
    };

    window.addEventListener("hashchange", handleHashChange);
    return () => window.removeEventListener("hashchange", handleHashChange);
  }, []);

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 50);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useLayoutEffect(() => {
    const root = document.documentElement;
    const value = window.innerWidth >= 768
      ? (isScrolled ? "5.5rem" : "7rem")
      : (isScrolled ? "5rem" : "7rem");

    root.style.setProperty("--navigation-bar-height", value);

    return () => {
      root.style.removeProperty("--navigation-bar-height");
    };
  }, [isScrolled]);

  const scrollToHash = useCallback((hash: string) => {
    setIsMobileMenuOpen(false);

    setTimeout(() => {
      const element = document.getElementById(hash.replace("#", ""));
      if (element) {
        element.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      }
    }, 100);
  }, []);

  return (
    <div
      id="navigation-bar"
      className={`sticky top-0 z-50 flex items-center bg-[#b9c5c4] px-1 ${pathname === "/booking" ? "shadow-none" : "shadow-md"} transition-all duration-300 ease-out md:px-10 lg:px-[95px] ${
        isScrolled ? "min-h-20 md:min-h-22" : "min-h-28"
      }`}
    >
      <div className="flex items-center justify-between w-full">
        {/* Logo - visible on mobile, hidden on desktop */}
        <Link
          href="/"
          aria-current="page"
          className="w-nav-brand relative text-[#2c2c2c] font-bold md:hidden"
        >
          <Image
            src="/images/Asset-34x.png"
            width={isScrolled ? 46 : 75}
            height={isScrolled ? 46 : 75}
            alt=""
            className="transition-all duration-300 christmas:scale-[0.5]"
            priority={true}
          />
          {/* Christmas wreath round the logo. A plain img, so nothing is preloaded out of season. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/seasonal/wreath.webp"
            alt=""
            className="pointer-events-none absolute left-1/2 top-1/2 hidden w-[106%] max-w-none -translate-x-1/2 -translate-y-1/2 christmas:block"
          />
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden md:flex md:items-center md:justify-between md:w-full">
          {/* Left side navigation items */}
          <div className="flex items-center justify-start flex-1">
            {/* Stay Dropdown */}
            <div
              className="group relative"
              onMouseEnter={() => setHoveredDropdown("stay")}
              onMouseLeave={() => setHoveredDropdown(null)}
            >
              <div className="mr-auto pr-8 flex items-center">
                <a href="stay" className="link-block-2 w-inline-block">
                  <div
                    className={`${isScrolled ? "text-lg" : "text-xl"} ${isActive("/stay")
                      ? "text-[#2c2c2c] font-bold"
                      : "text-[#2c2c2c]"
                      }`}
                  >
                    Stay
                  </div>
                </a>
                <div className="w-4 h-4 flex flex-col justify-center items-center my-auto mr-[0.8rem] absolute top-0 bottom-0 right-0">
                  <DropdownArrow
                    direction={hoveredDropdown === "stay" ? "down" : "up"}
                  />
                </div>
              </div>
              <nav className="absolute left-0 top-full transform translate-y-2 z-10 opacity-0 invisible bg-[#b9c5c4] border border-black/75 transition-all duration-300 ease-in-out group-hover:translate-y-0 group-hover:opacity-100 group-hover:visible mt-2">
                <CustomLink
                  onHashNavigate={scrollToHash}
                  href="/family-cottage"
                  className={`navbar-dropdown-link block px-6 py-2 hover:bg-[#d7dfde] text-base ${isActive("/family-cottage")
                    ? "text-[#2c2c2c] font-bold"
                    : "text-[#2c2c2c]"
                    }`}
                >
                  Family&nbsp;Cottage
                </CustomLink>
                <CustomLink
                  onHashNavigate={scrollToHash}
                  href="/stay#Amenities"
                  className={`navbar-dropdown-link block px-6 py-2 hover:bg-[#d7dfde] text-base ${isActive("/stay#Amenities") && activeHash === "#Amenities"
                    ? "text-[#2c2c2c] font-bold"
                    : "text-[#2c2c2c]"
                    }`}
                >
                  Amenities
                </CustomLink>
                <CustomLink
                  onHashNavigate={scrollToHash}
                  href="/stay#Rooms"
                  className={`navbar-dropdown-link block px-6 py-2 hover:bg-[#d7dfde] text-base ${isActive("/stay#Rooms") && activeHash === "#Rooms"
                    ? "text-[#2c2c2c] font-bold"
                    : "text-[#2c2c2c]"
                    }`}
                >
                  Room&nbsp;Types
                </CustomLink>
                <CustomLink
                  onHashNavigate={scrollToHash}
                  href="/stay#Hotel-Gallery"
                  className={`navbar-dropdown-link block px-6 py-2 hover:bg-[#d7dfde] text-base ${isActive("/stay#Hotel-Gallery") &&
                    activeHash === "#Hotel-Gallery"
                    ? "text-[#2c2c2c] font-bold"
                    : "text-[#2c2c2c]"
                    }`}
                >
                  Hotel&nbsp;Gallery
                </CustomLink>
              </nav>
            </div>

            {/* Explore Dropdown */}
            <div
              className="group relative"
              onMouseEnter={() => setHoveredDropdown("explore")}
              onMouseLeave={() => setHoveredDropdown(null)}
            >
              <div className="pr-8 flex items-center">
                <a href="explore" className="link-block-3 w-inline-block">
                  <div
                    className={`${isScrolled ? "text-lg" : "text-xl"} ${isActive("/explore")
                      ? "text-[#2c2c2c] font-bold"
                      : "text-[#2c2c2c]"
                      }`}
                  >
                    Explore
                  </div>
                </a>
                <div className="w-4 h-4 flex flex-col justify-center items-center my-auto mr-[0.8rem] absolute top-0 bottom-0 right-0">
                  <DropdownArrow
                    direction={hoveredDropdown === "explore" ? "down" : "up"}
                  />
                </div>
              </div>
              <nav className="absolute w-[185px] left-0 top-full transform translate-y-2 z-10 opacity-0 invisible bg-[#b9c5c4] border border-black/75 transition-all duration-300 ease-in-out group-hover:translate-y-0 group-hover:opacity-100 group-hover:visible mt-2">
                <CustomLink
                  onHashNavigate={scrollToHash}
                  href="/explore#Kinigi-journey"
                  className={`navbar-dropdown-link block px-6 py-2 hover:bg-[#d7dfde] text-base ${isActive("/explore#Kinigi-journey") &&
                    activeHash === "#Kinigi-journey"
                    ? "text-[#2c2c2c] font-bold"
                    : "text-[#2c2c2c]"
                    }`}
                >
                  Journey
                </CustomLink>
                <CustomLink
                  onHashNavigate={scrollToHash}
                  href="/explore#inside-volcanoes-park"
                  className={`navbar-dropdown-link block px-6 py-2 hover:bg-[#d7dfde] text-base ${isActive("/explore#inside-volcanoes-park") &&
                    activeHash === "#inside-volcanoes-park"
                    ? "text-[#2c2c2c] font-bold"
                    : "text-[#2c2c2c]"
                    }`}
                >
                  Inside The Park
                </CustomLink>
                <CustomLink
                  onHashNavigate={scrollToHash}
                  href="/explore#outside-volcanoes-park"
                  className={`navbar-dropdown-link block px-6 py-2 hover:bg-[#d7dfde] text-base ${isActive("/explore#outside-volcanoes-park") &&
                    activeHash === "#outside-volcanoes-park"
                    ? "text-[#2c2c2c] font-bold"
                    : "text-[#2c2c2c]"
                    }`}
                >
                  Outside The Park
                </CustomLink>
              </nav>
            </div>

            {/* About Link */}
            <Link
              href="/about"
              className={`${isScrolled ? "text-lg" : "text-xl"} mr-4 ${isActive("/about")
                ? "text-[#2c2c2c] font-bold"
                : "text-[#2c2c2c]"
                }`}
            >
              About
            </Link>
            {/* Contact Link */}
            <Link
              href="/contact"
              className={`${isScrolled ? "text-lg" : "text-xl"} mr-4 ${isActive("/contact")
                ? "text-[#2c2c2c] font-bold"
                : "text-[#2c2c2c]"
                }`}
            >
              Contact
            </Link>
          </div>

          {/* Centered Logo - visible only on desktop */}
          <div className="flex items-center justify-center flex-1">
            <Link
              href="/"
              aria-current="page"
              className="w-nav-brand relative text-[#2c2c2c] font-bold hidden md:block"
            >
              <Image
                src="/images/Asset-34x.png"
                priority={true}
                width={isScrolled ? 52 : 90}
                height={isScrolled ? 52 : 90}
                alt=""
                className="transition-all duration-300 christmas:scale-[0.58]"
              />
              {/* Christmas wreath round the logo. A plain img, so nothing is preloaded out of season. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/seasonal/wreath.webp"
                alt=""
                className="pointer-events-none absolute left-1/2 top-1/2 hidden w-[128%] max-w-none -translate-x-1/2 -translate-y-1/2 christmas:block"
              />
            </Link>
          </div>

          {/* Right side navigation items */}
          <div className="flex items-center justify-end flex-1">
            {/* Book Now Button */}
            <CustomLink
              onHashNavigate={scrollToHash}
              href="/stay#Rooms"
              className={`navbarbutton align-end transition-all duration-300 ${
                isScrolled ? "px-4 py-2 text-base" : ""
              }`}
            >
              Book Now
            </CustomLink>
          </div>
        </nav>

        {/* Mobile Hamburger Menu */}
        <button
          className="md:hidden flex min-h-11 items-center text-gray-700 focus:outline-hidden px-4"
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          aria-label={isMobileMenuOpen ? "Close menu" : "Open menu"}
          aria-expanded={isMobileMenuOpen}
          aria-controls="mobile-navigation"
        >
          <svg
            className="w-8 h-8"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            {isMobileMenuOpen
              ? (
                // Close icon
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M6 18L18 6M6 6l12 12"
                />
              )
              : (
                // Hamburger icon
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M4 8h16M4 16h16"
                />
              )}
          </svg>
        </button>
      </div>

      {/* Mobile Navigation Drawer */}
      {isMobileMenuOpen && (
        <div id="mobile-navigation" className="md:hidden absolute top-0 left-0 w-full h-dvh bg-white z-50 flex flex-col p-4 overflow-y-auto">
          <div className="flex items-center justify-between mb-4">
            {/* Logo */}
            <Link
              href="/"
              aria-current="page"
              className="w-nav-brand text-[#2c2c2c] font-bold"
            >
              <Image
                src="/images/Asset-34x.png"
                loading="lazy"
                width={100}
                height={100}
                alt=""
              />
            </Link>
            {/* Close Button */}
            <button
              className="text-gray-700 focus:outline-hidden"
              onClick={() => setIsMobileMenuOpen(false)}
              aria-label="Close menu"
            >
              <svg
                className="w-8 h-8 mb-8 mr-1"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                {/* Close icon */}
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          </div>
          {/* Mobile Menu Items */}
          <nav className="flex flex-col grow">
            <div className="py-5 px-3 space-y-6 grow">
              {/* Stay Dropdown */}
              <div>
                <button
                  className={`flex items-center justify-between w-full text-left text-gray-700 text-lg focus:outline-hidden ${isActive("/stay")
                    ? "text-[#2c2c2c] font-bold"
                    : "text-[#2c2c2c]"
                    }`}
                  onClick={() =>
                    setMobileSubMenuOpen(
                      mobileSubMenuOpen === "stay" ? null : "stay",
                    )}
                >
                  Stay
                  <div className="w-4 h-4 flex flex-col justify-center items-center my-auto mr-4 top-0 bottom-0 right-0">
                    <DropdownArrow
                      direction={mobileSubMenuOpen === "stay" ? "down" : "up"}
                    />
                  </div>
                </button>
                {mobileSubMenuOpen === "stay" && (
                  <div className="mt-3 ml-4 flex flex-col space-y-4">
                    <CustomLink
                      onHashNavigate={scrollToHash}
                      href="/family-cottage"
                      className={`text-gray-600 text-base ${isActive("/family-cottage")
                        ? "text-[#2c2c2c] font-bold"
                        : "text-[#2c2c2c]"
                        }`}
                    >
                      Family Cottage
                    </CustomLink>
                    <CustomLink
                      onHashNavigate={scrollToHash}
                      href="/stay#Amenities"
                      className={`text-gray-600 text-base ${isActive("/stay#Amenities")
                        ? "text-[#2c2c2c] font-bold"
                        : "text-[#2c2c2c]"
                        }`}
                    >
                      Amenities
                    </CustomLink>
                    <CustomLink
                      onHashNavigate={scrollToHash}
                      href="/stay#Rooms"
                      className={`text-gray-600 text-base ${isActive("/stay#Rooms")
                        ? "text-[#2c2c2c] font-bold"
                        : "text-[#2c2c2c]"
                        }`}
                    >
                      Room Types
                    </CustomLink>
                    <CustomLink
                      onHashNavigate={scrollToHash}
                      href="/stay#Hotel-Gallery"
                      className={`text-gray-600 text-base ${isActive("/stay#Hotel-Gallery")
                        ? "text-[#2c2c2c] font-bold"
                        : "text-[#2c2c2c]"
                        }`}
                    >
                      Hotel Gallery
                    </CustomLink>
                  </div>
                )}
              </div>

              {/* Explore Dropdown */}
              <div>
                <button
                  className={`flex items-center justify-between w-full text-left text-gray-700 text-lg focus:outline-hidden ${isActive("/explore")
                    ? "text-[#2c2c2c] font-bold"
                    : "text-[#2c2c2c]"
                    }`}
                  onClick={() =>
                    setMobileSubMenuOpen(
                      mobileSubMenuOpen === "explore" ? null : "explore",
                    )}
                >
                  Explore
                  <div className="w-4 h-4 flex flex-col justify-center items-center my-auto mr-4 top-0 bottom-0 right-0">
                    <DropdownArrow
                      direction={mobileSubMenuOpen === "explore"
                        ? "down"
                        : "up"}
                    />
                  </div>
                </button>
                {mobileSubMenuOpen === "explore" && (
                  <div className="mt-3 ml-4 flex flex-col space-y-4">
                    <CustomLink
                      onHashNavigate={scrollToHash}
                      href="/explore#Kinigi-journey"
                      className={`text-gray-600 text-base ${isActive("/explore#Kinigi-journey")
                        ? "text-[#2c2c2c] font-bold"
                        : "text-[#2c2c2c]"
                        }`}
                    >
                      Journey
                    </CustomLink>
                    <CustomLink
                      onHashNavigate={scrollToHash}
                      href="/explore#inside-volcanoes-park"
                      className={`text-gray-600 text-base ${isActive("/explore#inside-volcanoes-park")
                        ? "text-[#2c2c2c] font-bold"
                        : "text-[#2c2c2c]"
                        }`}
                    >
                      Inside The Park
                    </CustomLink>
                    <CustomLink
                      onHashNavigate={scrollToHash}
                      href="/explore#outside-volcanoes-park"
                      className={`text-gray-600 text-base ${isActive("/explore#outside-volcanoes-park")
                        ? "text-[#2c2c2c] font-bold"
                        : "text-[#2c2c2c]"
                        }`}
                    >
                      Outside The Park
                    </CustomLink>
                  </div>
                )}
              </div>

              {/* Other Links */}
              <div>
                <a href="about" className="text-gray-700 text-lg">
                  About
                </a>
              </div>

              <div>
                <a href="contact" className="text-gray-700 text-lg">
                  Contact
                </a>
              </div>
            </div>
            <div className="flex items-end justify-end flex-1 md:hidden mt-6">
              {/* Book Now Button */}
              <CustomLink
                onHashNavigate={scrollToHash}
                href="/stay#Rooms"
                className="navbarbutton w-full text-center py-2 bg-button text-white rounded-sm block"
              >
                Book Now
              </CustomLink>
            </div>
          </nav>
        </div>
      )}
    </div>
  );
};
