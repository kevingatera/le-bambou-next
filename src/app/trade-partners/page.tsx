import { type Metadata } from "next";
import { TradePartnersSection } from "../_components/sections/TradePartnersSection";
import { sharedMetadata } from "../metadata";

const title = "Trade Partners | Le Bambou Gorilla Lodge";
const description =
  "2027 information for tour operators, travel agencies and DMCs: seasons, rates, bookings, group benefits and transport at Le Bambou Gorilla Lodge.";

export const metadata: Metadata = {
  ...sharedMetadata,
  title,
  description,
  alternates: {
    canonical: "https://lebambougorillalodge.com/trade-partners",
  },
  openGraph: {
    ...sharedMetadata.openGraph,
    url: "https://lebambougorillalodge.com/trade-partners",
    title,
    description,
  },
};

export default function TradePartners() {
  return (
    <main>
      <TradePartnersSection />
    </main>
  );
}
