import { useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FiEye, FiEyeOff, FiCheckCircle } from "react-icons/fi";
import { getCountries, getCountryCallingCode, parsePhoneNumberFromString, validatePhoneNumberLength } from "libphonenumber-js/max";
import type { CountryCode } from "libphonenumber-js";
import { authApi } from "../api/authApi";
import type { RegisterRequest } from "../api/authApi";
import "./RegisterPage.css";

type FormValues = Omit<RegisterRequest, "birthDate" | "phoneNumber" | "phoneCountry"> & {
  day: string;
  month: string;
  year: string;
  phoneNumber: string;
  phoneCountry: CountryCode;
};
type Field = keyof FormValues | "birthDate" | "global";
type Errors = Partial<Record<Field, string>>;
const initialValues: FormValues = { lastName: "", firstName: "", middleName: "", email: "", password: "", confirmPassword: "", gender: "", location: "", day: "", month: "", year: "", phoneNumber: "", phoneCountry: "RU" };
const regionNames = new Intl.DisplayNames(["ru"], { type: "region" });
const countries = getCountries().map(code => ({ code, name: regionNames.of(code) ?? code, prefix: `+${getCountryCallingCode(code)}` })).sort((a, b) => a.name.localeCompare(b.name, "ru"));
const months = ["Январь", "Февраль", "Март", "Апрель", "Май", "Июнь", "Июль", "Август", "Сентябрь", "Октябрь", "Ноябрь", "Декабрь"];
const namePattern = /^[\p{L}\p{M}]+(?:[ '’-][\p{L}\p{M}]+)*$/u;
const emailPattern = /^(?!.*\.\.)[A-Za-z0-9+_-]+(?:\.[A-Za-z0-9+_-]+)*@(?:[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?\.)+[A-Za-z]{2,63}$/;
const fieldOrder: Field[] = ["lastName", "firstName", "middleName", "birthDate", "gender", "location", "phoneCountry", "phoneNumber", "email", "password", "confirmPassword"];

function dateOfBirth(values: FormValues) {
  if (!values.day || !values.month || !values.year) return "";
  const year = Number(values.year), month = Number(values.month), day = Number(values.day);
  const date = new Date(year, month - 1, day);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return "";
  return `${values.year}-${values.month.padStart(2, "0")}-${values.day.padStart(2, "0")}`;
}

function validate(values: FormValues): Errors {
  const errors: Errors = {};
  for (const [field, title] of [["lastName", "фамилию"], ["firstName", "имя"], ["middleName", "отчество"]] as const) {
    const value = values[field].trim();
    if (!value && field !== "middleName") errors[field] = `Введите ${title}`;
    else if (value && (value.length > 50 || !namePattern.test(value))) errors[field] = "До 50 символов: буквы, пробел, дефис или апостроф";
  }
  const birthDate = dateOfBirth(values);
  if (!birthDate) errors.birthDate = "Укажите корректную дату рождения";
  else {
    const now = new Date();
    let age = now.getFullYear() - Number(values.year);
    if (now.getMonth() + 1 < Number(values.month) || (now.getMonth() + 1 === Number(values.month) && now.getDate() < Number(values.day))) age--;
    if (age < 8 || age > 100) errors.birthDate = "Возраст должен быть от 8 до 100 лет";
  }
  if (!values.gender) errors.gender = "Выберите пол";
  if (!values.location.trim() || values.location.trim().length > 50) errors.location = "Укажите город (до 50 символов)";
  if (values.phoneNumber.trim()) {
    const phone = parsePhoneNumberFromString(values.phoneNumber, values.phoneCountry);
    const length = validatePhoneNumberLength(values.phoneNumber, values.phoneCountry);
    if (length === "TOO_SHORT") errors.phoneNumber = "Номер слишком короткий для выбранной страны";
    else if (length === "TOO_LONG") errors.phoneNumber = "Номер слишком длинный для выбранной страны";
    else if (!phone?.isValid() || (phone.country && phone.country !== values.phoneCountry)) errors.phoneNumber = "Проверьте номер и выбранную страну";
  }
  const email = values.email.trim();
  if (email.length > 254 || !emailPattern.test(email)) errors.email = "Введите корректный email, например name@example.com";
  if (values.password.length < 8 || !values.password.trim()) errors.password = "Не менее 8 символов";
  else if (new TextEncoder().encode(values.password).length > 72) errors.password = "Пароль слишком длинный (максимум 72 байта UTF-8)";
  if (!values.confirmPassword) errors.confirmPassword = "Повторите пароль";
  else if (values.password !== values.confirmPassword) errors.confirmPassword = "Пароли не совпадают";
  return errors;
}

function FormField({ id, label, error, hint, children, wide = false }: { id: string; label: string; error?: string; hint?: string; children: ReactNode; wide?: boolean }) {
  return <div className={`register-field${wide ? " register-wide" : ""}`}>
    <label htmlFor={id}>{label}</label>
    {children}
    {hint && <small id={`${id}-hint`} className="register-hint">{hint}</small>}
    {error && <small id={`${id}-error`} className="register-error" role="alert">{error}</small>}
  </div>;
}

export function RegisterPage() {
  const navigate = useNavigate();
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState<Errors>({});
  const [touched, setTouched] = useState<Partial<Record<Field, boolean>>>({});
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const currentYear = new Date().getFullYear();
  const days = values.year && values.month ? new Date(Number(values.year), Number(values.month), 0).getDate() : 31;
  const prefix = `+${getCountryCallingCode(values.phoneCountry)}`;

  function update<K extends keyof FormValues>(field: K, value: FormValues[K]) {
    setValues(previous => {
      const next = { ...previous, [field]: value };
      if ((field === "month" || field === "year") && next.month && next.year && Number(next.day) > new Date(Number(next.year), Number(next.month), 0).getDate()) next.day = "";
      return next;
    });
    const key = field === "day" || field === "month" || field === "year" ? "birthDate" : field;
    setErrors(previous => ({ ...previous, [key]: undefined, ...(field === "password" ? { confirmPassword: undefined } : {}), ...(field === "phoneCountry" ? { phoneNumber: undefined } : {}), global: undefined }));
  }
  function blur(field: Field) {
    setTouched(previous => ({ ...previous, [field]: true }));
    const message = validate(values)[field];
    setErrors(previous => ({ ...previous, [field]: message ?? previous[field] }));
  }
  function errorFor(field: Field) { return errors[field] ?? (touched[field] ? validate(values)[field] : undefined); }
  function attrs(field: Field, hint = false) {
    return { id: `reg-${field}`, name: field, "aria-invalid": Boolean(errorFor(field)), "aria-describedby": [hint ? `reg-${field}-hint` : "", errorFor(field) ? `reg-${field}-error` : ""].filter(Boolean).join(" ") || undefined, onBlur: () => blur(field) };
  }
  function text(field: "lastName" | "firstName" | "middleName" | "location" | "email", label: string, autoComplete: string, placeholder: string, hint?: string, wide = false) {
    return <FormField id={`reg-${field}`} label={label} error={errorFor(field)} hint={hint} wide={wide}>
      <input {...attrs(field, Boolean(hint))} type={field === "email" ? "email" : "text"} value={values[field]} onChange={event => update(field, event.target.value)} autoComplete={autoComplete} placeholder={placeholder} maxLength={field === "email" ? 254 : 50} autoCapitalize={field === "email" ? "none" : undefined} spellCheck={field === "email" ? false : undefined} required={field !== "middleName"} />
    </FormField>;
  }
  function passwordField(field: "password" | "confirmPassword", label: string, visible: boolean, toggle: () => void, hint?: string) {
    return <FormField id={`reg-${field}`} label={label} error={errorFor(field)} hint={hint}>
      <div className="register-password">
        <input {...attrs(field, Boolean(hint))} type={visible ? "text" : "password"} value={values[field]} onChange={event => update(field, event.target.value)} autoComplete="new-password" placeholder="••••••••" required />
        <button type="button" className="register-eye" onClick={toggle} aria-label={visible ? "Скрыть пароль" : "Показать пароль"} aria-pressed={visible}>{visible ? <FiEyeOff /> : <FiEye />}</button>
      </div>
    </FormField>;
  }
  function focusError(nextErrors: Errors) {
    const field = fieldOrder.find(key => nextErrors[key]);
    if (field) requestAnimationFrame(() => document.getElementById(`reg-${field}`)?.focus());
  }
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;
    const nextErrors = validate(values);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) { focusError(nextErrors); return; }
    const phone = values.phoneNumber.trim() ? parsePhoneNumberFromString(values.phoneNumber, values.phoneCountry) : undefined;
    const email = values.email.trim().toLowerCase();
    const payload: RegisterRequest = { firstName: values.firstName.trim(), lastName: values.lastName.trim(), middleName: values.middleName.trim(), email, password: values.password, confirmPassword: values.confirmPassword, birthDate: dateOfBirth(values), gender: values.gender, location: values.location.trim(), phoneNumber: phone?.number ?? null, phoneCountry: phone ? values.phoneCountry : null };
    setLoading(true);
    try {
      await authApi.register(payload);
      sessionStorage.setItem(`email-resend:${email}`, String(Date.now() + 60000));
      navigate(`/confirm-email?email=${encodeURIComponent(email)}`);
    } catch (error: unknown) {
      const body = error && typeof error === "object" ? error as { fieldErrors?: Record<string, string>; message?: string; errors?: string[] } : undefined;
      const mapped: Errors = {};
      if (body?.fieldErrors) for (const field of fieldOrder) if (body.fieldErrors[field]) mapped[field] = body.fieldErrors[field];
      if (!Object.keys(mapped).length) mapped.global = body?.errors?.filter(item => typeof item === "string").join(". ") || body?.message || (typeof error === "string" && error ? error : "Не удалось зарегистрироваться. Попробуйте ещё раз.");
      setErrors(mapped);
      focusError(mapped);
    } finally { setLoading(false); }
  }

  return <div className="register-shell">
    <aside className="register-intro">
      <span className="register-brand">TRIPZON</span>
      <h1>Путешествия начинаются здесь</h1>
      <p>Создайте аккаунт, чтобы планировать отдых, бронировать занятия и открывать новые места.</p>
      <div className="register-benefits"><span><FiCheckCircle /> Бронирования в одном месте</span><span><FiCheckCircle /> Общение с инструкторами</span><span><FiCheckCircle /> Избранное и история поездок</span></div>
      <p className="register-intro-bottom">Уже есть аккаунт? <Link to="/login">Войти</Link></p>
    </aside>
    <section className="register-panel">
      <header className="register-heading"><span>НОВЫЙ АККАУНТ</span><h2>Регистрация</h2><p>Заполните данные ниже. Поля без отметки «необязательно» обязательны.</p></header>
      <form noValidate onSubmit={handleSubmit}>
        <fieldset disabled={loading} className="register-grid">
          <h3 className="register-wide">Личные данные</h3>
          {text("lastName", "Фамилия", "family-name", "Иванов")}
          {text("firstName", "Имя", "given-name", "Иван")}
          {text("middleName", "Отчество (необязательно)", "additional-name", "Иванович", undefined, true)}
          <FormField id="reg-birthDate" label="Дата рождения" error={errorFor("birthDate")} wide>
            <div className="register-date" role="group" aria-label="Дата рождения">
              <select {...attrs("birthDate")} aria-label="День рождения" value={values.day} onChange={event => update("day", event.target.value)}><option value="">День</option>{Array.from({ length: days }, (_, i) => <option key={i + 1} value={i + 1}>{i + 1}</option>)}</select>
              <select {...attrs("birthDate")} id="reg-birthMonth" aria-label="Месяц рождения" value={values.month} onChange={event => update("month", event.target.value)}><option value="">Месяц</option>{months.map((month, i) => <option key={month} value={i + 1}>{month}</option>)}</select>
              <select {...attrs("birthDate")} id="reg-birthYear" aria-label="Год рождения" value={values.year} onChange={event => update("year", event.target.value)}><option value="">Год</option>{Array.from({ length: 94 }, (_, i) => currentYear - 8 - i).map(year => <option key={year} value={year}>{year}</option>)}</select>
            </div>
          </FormField>
          <FormField id="reg-gender" label="Пол" error={errorFor("gender")}><select {...attrs("gender")} value={values.gender} onChange={event => update("gender", event.target.value)} required><option value="">Выберите</option><option value="MALE">Мужской</option><option value="FEMALE">Женский</option></select></FormField>
          {text("location", "Город", "address-level2", "Москва")}
          <h3 className="register-wide">Контакты</h3>
          <FormField id="reg-phoneCountry" label="Страна номера телефона" error={errorFor("phoneCountry")} wide>
            <select {...attrs("phoneCountry")} value={values.phoneCountry} onChange={event => update("phoneCountry", event.target.value as CountryCode)} autoComplete="tel-country-code">{countries.map(country => <option key={country.code} value={country.code}>{country.name} ({country.prefix})</option>)}</select>
          </FormField>
          <FormField id="reg-phoneNumber" label="Телефон (необязательно)" error={errorFor("phoneNumber")} hint="Введите номер без кода страны. Длина проверяется по выбранной стране." wide>
            <div className="register-phone"><span>{prefix}</span><input {...attrs("phoneNumber", true)} type="tel" inputMode="tel" autoComplete="tel-national" value={values.phoneNumber} onChange={event => {
              const raw = event.target.value;
              if (raw.startsWith("+")) {
                const number = parsePhoneNumberFromString(raw);
                if (number?.country) { update("phoneCountry", number.country); update("phoneNumber", number.nationalNumber); return; }
                if (raw.startsWith(prefix)) { update("phoneNumber", raw.slice(prefix.length).replace(/[^0-9]/g, "")); return; }
              }
              update("phoneNumber", raw.replace(/[^0-9]/g, ""));
            }} placeholder="Номер телефона" maxLength={25} /></div>
          </FormField>
          {text("email", "Email", "email", "name@example.com", "Email используется для входа в аккаунт, подтверждения регистрации и восстановления доступа.", true)}
          <h3 className="register-wide">Безопасность</h3>
          {passwordField("password", "Пароль", showPassword, () => setShowPassword(value => !value), "Минимум 8 символов. Лучше использовать длинную уникальную фразу.")}
          {passwordField("confirmPassword", "Повторите пароль", showConfirm, () => setShowConfirm(value => !value))}
        </fieldset>
        {errors.global && <p className="register-global-error" role="alert">{errors.global}</p>}
        <button type="submit" className="btn btn-primary register-submit" disabled={loading}>{loading ? "Создаём аккаунт…" : "Создать аккаунт"}</button>
      </form>
      <p className="register-footer">Уже зарегистрированы? <Link to="/login">Войти в аккаунт</Link></p>
    </section>
  </div>;
}
