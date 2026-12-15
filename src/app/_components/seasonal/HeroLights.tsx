// A strand of warm lights strung through the bamboo at the top of the hero,
// shown only in the Christmas window. It hangs clear of the welcome card and
// takes no clicks.

// The strand is pinned at these points (x in % of the hero width) and sags
// between them by `sag` (% of the strand's height).
const swags = [
  { from: 0, to: 31, sag: 62 },
  { from: 31, to: 68, sag: 100 },
  { from: 68, to: 100, sag: 48 },
];

const cord = swags
  .map(
    (swag) =>
      // A quadratic curve's lowest point is half way to its control point.
      `M${swag.from} 0Q${(swag.from + swag.to) / 2} ${swag.sag * 2} ${swag.to} 0`,
  )
  .join("");

const bulbs = swags.flatMap((swag) => {
  const count = Math.round((swag.to - swag.from) / 4.4);
  return Array.from({ length: count - 1 }, (unused, index) => {
    const along = (index + 1) / count;
    return {
      left: swag.from + (swag.to - swag.from) * along,
      top: swag.sag * 4 * along * (1 - along),
    };
  });
});

export const HeroLights = () => (
  <div
    aria-hidden="true"
    className="pointer-events-none absolute inset-x-0 top-0 z-10 hidden h-[44px] christmas:block sm:h-[130px]"
  >
    <svg
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      // Shallower and fainter on phones, where a deep swag looks staged.
      className="absolute inset-0 h-full w-full overflow-visible opacity-50 sm:opacity-100"
    >
      <path
        d={cord}
        fill="none"
        stroke="#1f2a24"
        strokeOpacity="0.7"
        strokeWidth="1"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
    {bulbs.map((bulb, index) => (
      <span
        key={index}
        // Every other bulb is dropped on phones so the strand stays sparse.
        className={`absolute -ml-[3px] h-[6px] w-[6px] rounded-full bg-[#ffecc2] shadow-[0_0_8px_rgba(244,199,123,0.55)] sm:shadow-[0_0_8px_3px_rgba(244,199,123,0.8),0_0_28px_10px_rgba(244,199,123,0.3)] motion-safe:animate-strand-light sm:-ml-1 sm:h-2 sm:w-2 ${
          index % 2 ? "hidden sm:block" : ""
        }`}
        style={{
          left: `${bulb.left}%`,
          top: `${bulb.top}%`,
          // The strand comes on from left to right.
          animationDelay: `${400 + index * 70}ms`,
        }}
      />
    ))}
  </div>
);
