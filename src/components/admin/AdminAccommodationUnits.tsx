import { useEffect, useMemo, useState, type Dispatch, type SetStateAction } from "react";
import {
  accommodationUnitApi,
  type AccommodationUnitDto,
} from "../../api/accommodationUnitApi";
import { AdminImageManager } from "./AdminImageManager";
import "./AdminAccommodationUnits.css";

type Props = {
  accommodationId: number | string;
};

type UnitForm = {
  name: string;
  description: string;
  capacity: string;
  roomsCount: string;
  bedroomsCount: string;
  bathroomsCount: string;
  bedsDescription: string;
  areaSqMeters: string;
  pricePerNight: string;
  currency: string;
  quantity: string;
  isActive: boolean;
};

const emptyForm: UnitForm = {
  name: "",
  description: "",
  capacity: "",
  roomsCount: "",
  bedroomsCount: "",
  bathroomsCount: "",
  bedsDescription: "",
  areaSqMeters: "",
  pricePerNight: "",
  currency: "RUB",
  quantity: "1",
  isActive: true,
};

function toForm(unit: AccommodationUnitDto): UnitForm {
  return {
    name: unit.name ?? "",
    description: unit.description ?? "",
    capacity: unit.capacity == null ? "" : String(unit.capacity),
    roomsCount: unit.roomsCount == null ? "" : String(unit.roomsCount),
    bedroomsCount: unit.bedroomsCount == null ? "" : String(unit.bedroomsCount),
    bathroomsCount: unit.bathroomsCount == null ? "" : String(unit.bathroomsCount),
    bedsDescription: unit.bedsDescription ?? "",
    areaSqMeters: unit.areaSqMeters == null ? "" : String(unit.areaSqMeters),
    pricePerNight: unit.pricePerNight == null ? "" : String(unit.pricePerNight),
    currency: unit.currency ?? "RUB",
    quantity: unit.quantity == null ? "1" : String(unit.quantity),
    isActive: unit.isActive !== false,
  };
}

function numberOrNull(value: string): number | null {
  const trimmed = value.trim();
  return trimmed === "" ? null : Number(trimmed);
}

function toPayload(form: UnitForm): AccommodationUnitDto {
  return {
    name: form.name.trim(),
    description: form.description.trim() || null,
    capacity: numberOrNull(form.capacity),
    roomsCount: numberOrNull(form.roomsCount),
    bedroomsCount: numberOrNull(form.bedroomsCount),
    bathroomsCount: numberOrNull(form.bathroomsCount),
    bedsDescription: form.bedsDescription.trim() || null,
    areaSqMeters: numberOrNull(form.areaSqMeters),
    pricePerNight: numberOrNull(form.pricePerNight),
    currency: form.currency || "RUB",
    quantity: numberOrNull(form.quantity) ?? 1,
    isActive: form.isActive,
  };
}

function validate(form: UnitForm) {
  const errors: Record<string, string> = {};
  if (!form.name.trim()) errors.name = "Название варианта обязательно";

  const positive = [
    ["capacity", "Вместимость"],
    ["roomsCount", "Комнат"],
    ["bedroomsCount", "Спален"],
    ["bathroomsCount", "Ванных"],
    ["quantity", "Количество"],
  ] as const;

  for (const [key, label] of positive) {
    if (!form[key]) continue;
    const value = Number(form[key]);
    if (!Number.isFinite(value) || value < 1) errors[key] = `${label}: минимум 1`;
  }

  if (form.areaSqMeters && Number(form.areaSqMeters) <= 0) {
    errors.areaSqMeters = "Площадь должна быть больше 0";
  }
  if (form.pricePerNight && Number(form.pricePerNight) < 0) {
    errors.pricePerNight = "Цена не может быть отрицательной";
  }
  return errors;
}

const countOptions = Array.from({ length: 10 }, (_, index) => index + 1);

const UNIT_NAME_OPTIONS = [
  "Стандарт",
  "Стандарт двухместный",
  "Стандарт трёхместный",
  "Комфорт",
  "Комфорт двухместный",
  "Комфорт трёхместный",
  "Улучшенный",
  "Deluxe",
  "Полулюкс",
  "Люкс",
  "Семейный",
  "Семейный двухкомнатный",
  "Апартаменты",
  "Студия",
  "Дом целиком",
  "Коттедж целиком",
] as const;

const BED_OPTIONS = [
  "1 односпальная кровать",
  "2 односпальные кровати",
  "3 односпальные кровати",
  "1 двуспальная кровать",
  "1 двуспальная + 1 односпальная кровать",
  "1 двуспальная + 2 односпальные кровати",
  "1 двуспальная + 1 диван-кровать",
  "2 двуспальные кровати",
  "1 двухъярусная кровать",
  "2 двухъярусные кровати",
] as const;

function UnitEditor({
  form,
  setForm,
  errors,
}: {
  form: UnitForm;
  setForm: Dispatch<SetStateAction<UnitForm>>;
  errors: Record<string, string>;
}) {
  function set<K extends keyof UnitForm>(key: K, value: UnitForm[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  return (
    <div className="admin-unit-form-grid">
      <label className={errors.name ? "admin-field admin-field--error" : "admin-field"}>
        <span>Название варианта</span>
        <select
          className="input"
          value={UNIT_NAME_OPTIONS.includes(form.name as (typeof UNIT_NAME_OPTIONS)[number]) ? form.name : form.name ? "__CUSTOM__" : ""}
          onChange={(e) => set("name", e.target.value === "__CUSTOM__" ? "" : e.target.value)}
        >
          <option value="">Выберите вариант</option>
          {UNIT_NAME_OPTIONS.map((name) => <option key={name} value={name}>{name}</option>)}
          <option value="__CUSTOM__">Другое</option>
        </select>
        {(!UNIT_NAME_OPTIONS.includes(form.name as (typeof UNIT_NAME_OPTIONS)[number]) && form.name !== "") || form.name === "" ? (
          <input
            className="input admin-unit-custom-input"
            value={form.name}
            onChange={(e) => set("name", e.target.value)}
            placeholder="Введите своё название"
          />
        ) : null}
        {errors.name ? <small className="admin-field-error">{errors.name}</small> : null}
      </label>

      <label className="admin-field admin-unit-form-grid__wide">
        <span>Описание</span>
        <textarea className="input" rows={3} value={form.description} onChange={(e) => set("description", e.target.value)} />
      </label>

      {([
        ["capacity", "Гостей"],
        ["roomsCount", "Комнат"],
        ["bedroomsCount", "Спален"],
        ["bathroomsCount", "Ванных"],
      ] as const).map(([key, label]) => (
        <label className={errors[key] ? "admin-field admin-field--error" : "admin-field"} key={key}>
          <span>{label}</span>
          <select className="input" value={form[key]} onChange={(e) => set(key, e.target.value)}>
            <option value="">Не указано</option>
            {countOptions.map((value) => <option key={value} value={value}>{value}</option>)}
          </select>
          {errors[key] ? <small className="admin-field-error">{errors[key]}</small> : null}
        </label>
      ))}

      <label className="admin-field">
        <span>Спальные места</span>
        <select
          className="input"
          value={BED_OPTIONS.includes(form.bedsDescription as (typeof BED_OPTIONS)[number]) ? form.bedsDescription : form.bedsDescription ? "__CUSTOM__" : ""}
          onChange={(e) => set("bedsDescription", e.target.value === "__CUSTOM__" ? "" : e.target.value)}
        >
          <option value="">Не указано</option>
          {BED_OPTIONS.map((value) => <option key={value} value={value}>{value}</option>)}
          <option value="__CUSTOM__">Другое</option>
        </select>
        {(!BED_OPTIONS.includes(form.bedsDescription as (typeof BED_OPTIONS)[number]) && form.bedsDescription !== "") || form.bedsDescription === "" ? (
          <input
            className="input admin-unit-custom-input"
            value={form.bedsDescription}
            onChange={(e) => set("bedsDescription", e.target.value)}
            placeholder="Например: 1 двуспальная + 2 односпальные"
          />
        ) : null}
      </label>

      <label className={errors.areaSqMeters ? "admin-field admin-field--error" : "admin-field"}>
        <span>Площадь, м²</span>
        <input className="input" type="number" min="0.1" step="0.1" value={form.areaSqMeters} onChange={(e) => set("areaSqMeters", e.target.value)} />
        {errors.areaSqMeters ? <small className="admin-field-error">{errors.areaSqMeters}</small> : null}
      </label>

      <label className={errors.pricePerNight ? "admin-field admin-field--error" : "admin-field"}>
        <span>Цена за ночь</span>
        <input className="input" type="number" min="0" step="100" value={form.pricePerNight} onChange={(e) => set("pricePerNight", e.target.value)} />
        {errors.pricePerNight ? <small className="admin-field-error">{errors.pricePerNight}</small> : null}
      </label>

      <label className="admin-field">
        <span>Валюта</span>
        <select className="input" value={form.currency} onChange={(e) => set("currency", e.target.value)}>
          <option value="RUB">RUB</option>
        </select>
      </label>

      <label className={errors.quantity ? "admin-field admin-field--error" : "admin-field"}>
        <span>Количество номеров / объектов этого типа</span>
        <select className="input" value={form.quantity} onChange={(e) => set("quantity", e.target.value)}>
          {countOptions.map((value) => <option key={value} value={value}>{value}</option>)}
        </select>
        <small className="admin-field-hint">Например: 8 одинаковых номеров «Стандарт». Для отдельного дома или квартиры — 1.</small>
        {errors.quantity ? <small className="admin-field-error">{errors.quantity}</small> : null}
      </label>

      <label className="admin-checkbox admin-unit-active">
        <input type="checkbox" checked={form.isActive} onChange={(e) => set("isActive", e.target.checked)} />
        Активен
      </label>
    </div>
  );
}

export function AdminAccommodationUnits({ accommodationId }: Props) {
  const [units, setUnits] = useState<AccommodationUnitDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [creating, setCreating] = useState(false);
  const [createForm, setCreateForm] = useState<UnitForm>(emptyForm);
  const [createErrors, setCreateErrors] = useState<Record<string, string>>({});
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editForm, setEditForm] = useState<UnitForm>(emptyForm);
  const [editErrors, setEditErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const activeCount = useMemo(() => units.filter((unit) => unit.isActive !== false).length, [units]);

  async function load() {
    setLoading(true);
    setError("");
    try {
      setUnits(await accommodationUnitApi.getAdmin(accommodationId));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Не удалось загрузить варианты размещения");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(); }, [accommodationId]);

  async function createUnit() {
    const errors = validate(createForm);
    if (Object.keys(errors).length) {
      setCreateErrors(errors);
      return;
    }
    setSaving(true);
    setError("");
    try {
      const created = await accommodationUnitApi.create(accommodationId, toPayload(createForm));
      setCreateForm(emptyForm);
      setCreateErrors({});
      setCreating(false);
      await load();
      if (created.id) {
        setEditingId(created.id);
        setEditForm(toForm(created));
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Не удалось создать вариант");
    } finally {
      setSaving(false);
    }
  }

  async function saveEdit() {
    if (!editingId) return;
    const errors = validate(editForm);
    if (Object.keys(errors).length) {
      setEditErrors(errors);
      return;
    }
    setSaving(true);
    setError("");
    try {
      await accommodationUnitApi.update(editingId, toPayload(editForm));
      setEditingId(null);
      setEditErrors({});
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Не удалось сохранить вариант");
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(unit: AccommodationUnitDto) {
    if (!unit.id) return;
    setError("");
    try {
      if (unit.isActive === false) await accommodationUnitApi.restore(unit.id);
      else await accommodationUnitApi.remove(unit.id);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Не удалось изменить статус варианта");
    }
  }

  return (
    <section className="admin-section admin-units-section">
      <div className="admin-units-heading">
        <div>
          <h3>Варианты размещения</h3>
          <p className="help">Номера, апартаменты или варианты внутри этого объекта. Для каждого варианта можно указать параметры, цену и отдельные фотографии.</p>
        </div>
        <div className="admin-units-heading__actions">
          <span>{activeCount} активных · {units.length} всего</span>
          <button type="button" className="btn btn-primary" onClick={() => setCreating((value) => !value)}>
            {creating ? "Отменить" : "+ Добавить вариант"}
          </button>
        </div>
      </div>

      {error ? <div className="error admin-state">{error}</div> : null}

      {creating ? (
        <div className="admin-unit-editor admin-unit-editor--new">
          <h4>Новый вариант размещения</h4>
          <UnitEditor form={createForm} setForm={setCreateForm} errors={createErrors} />
          <div className="admin-unit-actions">
            <button type="button" className="btn" onClick={() => { setCreating(false); setCreateErrors({}); }}>Отменить</button>
            <button type="button" className="btn btn-primary" disabled={saving} onClick={createUnit}>{saving ? "Сохранение..." : "Создать вариант"}</button>
          </div>
        </div>
      ) : null}

      {loading ? <div className="help">Загрузка вариантов...</div> : null}
      {!loading && units.length === 0 ? <div className="admin-units-empty">Пока нет вариантов размещения. Для отдельного дома это нормально; для отеля или гостевого дома можно добавить типы номеров.</div> : null}

      <div className="admin-unit-list">
        {units.map((unit) => {
          const editing = unit.id === editingId;
          return (
            <article className={`admin-unit-card${unit.isActive === false ? " is-inactive" : ""}`} key={unit.id ?? unit.name}>
              <div className="admin-unit-card__summary">
                <div className="admin-unit-card__image">
                  {unit.mainImageUrl ? <img src={unit.mainImageUrl} alt={unit.name} /> : <span>Нет фото</span>}
                </div>
                <div className="admin-unit-card__content">
                  <div className="admin-unit-card__title-row">
                    <div>
                      <h4>{unit.name}</h4>
                      <span className={unit.isActive === false ? "admin-unit-status is-off" : "admin-unit-status"}>{unit.isActive === false ? "Неактивен" : "Активен"}</span>
                    </div>
                    <strong>{unit.pricePerNight != null ? `${new Intl.NumberFormat("ru-RU").format(unit.pricePerNight)} ₽` : "Цена не указана"}</strong>
                  </div>
                  <div className="admin-unit-facts">
                    {unit.capacity ? <span>до {unit.capacity} гостей</span> : null}
                    {unit.roomsCount ? <span>{unit.roomsCount} комн.</span> : null}
                    {unit.bedroomsCount ? <span>{unit.bedroomsCount} спальн.</span> : null}
                    {unit.areaSqMeters ? <span>{unit.areaSqMeters} м²</span> : null}
                    <span>номеров / объектов: {unit.quantity ?? 1}</span>
                  </div>
                  {unit.bedsDescription ? <p>{unit.bedsDescription}</p> : null}
                </div>
              </div>

              <div className="admin-unit-card__buttons">
                <button type="button" className="btn" onClick={() => {
                  if (!unit.id) return;
                  setEditingId(editing ? null : unit.id);
                  setEditForm(toForm(unit));
                  setEditErrors({});
                }}>{editing ? "Свернуть" : "Редактировать и фото"}</button>
                <button type="button" className="btn" onClick={() => void toggleActive(unit)}>{unit.isActive === false ? "Восстановить" : "Отключить"}</button>
              </div>

              {editing && unit.id ? (
                <div className="admin-unit-card__editor">
                  <UnitEditor form={editForm} setForm={setEditForm} errors={editErrors} />
                  <div className="admin-unit-actions">
                    <button type="button" className="btn" onClick={() => setEditingId(null)}>Отменить</button>
                    <button type="button" className="btn btn-primary" disabled={saving} onClick={saveEdit}>{saving ? "Сохранение..." : "Сохранить вариант"}</button>
                  </div>
                  <AdminImageManager entityType="ACCOMMODATION_UNIT" entityId={unit.id} aspect={16 / 9} recommendedSize="1600×900" />
                </div>
              ) : null}
            </article>
          );
        })}
      </div>
    </section>
  );
}
