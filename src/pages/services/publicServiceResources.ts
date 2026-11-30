import apartments from "../../images/services/apartments.jpeg";
import instructor from "../../images/services/instructor.jpg";
import rent from "../../images/services/rent.jpg";
import tour from "../../images/services/tour.jpg";
import ski from "../../images/services/ski.jpg";
import guide from "../../images/services/guide.jpg";
import jeeping from "../../images/services/jeeping.jpg";
import bike from "../../images/services/bike.jpg";
import excursion from "../../images/services/excursion.jpg";
import orient from "../../images/services/orient.jpg";

export type ServiceSeason = "all" | "winter" | "summer";
export type ServiceCategory = "stay" | "activity" | "food" | "transport" | "info";

export type PublicServiceResource = {
  route: string;
  path: string;
  title: string;
  description: string;
  imageAlt: string;
  image: string;
  season: ServiceSeason;
  category: ServiceCategory;
  eyebrow: string;
  highlights: string[];
};

export const publicServiceResources: PublicServiceResource[] = [
  {
    route: "accommodation",
    path: "accommodations",
    title: "Жильё",
    description: "Отели, гостевые дома, апартаменты и другие варианты размещения в Архызе.",
    imageAlt: "Жильё в Архызе",
    image: apartments,
    season: "all",
    category: "stay",
    eyebrow: "Размещение",
    highlights: ["Отели и апартаменты", "Цены и контакты"],
  },
  {
    route: "instructors",
    path: "instructors",
    title: "Инструкторы",
    description: "Специалисты по горным лыжам и сноуборду для начинающих и опытных гостей.",
    imageAlt: "Инструкторы",
    image: instructor,
    season: "winter",
    category: "activity",
    eyebrow: "Обучение",
    highlights: ["Лыжи и сноуборд", "Индивидуальные занятия"],
  },
  {
    route: "rental-points",
    path: "rental-points",
    title: "Прокат оборудования",
    description: "Пункты проката лыж, сноубордов, велосипедов, экипировки и аксессуаров.",
    imageAlt: "Прокат оборудования",
    image: rent,
    season: "all",
    category: "activity",
    eyebrow: "Снаряжение",
    highlights: ["Зимний и летний прокат", "Адреса и график"],
  },
  {
    route: "food-places",
    path: "food-places",
    title: "Кафе и рестораны",
    description: "Рестораны, кафе и другие места, где можно поесть после активного дня.",
    imageAlt: "Кухня Архыза",
    image: tour,
    season: "all",
    category: "food",
    eyebrow: "Еда",
    highlights: ["Кафе и рестораны", "Средний чек и контакты"],
  },
  {
    route: "activities",
    path: "activities",
    title: "Активности и экскурсии",
    description: "Походы, экскурсии, джипинг, квадроциклы и прогулки с проводниками.",
    imageAlt: "Активности Архыза",
    image: jeeping,
    season: "all",
    category: "activity",
    eyebrow: "Впечатления",
    highlights: ["Маршруты и экскурсии", "Для групп и индивидуально"],
  },
  {
    route: "ski-slopes",
    path: "ski-slopes",
    title: "Трассы и склоны",
    description: "Основная информация о трассах, сложности, длине и режиме работы склонов.",
    imageAlt: "Трассы Архыза",
    image: ski,
    season: "winter",
    category: "activity",
    eyebrow: "Горные лыжи",
    highlights: ["Уровни сложности", "Статус и режим работы"],
  },
  {
    route: "places",
    path: "places",
    title: "Интересные места",
    description: "Озёра, водопады, смотровые площадки и природные достопримечательности района.",
    imageAlt: "Интересные места Архыза",
    image: guide,
    season: "summer",
    category: "info",
    eyebrow: "Куда сходить",
    highlights: ["Природные локации", "Как добраться"],
  },
  {
    route: "transport-services",
    path: "transport-services",
    title: "Транспорт и трансфер",
    description: "Такси, трансферы, шаттлы и другие способы добраться до нужной точки.",
    imageAlt: "Транспорт",
    image: bike,
    season: "all",
    category: "transport",
    eyebrow: "Передвижение",
    highlights: ["Трансферы и такси", "Контакты и цены"],
  },
  {
    route: "events",
    path: "events",
    title: "События",
    description: "Фестивали, соревнования, концерты и сезонные мероприятия в Архызе.",
    imageAlt: "События Архыза",
    image: excursion,
    season: "all",
    category: "info",
    eyebrow: "Афиша",
    highlights: ["Даты и программа", "Стоимость участия"],
  },
  {
    route: "info-articles",
    path: "info-articles",
    title: "Полезная информация",
    description: "Правила курорта, безопасность, советы туристам и важная справочная информация.",
    imageAlt: "Полезная информация",
    image: orient,
    season: "all",
    category: "info",
    eyebrow: "Перед поездкой",
    highlights: ["Безопасность", "Советы и правила"],
  },
];

export function getPublicServiceResource(route: string | undefined) {
  return publicServiceResources.find((item) => item.route === route);
}
