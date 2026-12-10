import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { authApi } from "../api/authApi";
import "./RegisterPage.css";

export function ConfirmEmailPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [email, setEmail] = useState(params.get("email") ?? "");
  const [code, setCode] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(Date.now());
  const key = `email-resend:${email.trim().toLowerCase()}`;
  const [deadline, setDeadline] = useState(() => Number(sessionStorage.getItem(key) || 0));
  const seconds = Math.max(0, Math.ceil((deadline - now) / 1000));
  useEffect(() => {
    setDeadline(Number(sessionStorage.getItem(key) || 0));
    setNow(Date.now());
  }, [key]);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(timer);
  }, []);
  function startCooldown(duration: number) {
    const next = Date.now() + duration * 1000;
    sessionStorage.setItem(key, String(next));
    setDeadline(next);
    setNow(Date.now());
  }
  async function confirm(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true); setError(""); setMessage("");
    try {
      await authApi.confirmEmail({ email: email.trim().toLowerCase(), code });
      sessionStorage.removeItem(key);
      navigate("/login", { replace: true });
    } catch (e) { setError(e instanceof Error ? e.message : "Не удалось подтвердить email"); }
    finally { setBusy(false); }
  }
  async function resend() {
    if (busy || seconds || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return;
    setBusy(true); setError(""); setMessage("");
    try {
      await authApi.resendConfirmationCode({ email: email.trim().toLowerCase() });
      startCooldown(60);
      setCode(""); setMessage("Новый код отправлен. Используйте последний полученный код.");
    } catch (e) {
      const retryAfter = (e as { retryAfter?: number })?.retryAfter;
      if (retryAfter && retryAfter > 0) startCooldown(retryAfter);
      setError(e instanceof Error ? e.message : "Не удалось отправить код");
    } finally { setBusy(false); }
  }
  return <section className="card" style={{ maxWidth: 480, margin: "28px auto", padding: 28 }}>
    <h1>Подтверждение email</h1><p className="help">Введите шестизначный код из письма. Код действует 10 минут.</p>
    <form onSubmit={confirm} className="register-grid">
      <label className="register-wide">Email<input className="input" type="email" value={email} onChange={e => setEmail(e.target.value)} required disabled={busy}/></label>
      <label className="register-wide">Код подтверждения<input className="input" type="text" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} value={code} onChange={e => setCode(e.target.value.replace(/\D/g, ""))} required disabled={busy}/></label>
      <button className="btn btn-primary register-wide" disabled={busy || code.length !== 6}>Подтвердить</button>
      <button className="btn register-wide" type="button" disabled={busy || seconds > 0 || !email.trim()} onClick={() => void resend()}>{seconds > 0 ? `Отправить повторно через ${seconds} сек.` : "Отправить код повторно"}</button>
    </form>
    {error && <p className="register-global-error" role="alert">{error}</p>}{message && <p role="status">{message}</p>}
    <p><Link to="/login">Вернуться ко входу</Link></p>
  </section>;
}
