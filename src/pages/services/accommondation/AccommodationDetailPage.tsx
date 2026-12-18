import { useResort } from "../../../api/resort";
import "./AccommodationDetailPage.css";

import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import { useAuth } from "../../../auth/AuthProvider";
import { publicAccommodationApi } from "../../../api/publicAccommodationApi";
import { accountApi } from "../../../api/accountApi";
import { accommodationUnitApi, type AccommodationUnitDto } from "../../../api/accommodationUnitApi";
import {
  publicImageApi,
  type EntityImageDto,
} from "../../../api/publicImageApi";
import {
  publicReviewApi,
  type ReviewDto,
  type ReviewSummaryDto,
} from "../../../api/publicReviewApi";

import type { AccommodationDto, AmenityType } from "../../../api/accommodationApi";

import bgImage from "../../../images/background.jpg";
import { AccommodationPhotoViewer } from "./AccommodationPhotoViewer";

const REVIEW_MAX_LENGTH = 500;

function formatPrice(value?: number | null, currency?: string | null) {
  if (value === null || value === undefined) return "Цена по запросу";

  return `от ${new Intl.NumberFormat("ru-RU").format(value)} ${
    currency || "RUB"
  } / ночь`;
}

function ratingLabel(rating?: number | null, reviewsCount?: number | null) {
  if (!reviewsCount || reviewsCount === 0) {
    return "Новый объект";
  }

  const value = rating ?? 0;

  if (value >= 9.5) return "Великолепно";
  if (value >= 9.0) return "Превосходно";
  if (value >= 8.5) return "Отлично";
  if (value >= 8.0) return "Очень хорошо";
  if (value >= 7.0) return "Хорошо";
  if (value >= 6.0) return "Неплохо";

  return "Есть замечания";
}

function externalHref(value?: string | null) {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

function maxHref(value?: string | null) {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  return /^https?:\/\//i.test(trimmed) ? trimmed : null;
}

const AMENITY_LABELS: Partial<Record<AmenityType, string>> = {
  WIFI: "Wi-Fi",
  PARKING: "Парковка",
  KITCHEN: "Кухня",
  BREAKFAST: "Завтрак",
  SAUNA: "Сауна",
  BATHHOUSE: "Баня",
  POOL: "Бассейн",
  PETS_ALLOWED: "Можно с животными",
  MOUNTAIN_VIEW: "Вид на горы",
  BBQ: "Мангал / зона барбекю",
  SKI_STORAGE: "Хранение лыж и сноубордов",
  WASHING_MACHINE: "Стиральная машина / прачечная",
  AIR_CONDITIONING: "Кондиционер",
  BALCONY: "Балкон / терраса",
  FIREPLACE: "Камин",
  TRANSFER: "Трансфер",
  SKI_DRYER: "Сушилка для снаряжения / ботинок",
  CHILD_FRIENDLY: "Подходит для детей",
  SELF_CHECK_IN: "Самостоятельное заселение",
};

function bookingModeInfo(mode?: AccommodationDto["bookingMode"] | null) {
  if (mode === "ONLINE") return { title: "Онлайн-бронирование", badge: "Онлайн", description: "Выберите вариант размещения и оформите бронирование с оплатой через Tripzon.", disabledLabel: null };
  return { title: "Бронирование напрямую", badge: "По контакту", description: "Выберите вариант и свяжитесь с объектом размещения напрямую.", disabledLabel: null };
}

export function AccommodationDetailPage() {
  const { setResortCode } = useResort();
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  const [item, setItem] = useState<AccommodationDto | null>(null);
  const [units, setUnits] = useState<AccommodationUnitDto[]>([]);
  const [images, setImages] = useState<EntityImageDto[]>([]);
  const [unitViewerImages, setUnitViewerImages] = useState<EntityImageDto[]>([]);
  const [unitViewerTitle, setUnitViewerTitle] = useState("");
  const [unitViewerOpen, setUnitViewerOpen] = useState(false);
  const [unitViewerIndex, setUnitViewerIndex] = useState(0);
  const [unitImagesLoadingId, setUnitImagesLoadingId] = useState<number | null>(null);
  const [reviews, setReviews] = useState<ReviewDto[]>([]);
  const [reviewSummary, setReviewSummary] = useState<ReviewSummaryDto>({
    averageRating: 0,
    reviewsCount: 0,
  });

  const [viewerOpen, setViewerOpen] = useState(false);
  const [viewerIndex, setViewerIndex] = useState(0);
  const [reviewsOpen, setReviewsOpen] = useState(false);

  const [newRating, setNewRating] = useState(10);
  const [newComment, setNewComment] = useState("");
  const [sendingReview, setSendingReview] = useState(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [isFavorite, setIsFavorite] = useState(false);
  const [favoriteLoading, setFavoriteLoading] = useState(false);
  const [selectedContact, setSelectedContact] = useState<string | null>(null);
  const [copiedContact, setCopiedContact] = useState(false);

  async function loadReviews(accommodationId: string | number) {
    const [reviewsList, summary] = await Promise.all([
      publicReviewApi.getReviews("ACCOMMODATION", accommodationId),
      publicReviewApi.getSummary("ACCOMMODATION", accommodationId),
    ]);

    setReviews(reviewsList);
    setReviewSummary(summary);
  }

  useEffect(() => {
    if (!id) return;

    const accommodationId = id;
    let alive = true;

    async function loadData() {
      setLoading(true);
      setError("");

      try {
        const [accommodation, unitList, imageList, reviewsList, summary] =
          await Promise.all([
            publicAccommodationApi.getById(accommodationId),
            accommodationUnitApi.getPublic(accommodationId),
            publicImageApi.getImages("ACCOMMODATION", accommodationId),
            publicReviewApi.getReviews("ACCOMMODATION", accommodationId),
            publicReviewApi.getSummary("ACCOMMODATION", accommodationId),
          ]);

        if (!alive) return;

        if (accommodation.resortCode) setResortCode(accommodation.resortCode);
        setItem(accommodation);
        setUnits(unitList);
        setImages(imageList);
        setReviews(reviewsList);
        setReviewSummary(summary);
      } catch (e: any) {
        if (!alive) return;
        setError(e?.message || "Не удалось загрузить объект");
      } finally {
        if (alive) setLoading(false);
      }
    }

    void loadData();

    return () => {
      alive = false;
    };
  }, [id, setResortCode]);


  useEffect(() => {
    if (!id || !isAuthenticated) {
      setIsFavorite(false);
      return;
    }

    let alive = true;

    accountApi
      .checkFavorite("ACCOMMODATION", Number(id))
      .then((value) => {
        if (alive) setIsFavorite(value);
      })
      .catch(() => {
        if (alive) setIsFavorite(false);
      });

    return () => {
      alive = false;
    };
  }, [id, isAuthenticated]);

  async function toggleFavorite() {
    if (!id) return;

    if (!isAuthenticated) {
      navigate(`/login?redirect=${encodeURIComponent(window.location.pathname)}`);
      return;
    }

    try {
      setFavoriteLoading(true);

      if (isFavorite) {
        await accountApi.removeFavorite("ACCOMMODATION", Number(id));
        setIsFavorite(false);
      } else {
        await accountApi.addFavorite("ACCOMMODATION", Number(id));
        setIsFavorite(true);
      }
    } catch (e: any) {
      alert(e?.message || "Не удалось изменить избранное");
    } finally {
      setFavoriteLoading(false);
    }
  }

  function scrollToSection(idValue: string) {
    document.getElementById(idValue)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  async function copyContact(value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedContact(true);
      window.setTimeout(() => setCopiedContact(false), 1400);
    } catch {
      // Clipboard API can be unavailable in some browsers.
    }
  }

  const amenities = useMemo(() => {
    if (!item) return [];
    return (item.amenities ?? []).map((amenity) => AMENITY_LABELS[amenity] ?? amenity);
  }, [item]);

  function openViewer(index: number) {
    setViewerIndex(index);
    setViewerOpen(true);
  }

  async function openUnitPhotos(unit: AccommodationUnitDto, startIndex = 0) {
    if (!unit.id) return;

    try {
      setUnitImagesLoadingId(unit.id);
      const unitImages = await publicImageApi.getImages("ACCOMMODATION_UNIT", unit.id);
      if (unitImages.length === 0) return;
      setUnitViewerImages(unitImages);
      setUnitViewerTitle(unit.name);
      setUnitViewerIndex(Math.min(startIndex, unitImages.length - 1));
      setUnitViewerOpen(true);
    } catch (e: any) {
      alert(e?.message || "Не удалось загрузить фотографии варианта");
    } finally {
      setUnitImagesLoadingId(null);
    }
  }

  async function submitReview() {
    if (!id || !isAuthenticated) return;
    if (!newComment.trim()) return;
    if (newComment.length > REVIEW_MAX_LENGTH) return;

    try {
      setSendingReview(true);

      await publicReviewApi.createReview({
        targetType: "ACCOMMODATION",
        targetId: Number(id),
        rating: newRating,
        comment: newComment.trim(),
      });

      setNewComment("");
      setNewRating(10);

      alert("Отзыв отправлен на модерацию и появится после проверки.");

      await loadReviews(id);
    } catch (e: any) {
      alert(e?.message || "Не удалось отправить отзыв");
    } finally {
      setSendingReview(false);
    }
  }

  if (loading) {
    return (
      <div className="card">
        <div className="help">Загрузка...</div>
      </div>
    );
  }

  if (error || !item) {
    return (
      <div className="card">
        <Link className="btn" to="/services/accommodation">
          ← Назад к жилью
        </Link>
        <h2>Объект не найден</h2>
        <p className="help">{error || "Такого объекта размещения нет."}</p>
      </div>
    );
  }

  const mainImage =
    images.find((image) => image.mainImage)?.imageUrl ??
    images[0]?.imageUrl ??
    bgImage;

  const hasCoordinates =
    typeof item.latitude === "number" &&
    Number.isFinite(item.latitude) &&
    typeof item.longitude === "number" &&
    Number.isFinite(item.longitude);

  const yandexMapHref = hasCoordinates
    ? `https://yandex.ru/maps/?pt=${item.longitude},${item.latitude}&z=16&l=map`
    : item.address
      ? `https://yandex.ru/maps/?text=${encodeURIComponent(item.address)}`
      : "https://yandex.ru/maps/";

  const maxUnitCapacity = units.reduce(
    (max, unit) => Math.max(max, unit.capacity ?? 0),
    0,
  );

  const contactOptions = [
    item.phone ? { key: "phone", label: "Телефон", value: item.phone, href: `tel:${item.phone}`, action: "Позвонить" } : null,
    item.whatsapp ? { key: "whatsapp", label: "WhatsApp", value: item.whatsapp, href: `https://wa.me/${item.whatsapp.replace(/\D/g, "")}`, action: "Перейти" } : null,
    item.telegram ? { key: "telegram", label: "Telegram", value: item.telegram, href: `https://t.me/${item.telegram.replace("@", "")}`, action: "Перейти" } : null,
    item.maxMessenger ? { key: "max", label: "MAX", value: item.maxMessenger, href: maxHref(item.maxMessenger), action: "Перейти" } : null,
    item.website ? { key: "website", label: "Сайт", value: item.website, href: externalHref(item.website), action: "Перейти" } : null,
  ].filter(Boolean) as Array<{ key: string; label: string; value: string; href: string | null; action: string }>;

  const activeContact = contactOptions.find((contact) => contact.key === selectedContact) ?? null;

  return (
    <div className="accommodation-detail">
      <section className="accommodation-top-block">
        <div className="accommodation-breadcrumbs">
          <Link to="/services">Услуги</Link>
          <span>/</span>
          <Link to="/services/accommodation">Жильё</Link>
          <span>/</span>
          <span>{item.name}</span>
        </div>

        <div className="accommodation-top-block__content">
          <div>
            <Link className="btn" to="/services/accommodation">
              ← Назад к жилью
            </Link>

            <h1>{item.name}</h1>

            {item.address ? (
              <a
                className="accommodation-address accommodation-address-link"
                href={yandexMapHref}
                target="_blank"
                rel="noreferrer"
                title="Показать на Яндекс Картах"
              >
                <span aria-hidden="true">⌖</span> {item.address}
              </a>
            ) : null}

            <div className="accommodation-meta">
              <span>{item.type}</span>

              {reviewSummary.reviewsCount > 0 ? (
                <span>Рейтинг {reviewSummary.averageRating.toFixed(1)}</span>
              ) : (
                <span>Новый объект</span>
              )}
            </div>
          </div>

          <div className="accommodation-top-actions">
            <div className="accommodation-top-actions__buttons">
              {contactOptions.length > 0 ? (
                <button className="btn btn-primary" type="button" onClick={() => scrollToSection("accommodation-contacts")}>
                  Контакты
                </button>
              ) : null}

              {item.address || hasCoordinates ? (
                <a className="btn" href={yandexMapHref} target="_blank" rel="noreferrer">
                  Показать на карте
                </a>
              ) : null}

              <button
                className={`btn accommodation-favorite-button ${isFavorite ? "is-active" : ""}`}
                type="button"
                onClick={() => void toggleFavorite()}
                disabled={favoriteLoading}
                aria-label={isFavorite ? "Убрать из избранного" : "Добавить в избранное"}
                title={isFavorite ? "Убрать из избранного" : "Добавить в избранное"}
              >
                <span aria-hidden="true">{isFavorite ? "♥" : "♡"}</span>
                {isFavorite ? "В избранном" : "В избранное"}
              </button>
            </div>

            <button
              type="button"
              className="accommodation-rating-card"
              onClick={() => setReviewsOpen(true)}
            >
              <div className="accommodation-rating-card__score">
                {reviewSummary.reviewsCount > 0
                  ? reviewSummary.averageRating.toFixed(1)
                  : "NEW"}
              </div>

              <div>
                <div className="accommodation-rating-card__label">
                  {ratingLabel(
                    reviewSummary.averageRating,
                    reviewSummary.reviewsCount,
                  )}
                </div>

                <div className="accommodation-rating-card__reviews">
                  {reviewSummary.reviewsCount > 0
                    ? `${reviewSummary.reviewsCount} отзывов`
                    : "Пока нет отзывов"}
                </div>
              </div>
            </button>
          </div>
        </div>
      </section>

      <section className="accommodation-photo-block">
        <button
          type="button"
          className="accommodation-photo-block__main"
          onClick={() => openViewer(0)}
        >
          <img src={mainImage} alt={item.name} />
        </button>

        <div className="accommodation-photo-block__side">
          {images.slice(1, 5).map((image, index) => (
            <button
              key={image.id ?? image.imageUrl}
              type="button"
              className="accommodation-photo-block__small"
              onClick={() => openViewer(index + 1)}
            >
              <img src={image.imageUrl} alt={image.altText || item.name} />
            </button>
          ))}

          {images.length > 0 ? (
            <button
              type="button"
              className="accommodation-photo-block__all"
              onClick={() => openViewer(0)}
            >
              Все фото ({images.length})
            </button>
          ) : null}
        </div>
      </section>

      <section className="accommodation-price-summary">
        <div>
          <span>Стоимость проживания</span>
          <strong>{formatPrice(item.pricePerNight, item.currency)}</strong>
          <p>Общая информация по объекту. У вариантов размещения ниже могут быть свои цены.</p>
        </div>
        <div className="accommodation-price-summary__meta">
          <span>{bookingModeInfo(item.bookingMode).badge}</span>
          {units.length > 0 ? <b>{units.length} вариантов размещения</b> : null}
        </div>
      </section>

      <section className="accommodation-info-block accommodation-info-block--full">
        <div className="accommodation-info-block__main">
          <div className="accommodation-info-section">
            <h2>Описание</h2>
            <p>{item.description || "Описание пока не добавлено."}</p>
          </div>

          {units.length > 0 ? (
            <div className="accommodation-info-section accommodation-units-section">
              <div className="accommodation-units-heading">
                <div>
                  <h2>Варианты размещения</h2>
                  <p>Выберите подходящий номер или вариант. Цена и параметры могут отличаться внутри одного объекта.</p>
                </div>
                <span>{units.length} {units.length === 1 ? "вариант" : units.length < 5 ? "варианта" : "вариантов"}</span>
              </div>

              <div className="accommodation-units-list">
                {units.map((unit) => (
                  <article className="accommodation-unit-card" key={unit.id ?? unit.name}>
                    <button
                      type="button"
                      className="accommodation-unit-card__media"
                      onClick={() => void openUnitPhotos(unit)}
                      disabled={!unit.id || unitImagesLoadingId === unit.id}
                      title="Открыть фотографии варианта"
                    >
                      {unit.mainImageUrl ? (
                        <img src={unit.mainImageUrl} alt={unit.name} />
                      ) : (
                        <div className="accommodation-unit-card__placeholder">
                          <span>ARKHYZ</span>
                          <strong>{unit.name}</strong>
                        </div>
                      )}
                      <span className="accommodation-unit-card__photo-label">
                        {unitImagesLoadingId === unit.id ? "Загрузка…" : unit.mainImageUrl ? "Смотреть фото" : "Фото не добавлены"}
                      </span>
                    </button>

                    <div className="accommodation-unit-card__body">
                      <div className="accommodation-unit-card__top">
                        <div>
                          <h3>{unit.name}</h3>
                          {unit.description ? <p>{unit.description}</p> : null}
                        </div>
                        <div className="accommodation-unit-card__price">
                          <span>за ночь</span>
                          <strong>{formatPrice(unit.pricePerNight, unit.currency)}</strong>
                        </div>
                      </div>

                      <div className="accommodation-unit-card__facts">
                        {unit.capacity ? <span>до {unit.capacity} гостей</span> : null}
                        {unit.roomsCount ? <span>{unit.roomsCount} комн.</span> : null}
                        {unit.bedroomsCount ? <span>{unit.bedroomsCount} спальн.</span> : null}
                        {unit.bathroomsCount ? <span>{unit.bathroomsCount} ванн.</span> : null}
                        {unit.areaSqMeters ? <span>{unit.areaSqMeters} м²</span> : null}
                        {unit.quantity && unit.quantity > 1 ? <span>{unit.quantity} номеров / объектов этого типа</span> : null}
                      </div>

                      {unit.bedsDescription ? (
                        <div className="accommodation-unit-card__beds">
                          <span>Спальные места</span>
                          <b>{unit.bedsDescription}</b>
                        </div>
                      ) : null}

                      {unit.id && unit.mainImageUrl ? (
                        <button type="button" className="btn accommodation-unit-card__photos-button" onClick={() => void openUnitPhotos(unit)}>
                          Фотографии варианта
                        </button>
                      ) : null}

                      {unit.id ? (
                        <button type="button" className="btn btn-primary accommodation-unit-card__book-button" onClick={() => navigate(`/services/accommodation/${item.id}/booking?unitId=${unit.id}`)}>
                          Забронировать
                        </button>
                      ) : null}
                    </div>
                  </article>
                ))}
              </div>
            </div>
          ) : null}

          <div className="accommodation-info-section">
            <h2>Удобства</h2>

            {amenities.length ? (
              <div className="accommodation-tags">
                {amenities.map((amenity) => (
                  <span key={amenity}>{amenity}</span>
                ))}
              </div>
            ) : (
              <p className="help">Удобства пока не указаны.</p>
            )}
          </div>

          <div className="accommodation-info-section">
            <h2>Детали размещения</h2>

            <div className="accommodation-facts">
              {units.length > 0 ? (
                <>
                  <div>
                    <span>Вариантов размещения</span>
                    <b>{units.length}</b>
                  </div>
                  <div>
                    <span>Вместимость вариантов</span>
                    <b>{maxUnitCapacity > 0 ? `до ${maxUnitCapacity} гостей` : "—"}</b>
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <span>Вместимость</span>
                    <b>{item.capacity ?? "—"}</b>
                  </div>
                  <div>
                    <span>Комнат</span>
                    <b>{item.roomsCount ?? "—"}</b>
                  </div>
                  <div>
                    <span>Спален</span>
                    <b>{item.bedroomsCount ?? "—"}</b>
                  </div>
                  <div>
                    <span>Ванных</span>
                    <b>{item.bathroomsCount ?? "—"}</b>
                  </div>
                </>
              )}
              <div>
                <span>Заезд</span>
                <b>{item.checkInTime || "—"}</b>
              </div>
              <div>
                <span>Выезд</span>
                <b>{item.checkOutTime || "—"}</b>
              </div>
            </div>
          </div>

          <div id="accommodation-contacts" className={`accommodation-info-section accommodation-booking-section accommodation-booking-section--${(item.bookingMode || "CONTACT_ONLY").toLowerCase()}`}>
            <div className="accommodation-booking-heading">
              <h2>{bookingModeInfo(item.bookingMode).title}</h2>
              <span className="accommodation-booking-mode-badge">{bookingModeInfo(item.bookingMode).badge}</span>
            </div>
            <p className="accommodation-contact-note">{bookingModeInfo(item.bookingMode).description}</p>

            {bookingModeInfo(item.bookingMode).disabledLabel ? (
              <button className="btn btn-primary accommodation-booking-disabled" type="button" disabled>
                {bookingModeInfo(item.bookingMode).disabledLabel}
              </button>
            ) : null}

            {contactOptions.length > 0 ? (
              <>
                <div className="accommodation-contact-actions accommodation-contact-actions--reveal">
                  {contactOptions.map((contact) => (
                    <button
                      key={contact.key}
                      type="button"
                      className={`btn ${selectedContact === contact.key ? "btn-primary" : ""}`}
                      onClick={() => {
                        setSelectedContact((current) => current === contact.key ? null : contact.key);
                        setCopiedContact(false);
                      }}
                    >
                      {contact.label}
                    </button>
                  ))}
                </div>

                {activeContact ? (
                  <div className="accommodation-contact-reveal">
                    <div>
                      <span>{activeContact.label}</span>
                      <strong>{activeContact.value}</strong>
                    </div>
                    <div className="accommodation-contact-reveal__actions">
                      <button className="btn" type="button" onClick={() => void copyContact(activeContact.value)}>
                        {copiedContact ? "Скопировано" : "Скопировать"}
                      </button>
                      {activeContact.href ? (
                        <a
                          className="btn btn-primary"
                          href={activeContact.href}
                          target={activeContact.key === "phone" ? undefined : "_blank"}
                          rel={activeContact.key === "phone" ? undefined : "noreferrer"}
                        >
                          {activeContact.action}
                        </a>
                      ) : null}
                    </div>
                  </div>
                ) : (
                  <p className="accommodation-contact-hint">Выберите способ связи — сначала покажем контактные данные, после чего вы сможете перейти в мессенджер или скопировать контакт.</p>
                )}
              </>
            ) : (
              <p className="help">Контактные данные пока не указаны.</p>
            )}
          </div>

          {(item.address || hasCoordinates) ? (
            <div id="accommodation-location" className="accommodation-info-section accommodation-location-section">
              <div className="accommodation-location-heading">
                <div>
                  <h2>Расположение</h2>
                  {item.address ? <p>{item.address}</p> : <p>Для объекта указана точная геопозиция.</p>}
                </div>
              </div>

              <div className="accommodation-location-empty">
                <span>Откройте расположение объекта в обычной веб-версии Яндекс Карт.</span>
                <a
                  className="btn btn-primary"
                  href={yandexMapHref}
                  target="_blank"
                  rel="noreferrer"
                >
                  Показать на Яндекс Картах
                </a>
              </div>
            </div>
          ) : null}

        </div>


      </section>

      {viewerOpen && images.length > 0 ? (
        <AccommodationPhotoViewer
          images={images}
          currentIndex={viewerIndex}
          title={item.name}
          onClose={() => setViewerOpen(false)}
          onChangeIndex={setViewerIndex}
        />
      ) : null}

      {unitViewerOpen && unitViewerImages.length > 0 ? (
        <AccommodationPhotoViewer
          images={unitViewerImages}
          currentIndex={unitViewerIndex}
          title={unitViewerTitle}
          onClose={() => setUnitViewerOpen(false)}
          onChangeIndex={setUnitViewerIndex}
        />
      ) : null}

      {reviewsOpen ? (
        <div className="reviews-modal">
          <div className="reviews-modal__content">
            <div className="reviews-modal__header">
              <div>
                <h2>Отзывы</h2>
                <p>
                  {reviewSummary.reviewsCount > 0
                    ? `${reviewSummary.averageRating.toFixed(1)} · ${ratingLabel(
                        reviewSummary.averageRating,
                        reviewSummary.reviewsCount,
                      )}`
                    : "Пока нет отзывов"}
                </p>
              </div>

              <button
                type="button"
                className="btn"
                onClick={() => setReviewsOpen(false)}
              >
                Закрыть
              </button>
            </div>

            <div className="reviews-modal__body">
              {isAuthenticated ? (
                <div className="review-form">
                  <h3>Оставить отзыв</h3>

                  <div className="review-rating-options">
                    {Array.from({ length: 10 }, (_, index) => {
                      const value = index + 1;

                      return (
                        <button
                          key={value}
                          type="button"
                          className={`review-rating-option ${
                            newRating === value ? "is-active" : ""
                          }`}
                          onClick={() => setNewRating(value)}
                        >
                          {value}
                        </button>
                      );
                    })}
                  </div>

                  <textarea
                    className="input"
                    rows={4}
                    maxLength={REVIEW_MAX_LENGTH}
                    value={newComment}
                    placeholder="Поделитесь впечатлениями. Можно использовать переносы строк."
                    onChange={(e) => setNewComment(e.target.value)}
                  />

                  <div className="review-form__counter">
                    {newComment.length} / {REVIEW_MAX_LENGTH}
                  </div>

                  <button
                    type="button"
                    className="btn btn-primary"
                    disabled={
                      sendingReview ||
                      !newComment.trim() ||
                      newComment.length > REVIEW_MAX_LENGTH
                    }
                    onClick={submitReview}
                  >
                    {sendingReview ? "Отправка..." : "Отправить отзыв"}
                  </button>

                  <div className="help">
                    Отзыв появится на сайте после проверки администратором.
                  </div>
                </div>
              ) : (
                <div className="review-auth-message">
                  <h3>Хотите оставить отзыв?</h3>
                  <p>
                    Войдите в аккаунт или зарегистрируйтесь, чтобы оставить
                    отзыв об этом объекте.
                  </p>

                  <div className="review-auth-message__actions">
                    <Link
                      className="btn btn-primary"
                      to={`/login?redirect=${encodeURIComponent(window.location.pathname)}`}
                    >
                      Войти
                    </Link>

                    <Link
                      className="btn"
                      to={`/register?redirect=${encodeURIComponent(window.location.pathname)}`}
                    >
                      Зарегистрироваться
                    </Link>
                  </div>
                </div>
              )}

              {reviews.length === 0 ? (
                <div className="reviews-modal__empty">Отзывов пока нет.</div>
              ) : (
                <div className="reviews-list">
                  {reviews.map((review) => (
                    <div className="review-item" key={review.id}>
                      <div className="review-item__header">
                        <strong>{review.userName || "Пользователь"}</strong>

                        <div className="review-item__rating">
                          {review.rating ?? "—"}/10
                        </div>
                      </div>

                      {review.comment ? <p>{review.comment}</p> : null}

                      {review.createdAt ? (
                        <div className="review-item__date">
                          {new Date(review.createdAt).toLocaleDateString(
                            "ru-RU",
                          )}
                        </div>
                      ) : null}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
