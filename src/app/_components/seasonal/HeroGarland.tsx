// An evergreen garland with red coffee cherries and gold bulbs along the top
// of the hero, shown only in the Christmas window. It hangs clear of the
// welcome card and takes no clicks. The art comes from
// scripts/generate-christmas-art.mjs.

// The three images share one tile, so they must share one size and position.
const tile =
  "absolute inset-0 bg-[length:322px_106px] bg-top bg-repeat-x sm:bg-[length:588px_193px]";

export const HeroGarland = () => (
  <div
    aria-hidden="true"
    className="pointer-events-none absolute inset-x-0 top-0 z-10 hidden h-[106px] christmas:block sm:h-[193px]"
  >
    <div className={`${tile} bg-[url(/images/seasonal/garland.svg)]`} />
    {/* Two sets of bulb glows that brighten and dim out of step. */}
    <div
      className={`${tile} bg-[url(/images/seasonal/garland-glow-a.svg)] motion-safe:animate-twinkle`}
    />
    <div
      className={`${tile} bg-[url(/images/seasonal/garland-glow-b.svg)] motion-safe:animate-twinkle motion-safe:[animation-delay:-1.3s]`}
    />
  </div>
);
