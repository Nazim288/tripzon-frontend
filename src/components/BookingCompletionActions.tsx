import { useEffect, useState } from "react";
import { instructorApi, type BookingReview, type InstructorBooking } from "../api/instructorMarketplaceApi";

const bookingLabels: Record<string, string> = {
    PENDING_INSTRUCTOR: "Ожидает подтверждения",
    PENDING_PAYMENT: "Ожидает оплаты",
    CONFIRMED: "Забронировано",
    AWAITING_COMPLETION: "Ожидает завершения",
    COMPLETED: "Завершено",
    INSTRUCTOR_DECLINED: "Отклонено инструктором",
    INSTRUCTOR_CANCELLED: "Отменено инструктором",
    USER_CANCELLED: "Отменено клиентом",
    EXPIRED: "Истёк срок оплаты",
    SYSTEM_CANCELLED: "Отменено системой",
    DISPUTED: "Требует рассмотрения"
};
const paymentLabels: Record<string, string> = {
    NOT_PAID: "Не оплачено", PENDING: "Ожидается оплата", PAID: "Бронь оплачена",
    FAILED: "Оплата не прошла", REFUND_PENDING: "Ожидается возврат", REFUNDED: "Бронь возвращена"
};
export const bookingStatusLabel = (status: string) => bookingLabels[status] || status;
export const paymentStatusLabel = (status: string) => paymentLabels[status] || status;
// API sends resort-local timestamps (Arkhyz, UTC+03:00), without an offset.
export const resortDate = (value: string) => new Date(/(?:Z|[+-]\d\d:\d\d)$/.test(value) ? value : `${value}+03:00`);
export const bookingTime = (value: string) => resortDate(value).toLocaleString("ru-RU", { timeZone: "Europe/Moscow", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

type Props = { booking: InstructorBooking; role: "customer" | "instructor"; onUpdate: (booking: InstructorBooking) => void };
export function BookingCompletionActions({ booking, role, onUpdate }: Props) {
    const confirmed = Boolean(role === "customer" ? booking.customerCompletedAt : booking.instructorCompletedAt);
    const canComplete = booking.status === "AWAITING_COMPLETION" || (booking.status === "CONFIRMED" && resortDate(booking.endAt).getTime() <= Date.now());
    const canReview = confirmed && ["AWAITING_COMPLETION", "COMPLETED"].includes(booking.status);
    const [review, setReview] = useState<BookingReview>();
    const [received, setReceived] = useState<BookingReview>();
    const [editing, setEditing] = useState(false);
    const [rating, setRating] = useState(0);
    const [comment, setComment] = useState("");
    const [problem, setProblem] = useState(false);
    const [reason, setReason] = useState("");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    useEffect(() => {
        if (!canReview) return;
        const refresh = () => Promise.all([instructorApi.bookingReview(booking.id), instructorApi.receivedBookingReview(booking.id)]).then(([own, other]) => { setReview(own); setReceived(other); }).catch(e => setError(e.message));
        void refresh();
        const timer = window.setInterval(refresh, 30000);
        return () => window.clearInterval(timer);
    }, [booking.id, canReview]);
    async function perform(action: () => Promise<void>) {
        setBusy(true);
        setError("");
        try { await action(); } catch (e: any) { setError(e.message); } finally { setBusy(false); }
    }
    function openReview() {
        setRating(review?.rating || 0);
        setComment(review?.comment || "");
        setEditing(true);
    }
    return <div className="booking-completion-actions">
        {(canComplete || booking.status === "COMPLETED") && !confirmed && booking.paymentStatus === "PAID" && <button type="button" className="btn btn-primary" disabled={busy} onClick={() => void perform(async () => { onUpdate(await instructorApi.completeBooking(booking.id)); setEditing(true); })}>Подтвердить завершение</button>}
        {canComplete && <button type="button" className="btn" onClick={() => setProblem(v => !v)}>Сообщить о проблеме</button>}
        {problem && canComplete && <div className="booking-review-form">
            <label>Опишите проблему<textarea className="input" maxLength={970} value={reason} onChange={e => setReason(e.target.value)}/></label>
            <button type="button" className="btn" disabled={busy || !reason.trim()} onClick={() => void perform(async () => { onUpdate(await instructorApi.reportBookingProblem(booking.id, reason)); setProblem(false); setEditing(false); })}>Отправить</button>
        </div>}
        {booking.completionProblem && <p className="help">{booking.completionProblem}</p>}
        {confirmed && booking.status === "AWAITING_COMPLETION" && <p className="help">Вы подтвердили завершение. Ожидается подтверждение второй стороны.</p>}
        {canReview && !editing && <>
            {review && <p className="help">Ваша оценка: {review.rating}/5 · {review.blocked ? `Отклонён: ${review.moderationReason || "уточните содержание"}` : review.approved ? (review.publishedAt ? "Опубликован" : "Одобрен, ожидает публикации") : "На модерации"}</p>}
            <button type="button" className="btn" onClick={openReview}>{review ? "Редактировать отзыв" : "Оставить отзыв и оценку"}</button>
        </>}
        {editing && canReview && <div className="booking-review-form">
            <b>{role === "customer" ? "Как прошло ваше занятие?" : "Как прошло занятие с учеником?"}</b>
            <div className="booking-rating-stars" role="group" aria-label="Оценка от 1 до 5">
                {[1, 2, 3, 4, 5].map(n => <button key={n} type="button" aria-label={`${n} из 5`} aria-pressed={rating === n} className={n <= rating ? "active" : ""} onClick={() => setRating(n)}>★</button>)}
            </div>
            <textarea className="input" rows={3} maxLength={500} placeholder="Поделитесь впечатлениями (необязательно)" value={comment} onChange={e => setComment(e.target.value)}/>
            <p className="help">Отзыв проходит модерацию. При публичной публикации имя автора не указывается; данные доступны модераторам.</p>
            <div className="booking-order-actions">
                <button type="button" className="btn btn-primary" disabled={busy || rating === 0} onClick={() => void perform(async () => { setReview(await instructorApi.submitBookingReview(booking.id, rating, comment)); setEditing(false); })}>Отправить отзыв</button>
                <button type="button" className="btn" onClick={() => setEditing(false)}>Пропустить</button>
            </div>
        </div>}
        {received && <div className="booking-review-form"><b>Отзыв второй стороны: {received.rating}/5</b><p style={{ overflowWrap: "anywhere" }}>{received.comment}</p></div>}
        {error && <p className="im-error" role="alert">{error}</p>}
    </div>;
}
