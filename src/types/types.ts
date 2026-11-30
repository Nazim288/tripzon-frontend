// types.ts
export type Season = "winter" | "summer" | "all";

export type PurchaseType = "book" | "rent" | "buy";

export type PriceUnit =
  | "per_hour"
  | "per_day"
  | "per_person"
  | "per_group"
  | "fixed";

export type Money = {
  amount: number;
  currency: "RUB" | "USD" | "EUR";
  from?: boolean; // "от"
};

export type ServiceOption = {
  id: string;
  title: string; // "Индивидуально", "Группа", "Комплект PRO"
  purchaseType: PurchaseType; // book/rent/buy
  price: Money;
  unit: PriceUnit;
  duration?: string; // "60 минут", "1 день"
  capacity?: string; // "1–2 человека", "до 6 человек"
  level?: "beginner" | "intermediate" | "advanced" | "all";
  bestFor?: string[]; // ["Новички", "Семья", ...]
  includes?: string[]; // что входит
  requirements?: string[]; // что нужно
  cancellation?: string; // условия отмены
  popular?: boolean;
};

export type AddOn = {
  id: string;
  title: string;
  price: Money;
  unit: PriceUnit;
  note?: string;
};

export type ServiceFAQ = { q: string; a: string };

export type ServiceDetails = {
  slug: string;
  title: string;
  shortDesc: string;
  longDesc: string;
  image: string;
  season: Season;

  tags?: string[]; // "семейно", "экстрим", "детям"
  locationNote?: string; // "старт от ..."

  gallery?: string[]; // опционально
  highlights?: string[]; // 3–6 преимуществ
  included?: string[]; // что включено в базовую услугу
  notIncluded?: string[]; // что не включено
  whatToBring?: string[]; // что взять с собой
  safety?: string[]; // безопасность
  schedule?: string[]; // расписание / окна
  ageLimit?: string; // "6+"
  fitness?: string; // "средняя нагрузка"
  weatherPolicy?: string; // погодные условия
  paymentPolicy?: string; // предоплата, депозит и т.д.

  options: ServiceOption[];
  addOns?: AddOn[];

  faq?: ServiceFAQ[];

  // Для интеграции
  contactCTA?: {
    primaryText: string; // "Забронировать"
    secondaryText?: string; // "Задать вопрос"
  };
};
