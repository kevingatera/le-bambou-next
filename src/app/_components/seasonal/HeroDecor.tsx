// Christmas decorations on the hero photo, shown only in the Christmas
// window: a swag of leaves, berries and ornaments in each top corner and a
// strand of fairy lights between them. They take no clicks. The images are
// generated photographs with transparent backgrounds.

export const HeroDecor = () => (
  <div
    aria-hidden="true"
    className="pointer-events-none absolute inset-x-0 top-0 z-10 hidden christmas:block"
  >
    <div className="absolute top-0 right-[20%] left-[20%] aspect-[1900/285] bg-[url(/images/seasonal/lights.webp)] bg-[length:100%_100%] bg-no-repeat brightness-125 motion-safe:animate-twinkle" />
    <div className="absolute top-0 left-0 aspect-[750/768] w-[42vw] max-w-[430px] bg-[url(/images/seasonal/corner-left.webp)] bg-contain bg-left-top bg-no-repeat" />
    <div className="absolute top-0 right-0 aspect-[750/749] w-[42vw] max-w-[430px] bg-[url(/images/seasonal/corner-right.webp)] bg-contain bg-right-top bg-no-repeat" />
  </div>
);
