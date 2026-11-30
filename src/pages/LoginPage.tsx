import { useState } from "react";
import {
  Link,
  useLocation,
  useNavigate,
  useSearchParams,
} from "react-router-dom";
import { authApi } from "../api/authApi";
import { useAuth } from "../auth/AuthProvider";

export function LoginPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { setToken } = useAuth();

  const redirectFromQuery = searchParams.get("redirect");

  const from =
    redirectFromQuery ||
    (location.state as { from?: { pathname?: string } } | null)?.from
      ?.pathname ||
    "/profile";

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setStatus(null);
    setLoading(true);

    try {
      const data = await authApi.login({ username, password });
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
          <label>Логин или email</label>
          <input
            className="input"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            autoComplete="username"
            required
          />
        </div>

        <div className="field">
          <label>Пароль</label>
          <input
            className="input"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="current-password"
            required
          />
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
