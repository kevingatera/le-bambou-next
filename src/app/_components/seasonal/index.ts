// The seasonal theme of the site, in one place.
//
// The site has four seasonal slots, each filled by a component from the
// active theme's folder: HeroDecor (over the hero photo), HeroGreeting (inside
// the welcome card), LogoDecor (round the nav logo) and FooterGreeting. The
// theme's stylesheet recolours the fixed parts of the page through the
// data-seasonal hooks on the nav logo and the welcome card, and through
// #navigation-bar.
//
// A theme shows only while <html data-season="..."> names it, which
// src/app/_utils/season.ts sets from the date before first paint.
//
// To switch themes, point the two lines below at another folder with the same
// four components and a stylesheet. To take the theme off the site without
// deleting it, export components that render nothing, or set
// NEXT_PUBLIC_SEASON=off. A theme's images live in
// public/images/seasonal/<theme>/, and the Christmas greeting's script face is
// the Great Vibes family in the Google Fonts link in src/app/layout.tsx.
import "./christmas/christmas.css";

export {
  FooterGreeting,
  HeroDecor,
  HeroGreeting,
  LogoDecor,
} from "./christmas";
