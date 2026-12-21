export const roomTypes = ["Double", "Single", "Triple", "Twin", "Family"] as const;
export type RoomType = typeof roomTypes[number];

export interface RoomSelection {
  type: RoomType;
  count: number;
  boardType: BoardType;
}

/** Most adults, or children of one age group, one booking can hold. */
export const MAX_GUESTS_PER_FIELD = 20;

export interface AdditionalService {
  id: string;
  name: string;
  price: number;
  allowQuantity?: boolean;
}

export const additionalServices: AdditionalService[] = [
  { id: "transportFullDay", name: "Full-Day Transport (English-speaking driver guide, fuel & parking included)", price: 250, allowQuantity: true },
  { id: "boatTour", name: "Twin Lakes Boat Tour", price: 30, allowQuantity: true },
  { id: "bisokeHiking", name: "Bisoke Hiking Permit", price: 75, allowQuantity: true },
  { id: "goldenMonkey", name: "Golden Monkey Permit", price: 100, allowQuantity: true },
  { id: "gorillaPermit", name: "Gorilla Permit", price: 1500, allowQuantity: true },
];

export interface RoomPricing {
  fullBoard: number;
  halfBoard: number;
  bedAndBreakfast: number;
}

export const roomPrices: Record<RoomType, RoomPricing> = {
  Single: {
    fullBoard: 250,
    halfBoard: 220,
    bedAndBreakfast: 200,
  },
  Double: {
    fullBoard: 300,
    halfBoard: 280,
    bedAndBreakfast: 250,
  },
  Twin: {
    fullBoard: 300,
    halfBoard: 280,
    bedAndBreakfast: 250,
  },
  Triple: {
    fullBoard: 400,
    halfBoard: 380,
    bedAndBreakfast: 350,
  },
  Family: {
    fullBoard: 500,
    halfBoard: 480,
    bedAndBreakfast: 450,
  },
};

export const roomCapacities: Record<RoomType, number> = {
  Single: 1,
  Double: 2,
  Twin: 2,
  Triple: 3,
  Family: 4,
};

export type BoardType = "fullBoard" | "halfBoard" | "bedAndBreakfast";
