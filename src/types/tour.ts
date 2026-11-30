export type Season = "winter" | "summer" | "all";
export type Difficulty = "easy" | "medium" | "hard";
export type TourType = "group" | "private" | "family";
export type PriceUnit = "per_person" | "per_group";

export type TourItineraryDay = {
  dayIndex: number; // 1..N
  title: string; // "Видовые точки"
  bullets: string[]; // пункты программы
};

export type Tour = {
  id: string; // из БД
  slug: string; // для URL, если нужно
  title: string;
  subtitle?: string;

  season: Season;
  days: number; // 1..7
  difficulty: Difficulty;
  type: TourType;

  startDays?: string[]; // например ["Пт","Сб"] или ["Любой день"]
  durationLabel?: string; // "3 дня / 2 ночи"

  priceFrom: number;
  priceUnit: PriceUnit;
  currency: "RUB" | "USD" | "EUR";

  groupSize?: string; // "до 8 чел"
  meetingPoint?: string;

  highlights?: string[];
  includes?: string[];
  notIncluded?: string[];

  itinerary?: TourItineraryDay[];

  badges?: string[];
  popular?: boolean;

  coverImage?: string; // URL с бека (или путь к CDN)
  updatedAt?: string;
  createdAt?: string;
};
