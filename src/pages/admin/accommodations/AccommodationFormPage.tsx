import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  adminAccommodationApi,
  type AccommodationDto,
  type AccommodationType,
  type AmenityType,
  type PublicationStatus,
} from "../../../api/accommodationApi";

type AccommodationFormState = {
  type: AccommodationType;
  name: string;
  description: string;
  address: string;
  latitude: string;
  longitude: string;
  phone: string;
  whatsapp: string;
  telegram: string;
  website: string;
  pricePerNight: string;
  currency: string;
  capacity: string;
  roomsCount: string;
  bedroomsCount: string;
  bathroomsCount: string;
  checkInTime: string;
  checkOutTime: string;
  otherAmenities: AmenityType[];
  hasParking: boolean;
  hasWifi: boolean;
  hasKitchen: boolean;
  hasSauna: boolean;
  petFriendly: boolean;
  rating: string;
  slug: string;
  isActive: boolean;
  status: PublicationStatus;
};

const initialForm: AccommodationFormState = {
  type: "HOTEL",
  name: "",
  description: "",
  address: "",
  latitude: "",
  longitude: "",
  phone: "",
  whatsapp: "",
  telegram: "",
  website: "",
  pricePerNight: "",
  currency: "RUB",
  capacity: "",
  roomsCount: "",
  bedroomsCount: "",
  bathroomsCount: "",
  checkInTime: "",
  checkOutTime: "",
  otherAmenities: [],
  hasParking: false,
  hasWifi: false,
  hasKitchen: false,
  hasSauna: false,
  petFriendly: false,
  rating: "",
  slug: "",
  isActive: true,
  status: "DRAFT",
};

const TIME_OPTIONS = Array.from({ length: 13 }, (_, index) => {
  const hour = index + 10;
  const value = `${String(hour).padStart(2, "0")}:00`;
  return { value, label: value };
});

function normalizeSlug(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9а-яё]+/giu, "-")
    .replace(/(^-|-$)+/g, "");
}

function stringValue(value?: string | null) {
  return value ?? "";
}

function numberValue(value?: number | null) {
  return value === null || value === undefined ? "" : String(value);
}

const editableAmenities = ["PARKING", "WIFI", "KITCHEN", "SAUNA", "PETS_ALLOWED"] as const;

function toForm(dto: AccommodationDto): AccommodationFormState {
  return {
    type: dto.type ?? "HOTEL",
    name: dto.name ?? "",
    description: stringValue(dto.description),
    address: stringValue(dto.address),
    latitude: numberValue(dto.latitude),
    longitude: numberValue(dto.longitude),
    phone: stringValue(dto.phone),
    whatsapp: stringValue(dto.whatsapp),
    telegram: stringValue(dto.telegram),
    website: stringValue(dto.website),
    pricePerNight: numberValue(dto.pricePerNight),
    currency: dto.currency ?? "RUB",
    capacity: numberValue(dto.capacity),
    roomsCount: numberValue(dto.roomsCount),
    bedroomsCount: numberValue(dto.bedroomsCount),
    bathroomsCount: numberValue(dto.bathroomsCount),
    checkInTime: stringValue(dto.checkInTime),
    checkOutTime: stringValue(dto.checkOutTime),
    otherAmenities: (dto.amenities ?? []).filter(amenity => !editableAmenities.some(value => value === amenity)),
    hasParking: (dto.amenities ?? []).includes("PARKING"),
    hasWifi: (dto.amenities ?? []).includes("WIFI"),
    hasKitchen: (dto.amenities ?? []).includes("KITCHEN"),
    hasSauna: (dto.amenities ?? []).includes("SAUNA"),
    petFriendly: (dto.amenities ?? []).includes("PETS_ALLOWED"),
    rating: numberValue(dto.rating),
    slug: stringValue(dto.slug),
    isActive: dto.isActive ?? true,
    status: dto.status ?? "DRAFT",
  };
}

function toNumberOrNull(value: string) {
  return value.trim() === "" ? null : Number(value);
}

function trimOrNull(value: string) {
  const trimmed = value.trim();
  return trimmed === "" ? null : trimmed;
}

function toPayload(form: AccommodationFormState): AccommodationDto {
  const amenities = new Set<AmenityType>(form.otherAmenities);
  if (form.hasParking) amenities.add("PARKING");
  if (form.hasWifi) amenities.add("WIFI");
  if (form.hasKitchen) amenities.add("KITCHEN");
  if (form.hasSauna) amenities.add("SAUNA");
  if (form.petFriendly) amenities.add("PETS_ALLOWED");
  return {
    type: form.type,
    name: form.name.trim(),
    description: trimOrNull(form.description),
    address: trimOrNull(form.address),
    latitude: toNumberOrNull(form.latitude),
    longitude: toNumberOrNull(form.longitude),
    phone: trimOrNull(form.phone),
    whatsapp: trimOrNull(form.whatsapp),
    telegram: trimOrNull(form.telegram),
    website: trimOrNull(form.website),
    pricePerNight: toNumberOrNull(form.pricePerNight),
    currency: trimOrNull(form.currency),
    capacity: toNumberOrNull(form.capacity),
    roomsCount: toNumberOrNull(form.roomsCount),
    bedroomsCount: toNumberOrNull(form.bedroomsCount),
    bathroomsCount: toNumberOrNull(form.bathroomsCount),
    checkInTime: trimOrNull(form.checkInTime),
    checkOutTime: trimOrNull(form.checkOutTime),
    amenities: [...amenities],
    rating: toNumberOrNull(form.rating),
    slug: trimOrNull(form.slug),
    isActive: form.isActive,
    status: form.status,
  };
}

function Field({
  label,
  children,
  hint,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="admin-field">
      <span>{label}</span>
      {children}
      {hint ? <small>{hint}</small> : null}
    </label>
  );
}

export function AccommodationFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = Boolean(id && id !== "new");

  const [form, setForm] = useState<AccommodationFormState>(initialForm);
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const generatedSlug = useMemo(
    () => normalizeSlug(form.slug || form.name),
    [form.name, form.slug],
  );

  useEffect(() => {
    if (!isEdit || !id) return;

    async function loadItem(itemId: string) {
      setLoading(true);
      setError(null);

      try {
        const data = await adminAccommodationApi.getById(itemId);
        setForm(toForm(data));
      } catch (e) {
        setError(
          e instanceof Error ? e.message : "Не удалось загрузить объект",
        );
      } finally {
        setLoading(false);
      }
    }

    void loadItem(id);
  }, [id, isEdit]);

  function setField<K extends keyof AccommodationFormState>(
    key: K,
    value: AccommodationFormState[K],
  ) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError(null);

    try {
      const payload = toPayload({
        ...form,
        slug: form.slug || generatedSlug,
      });

      if (isEdit && id) {
        await adminAccommodationApi.update(id, payload);
      } else {
        await adminAccommodationApi.create(payload);
      }

      navigate("/admin/accommodations");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Не удалось сохранить объект");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <div className="card admin-card">Загрузка...</div>;
  }

  return (
    <div className="admin-page">
      <section className="hero">
        <h1>{isEdit ? "Редактировать жильё" : "Добавить жильё"}</h1>
        <p>Заполни карточку объекта размещения для каталога Архыза.</p>
      </section>

      <form className="card admin-card admin-form" onSubmit={handleSubmit}>
        <div className="admin-toolbar">
          <div>
            <h2 style={{ margin: 0 }}>Карточка жилья</h2>
            <div className="help">
              {isEdit
                ? `ID: ${id}`
                : "Новый объект будет создан как карточка жилья"}
            </div>
          </div>

          <div className="admin-toolbar__actions">
            <Link className="btn" to="/admin/accommodations">
              Назад
            </Link>
            <button className="btn btn-primary" type="submit" disabled={saving}>
              {saving ? "Сохранение..." : "Сохранить"}
            </button>
          </div>
        </div>

        {error ? <div className="error admin-state">{error}</div> : null}

        <div className="admin-section">
          <h3>Основное</h3>
          <div className="admin-form-grid">
            <Field label="Тип">
              <select
                className="input"
                value={form.type}
                onChange={(e) =>
                  setField("type", e.target.value as AccommodationType)
                }
              >
                <option value="HOUSE">Домик</option>
                <option value="HOTEL">Отель</option>
                <option value="GUEST_HOUSE">Гостевой дом</option>
                <option value="ROOM">Комната</option>
                <option value="APARTMENT">Апартаменты</option>
              </select>
            </Field>

            <Field label="Статус">
              <select
                className="input"
                value={form.status}
                onChange={(e) =>
                  setField("status", e.target.value as PublicationStatus)
                }
              >
                <option value="DRAFT">Черновик</option>
                <option value="PUBLISHED">Опубликовано</option>
                <option value="ARCHIVED">Архив</option>
              </select>
            </Field>

            <Field label="Название">
              <input
                className="input"
                value={form.name}
                onChange={(e) => setField("name", e.target.value)}
                required
              />
            </Field>

            <Field
              label="Slug"
              hint={`Будет сохранено: ${generatedSlug || "—"}`}
            >
              <input
                className="input"
                value={form.slug}
                onChange={(e) => setField("slug", e.target.value)}
                placeholder="Можно оставить пустым"
              />
            </Field>
          </div>

          <Field label="Описание">
            <textarea
              className="input"
              rows={5}
              value={form.description}
              onChange={(e) => setField("description", e.target.value)}
            />
          </Field>

          <label className="admin-checkbox">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) => setField("isActive", e.target.checked)}
            />
            <span>Активно на сайте</span>
          </label>
        </div>

        <div className="admin-section">
          <h3>Локация и контакты</h3>
          <div className="admin-form-grid">
            <Field label="Адрес">
              <input
                className="input"
                value={form.address}
                onChange={(e) => setField("address", e.target.value)}
              />
            </Field>

            <Field label="Сайт">
              <input
                className="input"
                value={form.website}
                onChange={(e) => setField("website", e.target.value)}
              />
            </Field>

            <Field label="Широта">
              <input
                className="input"
                type="number"
                step="any"
                value={form.latitude}
                onChange={(e) => setField("latitude", e.target.value)}
              />
            </Field>

            <Field label="Долгота">
              <input
                className="input"
                type="number"
                step="any"
                value={form.longitude}
                onChange={(e) => setField("longitude", e.target.value)}
              />
            </Field>

            <Field label="Телефон">
              <input
                className="input"
                value={form.phone}
                onChange={(e) => setField("phone", e.target.value)}
              />
            </Field>

            <Field label="WhatsApp">
              <input
                className="input"
                value={form.whatsapp}
                onChange={(e) => setField("whatsapp", e.target.value)}
              />
            </Field>

            <Field label="Telegram">
              <input
                className="input"
                value={form.telegram}
                onChange={(e) => setField("telegram", e.target.value)}
              />
            </Field>
          </div>
        </div>

        <div className="admin-section">
          <h3>Стоимость и размещение</h3>
          <div className="admin-form-grid">
            <Field label="Цена за ночь">
              <input
                className="input"
                type="number"
                value={form.pricePerNight}
                onChange={(e) => setField("pricePerNight", e.target.value)}
              />
            </Field>

            <Field label="Валюта">
              <input
                className="input"
                value={form.currency}
                onChange={(e) => setField("currency", e.target.value)}
              />
            </Field>

            <Field label="Вместимость">
              <input
                className="input"
                type="number"
                value={form.capacity}
                onChange={(e) => setField("capacity", e.target.value)}
              />
            </Field>

            <Field label="Комнат">
              <input
                className="input"
                type="number"
                value={form.roomsCount}
                onChange={(e) => setField("roomsCount", e.target.value)}
              />
            </Field>

            <Field label="Спален">
              <input
                className="input"
                type="number"
                value={form.bedroomsCount}
                onChange={(e) => setField("bedroomsCount", e.target.value)}
              />
            </Field>

            <Field label="Ванных">
              <input
                className="input"
                type="number"
                value={form.bathroomsCount}
                onChange={(e) => setField("bathroomsCount", e.target.value)}
              />
            </Field>

            <Field label="Заезд">
              <select
                className="input"
                value={form.checkInTime}
                onChange={(e) => setField("checkInTime", e.target.value)}
              >
                <option value="">Не указано</option>
                {TIME_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Выезд">
              <select
                className="input"
                value={form.checkOutTime}
                onChange={(e) => setField("checkOutTime", e.target.value)}
              >
                <option value="">Не указано</option>
                {TIME_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Рейтинг" hint="Редакционная оценка Tripzon от 1 до 10">
              <input
                className="input"
                type="number"
                step="0.1"
                min="1"
                max="10"
                value={form.rating}
                onChange={(e) => {
                  const value = e.target.value;

                  if (value === "") {
                    setField("rating", "");
                    return;
                  }

                  const numeric = Number(value);

                  if (Number.isNaN(numeric)) {
                    return;
                  }

                  setField("rating", String(Math.min(10, Math.max(1, numeric))));
                }}
              />
            </Field>
          </div>
        </div>

        <div className="admin-section">
          <h3>Удобства</h3>
          <div className="admin-checks-grid">
            <label className="admin-checkbox">
              <input
                type="checkbox"
                checked={form.hasParking}
                onChange={(e) => setField("hasParking", e.target.checked)}
              />
              Парковка
            </label>

            <label className="admin-checkbox">
              <input
                type="checkbox"
                checked={form.hasWifi}
                onChange={(e) => setField("hasWifi", e.target.checked)}
              />
              Wi-Fi
            </label>

            <label className="admin-checkbox">
              <input
                type="checkbox"
                checked={form.hasKitchen}
                onChange={(e) => setField("hasKitchen", e.target.checked)}
              />
              Кухня
            </label>

            <label className="admin-checkbox">
              <input
                type="checkbox"
                checked={form.hasSauna}
                onChange={(e) => setField("hasSauna", e.target.checked)}
              />
              Сауна
            </label>

            <label className="admin-checkbox">
              <input
                type="checkbox"
                checked={form.petFriendly}
                onChange={(e) => setField("petFriendly", e.target.checked)}
              />
              Можно с животными
            </label>
          </div>
        </div>

        <div className="admin-toolbar__actions" style={{ justifyContent: "flex-end", marginTop: 24 }}>
          <Link className="btn" to="/admin/accommodations">
            Назад
          </Link>
          <button className="btn btn-primary" type="submit" disabled={saving}>
            {saving ? "Сохранение..." : "Сохранить"}
          </button>
        </div>
      </form>
    </div>
  );
}
