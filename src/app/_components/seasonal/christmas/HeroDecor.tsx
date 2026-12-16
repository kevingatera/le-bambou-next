// A swag of leaves, berries and ornaments in each top corner of the hero
// photo and a strand of fairy lights between them. They take no clicks. The
// images are generated photographs with transparent backgrounds, and as CSS
// backgrounds they load only in season.
export const HeroDecor = () => (
  <div aria-hidden="true" className="christmas-hero-decor">
    <div className="christmas-lights" />
    <div className="christmas-corner christmas-corner-left" />
    <div className="christmas-corner christmas-corner-right" />
  </div>
);
