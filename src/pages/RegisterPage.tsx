import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { authApi } from "../api/authApi";

type FieldErrors = {
  email?: string;
  login?: string;
  password?: string;
  confirmPassword?: string;
  gender?: string;
  birthDate?: string;
  firstName?: string;
  lastName?: string;
  middleName?: string;
  location?: string;
  phoneNumber?: string;
  global?: string;
};

export function RegisterPage() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [login, setLogin] = useState("");

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [middleName, setMiddleName] = useState("");
  const [location, setLocation] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [gender, setGender] = useState("MALE");
  const [birthDate, setBirthDate] = useState("");

  const [status, setStatus] = useState<string | null>(null);
  const [errors, setErrors] = useState<FieldErrors>({});

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus(null);
    setErrors({});

    // Клиентская проверка паролей
    if (password !== confirmPassword) {
      setErrors({
        password: "Пароли должны совпадать",
        confirmPassword: "Пароли должны совпадать",
      });
      return;
    }

    const payload = {
      email,
      login,
      password,
      confirmPassword,
      gender,
      birthDate,
      firstName,
      lastName,
      middleName,
      location,
      phoneNumber,
    };

    setStatus("Отправляю запрос...");

    try {
      await authApi.register(payload);
      navigate(`/confirm-email?email=${encodeURIComponent(email)}`);
      return;
    } catch (e) {
      const fieldErrors: FieldErrors = {};

      if (e && typeof e === "object" && Array.isArray((e as any).errors)) {
        (e as any).errors.forEach((err: any) => {
          const field = err.field;
          const msg = err.defaultMessage ?? err.message;
          if (field && msg) (fieldErrors as any)[field] = msg;
        });
      } else if (e && typeof e === "object" && "message" in e) {
        fieldErrors.global = String((e as any).message);
      } else if (typeof e === "string") {
        fieldErrors.global = e;
      } else {
        fieldErrors.global = "Сервер недоступен";
      }

      setStatus("Ошибка при регистрации");
      setErrors(fieldErrors);
    }
  }

  const input = {
    width: "100%",
    padding: 8,
    boxSizing: "border-box" as const,
  };

  const error = {
    color: "red",
    fontSize: 12,
  };

  return (
    <div style={{ padding: 20, maxWidth: 400 }}>
      <h1>Регистрация</h1>

      <form
        onSubmit={handleSubmit}
        style={{ display: "flex", flexDirection: "column", gap: 12 }}
      >
        <label>
          Фамилия
          <input
            value={lastName}
            onChange={(e) => setLastName(e.target.value)}
            style={input}
          />
          {errors.lastName && <div style={error}>{errors.lastName}</div>}
        </label>

        <label>
          Имя
          <input
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
            style={input}
          />
          {errors.firstName && <div style={error}>{errors.firstName}</div>}
        </label>

        <label>
          Логин
          <input
            value={login}
            onChange={(e) => setLogin(e.target.value)}
            style={input}
          />
          {errors.login && <div style={error}>{errors.login}</div>}
        </label>

        <label>
          Отчество
          <input
            value={middleName}
            onChange={(e) => setMiddleName(e.target.value)}
            style={input}
          />
          {errors.middleName && <div style={error}>{errors.middleName}</div>}
        </label>

        <label>
          Город
          <input
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            style={input}
          />
          {errors.location && <div style={error}>{errors.location}</div>}
        </label>

        <label>
          Телефон
          <input
            value={phoneNumber}
            onChange={(e) => setPhoneNumber(e.target.value)}
            style={input}
          />
          {errors.phoneNumber && <div style={error}>{errors.phoneNumber}</div>}
        </label>

        <label>
          Email
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            style={input}
          />
          {errors.email && <div style={error}>{errors.email}</div>}
        </label>

        <label>
          Пароль
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            style={input}
          />
          {errors.password && <div style={error}>{errors.password}</div>}
        </label>

        <label>
          Подтверждение пароля
          <input
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            style={input}
          />
          {errors.confirmPassword && (
            <div style={error}>{errors.confirmPassword}</div>
          )}
        </label>

        <label>
          Пол
          <select
            value={gender}
            onChange={(e) => setGender(e.target.value)}
            style={input}
          >
            <option value="MALE">Мужчина</option>
            <option value="FEMALE">Женщина</option>
          </select>
          {errors.gender && <div style={error}>{errors.gender}</div>}
        </label>

        <label>
          Год рождения
          <input
            type="date"
            value={birthDate}
            onChange={(e) => setBirthDate(e.target.value)}
            style={input}
          />
          {errors.birthDate && <div style={error}>{errors.birthDate}</div>}
        </label>

        <button type="submit" style={{ padding: 10 }}>
          Зарегистрироваться
        </button>
      </form>

      {status && <p style={{ marginTop: 10 }}>{status}</p>}
      {errors.global && <p style={{ ...error }}>{errors.global}</p>}

      <p style={{ marginTop: 14 }}>
        Уже есть аккаунт? <Link to="/login">Войти</Link>
      </p>
    </div>
  );
}
