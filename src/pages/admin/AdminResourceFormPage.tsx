import { useResort } from "../../api/resort";
import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { adminCrudApi, type AdminRecord } from "../../api/adminCrudApi";
import {
  getAdminResource,
  type AdminFieldConfig,
  type AdminResourceConfig,
} from "./resourceConfigs";
import { AdminImageManager, type PendingUploadImage } from "../../components/admin/AdminImageManager";
import { adminImageApi, type ImageEntityType } from "../../api/adminImageApi";
import { AdminAccommodationUnits } from "../../components/admin/AdminAccommodationUnits";
import { KCHR_DISTRICTS, KCHR_REGION, RUSSIA } from "./kchrGeography";

type FormState = Record<string, string | boolean | string[]>;
type FormErrors = Record<string, string>;

type Section = {
  title: string;
  fields: AdminFieldConfig[];
};

function emptyValue(field: AdminFieldConfig): string | boolean | string[] {
  if (field.type === "boolean") return false;
  if (field.type === "multiselect") return [];
  if (field.type === "select") return field.options?.[0]?.value ?? "";
  return "";
}

function createInitialForm(config: AdminResourceConfig): FormState {
  return config.fields.reduce<FormState>((acc, field) => {
    acc[field.name] = emptyValue(field);
    return acc;
  }, {});
}

function valueToFormValue(
  field: AdminFieldConfig,
  value: unknown,
): string | boolean | string[] {
  if (field.type === "boolean") return Boolean(value);
  if (field.type === "multiselect") return Array.isArray(value) ? value.map(String) : [];
  if (value === null || value === undefined) return "";

  if (field.type === "datetime-local" && typeof value === "string") {
    return value.length >= 16 ? value.slice(0, 16) : value;
  }

  if ((field.type === "time" || field.type === "hour") && typeof value === "string") {
    return value.length >= 5 ? value.slice(0, 5) : value;
  }

  return String(value);
}

function toPayload(config: AdminResourceConfig, form: FormState): AdminRecord {
  return config.fields.reduce<AdminRecord>((acc, field) => {
    const value = form[field.name];

    if (field.type === "boolean") {
      acc[field.name] = Boolean(value);
      return acc;
    }

    if (field.type === "multiselect") {
      acc[field.name] = Array.isArray(value) ? value : [];
      return acc;
    }

    if (typeof value !== "string") {
      acc[field.name] = value;
      return acc;
    }

    const trimmed = value.trim();

    if (field.type === "number" || field.valueType === "number") {
      acc[field.name] = trimmed === "" ? null : Number(trimmed);
      return acc;
    }

    acc[field.name] = trimmed === "" ? null : trimmed;
    return acc;
  }, {});
}

function validateForm(config: AdminResourceConfig, form: FormState): FormErrors {
  const errors: FormErrors = {};

  for (const field of config.fields) {
    const rawValue = form[field.name];
    const stringValue = typeof rawValue === "string" ? rawValue.trim() : "";

    if (field.required && (rawValue === false || stringValue === "")) {
      errors[field.name] = `Поле «${field.label}» обязательно`;
      continue;
    }

    const isNumeric = field.type === "number" || field.valueType === "number";
    if (!isNumeric || stringValue === "") continue;

    const numberValue = Number(stringValue);

    if (!Number.isFinite(numberValue)) {
      errors[field.name] = `В поле «${field.label}» нужно указать число`;
      continue;
    }

    if (field.min !== undefined && numberValue < field.min) {
      errors[field.name] = `Минимальное значение: ${field.min}`;
    }

    if (field.max !== undefined && numberValue > field.max) {
      errors[field.name] = `Максимальное значение: ${field.max}`;
    }
  }

  return errors;
}

function groupSections(fields: AdminFieldConfig[]): Section[] {
  const sections = new Map<string, AdminFieldConfig[]>();

  fields.forEach((field) => {
    if (field.hidden) return;
    const title = field.section ?? "Основное";
    const list = sections.get(title) ?? [];
    list.push(field);
    sections.set(title, list);
  });

  return Array.from(sections.entries()).map(([title, sectionFields]) => ({
    title,
    fields: sectionFields,
  }));
}

function renderField(
  field: AdminFieldConfig,
  value: string | boolean | string[],
  onChange: (
    event: ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >,
  ) => void,
  hasError = false,
  onMultiChange?: (fieldName: string, optionValue: string, checked: boolean) => void,
) {
  if (field.type === "textarea") {
    return (
      <textarea
        className={`input${hasError ? " admin-input-error" : ""}`}
        aria-invalid={hasError}
        name={field.name}
        value={String(value)}
        required={field.required}
        onChange={onChange}
        rows={5}
      />
    );
  }

  if (field.type === "select") {
    return (
      <select
        className={`input${hasError ? " admin-input-error" : ""}`}
        aria-invalid={hasError}
        name={field.name}
        value={String(value)}
        required={field.required}
        onChange={onChange}
      >
        {(field.options ?? []).map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    );
  }

  if (field.type === "multiselect") {
    const selected = Array.isArray(value) ? value : [];
    return (
      <div className={`admin-multiselect${hasError ? " admin-input-error" : ""}`} data-field-name={field.name}>
        {(field.options ?? []).map((option) => (
          <label className="admin-checkbox" key={option.value}>
            <input
              type="checkbox"
              name={field.name}
              value={option.value}
              checked={selected.includes(option.value)}
              onChange={(event) =>
                onMultiChange?.(field.name, option.value, event.target.checked)
              }
            />
            {option.label}
          </label>
        ))}
      </div>
    );
  }

  if (field.type === "hour") {
    return (
      <select
        className={`input${hasError ? " admin-input-error" : ""}`}
        aria-invalid={hasError}
        name={field.name}
        value={String(value)}
        required={field.required}
        onChange={onChange}
      >
        <option value="">Не указано</option>
        {Array.from({ length: 13 }, (_, index) => {
          const hour = index + 10;
          const hourValue = `${String(hour).padStart(2, "0")}:00`;
          return (
            <option key={hourValue} value={hourValue}>
              {hourValue}
            </option>
          );
        })}
      </select>
    );
  }

  if (field.type === "boolean") {
    return (
      <label className="admin-checkbox">
        <input
          name={field.name}
          type="checkbox"
          checked={Boolean(value)}
          onChange={onChange}
        />
        {field.label}
      </label>
    );
  }

  return (
    <input
      className={`input${hasError ? " admin-input-error" : ""}`}
      aria-invalid={hasError}
      name={field.name}
      type={field.type}
      min={field.type === "number" ? field.min : undefined}
      max={field.type === "number" ? field.max : undefined}
      step={field.type === "number" ? field.step ?? "any" : undefined}
      value={String(value)}
      required={field.required}
      onChange={onChange}
    />
  );
}

type ImageSettings = {
  entityType: ImageEntityType;
  aspect: number;
  recommendedSize: string;
};

function getImageSettings(resourcePath: string): ImageSettings | null {
  switch (resourcePath) {
    case "accommodations":
      return {
        entityType: "ACCOMMODATION",
        aspect: 16 / 9,
        recommendedSize: "1920×1080",
      };

    case "instructors":
      return {
        entityType: "INSTRUCTOR",
        aspect: 1,
        recommendedSize: "1200×1200",
      };

    case "rental-points":
      return {
        entityType: "RENTAL_POINT",
        aspect: 16 / 9,
        recommendedSize: "1920×1080",
      };

    case "food-places":
      return {
        entityType: "FOOD_PLACE",
        aspect: 16 / 9,
        recommendedSize: "1920×1080",
      };

    case "activities":
      return {
        entityType: "ACTIVITY",
        aspect: 16 / 9,
        recommendedSize: "1920×1080",
      };

    case "ski-slopes":
      return {
        entityType: "SKI_SLOPE",
        aspect: 16 / 9,
        recommendedSize: "1920×1080",
      };

    case "places":
      return {
        entityType: "PLACE",
        aspect: 16 / 9,
        recommendedSize: "1920×1080",
      };

    case "transport-services":
      return {
        entityType: "TRANSPORT_SERVICE",
        aspect: 16 / 9,
        recommendedSize: "1920×1080",
      };

    case "events":
      return {
        entityType: "EVENT",
        aspect: 16 / 9,
        recommendedSize: "1920×1080",
      };

    case "info-articles":
      return {
        entityType: "INFO_ARTICLE",
        aspect: 16 / 9,
        recommendedSize: "1920×1080",
      };

    default:
      return null;
  }
}



type AddressParts = {
  country: string;
  region: string;
  district: string;
  locality: string;
  area: string;
  street: string;
  houseNumber: string;
  postalCode: string;
  landmark: string;
};

const DEFAULT_ADDRESS_PARTS: AddressParts = {
  country: RUSSIA,
  region: KCHR_REGION,
  district: "",
  locality: "",
  area: "",
  street: "",
  houseNumber: "",
  postalCode: "",
  landmark: "",
};

function buildAddress(parts: AddressParts) {
  const streetAndHouse = [parts.street.trim(), parts.houseNumber.trim()]
    .filter(Boolean)
    .join(", ");

  const core = [
    streetAndHouse,
    parts.area.trim(),
    parts.locality.trim(),
    parts.district.trim(),
    parts.region.trim(),
    parts.postalCode.trim(),
    parts.country.trim(),
  ].filter(Boolean);

  const base = core.join(", ");
  const landmark = parts.landmark.trim();
  return landmark ? `${base}${base ? ". " : ""}Ориентир: ${landmark}` : base;
}

export function AdminResourceFormPage() {
  const { resourceKey, id } = useParams();
  const config = getAdminResource(resourceKey);
  const { resort, resorts } = useResort();
  const navigate = useNavigate();
  const isEdit = Boolean(id && id !== "new");

  const [form, setForm] = useState<FormState>(() =>
    config ? createInitialForm(config) : {},
  );
  const [loading, setLoading] = useState(Boolean(isEdit));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FormErrors>({});
  const [pendingImages, setPendingImages] = useState<PendingUploadImage[]>([]);
  const [addressParts, setAddressParts] = useState<AddressParts>(DEFAULT_ADDRESS_PARTS);
  const imageSettings = config ? getImageSettings(config.path) : null;

  useEffect(() => {
    if (!config) return;
    const activeConfig = config;

    setForm({ ...createInitialForm(activeConfig), ...(activeConfig.fields.some(field => field.name === "resortCode") ? { resortCode: resort.code } : {}) });
    if (activeConfig.path === "accommodations" && !isEdit) {
      setAddressParts({ ...DEFAULT_ADDRESS_PARTS, locality: resort.name, district: resort.code === "arkhyz" ? "Зеленчукский район" : resort.code === "dombay" ? "Карачаевский городской округ" : "" });
    }

    if (!isEdit || !id) {
      setLoading(false);
      return;
    }

    const activeId: string = id;

    async function loadItem() {
      setLoading(true);
      setError(null);
      setFieldErrors({});

      try {
        const data = await adminCrudApi.getById(activeConfig.path, activeId);
        const nextForm = createInitialForm(activeConfig);

        activeConfig.fields.forEach((field) => {
          nextForm[field.name] = valueToFormValue(field, data[field.name]);
        });

        setForm(nextForm);

        if (activeConfig.path === "accommodations") {
          setAddressParts({
            country: typeof data.country === "string" && data.country.trim() ? data.country.trim() : DEFAULT_ADDRESS_PARTS.country,
            region: typeof data.region === "string" && data.region.trim() ? data.region.trim() : DEFAULT_ADDRESS_PARTS.region,
            district: typeof data.district === "string" && data.district.trim() ? data.district.trim() : DEFAULT_ADDRESS_PARTS.district,
            locality: typeof data.locality === "string" && data.locality.trim() ? data.locality.trim() : DEFAULT_ADDRESS_PARTS.locality,
            area: typeof data.area === "string" ? data.area : "",
            street: typeof data.street === "string" ? data.street : "",
            houseNumber: typeof data.houseNumber === "string" ? data.houseNumber : "",
            postalCode: typeof data.postalCode === "string" ? data.postalCode : "",
            landmark: typeof data.landmark === "string" ? data.landmark : "",
          });
        }
      } catch (e) {
        setError(
          e instanceof Error ? e.message : "Не удалось загрузить запись",
        );
      } finally {
        setLoading(false);
      }
    }

    void loadItem();
  }, [config, id, isEdit]);

  function handleChange(
    event: ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >,
  ) {
    const { name, type } = event.target;
    const value =
      type === "checkbox" && "checked" in event.target
        ? event.target.checked
        : event.target.value;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
    if (name === "resortCode" && !isEdit && config?.path === "accommodations") {
      const selected = resorts.find(item => item.code === value);
      if (selected) setAddressParts({ ...DEFAULT_ADDRESS_PARTS, locality: selected.name, district: selected.code === "arkhyz" ? "Зеленчукский район" : selected.code === "dombay" ? "Карачаевский городской округ" : "" });
    }

    setFieldErrors((prev) => {
      if (!prev[name]) return prev;
      const next = { ...prev };
      delete next[name];
      return next;
    });
  }

  function handleMultiChange(fieldName: string, optionValue: string, checked: boolean) {
    setForm((prev) => {
      const current = Array.isArray(prev[fieldName]) ? (prev[fieldName] as string[]) : [];
      const next = checked
        ? Array.from(new Set([...current, optionValue]))
        : current.filter((value) => value !== optionValue);

      return { ...prev, [fieldName]: next };
    });

    setFieldErrors((prev) => {
      if (!prev[fieldName]) return prev;
      const next = { ...prev };
      delete next[fieldName];
      return next;
    });
  }


  function updateAddressPart(field: keyof AddressParts, value: string) {
    setAddressParts((current) => {
      const next = { ...current, [field]: value };
      setForm((prev) => ({
        ...prev,
        address: buildAddress(next),
        country: next.country,
        region: next.region,
        district: next.district,
        locality: next.locality,
        area: next.area,
        street: next.street,
        houseNumber: next.houseNumber,
        postalCode: next.postalCode,
        landmark: next.landmark,
      }));
      return next;
    });
  }

  function changeDistrict(value: string) {
    const district = KCHR_DISTRICTS.find((item) => item.name === value);
    const locality = district?.localities[0]?.name ?? "";
    const area = district?.localities[0]?.areas?.[0] ?? "";
    setAddressParts((current) => {
      const next = { ...current, district: value, locality, area };
      setForm((prev) => ({ ...prev, address: buildAddress(next), district: value, locality, area }));
      return next;
    });
  }

  function changeLocality(value: string) {
    const district = KCHR_DISTRICTS.find((item) => item.name === addressParts.district);
    const locality = district?.localities.find((item) => item.name === value);
    const area = locality?.areas?.[0] ?? "";
    setAddressParts((current) => {
      const next = { ...current, locality: value, area };
      setForm((prev) => ({ ...prev, address: buildAddress(next), locality: value, area }));
      return next;
    });
  }

  const selectedDistrict = KCHR_DISTRICTS.find((item) => item.name === addressParts.district);
  const localityOptions = selectedDistrict?.localities ?? [];
  const selectedLocality = localityOptions.find((item) => item.name === addressParts.locality);
  const areaOptions = selectedLocality?.areas ?? [];

  function applyStructuredAddress() {
    setForm((prev) => ({
      ...prev,
      address: buildAddress(addressParts),
      country: addressParts.country,
      region: addressParts.region,
      district: addressParts.district,
      locality: addressParts.locality,
      area: addressParts.area,
      street: addressParts.street,
      houseNumber: addressParts.houseNumber,
      postalCode: addressParts.postalCode,
      landmark: addressParts.landmark,
    }));
  }

  function yandexMapsHref() {
    const address = String(buildAddress(addressParts) || form.address || "").trim();
    if (!address) return "https://yandex.ru/maps/";
    return `https://yandex.ru/maps/?text=${encodeURIComponent(address)}`;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!config) return;

    const validationErrors = validateForm(config, form);
    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors);
      setError("Проверьте выделенные поля — ниже каждого указано, что нужно исправить.");

      const firstInvalidField = Object.keys(validationErrors)[0];
      requestAnimationFrame(() => {
        document.querySelector<HTMLElement>(`[name="${firstInvalidField}"]`)?.focus();
        document.querySelector<HTMLElement>(`[name="${firstInvalidField}"]`)?.scrollIntoView({
          behavior: "smooth",
          block: "center",
        });
      });
      return;
    }

    setSaving(true);
    setError(null);
    setFieldErrors({});

    try {
      const payload = toPayload(config, form);

      if (isEdit && id) {
        await adminCrudApi.update(config.path, id, payload);
        navigate(config.listPath);
      } else {
        const created = await adminCrudApi.create(config.path, payload);
        const createdId = created.id;

        if (pendingImages.length > 0 && imageSettings && createdId !== null && createdId !== undefined) {
          for (let index = 0; index < pendingImages.length; index += 1) {
            const image = pendingImages[index];
            await adminImageApi.uploadImage({
              entityType: imageSettings.entityType,
              entityId: String(createdId),
              file: image.file,
              altText: image.altText,
              mainImage: image.mainImage && index === 0,
            });
          }
        }

        if (config.path === "accommodations" && createdId !== null && createdId !== undefined) {
          navigate(config.editPath(createdId), { replace: true });
          return;
        }

        navigate(config.listPath);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Не удалось сохранить запись");
    } finally {
      setSaving(false);
    }
  }

  if (!config) {
    return (
      <section className="card admin-card">
        <h1>Раздел не найден</h1>
        <Link className="btn" to="/admin">
          Вернуться в админку
        </Link>
      </section>
    );
  }

  if (loading) {
    return <div className="card admin-card">Загрузка...</div>;
  }

  return (
    <div className="admin-page">
      <section className="hero">
        <h1>{isEdit ? config.editTitle : config.createTitle}</h1>
        <p>{config.description}</p>
      </section>

      <form className="card admin-card admin-form" onSubmit={handleSubmit} noValidate>
        <div className="admin-toolbar">
          <div>
            <h2 style={{ margin: 0 }}>
              {isEdit ? "Редактирование" : "Создание"}
            </h2>
            <div className="help">
              Поля, оставленные пустыми, отправляются как null.
            </div>
          </div>

          <div className="admin-toolbar__actions">
            <Link className="btn" to={config.listPath}>
              Назад
            </Link>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? "Сохранение..." : "Сохранить"}
            </button>
          </div>
        </div>

        {error ? <div className="error admin-state">{error}</div> : null}

        {groupSections(config.fields).map((section) => (
          <div className="admin-section" key={section.title}>
            <h3>{section.title}</h3>
            <div className="admin-form-grid">
              {section.fields.map((field) => {
                const fieldError = fieldErrors[field.name];

                return (
                  <label
                    className={`admin-field${fieldError ? " admin-field--error" : ""}`}
                    key={field.name}
                  >
                    {field.type === "boolean" ? null : <span>{field.label}</span>}
                    {renderField(
                      field.name === "resortCode" ? { ...field, options: resorts.map(item => ({ value: item.code, label: item.name })) } : field,
                      form[field.name] ?? emptyValue(field),
                      handleChange,
                      Boolean(fieldError),
                      handleMultiChange,
                    )}
                    {fieldError ? (
                      <small className="admin-field-error">{fieldError}</small>
                    ) : field.hint ? (
                      <small>{field.hint}</small>
                    ) : null}
                  </label>
                );
              })}
            </div>
          </div>
        ))}


        {config.path === "accommodations" ? (
          <section className="admin-section admin-location-editor">
            <div className="admin-location-editor__heading">
              <div>
                <h3>Адрес</h3>
                <p className="help">
                  Заполните адрес по частям. Район — административный район, а «Местность» — курортная зона или локальное название, например Романтик.
                </p>
              </div>
              <a
                className="btn"
                href={yandexMapsHref()}
                target="_blank"
                rel="noreferrer"
              >
                Проверить на Яндекс Картах
              </a>
            </div>

            <div className="admin-address-grid">
              <label className="admin-field">
                <span>Страна</span>
                <select className="input" value={addressParts.country} onChange={(event) => updateAddressPart("country", event.target.value)}><option value={RUSSIA}>Россия</option></select>
              </label>
              <label className="admin-field">
                <span>Регион</span>
                <select className="input" value={addressParts.region} onChange={(event) => updateAddressPart("region", event.target.value)}><option value={KCHR_REGION}>Карачаево-Черкесская Республика</option></select>
              </label>
              <label className="admin-field">
                <span>Район</span>
                <select className="input" value={addressParts.district} onChange={(event) => changeDistrict(event.target.value)}>
                  {KCHR_DISTRICTS.map((district) => <option key={district.name} value={district.name}>{district.name}</option>)}
                </select>
              </label>
              <label className="admin-field">
                <span>Населённый пункт</span>
                <select className="input" value={addressParts.locality} onChange={(event) => changeLocality(event.target.value)}>
                  {localityOptions.map((locality) => <option key={locality.name} value={locality.name}>{locality.name}</option>)}
                  <option value="Другое">Другое</option>
                </select>
              </label>
              <label className="admin-field">
                <span>Местность</span>
                <select className="input" value={addressParts.area} onChange={(event) => updateAddressPart("area", event.target.value)}>
                  <option value="">Не указано</option>
                  {areaOptions.map((area) => <option key={area} value={area}>{area}</option>)}
                  <option value="Другое">Другое</option>
                </select>
              </label>
              <label className="admin-field">
                <span>Улица</span>
                <input className="input" value={addressParts.street} onChange={(event) => updateAddressPart("street", event.target.value)} placeholder="Например, ул. Ленина" />
              </label>
              <label className="admin-field">
                <span>Дом / строение</span>
                <input className="input" value={addressParts.houseNumber} onChange={(event) => updateAddressPart("houseNumber", event.target.value)} placeholder="Например, 10А" />
              </label>
              <label className="admin-field">
                <span>Почтовый индекс</span>
                <input className="input" value={addressParts.postalCode} onChange={(event) => updateAddressPart("postalCode", event.target.value.replace(/[^0-9]/g, ""))} inputMode="numeric" />
              </label>
              <label className="admin-field admin-address-grid__wide">
                <span>Ориентир</span>
                <input className="input" value={addressParts.landmark} onChange={(event) => updateAddressPart("landmark", event.target.value)} placeholder="Например, 300 м от канатной дороги" />
              </label>
            </div>

            <div className="admin-address-preview">
              <div>
                <strong>Адрес для отображения</strong>
                <span>{String(form.address || "Адрес пока не заполнен")}</span>
              </div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <button type="button" className="btn" onClick={applyStructuredAddress}>Обновить адрес</button>
                <a className="btn" href={yandexMapsHref()} target="_blank" rel="noreferrer">Показать на карте</a>
              </div>
            </div>
          </section>
        ) : null}

        {imageSettings ? (
          <AdminImageManager
            entityType={imageSettings.entityType}
            entityId={isEdit && id ? Number(id) : undefined}
            aspect={imageSettings.aspect}
            recommendedSize={imageSettings.recommendedSize}
            onPendingImagesChange={setPendingImages}
          />
        ) : null}

        {config.path === "accommodations" && isEdit && id ? (
          <AdminAccommodationUnits accommodationId={id} />
        ) : config.path === "accommodations" ? (
          <section className="admin-section">
            <h3>Варианты размещения</h3>
            <p className="help">Сначала сохраните объект жилья. После первого сохранения здесь можно будет добавить номера, апартаменты или другие варианты размещения и загрузить каждому отдельные фотографии.</p>
          </section>
        ) : null}

        <div className="admin-form-bottom-actions">
          <Link className="btn" to={config.listPath}>
            Назад
          </Link>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? "Сохранение..." : "Сохранить"}
          </button>
        </div>
      </form>
    </div>
  );
}
