import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { authApi } from "../api/authApi";

export function ConfirmEmailPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const initialEmail = searchParams.get("email") ?? "";
  const [email, setEmail] = useState(initialEmail);
  const [code, setCode] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [resendStatus, setResendStatus] = useState<string | null>(null);

  async function handleConfirm(event: React.FormEvent) {
    event.preventDefault();
    setStatus("Отправляю код на сервер...");
    setResendStatus(null);

    try {
      await authApi.confirmEmail({ email, code });
      setStatus("Email успешно подтверждён ✅");
      setTimeout(() => navigate("/login"), 1000);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Неверный код или email");
    }
  }

  async function handleResend() {
    setResendStatus("Отправляю код повторно...");
    setStatus(null);

    try {
      await authApi.resendConfirmationCode({ email });
      setResendStatus("Код повторно отправлен на почту 📩");
    } catch (error) {
      setResendStatus(error instanceof Error ? error.message : "Не удалось отправить код");
    }
  }

  const inputStyle: React.CSSProperties = {
    width: "100%",
    padding: 8,
    boxSizing: "border-box",
  };

  return (
    <div style={{ padding: 20, maxWidth: 400, fontFamily: "sans-serif" }}>
      <h1>Подтверждение email</h1>
      <p>Мы отправили код подтверждения на вашу почту. Введите его ниже.</p>

      <form
        onSubmit={handleConfirm}
        style={{ display: "flex", flexDirection: "column", gap: 12 }}
      >
        <label>
          Email
          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
            style={inputStyle}
          />
        </label>

        <label>
          Код подтверждения
          <input
            type="text"
            value={code}
            onChange={(event) => setCode(event.target.value)}
            required
            style={inputStyle}
          />
        </label>

        <button type="submit" style={{ padding: 10, marginTop: 10 }}>
          Подтвердить
        </button>
      </form>

      <button
        type="button"
        onClick={handleResend}
        style={{ padding: 8, marginTop: 10 }}
      >
        Отправить код ещё раз
      </button>

      {status ? <p style={{ marginTop: 16 }}>{status}</p> : null}
      {resendStatus ? <p style={{ marginTop: 8 }}>{resendStatus}</p> : null}
    </div>
  );
}
