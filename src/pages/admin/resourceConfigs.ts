export type AdminFieldType =
  | "text"
  | "textarea"
  | "number"
  | "boolean"
  | "select"
  | "multiselect"
  | "date"
  | "time"
  | "hour"
  | "datetime-local";

export type AdminFieldConfig = {
  name: string;
  label: string;
  type: AdminFieldType;
  required?: boolean;
  options?: { value: string; label: string }[];
  section?: string;
  hint?: string;
  min?: number;
  max?: number;
  step?: number;
  valueType?: "string" | "number";
  hidden?: boolean;
};

export type AdminResourceConfig = {
  key: string;
  path: string;
  title: string;
  description: string;
  createTitle: string;
  editTitle: string;
  listPath: string;
  newPath: string;
  editPath: (id: number | string) => string;
  nameField: string;
  fields: AdminFieldConfig[];
  listColumns: string[];
};

const statusOptions = [
  { value: "DRAFT", label: "Черновик" },
  { value: "PUBLISHED", label: "Опубликовано" },
  { value: "ARCHIVED", label: "Архив" },
];

const publicationFields: AdminFieldConfig[] = [
  {
    name: "slug",
    label: "Slug",
    type: "text",
    section: "Публикация",
  },
  {
    name: "status",
    label: "Статус",
    type: "select",
    options: statusOptions,
    section: "Публикация",
  },
  {
    name: "isActive",
    label: "Активно",
    type: "boolean",
    section: "Публикация",
  },
];

const baseCatalogFields: AdminFieldConfig[] = [
  { name: "name", label: "Название", type: "text", required: true, section: "Основное" },
  { name: "description", label: "Описание", type: "textarea", section: "Основное" },
  { name: "address", label: "Адрес", type: "text", section: "Локация" },
  { name: "latitude", label: "Широта", type: "number", section: "Локация" },
  { name: "longitude", label: "Долгота", type: "number", section: "Локация" },
  { name: "distanceToAirportKm", label: "Расстояние до аэропорта, км", type: "number", section: "Что рядом", min: 0, step: 1 },
  { name: "airportTravelTimeMinutes", label: "Время в пути от аэропорта, мин", type: "number", section: "Что рядом", min: 0, step: 1, hint: "Например, 180 = около 3 часов" },
  { name: "nearestRestaurantDistanceMeters", label: "Ближайший ресторан, м", type: "number", section: "Что рядом", min: 0, step: 10 },
  { name: "nearestGroceryDistanceMeters", label: "Ближайший продуктовый магазин, м", type: "number", section: "Что рядом", min: 0, step: 10 },
  { name: "phone", label: "Телефон", type: "text", section: "Контакты" },
  { name: "whatsapp", label: "WhatsApp", type: "text", section: "Контакты" },
  { name: "telegram", label: "Telegram", type: "text", section: "Контакты" },
  { name: "website", label: "Сайт", type: "text", section: "Контакты" },
];

const accommodationBaseFields: AdminFieldConfig[] = [
  { name: "name", label: "Название", type: "text", required: true, section: "Основное" },
  { name: "description", label: "Описание", type: "textarea", section: "Основное" },
  { name: "address", label: "Адрес", type: "text", section: "Локация", hidden: true },
  { name: "latitude", label: "Широта", type: "number", section: "Локация", hidden: true },
  { name: "longitude", label: "Долгота", type: "number", section: "Локация", hidden: true },
  { name: "country", label: "Страна", type: "text", section: "Локация", hidden: true },
  { name: "region", label: "Регион", type: "text", section: "Локация", hidden: true },
  { name: "district", label: "Район", type: "text", section: "Локация", hidden: true },
  { name: "locality", label: "Населённый пункт", type: "text", section: "Локация", hidden: true },
  { name: "area", label: "Местность", type: "text", section: "Локация", hidden: true },
  { name: "street", label: "Улица", type: "text", section: "Локация", hidden: true },
  { name: "houseNumber", label: "Дом / строение", type: "text", section: "Локация", hidden: true },
  { name: "postalCode", label: "Почтовый индекс", type: "text", section: "Локация", hidden: true },
  { name: "landmark", label: "Ориентир", type: "text", section: "Локация", hidden: true },
  {
    name: "distanceToLiftMeters",
    label: "Расстояние до подъёмника",
    type: "select",
    valueType: "number",
    section: "Локация",
    options: [
      { value: "", label: "Не указано" },
      { value: "100", label: "до 100 м" },
      { value: "500", label: "до 500 м" },
      { value: "1000", label: "до 1 000 м" },
      { value: "5000", label: "до 5 000 м" },
      { value: "10000", label: "до 10 000 м" },
      { value: "10001", label: "более 10 000 м" },
    ],
  },
  { name: "phone", label: "Телефон", type: "text", section: "Контакты" },
  { name: "whatsapp", label: "WhatsApp", type: "text", section: "Контакты" },
  { name: "telegram", label: "Telegram", type: "text", section: "Контакты" },
  { name: "maxMessenger", label: "MAX", type: "text", section: "Контакты", hint: "Ссылка или контакт в мессенджере MAX" },
  { name: "website", label: "Сайт", type: "text", section: "Контакты" },
];


function resource(
  key: string,
  path: string,
  title: string,
  description: string,
  fields: AdminFieldConfig[],
  listColumns: string[],
  nameField = "name"
): AdminResourceConfig {
  return {
    key,
    path,
    title,
    description,
    createTitle: `Добавить: ${title}`,
    editTitle: `Редактировать: ${title}`,
    listPath: `/admin/${path}`,
    newPath: `/admin/${path}/new`,
    editPath: (id) => `/admin/${path}/${id}`,
    nameField,
    fields: ["accommodations", "instructors", "rental-points", "food-places", "activities", "ski-slopes", "places", "transport-services", "events", "info-articles"].includes(path)
      ? [{ name: "resortCode", label: "Курорт", type: "select", required: true, section: "Основное" }, ...fields]
      : fields,
    listColumns: ["accommodations", "instructors", "rental-points", "food-places", "activities", "ski-slopes", "places", "transport-services", "events", "info-articles"].includes(path)
      ? [...listColumns, "resortCode"] : listColumns,
  };
}

export const adminResources: AdminResourceConfig[] = [
  resource(
    "accommodations",
    "accommodations",
    "Жильё",
    "Отели, домики, комнаты, апартаменты и гостевые дома.",
    [
      {
        name: "type",
        label: "Тип жилья",
        type: "select",
        required: true,
        section: "Основное",
        options: [
          { value: "HOUSE", label: "Домик" },
          { value: "HOTEL", label: "Отель" },
          { value: "GUEST_HOUSE", label: "Гостевой дом" },
          { value: "ROOM", label: "Комната" },
          { value: "APARTMENT", label: "Апартаменты" },
        ],
      },
      ...accommodationBaseFields,
      {
        name: "bookingMode",
        label: "Режим бронирования",
        type: "select",
        section: "Бронирование",
        hint: "CONTACT_ONLY — пользователь бронирует напрямую у объекта. ONLINE — бронь и оплата проходят через Tripzon.",
        options: [
          { value: "CONTACT_ONLY", label: "Только контакты — бронирование напрямую" },
          { value: "ONLINE", label: "Онлайн — бронирование и оплата через Tripzon" },
        ],
      },
      { name: "pricePerNight", label: "Цена за ночь", type: "number", section: "Стоимость", min: 0, step: 100 },
      {
        name: "currency",
        label: "Валюта",
        type: "select",
        section: "Стоимость",
        options: [
          { value: "RUB", label: "RUB" },
        ],
      },
      {
        name: "capacity", label: "Гостей", type: "select", valueType: "number", section: "Параметры жилья",
        options: [{ value: "", label: "Не указано" }, ...Array.from({ length: 10 }, (_, i) => ({ value: String(i + 1), label: String(i + 1) }))],
      },
      {
        name: "roomsCount", label: "Комнат", type: "select", valueType: "number", section: "Параметры жилья",
        options: [{ value: "", label: "Не указано" }, ...Array.from({ length: 10 }, (_, i) => ({ value: String(i + 1), label: String(i + 1) }))],
      },
      {
        name: "bedroomsCount", label: "Спален", type: "select", valueType: "number", section: "Параметры жилья",
        options: [{ value: "", label: "Не указано" }, ...Array.from({ length: 10 }, (_, i) => ({ value: String(i + 1), label: String(i + 1) }))],
      },
      {
        name: "bathroomsCount", label: "Ванных комнат", type: "select", valueType: "number", section: "Параметры жилья",
        options: [{ value: "", label: "Не указано" }, ...Array.from({ length: 10 }, (_, i) => ({ value: String(i + 1), label: String(i + 1) }))],
      },
      { name: "checkInTime", label: "Время заезда", type: "hour", section: "Заезд и выезд", hint: "Выберите час — минуты автоматически 00" },
      { name: "checkOutTime", label: "Время выезда", type: "hour", section: "Заезд и выезд", hint: "Выберите час — минуты автоматически 00" },
      {
        name: "amenities",
        label: "Удобства и услуги",
        type: "multiselect",
        section: "Удобства",
        hint: "Отметьте все удобства, которые есть у объекта",
        options: [
          { value: "WIFI", label: "Wi-Fi" },
          { value: "PARKING", label: "Парковка" },
          { value: "KITCHEN", label: "Кухня" },
          { value: "BREAKFAST", label: "Завтрак" },
          { value: "SAUNA", label: "Сауна" },
          { value: "BATHHOUSE", label: "Баня" },
          { value: "POOL", label: "Бассейн" },
          { value: "PETS_ALLOWED", label: "Можно с питомцами" },
          { value: "MOUNTAIN_VIEW", label: "Вид на горы" },
          { value: "BBQ", label: "Мангал / зона барбекю" },
          { value: "SKI_STORAGE", label: "Хранение лыж и сноубордов" },
          { value: "WASHING_MACHINE", label: "Стиральная машина / прачечная" },
          { value: "AIR_CONDITIONING", label: "Кондиционер" },
          { value: "BALCONY", label: "Балкон / терраса" },
          { value: "FIREPLACE", label: "Камин" },
          { value: "TRANSFER", label: "Трансфер" },
          { value: "SKI_DRYER", label: "Сушилка для снаряжения / ботинок" },
          { value: "CHILD_FRIENDLY", label: "Подходит для детей" },
          { value: "SELF_CHECK_IN", label: "Самостоятельное заселение" },
        ],
      },
      { name: "rating", label: "Редакционный рейтинг", type: "number", section: "Публикация", min: 1, max: 10, step: 0.1, hint: "Оценка от Tripzon: от 1 до 10" },
      ...publicationFields.filter((field) => field.name !== "slug"),
    ],
    ["id", "name", "type", "pricePerNight", "status", "isActive"]
  ),

  resource(
    "instructors",
    "instructors",
    "Инструкторы",
    "Инструкторы по лыжам, сноуборду и конькам.",
    [
      {
        name: "type",
        label: "Тип инструктора",
        type: "select",
        required: true,
        section: "Основное",
        options: [
          { value: "SKI", label: "Лыжи" },
          { value: "SNOWBOARD", label: "Сноуборд" },
          { value: "SKATES", label: "Коньки" },
        ],
      },
      { name: "firstName", label: "Имя", type: "text", required: true, section: "Основное" },
      { name: "lastName", label: "Фамилия", type: "text", section: "Основное" },
      { name: "description", label: "Описание", type: "textarea", section: "Основное" },
      { name: "experienceYears", label: "Опыт, лет", type: "number", section: "Параметры" },
      { name: "languages", label: "Языки", type: "text", section: "Параметры" },
      { name: "phone", label: "Телефон", type: "text", section: "Контакты" },
      { name: "whatsapp", label: "WhatsApp", type: "text", section: "Контакты" },
      { name: "telegram", label: "Telegram", type: "text", section: "Контакты" },
      { name: "pricePerHour", label: "Цена за час", type: "number", section: "Стоимость" },
      { name: "currency", label: "Валюта", type: "text", section: "Стоимость" },
      { name: "hasOwnEquipment", label: "Есть своё оборудование", type: "boolean", section: "Параметры" },
      { name: "worksWithChildren", label: "Работает с детьми", type: "boolean", section: "Параметры" },
      { name: "worksWithBeginners", label: "Для новичков", type: "boolean", section: "Параметры" },
      { name: "worksWithAdvanced", label: "Для продвинутых", type: "boolean", section: "Параметры" },
      { name: "rating", label: "Рейтинг", type: "number", section: "Публикация" },
      ...publicationFields,
    ],
    ["id", "firstName", "lastName", "type", "verificationStatus", "status", "isActive"],
    "firstName"
  ),

  resource(
    "rental-points",
    "rental-points",
    "Пункты проката",
    "Адреса, контакты и режим работы точек проката.",
    [
      ...baseCatalogFields,
      { name: "workingHours", label: "Режим работы", type: "text", section: "Основное" },
      ...publicationFields,
    ],
    ["id", "name", "address", "workingHours", "status", "isActive"]
  ),

  resource(
    "rental-items",
    "rental-items",
    "Оборудование проката",
    "Лыжи, сноуборды, велосипеды, шлемы и другое оборудование.",
    [
      { name: "rentalPointId", label: "ID пункта проката", type: "number", required: true, section: "Связь" },
      {
        name: "category",
        label: "Категория",
        type: "select",
        required: true,
        section: "Основное",
        options: [
          { value: "SKI", label: "Лыжи" },
          { value: "SNOWBOARD", label: "Сноуборд" },
          { value: "BIKE", label: "Велосипед" },
          { value: "HELMET", label: "Шлем" },
          { value: "BOOTS", label: "Ботинки" },
          { value: "POLES", label: "Палки" },
          { value: "GOGGLES", label: "Маска" },
          { value: "PROTECTION", label: "Защита" },
        ],
      },
      { name: "name", label: "Название", type: "text", required: true, section: "Основное" },
      { name: "description", label: "Описание", type: "textarea", section: "Основное" },
      { name: "pricePerHour", label: "Цена за час", type: "number", section: "Стоимость" },
      { name: "pricePerDay", label: "Цена за день", type: "number", section: "Стоимость" },
      { name: "depositAmount", label: "Залог", type: "number", section: "Стоимость" },
      { name: "availableQuantity", label: "Доступно, шт.", type: "number", section: "Наличие" },
      { name: "sizeInfo", label: "Размеры", type: "text", section: "Наличие" },
      { name: "isActive", label: "Активно", type: "boolean", section: "Публикация" },
    ],
    ["id", "name", "category", "rentalPointId", "pricePerDay", "isActive"]
  ),

  resource(
    "food-places",
    "food-places",
    "Кухня",
    "Рестораны, кафе и продуктовые магазины.",
    [
      {
        name: "type",
        label: "Тип",
        type: "select",
        required: true,
        section: "Основное",
        options: [
          { value: "RESTAURANT", label: "Ресторан" },
          { value: "CAFE", label: "Кафе" },
          { value: "GROCERY_STORE", label: "Продуктовый магазин" },
        ],
      },
      ...baseCatalogFields,
      { name: "workingHours", label: "Режим работы", type: "text", section: "Основное" },
      { name: "averageBill", label: "Средний чек", type: "number", section: "Стоимость" },
      { name: "cuisineType", label: "Тип кухни", type: "text", section: "Основное" },
      { name: "hasDelivery", label: "Доставка", type: "boolean", section: "Параметры" },
      { name: "hasTakeaway", label: "Еда с собой", type: "boolean", section: "Параметры" },
      { name: "hasParking", label: "Парковка", type: "boolean", section: "Параметры" },
      { name: "rating", label: "Рейтинг", type: "number", section: "Публикация" },
      ...publicationFields,
    ],
    ["id", "name", "type", "averageBill", "status", "isActive"]
  ),

  resource(
    "activities",
    "activities",
    "Активности",
    "Походы, экскурсии, джиппинг, квадроциклы и конные прогулки.",
    [
      {
        name: "type",
        label: "Тип активности",
        type: "select",
        required: true,
        section: "Основное",
        options: [
          { value: "HIKING", label: "Поход" },
          { value: "EXPEDITION", label: "Экспедиция" },
          { value: "JEEP_TOUR", label: "Джип-тур" },
          { value: "ATV_RIDE", label: "Квадроциклы" },
          { value: "HORSE_RIDING", label: "Конные прогулки" },
          { value: "SLED_RIDE", label: "Санки/упряжки" },
          { value: "GUIDED_TOUR", label: "Экскурсия с гидом" },
        ],
      },
      ...baseCatalogFields,
      { name: "startLocation", label: "Старт", type: "text", section: "Маршрут" },
      { name: "finishLocation", label: "Финиш", type: "text", section: "Маршрут" },
      { name: "meetingPoint", label: "Место встречи", type: "text", section: "Маршрут" },
      { name: "durationMinutes", label: "Длительность, минут", type: "number", section: "Параметры" },
      { name: "price", label: "Цена", type: "number", section: "Стоимость" },
      { name: "currency", label: "Валюта", type: "text", section: "Стоимость" },
      {
        name: "difficultyLevel",
        label: "Сложность",
        type: "select",
        section: "Параметры",
        options: [
          { value: "EASY", label: "Легко" },
          { value: "MEDIUM", label: "Средне" },
          { value: "HARD", label: "Сложно" },
        ],
      },
      { name: "minAge", label: "Минимальный возраст", type: "number", section: "Параметры" },
      { name: "maxGroupSize", label: "Размер группы", type: "number", section: "Параметры" },
      { name: "seasonInfo", label: "Сезон", type: "text", section: "Параметры" },
      { name: "equipmentNeeded", label: "Что взять", type: "textarea", section: "Описание" },
      { name: "includedInfo", label: "Что включено", type: "textarea", section: "Описание" },
      { name: "safetyInfo", label: "Безопасность", type: "textarea", section: "Описание" },
      { name: "guideRequired", label: "Нужен гид", type: "boolean", section: "Параметры" },
      { name: "isPrivate", label: "Индивидуально", type: "boolean", section: "Параметры" },
      ...publicationFields,
    ],
    ["id", "name", "type", "price", "difficultyLevel", "status", "isActive"]
  ),

  resource(
    "ski-slopes",
    "ski-slopes",
    "Трассы",
    "Информация о склонах и трассах для катания.",
    [
      { name: "name", label: "Название", type: "text", required: true, section: "Основное" },
      {
        name: "slopeType",
        label: "Тип трассы",
        type: "select",
        required: true,
        section: "Основное",
        options: [
          { value: "GREEN", label: "Зелёная" },
          { value: "BLUE", label: "Синяя" },
          { value: "RED", label: "Красная" },
          { value: "BLACK", label: "Чёрная" },
        ],
      },
      { name: "lengthMeters", label: "Длина, м", type: "number", section: "Параметры" },
      { name: "heightDifference", label: "Перепад высот", type: "number", section: "Параметры" },
      { name: "difficultyDescription", label: "Описание сложности", type: "textarea", section: "Описание" },
      {
        name: "openStatus",
        label: "Статус работы",
        type: "select",
        section: "Работа трассы",
        options: [
          { value: "OPEN", label: "Открыта" },
          { value: "CLOSED", label: "Закрыта" },
          { value: "TECHNICAL_BREAK", label: "Тех. перерыв" },
        ],
      },
      { name: "openingTime", label: "Открытие", type: "time", section: "Работа трассы" },
      { name: "closingTime", label: "Закрытие", type: "time", section: "Работа трассы" },
      { name: "description", label: "Описание", type: "textarea", section: "Описание" },
      { name: "liftInfo", label: "Подъёмники", type: "text", section: "Описание" },
      ...publicationFields,
    ],
    ["id", "name", "slopeType", "openStatus", "status", "isActive"]
  ),

  resource(
    "places",
    "places",
    "Места",
    "Достопримечательности, смотровые площадки, озёра и водопады.",
    [
      {
        name: "type",
        label: "Тип места",
        type: "select",
        required: true,
        section: "Основное",
        options: [
          { value: "VIEWPOINT", label: "Смотровая площадка" },
          { value: "LANDMARK", label: "Достопримечательность" },
          { value: "ZOO", label: "Зоопарк" },
          { value: "LAKE", label: "Озеро" },
          { value: "WATERFALL", label: "Водопад" },
          { value: "MUSEUM", label: "Музей" },
          { value: "NATURE_PLACE", label: "Природное место" },
        ],
      },
      ...baseCatalogFields,
      { name: "howToGet", label: "Как добраться", type: "textarea", section: "Посещение" },
      { name: "travelTimeMinutes", label: "Время в пути, минут", type: "number", section: "Посещение" },
      { name: "entryPrice", label: "Цена входа", type: "number", section: "Посещение" },
      { name: "workingHours", label: "Режим работы", type: "text", section: "Посещение" },
      { name: "seasonInfo", label: "Сезон", type: "text", section: "Посещение" },
      { name: "withChildrenAllowed", label: "Можно с детьми", type: "boolean", section: "Посещение" },
      { name: "parkingInfo", label: "Парковка", type: "textarea", section: "Посещение" },
      ...publicationFields,
    ],
    ["id", "name", "type", "entryPrice", "status", "isActive"]
  ),

  resource(
    "transport-services",
    "transport-services",
    "Транспорт",
    "Трансфер, такси, аренда авто и шаттлы.",
    [
      {
        name: "type",
        label: "Тип транспорта",
        type: "select",
        required: true,
        section: "Основное",
        options: [
          { value: "TRANSFER", label: "Трансфер" },
          { value: "TAXI", label: "Такси" },
          { value: "CAR_RENTAL", label: "Аренда авто" },
          { value: "SHUTTLE", label: "Шаттл" },
        ],
      },
      ...baseCatalogFields,
      { name: "workingHours", label: "Режим работы", type: "text", section: "Основное" },
      { name: "priceInfo", label: "Информация о ценах", type: "textarea", section: "Стоимость" },
      { name: "basePrice", label: "Базовая цена", type: "number", section: "Стоимость" },
      { name: "maxPassengers", label: "Максимум пассажиров", type: "number", section: "Параметры" },
      { name: "available24x7", label: "Доступно 24/7", type: "boolean", section: "Параметры" },
      ...publicationFields,
    ],
    ["id", "name", "type", "basePrice", "status", "isActive"]
  ),

  resource(
    "events",
    "events",
    "События",
    "Фестивали, концерты, соревнования и праздники.",
    [
      {
        name: "type",
        label: "Тип события",
        type: "select",
        required: true,
        section: "Основное",
        options: [
          { value: "FESTIVAL", label: "Фестиваль" },
          { value: "CONCERT", label: "Концерт" },
          { value: "SPORT_EVENT", label: "Спортивное событие" },
          { value: "HOLIDAY_EVENT", label: "Праздник" },
          { value: "EXHIBITION", label: "Выставка" },
          { value: "OTHER", label: "Другое" },
        ],
      },
      ...baseCatalogFields,
      { name: "startDateTime", label: "Начало", type: "datetime-local", required: true, section: "Дата" },
      { name: "endDateTime", label: "Окончание", type: "datetime-local", section: "Дата" },
      { name: "price", label: "Цена", type: "number", section: "Стоимость" },
      { name: "freeEntry", label: "Бесплатно", type: "boolean", section: "Стоимость" },
      { name: "organizer", label: "Организатор", type: "text", section: "Основное" },
      ...publicationFields,
    ],
    ["id", "name", "type", "startDateTime", "status", "isActive"]
  ),

  resource(
    "info-articles",
    "info-articles",
    "Статьи",
    "Полезная информация, правила, безопасность и советы туристам.",
    [
      { name: "title", label: "Заголовок", type: "text", required: true, section: "Основное" },
      {
        name: "category",
        label: "Категория",
        type: "select",
        required: true,
        section: "Основное",
        options: [
          { value: "WEATHER", label: "Погода" },
          { value: "SAFETY", label: "Безопасность" },
          { value: "RESORT_RULES", label: "Правила курорта" },
          { value: "EQUIPMENT_TIPS", label: "Советы по экипировке" },
          { value: "TRAVEL_GUIDE", label: "Гид туриста" },
          { value: "EMERGENCY_CONTACTS", label: "Экстренные контакты" },
          { value: "GENERAL_INFO", label: "Общая информация" },
        ],
      },
      { name: "shortDescription", label: "Краткое описание", type: "textarea", section: "Основное" },
      { name: "content", label: "Текст статьи", type: "textarea", required: true, section: "Контент" },
      ...publicationFields,
    ],
    ["id", "title", "category", "status", "isActive"],
    "title"
  ),

  resource(
    "entity-images",
    "entity-images",
    "Фотографии",
    "Фотографии для карточек каталога.",
    [
      {
        name: "entityType",
        label: "Тип сущности",
        type: "select",
        required: true,
        section: "Связь",
        options: [
          { value: "ACCOMMODATION", label: "Жильё" },
          { value: "INSTRUCTOR", label: "Инструктор" },
          { value: "RENTAL_POINT", label: "Пункт проката" },
          { value: "FOOD_PLACE", label: "Кухня" },
          { value: "ACTIVITY", label: "Активность" },
          { value: "SKI_SLOPE", label: "Трасса" },
          { value: "PLACE", label: "Место" },
          { value: "TRANSPORT_SERVICE", label: "Транспорт" },
          { value: "EVENT", label: "Событие" },
          { value: "INFO_ARTICLE", label: "Статья" },
        ],
      },
      { name: "entityId", label: "ID сущности", type: "number", required: true, section: "Связь" },
      { name: "imageUrl", label: "URL изображения", type: "text", required: true, section: "Фото" },
      { name: "altText", label: "Alt текст", type: "text", section: "Фото" },
      { name: "sortOrder", label: "Порядок", type: "number", section: "Фото" },
      { name: "mainImage", label: "Главное фото", type: "boolean", section: "Фото" },
      { name: "isActive", label: "Активно", type: "boolean", section: "Публикация" },
    ],
    ["id", "entityType", "entityId", "imageUrl", "mainImage", "isActive"],
    "imageUrl"
  ),

  resource(
    "reviews",
    "reviews",
    "Отзывы",
    "Отзывы к объектам каталога.",
    [
      {
        name: "entityType",
        label: "Тип сущности",
        type: "select",
        required: true,
        section: "Связь",
        options: [
          { value: "ACCOMMODATION", label: "Жильё" },
          { value: "INSTRUCTOR", label: "Инструктор" },
          { value: "RENTAL_POINT", label: "Пункт проката" },
          { value: "FOOD_PLACE", label: "Кухня" },
          { value: "ACTIVITY", label: "Активность" },
          { value: "PLACE", label: "Место" },
          { value: "TRANSPORT_SERVICE", label: "Транспорт" },
        ],
      },
      { name: "entityId", label: "ID сущности", type: "number", required: true, section: "Связь" },
      { name: "authorName", label: "Автор", type: "text", required: true, section: "Отзыв" },
      { name: "rating", label: "Оценка", type: "number", required: true, section: "Отзыв" },
      { name: "comment", label: "Комментарий", type: "textarea", section: "Отзыв" },
      { name: "isActive", label: "Активно", type: "boolean", section: "Публикация" },
    ],
    ["id", "entityType", "entityId", "authorName", "rating", "isActive"],
    "authorName"
  ),

  resource(
    "instructor-schedules",
    "instructor-schedules",
    "Расписание инструкторов",
    "Слоты доступности инструкторов.",
    [
      { name: "instructorId", label: "ID инструктора", type: "number", required: true, section: "Связь" },
      { name: "availableDate", label: "Дата", type: "date", required: true, section: "Время" },
      { name: "startTime", label: "Начало", type: "time", required: true, section: "Время" },
      { name: "endTime", label: "Окончание", type: "time", required: true, section: "Время" },
      { name: "available", label: "Доступно", type: "boolean", section: "Статус" },
      { name: "isActive", label: "Активно", type: "boolean", section: "Статус" },
    ],
    ["id", "instructorId", "availableDate", "startTime", "endTime", "available", "isActive"],
    "availableDate"
  ),

  resource(
    "activity-schedules",
    "activity-schedules",
    "Расписание активностей",
    "Даты и слоты походов, туров и экскурсий.",
    [
      { name: "activityId", label: "ID активности", type: "number", required: true, section: "Связь" },
      { name: "startDateTime", label: "Начало", type: "datetime-local", required: true, section: "Время" },
      { name: "endDateTime", label: "Окончание", type: "datetime-local", required: true, section: "Время" },
      { name: "availableSpots", label: "Свободных мест", type: "number", section: "Статус" },
      { name: "isActive", label: "Активно", type: "boolean", section: "Статус" },
    ],
    ["id", "activityId", "startDateTime", "endDateTime", "availableSpots", "isActive"],
    "startDateTime"
  ),
];

export function getAdminResource(key: string | undefined) {
  return adminResources.find((resourceItem) => resourceItem.path === key);
}
