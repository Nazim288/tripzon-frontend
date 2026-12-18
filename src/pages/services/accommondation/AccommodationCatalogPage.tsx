import { useResort } from "../../../api/resort";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { publicAccommodationApi } from "../../../api/publicAccommodationApi";
import type { AccommodationSort } from "../../../api/publicAccommodationApi";
import type {
  AccommodationDto,
  AccommodationType,
  AmenityType,
} from "../../../api/accommodationApi";
import "./AccommodationCatalogPage.css";

const PAGE_SIZE = 20;

const TYPE_LABELS: Record<AccommodationType, string> = {
  HOTEL: "Отель",
  GUEST_HOUSE: "Гостевой дом",
  APARTMENT: "Апартаменты",
  HOUSE: "Дом / коттедж",
  ROOM: "Комната",
};

const AMENITY_LABELS: Partial<Record<AmenityType, string>> = {
  WIFI: "Wi-Fi",
  PARKING: "Парковка",
  KITCHEN: "Кухня",
  BREAKFAST: "Завтрак",
  SAUNA: "Сауна",
  BATHHOUSE: "Баня",
  POOL: "Бассейн",
  PETS_ALLOWED: "С питомцами",
  MOUNTAIN_VIEW: "Вид на горы",
  BBQ: "Мангал / барбекю",
  SKI_STORAGE: "Хранение лыж",
  WASHING_MACHINE: "Стиральная машина",
  AIR_CONDITIONING: "Кондиционер",
  BALCONY: "Балкон / терраса",
  FIREPLACE: "Камин",
  TRANSFER: "Трансфер",
  SKI_DRYER: "Сушилка для снаряжения",
  CHILD_FRIENDLY: "Для детей",
  SELF_CHECK_IN: "Самостоятельное заселение",
};

const AMENITIES = Object.keys(AMENITY_LABELS) as AmenityType[];

function money(value?: number | null, currency?: string | null) {
  if (typeof value !== "number") {
    return "Цена по запросу";
  }

  return `${new Intl.NumberFormat("ru-RU").format(value)} ${
    currency === "RUB" || !currency ? "₽" : currency
  }`;
}

function amenityList(item: AccommodationDto) {
  return (item.amenities ?? []).map(
    (amenity) => AMENITY_LABELS[amenity] ?? amenity,
  );
}

function distanceLabel(value?: number | null) {
  if (value == null) {
    return "";
  }

  if (value === 10001) {
    return "более 10 000 м до подъёмника";
  }

  return `до ${new Intl.NumberFormat("ru-RU").format(value)} м до подъёмника`;
}

function bookingPresentation(mode?: AccommodationDto["bookingMode"] | null) {
  if (mode === "ONLINE") return { badge: "Онлайн-бронирование", button: "Забронировать", className: "is-instant" };
  return { badge: "Бронирование напрямую", button: "Подробнее", className: "is-contact" };
}

function pageNumbers(page: number, totalPages: number) {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index);
  }

  const values = new Set(
    [0, totalPages - 1, page - 1, page, page + 1].filter(
      (value) => value >= 0 && value < totalPages,
    ),
  );

  return [...values].sort((a, b) => a - b);
}

export function AccommodationCatalogPage() {
  const { resort } = useResort();
  return <AccommodationCatalogContent key={resort.code} resortCode={resort.code} resortName={resort.name}/>;
}

function AccommodationCatalogContent({ resortCode, resortName }: { resortCode: string; resortName: string }) {
  const [items, setItems] = useState<AccommodationDto[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");

  const [type, setType] = useState<AccommodationType | "ALL">("ALL");

  const [selectedAmenities, setSelectedAmenities] = useState<AmenityType[]>([]);

  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [guests, setGuests] = useState("");
  const [minRating, setMinRating] = useState("");
  const [district, setDistrict] = useState("");
  const [maxDistance, setMaxDistance] = useState("");

  const [sort, setSort] = useState<AccommodationSort>("RECOMMENDED");

  const [page, setPage] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [first, setFirst] = useState(true);
  const [last, setLast] = useState(true);

  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedQuery(query.trim()), 350);

    return () => window.clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    setPage(0);
  }, [
    debouncedQuery,
    type,
    selectedAmenities,
    minPrice,
    maxPrice,
    guests,
    minRating,
    district,
    maxDistance,
    sort,
  ]);

  useEffect(() => {
    let alive = true;

    async function load() {
      setLoading(true);
      setError("");

      try {
        const result = await publicAccommodationApi.search({
          resortCode,
          page,
          size: PAGE_SIZE,

          query: debouncedQuery || undefined,

          type: type === "ALL" ? undefined : type,

          minPrice: minPrice ? Number(minPrice) : undefined,

          maxPrice: maxPrice ? Number(maxPrice) : undefined,

          minCapacity: guests ? Number(guests) : undefined,

          minRating: minRating ? Number(minRating) : undefined,

          amenities:
            selectedAmenities.length > 0 ? selectedAmenities : undefined,

          district: district || undefined,

          maxDistanceToLiftMeters: maxDistance
            ? Number(maxDistance)
            : undefined,

          sort,
        });

        if (!alive) {
          return;
        }

        setItems(result.content);
        setTotalElements(result.totalElements);
        setTotalPages(result.totalPages);
        setFirst(result.first);
        setLast(result.last);
      } catch (e: any) {
        if (alive) {
          setError(e?.message || "Не удалось загрузить варианты проживания");

          setItems([]);
          setTotalElements(0);
          setTotalPages(0);
        }
      } finally {
        if (alive) {
          setLoading(false);
        }
      }
    }

    load();

    return () => {
      alive = false;
    };
  }, [
    page,
    debouncedQuery,
    type,
    selectedAmenities,
    minPrice,
    maxPrice,
    guests,
    minRating,
    district,
    maxDistance,
    sort,
  ]);

  const activeFilterCount =
    (type !== "ALL" ? 1 : 0) +
    selectedAmenities.length +
    (minPrice ? 1 : 0) +
    (maxPrice ? 1 : 0) +
    (guests ? 1 : 0) +
    (minRating ? 1 : 0) +
    (district ? 1 : 0) +
    (maxDistance ? 1 : 0);

  const pages = useMemo(
    () => pageNumbers(page, totalPages),
    [page, totalPages],
  );

  function toggleAmenity(amenity: AmenityType) {
    setSelectedAmenities((current) => {
      if (current.includes(amenity)) {
        return current.filter((item) => item !== amenity);
      }

      return [...current, amenity];
    });
  }

  function resetFilters() {
    setQuery("");
    setType("ALL");
    setSelectedAmenities([]);
    setMinPrice("");
    setMaxPrice("");
    setGuests("");
    setMinRating("");
    setDistrict("");
    setMaxDistance("");
    setSort("RECOMMENDED");
    setPage(0);
  }

  function goToPage(next: number) {
    if (next < 0 || next >= totalPages || next === page) {
      return;
    }

    setPage(next);

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }

  return (
    <div className="accommodation-page">
      <div className="accommodation-breadcrumbs">
        <Link to="/services">Услуги</Link>

        <span>›</span>
        <span>Жильё</span>
      </div>

      <header className="accommodation-header">
        <div>
          <span className="accommodation-eyebrow">ПРОЖИВАНИЕ В АРХЫЗЕ</span>

          <h1>Жильё</h1>

          <p>
            Отели, гостевые дома, апартаменты и коттеджи. Сравнивайте
            расположение, удобства, рейтинг и стоимость проживания.
          </p>
        </div>

        <div className="accommodation-header__note">
          <strong>
            {loading && totalElements === 0 ? "—" : totalElements}
          </strong>

          <span>вариантов найдено</span>
        </div>
      </header>

      <div className="accommodation-searchbar">
        <div className="accommodation-searchbox">
          <span>⌕</span>

          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Название, адрес, район или описание"
          />

          {query && (
            <button type="button" onClick={() => setQuery("")}>
              Очистить
            </button>
          )}
        </div>

        <button
          type="button"
          className="accommodation-filter-toggle"
          onClick={() => setMobileFiltersOpen((value) => !value)}
        >
          Фильтры
          {activeFilterCount ? ` · ${activeFilterCount}` : ""}
        </button>
      </div>

      <section
        className={`accommodation-top-filters ${
          mobileFiltersOpen ? "is-open" : ""
        }`}
      >
        <div className="accommodation-top-filters__head">
          <div>
            <strong>Фильтры</strong>

            {activeFilterCount > 0 && <span>{activeFilterCount}</span>}
          </div>

          <div className="accommodation-top-filters__actions">
            {activeFilterCount > 0 && (
              <button type="button" onClick={resetFilters}>
                Сбросить
              </button>
            )}

            <button
              type="button"
              className="accommodation-top-filters__close"
              onClick={() => setMobileFiltersOpen(false)}
            >
              Готово
            </button>
          </div>
        </div>

        <div className="accommodation-filter-row">
          <span className="accommodation-filter-label">Тип жилья</span>

          <div className="accommodation-filter-chips">
            <button
              type="button"
              className={type === "ALL" ? "is-active" : ""}
              onClick={() => setType("ALL")}
            >
              Все
            </button>

            {(Object.keys(TYPE_LABELS) as AccommodationType[]).map((key) => (
              <button
                type="button"
                key={key}
                className={type === key ? "is-active" : ""}
                onClick={() => setType(key)}
              >
                {TYPE_LABELS[key]}
              </button>
            ))}
          </div>
        </div>

        <div className="accommodation-filter-controls">
          <label className="accommodation-filter-control">
            <span>Цена за ночь</span>

            <div className="accommodation-price-row">
              <input
                inputMode="numeric"
                placeholder="от"
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value.replace(/\D/g, ""))}
              />

              <i>—</i>

              <input
                inputMode="numeric"
                placeholder="до"
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value.replace(/\D/g, ""))}
              />
            </div>
          </label>

          <label className="accommodation-filter-control">
            <span>Гостей</span>

            <select value={guests} onChange={(e) => setGuests(e.target.value)}>
              <option value="">Любое</option>

              {[1, 2, 3, 4, 5, 6, 8, 10].map((value) => (
                <option key={value} value={value}>
                  {value}+
                </option>
              ))}
            </select>
          </label>

          <label className="accommodation-filter-control">
            <span>Рейтинг</span>

            <select
              value={minRating}
              onChange={(e) => setMinRating(e.target.value)}
            >
              <option value="">Любой</option>

              <option value="4">4.0+</option>

              <option value="4.5">4.5+</option>

              <option value="4.8">4.8+</option>
            </select>
          </label>

          <label className="accommodation-filter-control">
            <span>Район / посёлок</span>

            <input value={district} onChange={e => setDistrict(e.target.value)} placeholder="Название района или зоны"/>
          </label>

          <label className="accommodation-filter-control">
            <span>До подъёмника</span>

            <select
              value={maxDistance}
              onChange={(e) => setMaxDistance(e.target.value)}
            >
              <option value="">Любое</option>

              <option value="100">до 100 м</option>

              <option value="500">до 500 м</option>

              <option value="1000">до 1 000 м</option>

              <option value="5000">до 5 000 м</option>

              <option value="10000">до 10 000 м</option>
            </select>
          </label>

          <div className="accommodation-filter-control accommodation-filter-control--amenities">
            <span>Удобства и услуги</span>

            <div className="accommodation-amenity-toggles">
              {AMENITIES.map((amenity) => {
                const selected = selectedAmenities.includes(amenity);

                return (
                  <button
                    type="button"
                    key={amenity}
                    className={selected ? "is-active" : ""}
                    onClick={() => toggleAmenity(amenity)}
                  >
                    {AMENITY_LABELS[amenity]}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      <div className="accommodation-layout">
        <main className="accommodation-results">
          <div className="accommodation-results__toolbar">
            <div>
              <strong>
                {loading ? "Загрузка…" : `${totalElements} вариантов`}
              </strong>

              <span>
                {totalElements > 0
                  ? `Показано ${page * PAGE_SIZE + 1}–${Math.min(
                      (page + 1) * PAGE_SIZE,
                      totalElements,
                    )} из ${totalElements}`
                  : "Подходят под выбранные условия"}
              </span>
            </div>

            <label>
              Сортировка
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as AccommodationSort)}
              >
                <option value="RECOMMENDED">Рекомендуемые</option>

                <option value="PRICE_ASC">Сначала дешевле</option>

                <option value="PRICE_DESC">Сначала дороже</option>

                <option value="RATING_DESC">По рейтингу</option>

                <option value="NEWEST">Сначала новые</option>
              </select>
            </label>
          </div>

          {error && (
            <div className="accommodation-state">
              <strong>Не удалось загрузить жильё</strong>

              <span>{error}</span>
            </div>
          )}

          {!loading && !error && items.length === 0 && (
            <div className="accommodation-state">
              <strong>Жильё в «{resortName}» не найдено</strong>

              <span>Проверьте выбранный населённый пункт в шапке сайта или измените фильтры.</span>

              <button type="button" onClick={resetFilters}>
                Сбросить фильтры
              </button>
            </div>
          )}

          <div className="accommodation-list">
            {items.map((item) => {
              const amenities = amenityList(item);

              const detailUrl = `/services/accommodation/${item.id}`;

              const booking = bookingPresentation(item.bookingMode);

              return (
                <article
                  className="accommodation-card"
                  key={item.id ?? item.slug ?? item.name}
                >
                  <Link to={detailUrl} className="accommodation-card__media">
                    {item.mainImageUrl ? (
                      <img src={item.mainImageUrl} alt={item.name} />
                    ) : (
                      <div className="accommodation-card__placeholder">
                        <span>ARKHYZ</span>

                        <strong>{TYPE_LABELS[item.type]}</strong>
                      </div>
                    )}

                    <span className="accommodation-card__type">
                      {TYPE_LABELS[item.type]}
                    </span>

                    <span
                      className={`accommodation-card__booking-badge ${booking.className}`}
                    >
                      {booking.badge}
                    </span>
                  </Link>

                  <div className="accommodation-card__body">
                    <div className="accommodation-card__topline">
                      <div>
                        <Link
                          to={detailUrl}
                          className="accommodation-card__title"
                        >
                          {item.name}
                        </Link>

                        {item.address && (
                          <div className="accommodation-card__address">
                            ⌖ {item.address}
                          </div>
                        )}

                        {item.district && (
                          <div className="accommodation-card__address">
                            {item.district}

                            {item.distanceToLiftMeters != null
                              ? ` · ${distanceLabel(item.distanceToLiftMeters)}`
                              : ""}
                          </div>
                        )}
                      </div>

                      {typeof item.rating === "number" && (
                        <div className="accommodation-card__rating">
                          <span>Рейтинг</span>

                          <strong>{item.rating.toFixed(1)}</strong>
                        </div>
                      )}
                    </div>

                    {item.description && (
                      <p className="accommodation-card__description">
                        {item.description}
                      </p>
                    )}

                    <div className="accommodation-card__facts">
                      {item.capacity ? (
                        <span>до {item.capacity} гост.</span>
                      ) : null}

                      {item.roomsCount ? (
                        <span>{item.roomsCount} комн.</span>
                      ) : null}

                      {item.bedroomsCount ? (
                        <span>{item.bedroomsCount} спальн.</span>
                      ) : null}

                      {item.bathroomsCount ? (
                        <span>{item.bathroomsCount} ванн.</span>
                      ) : null}
                    </div>

                    {amenities.length > 0 && (
                      <div className="accommodation-card__amenities">
                        {amenities.slice(0, 6).map((amenity) => (
                          <span key={amenity}>✓ {amenity}</span>
                        ))}
                      </div>
                    )}

                    <div className="accommodation-card__footer">
                      <div className="accommodation-card__price">
                        <span>за ночь</span>

                        <strong>
                          {money(item.pricePerNight, item.currency)}
                        </strong>
                      </div>

                      <Link
                        className={`accommodation-card__button ${booking.className}`}
                        to={detailUrl}
                      >
                        {booking.button}
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {!error && totalPages > 1 && (
            <nav
              className="accommodation-pagination"
              aria-label="Страницы каталога"
            >
              <button
                type="button"
                disabled={first || loading}
                onClick={() => goToPage(page - 1)}
              >
                ← Назад
              </button>

              <div className="accommodation-pagination__pages">
                {pages.map((value, index) => (
                  <span key={value}>
                    {index > 0 && value - pages[index - 1] > 1 && <i>…</i>}

                    <button
                      type="button"
                      className={value === page ? "is-active" : ""}
                      disabled={loading}
                      onClick={() => goToPage(value)}
                    >
                      {value + 1}
                    </button>
                  </span>
                ))}
              </div>

              <button
                type="button"
                disabled={last || loading}
                onClick={() => goToPage(page + 1)}
              >
                Далее →
              </button>
            </nav>
          )}
        </main>
      </div>
    </div>
  );
}
