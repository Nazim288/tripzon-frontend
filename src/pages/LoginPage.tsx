import { useState } from "react";
import { FiEye, FiEyeOff } from "react-icons/fi";
import "./RegisterPage.css";
import {
  Link,
  useLocation,
  useNavigate,
  useSearchParams,
} from "react-router-dom";
import { authApi } from "../api/authApi";
import { useAuth } from "../auth/AuthProvider";

export function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { setToken } = useAuth();

  const redirectFromQuery = searchParams.get("redirect");

  const previous = (location.state as { from?: { pathname?: string; search?: string; hash?: string } } | null)?.from;
  const destination = redirectFromQuery || (previous?.pathname ? previous.pathname + (previous.search || "") + (previous.hash || "") : "/profile");
  const from = destination.startsWith("/") && !destination.startsWith("//") && !destination.includes("\\") ? destination : "/profile";

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setStatus(null);
    setLoading(true);

    try {
      const data = await authApi.login({ email: email.trim(), password });
      const token = data.token ?? data.accessToken ?? data.jwt;

      if (!token) {
        setStatus("Сервер не вернул токен");
        return;
      }

      setToken(token);
      navigate(from, { replace: true });
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Ошибка входа");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="card" style={{ maxWidth: 520, margin: "0 auto" }}>
      <h1 style={{ marginTop: 0 }}>Вход</h1>

      <p className="help">
        Войдите, чтобы бронировать услуги, оставлять отзывы и управлять
        профилем.
      </p>

      <form onSubmit={handleSubmit} style={{ marginTop: 14 }}>
        <div className="field">
          <label>Email</label>
          <input
            className="input"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            type="email"
            autoComplete="username"
            required
          />
        </div>

        <div className="field">
          <label htmlFor="login-password">Пароль</label>
          <div className="register-password">
            <input id="login-password" className="input" type={showPassword ? "text" : "password"} value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" required />
            <button type="button" className="register-eye" onClick={() => setShowPassword(value => !value)} aria-label={showPassword ? "Скрыть пароль" : "Показать пароль"} aria-pressed={showPassword}>{showPassword ? <FiEyeOff /> : <FiEye />}</button>
          </div>
        </div>

        <button
          type="submit"
          className="btn btn-primary"
          disabled={loading}
          style={{ width: "100%", marginTop: 6 }}
        >
          {loading ? "Вхожу..." : "Войти"}
        </button>
      </form>

      {status ? (
        <p className="error" style={{ marginTop: 12 }}>
          {status}
        </p>
      ) : null}

      <p className="help" style={{ marginTop: 14 }}>
        Не подтвердили почту? <Link to={`/confirm-email?email=${encodeURIComponent(email.trim())}`}>Подтвердить email</Link><br/>
        Нет аккаунта?{" "}
        <Link
          to={
            redirectFromQuery
              ? `/register?redirect=${encodeURIComponent(redirectFromQuery)}`
              : "/register"
          }
        >
          Зарегистрироваться
        </Link>
      </p>
    </div>
  );
}
