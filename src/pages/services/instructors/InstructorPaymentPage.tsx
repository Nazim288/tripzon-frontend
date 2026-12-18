import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import {
  instructorApi,
  type InstructorBooking,
  type Payment,
} from "../../../api/instructorMarketplaceApi";
import {
  bookingStatusLabel,
  bookingTime,
  resortDate,
} from "../../../components/BookingCompletionActions";
import "./InstructorMarketplace.css";

const money = (n: number, c = "RUB") =>
  new Intl.NumberFormat("ru-RU", {
    style: "currency",
    currency: c,
    maximumFractionDigits: 2,
  }).format(n);
export function InstructorPaymentPage() {
  const { id } = useParams();
  const loc = useLocation();
  const [b, setB] = useState<InstructorBooking | undefined>(loc.state?.booking);
  const [p, setP] = useState<Payment | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [now, setNow] = useState(Date.now());
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    let active = true;
    const refresh = () =>
      instructorApi
        .myBooking(Number(id))
        .then((a) => {
          if (active) {
            setB(a);
            setLoaded(true);
          }
        })
        .catch((e) => {
          if (active) setErr(e.message);
        });
    setP(null);
    void refresh();
    const polling = window.setInterval(refresh, 4000);
    const clock = window.setInterval(() => setNow(Date.now()), 1000);
    return () => {
      active = false;
      window.clearInterval(polling);
      window.clearInterval(clock);
    };
  }, [id]);
  async function create() {
    setBusy(true);
    setErr("");
    try {
      setP(await instructorApi.createPayment(Number(id)));
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  }
  async function success() {
    if (!p) return;
    setBusy(true);
    setErr("");
    try {
      setP(await instructorApi.mockSuccess(p.paymentId));
      setB(await instructorApi.myBooking(Number(id)));
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  }
  if (!b)
    return (
      <div className="card">
        {err || (loaded ? "Бронирование не найдено" : "Загрузка бронирования…")}
      </div>
    );
  const waiting = b.status === "PENDING_INSTRUCTOR";
  const paid = b.paymentStatus === "PAID";
  const seconds = b.paymentExpiresAt
    ? Math.max(
        0,
        Math.ceil((resortDate(b.paymentExpiresAt).getTime() - now) / 1000),
      )
    : 0;
  const pending = b.status === "PENDING_PAYMENT" && seconds > 0;
  const elapsed = b.status === "PENDING_PAYMENT" && !pending;
  return (
    <div className="im-page im-payment-wrap">
      <section className="card im-payment">
        <span className="im-kicker">БРОНИРОВАНИЕ #{b.id}</span>
        <h1>
          {waiting
            ? "Заявка отправлена инструктору"
            : pending
              ? "Оплата брони"
              : elapsed
                ? "Истёк срок оплаты"
                : bookingStatusLabel(b.status)}
        </h1>
        <p className="help">
          {waiting
            ? "Дождитесь подтверждения инструктора. Вы уже можете обсудить детали занятия в переписке."
            : pending
              ? "Инструктор принял заявку. Для подтверждения бронирования внесите залог 8%."
              : paid
                ? "Бронь оплачена. История переписки доступна ниже."
                : "Оплата сейчас недоступна."}
        </p>
        <div className="im-receipt">
          <span>
            Занятие <b>{b.serviceName}</b>
          </span>
          <span>
            Время{" "}
            <b>
              {bookingTime(b.startAt)} — {bookingTime(b.endAt)}
            </b>
          </span>
          <span>
            Участников <b>{b.participantsCount}</b>
          </span>
          <span>
            Полная стоимость <b>{money(b.totalAmount, b.currency)}</b>
          </span>
          <small>
            Полная стоимость занятия оплачивается непосредственно инструктору.
          </small>
          <span className="total">
            {pending ? "К оплате сейчас" : `Бронь (${b.bookingFeePercent}%)`}{" "}
            <strong>{money(b.bookingFeeAmount, b.currency)}</strong>
          </span>
        </div>
        {waiting && (
          <p className="help">
            Бронь оплачивается только после подтверждения заявки инструктором.
          </p>
        )}
        {pending && (
          <div className="im-notice">
            <div className="booking-countdown">
              {String(Math.floor(seconds / 60)).padStart(2, "0")}:
              {String(seconds % 60).padStart(2, "0")}
            </div>
            <small>
              Осталось времени для оплаты брони (30 минут с момента принятия
              заявки).
            </small>
          </div>
        )}
        {err && (
          <p className="im-error" role="alert">
            {err}
          </p>
        )}
        {pending && !p && (
          <button
            className="btn btn-primary im-wide"
            disabled={busy}
            onClick={create}
          >
            Перейти к тестовой оплате
          </button>
        )}
        {pending && p && (
          <div className="im-mock">
            <b>Тестовый платёж #{p.paymentId}</b>
            <span>Провайдер: {p.provider}</span>
            <button
              className="btn btn-primary"
              disabled={busy}
              onClick={success}
            >
              ✓ Имитировать успешную оплату
            </button>
            <small>Никакие банковские данные не используются.</small>
          </div>
        )}
        {b.conversationId && (
          <Link className="btn im-wide" to={`/chat/${b.conversationId}`}>
            {waiting ? "Перейти в чат с инструктором" : "История переписки"}
          </Link>
        )}
        <Link
          className="btn im-wide"
          to={`/profile?tab=orders#booking-${b.id}`}
        >
          Перейти в мои заказы
        </Link>
      </section>
    </div>
  );
}
