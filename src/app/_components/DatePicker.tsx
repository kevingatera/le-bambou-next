"use client";

import type React from "react";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import {
  addDaysISO,
  formatDisplayDate,
  parseISODate,
  toISODate,
} from "~/app/_utils/dates";

const WEEKDAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];
const POPOVER_WIDTH = 320;
// Below this width the calendar opens as a sheet from the bottom of the screen.
const SHEET_BREAKPOINT = 640;

interface DatePickerProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
  /** Earliest day that can be picked, as YYYY-MM-DD. */
  min: string;
  /** The stay being chosen, so the nights in between are shaded. */
  rangeStart?: string;
  rangeEnd?: string;
  placeholder?: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  invalid?: boolean;
  className?: string;
  /** Shown at the top of the phone sheet, e.g. "Check-in". */
  title: string;
  /** Leave out the weekday where the field is narrow. */
  compact?: boolean;
  /** Id of the visible label, so screen readers hear it with the chosen date. */
  labelId?: string;
}

const monthStart = (iso: string) => {
  const date = parseISODate(iso);
  return new Date(date.getFullYear(), date.getMonth(), 1);
};

const daysOfMonthGrid = (month: Date) => {
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  // Monday-first week: Sunday (0) becomes 6.
  const leading = (first.getDay() + 6) % 7;
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cells: (string | null)[] = Array<null>(leading).fill(null);
  for (let day = 1; day <= daysInMonth; day++) {
    cells.push(toISODate(new Date(month.getFullYear(), month.getMonth(), day)));
  }
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
};

const CalendarIcon = () => (
  <svg aria-hidden="true" className="h-5 w-5 shrink-0 text-button" fill="none" stroke="currentColor" strokeWidth={1.75} viewBox="0 0 24 24">
    <rect x="3.5" y="5" width="17" height="15.5" rx="2" />
    <path strokeLinecap="round" d="M3.5 10h17M8 3v4M16 3v4" />
  </svg>
);

const Chevron = ({ direction }: { direction: "left" | "right" }) => (
  <svg aria-hidden="true" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" d={direction === "left" ? "M15 19l-7-7 7-7" : "M9 5l7 7-7 7"} />
  </svg>
);

export const DatePicker: React.FC<DatePickerProps> = ({
  id,
  value,
  onChange,
  min,
  rangeStart,
  rangeEnd,
  placeholder = "Select date",
  open,
  onOpenChange,
  invalid = false,
  className = "",
  title,
  compact = false,
  labelId,
}) => {
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const [visibleMonth, setVisibleMonth] = useState(() => monthStart(value || min));
  const [focusedDay, setFocusedDay] = useState(value || min);
  const [hoveredDay, setHoveredDay] = useState<string | null>(null);
  const [position, setPosition] = useState<{ top: number; left: number } | null>(null);
  const [isSheet, setIsSheet] = useState(false);
  // Focus moves into the grid when the calendar opens and on arrow keys, but
  // not when the month buttons are clicked.
  const focusGridRef = useRef(false);

  // Each time the calendar opens, start on the chosen day or the first free one.
  useEffect(() => {
    if (!open) return;
    const start = value && value >= min ? value : min;
    setVisibleMonth(monthStart(start));
    setFocusedDay(start);
    setHoveredDay(null);
    focusGridRef.current = true;
  }, [open, value, min]);

  const close = useCallback(() => {
    onOpenChange(false);
    triggerRef.current?.focus();
  }, [onOpenChange]);

  const place = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const sheet = window.innerWidth < SHEET_BREAKPOINT;
    setIsSheet(sheet);
    if (sheet) {
      setPosition(null);
      return;
    }
    const rect = trigger.getBoundingClientRect();
    const height = popoverRef.current?.offsetHeight ?? 380;
    const spaceBelow = window.innerHeight - rect.bottom;
    const top = spaceBelow >= height + 8 || rect.top < height + 8
      ? rect.bottom + 6
      : rect.top - height - 6;
    const left = Math.min(
      Math.max(8, rect.left),
      window.innerWidth - POPOVER_WIDTH - 8,
    );
    setPosition({ top, left });
  }, []);

  useLayoutEffect(() => {
    if (!open) return;
    place();
    // Measure again once the popover has a height, to decide above or below.
    const frame = requestAnimationFrame(place);
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [open, place]);

  // Close on a click outside or Escape, and hand focus back to the field.
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (popoverRef.current?.contains(target) || triggerRef.current?.contains(target)) return;
      close();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        // The booking modal also closes on Escape; only close the calendar.
        event.stopPropagation();
        close();
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown, true);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown, true);
    };
  }, [open, close]);

  // Keep keyboard focus on the highlighted day.
  useEffect(() => {
    if (!open || !focusGridRef.current) return;
    const button = popoverRef.current?.querySelector<HTMLButtonElement>(`[data-day="${focusedDay}"]`);
    // Right after opening, the old month can still be on screen; wait for the new one.
    if (!button || button.disabled) return;
    focusGridRef.current = false;
    button.focus({ preventScroll: true });
  }, [open, focusedDay, visibleMonth]);

  const minMonth = monthStart(min);
  const canGoBack = visibleMonth > minMonth;

  // Same day of the month in another month, kept inside that month.
  const sameDayIn = (day: string, delta: number) => {
    const date = parseISODate(day);
    const target = new Date(date.getFullYear(), date.getMonth() + delta, 1);
    const lastDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
    target.setDate(Math.min(date.getDate(), lastDay));
    const iso = toISODate(target);
    return iso < min ? min : iso;
  };

  const shiftMonth = (delta: number) => {
    if (delta < 0 && !canGoBack) return;
    setVisibleMonth((current) => new Date(current.getFullYear(), current.getMonth() + delta, 1));
    // Keep one day in the shown month reachable with Tab.
    setFocusedDay((day) => sameDayIn(day, delta));
  };

  const moveFocus = (next: string) => {
    focusGridRef.current = true;
    if (next < min) next = min;
    setFocusedDay(next);
    const nextMonth = monthStart(next);
    if (nextMonth.getTime() !== visibleMonth.getTime()) setVisibleMonth(nextMonth);
  };

  const select = (day: string) => {
    if (day < min) return;
    // Close first: picking check-in can open the check-out calendar.
    close();
    onChange(day);
  };

  const onGridKeyDown = (event: React.KeyboardEvent) => {
    const moves: Record<string, number> = {
      ArrowLeft: -1,
      ArrowRight: 1,
      ArrowUp: -7,
      ArrowDown: 7,
    };
    if (event.key in moves) {
      event.preventDefault();
      moveFocus(addDaysISO(focusedDay, moves[event.key]!));
    } else if (event.key === "PageUp" || event.key === "PageDown") {
      event.preventDefault();
      moveFocus(sameDayIn(focusedDay, event.key === "PageUp" ? -1 : 1));
    }
  };

  // While choosing check-out, shade the nights up to the day under the pointer.
  const previewEnd = rangeStart && !rangeEnd && hoveredDay && hoveredDay > rangeStart ? hoveredDay : rangeEnd;
  const today = toISODate(new Date());
  const monthLabel = visibleMonth.toLocaleDateString("en-GB", { month: "long", year: "numeric" });
  const cells = daysOfMonthGrid(visibleMonth);

  const calendar = (
    <div
      ref={popoverRef}
      role="dialog"
      aria-label={`${title}: choose a date`}
      onBlur={(event) => {
        // Tabbing out of the calendar closes it.
        const next = event.relatedTarget as Node | null;
        if (next && !popoverRef.current?.contains(next) && !triggerRef.current?.contains(next)) {
          onOpenChange(false);
        }
      }}
      className={
        isSheet
          ? "fixed inset-x-0 bottom-0 z-[70] rounded-t-2xl bg-[#f4f6f5] px-4 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-[0_-8px_30px_rgba(44,44,44,0.18)]"
          : "fixed z-[70] w-[320px] rounded-xl border border-[#c5d0ce] bg-[#f4f6f5] p-4 shadow-[0_12px_32px_rgba(44,44,44,0.18)]"
      }
      style={isSheet ? undefined : { top: position?.top ?? -9999, left: position?.left ?? -9999 }}
    >
      {isSheet && (
        <div className="mb-3 flex items-center justify-between">
          <span className="text-base text-[#2c2c2c]">{title}</span>
          <button
            type="button"
            onClick={close}
            className="min-h-11 px-2 text-sm text-button underline"
          >
            Close
          </button>
        </div>
      )}
      <div className="mb-2 flex items-center justify-between">
        <button
          type="button"
          onClick={() => shiftMonth(-1)}
          aria-disabled={!canGoBack}
          aria-label="Previous month"
          className="flex h-10 w-10 items-center justify-center rounded-full text-[#2c2c2c] transition hover:bg-button/10 aria-disabled:cursor-default aria-disabled:opacity-25 aria-disabled:hover:bg-transparent"
        >
          <Chevron direction="left" />
        </button>
        <span className="text-base text-[#2c2c2c]" aria-live="polite">{monthLabel}</span>
        <button
          type="button"
          onClick={() => shiftMonth(1)}
          aria-label="Next month"
          className="flex h-10 w-10 items-center justify-center rounded-full text-[#2c2c2c] transition hover:bg-button/10"
        >
          <Chevron direction="right" />
        </button>
      </div>
      <div className="grid grid-cols-7 text-center text-xs text-gray-500" aria-hidden="true">
        {WEEKDAYS.map((day) => (
          <span key={day} className="py-1">{day}</span>
        ))}
      </div>
      <div role="grid" className="grid grid-cols-7 gap-y-1" onKeyDown={onGridKeyDown} onMouseLeave={() => setHoveredDay(null)}>
        {cells.map((day, index) => {
          if (!day) return <span key={`blank-${index}`} />;
          const disabled = day < min;
          const isSelected = day === value;
          const isRangeStart = !!rangeStart && day === rangeStart;
          const isRangeEnd = !!previewEnd && day === previewEnd;
          const inRange = !!rangeStart && !!previewEnd && day > rangeStart && day < previewEnd;
          const isEndpoint = isSelected || isRangeStart || isRangeEnd;
          const hasRange = !!rangeStart && !!previewEnd;
          const dayNumber = parseISODate(day).getDate();
          return (
            <div
              key={day}
              className={`relative flex justify-center ${
                inRange ? "bg-button/15" : ""
              } ${hasRange && isRangeStart ? "bg-gradient-to-r from-transparent from-50% to-button/15 to-50%" : ""} ${
                hasRange && isRangeEnd ? "bg-gradient-to-l from-transparent from-50% to-button/15 to-50%" : ""
              }`}
            >
              <button
                type="button"
                data-day={day}
                tabIndex={day === focusedDay ? 0 : -1}
                disabled={disabled}
                aria-pressed={isSelected}
                aria-label={formatDisplayDate(day)}
                onClick={() => select(day)}
                onMouseEnter={() => !disabled && setHoveredDay(day)}
                className={`relative flex h-10 w-10 items-center justify-center rounded-full text-sm transition focus:outline-none focus-visible:ring-2 focus-visible:ring-button focus-visible:ring-offset-1 ${
                  isEndpoint
                    ? "bg-button text-white"
                    : disabled
                      ? "cursor-default text-gray-300"
                      : "text-[#2c2c2c] hover:bg-button/20"
                }`}
              >
                {dayNumber}
                {day === today && !isEndpoint && (
                  <span aria-hidden="true" className="absolute bottom-1.5 h-1 w-1 rounded-full bg-button" />
                )}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        id={id}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-labelledby={labelId ? `${labelId} ${id}-value` : undefined}
        onClick={() => onOpenChange(!open)}
        className={`flex w-full items-center gap-2 rounded-md border bg-white px-3 py-2 text-left transition focus:outline-none focus-visible:border-button focus-visible:ring-2 focus-visible:ring-button/30 ${
          invalid ? "border-red-500" : open ? "border-button ring-2 ring-button/30" : "border-gray-300 hover:border-button"
        } ${className}`}
      >
        <CalendarIcon />
        <span id={`${id}-value`} className={`truncate whitespace-nowrap ${value ? "text-[#2c2c2c]" : "text-gray-500"}`}>
          {value ? formatDisplayDate(value, !compact) : placeholder}
        </span>
      </button>
      {open && typeof document !== "undefined" && createPortal(
        <>
          {isSheet && (
            <div aria-hidden="true" className="fixed inset-0 z-[69] bg-black/30" />
          )}
          {calendar}
        </>,
        document.body,
      )}
    </>
  );
};
