// An evergreen garland with red coffee cherries and gold bulbs along the top
// of the hero, shown only in the Christmas window. It hangs clear of the
// welcome card and takes no clicks. The art comes from
// scripts/generate-christmas-art.mjs.

// The three images share one tile, so they must share one size and position.
const tile =
  "absolute inset-0 bg-[length:480px_102px] bg-top bg-repeat-x sm:bg-[length:800px_170px]";

export const HeroGarland = () => (
  <div
    aria-hidden="true"
    className="pointer-events-none absolute inset-x-0 top-0 z-10 hidden h-[102px] christmas:block sm:h-[170px]"
  >
    <div className={`${tile} bg-[url(/images/seasonal/garland.webp)]`} />
    {/* Two sets of bulb glows that brighten and dim out of step. */}
    <div
      className={`${tile} bg-[url(/images/seasonal/garland-glow-0.webp)] motion-safe:animate-twinkle`}
    />
    <div
      className={`${tile} bg-[url(/images/seasonal/garland-glow-1.webp)] motion-safe:animate-twinkle motion-safe:[animation-delay:-1.3s]`}
    />
  </div>
);
