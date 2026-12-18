import { Pagination, useListPagination } from "../../components/ListControls";
import { markAdminViewed } from "../../api/adminRequests";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { instructorApi, type BookingReview, type InstructorBooking } from "../../api/instructorMarketplaceApi";

export function InstructorReviewsPage() {
    const [disputes, setDisputes] = useState<InstructorBooking[]>([]);
    const [disputeReasons, setDisputeReasons] = useState<Record<number, string>>({});
    const [reviews, setReviews] = useState<BookingReview[]>([]);
    const reviewPage = useListPagination(reviews);
    const disputePage = useListPagination(disputes);
    const [reasons, setReasons] = useState<Record<number, string>>({});
    const [busy, setBusy] = useState<number>();
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(true);
    useEffect(() => {
        instructorApi.bookingDisputes().then(items => { setDisputes(items); void markAdminViewed("disputes", items.map(item => item.id)); }).catch(e => setError(e.message));
        instructorApi.pendingBookingReviews().then(items => { setReviews(items); void markAdminViewed("reviews", items.map(item => item.id)); }).catch(e => setError(e.message)).finally(() => setLoading(false));
    }, []);
    async function moderate(id: number, approved: boolean) {
        setBusy(id);
        setError("");
        try {
            await instructorApi.moderateBookingReview(id, approved, reasons[id], reviews.find(r => r.id === id)?.updatedAt);
            setReviews(old => old.filter(r => r.id !== id));
        } catch (e: any) { setError(e.message); } finally { setBusy(undefined); }
    }
    async function resolve(id: number, completed: boolean) {
        setBusy(id);
        setError("");
        try {
            await instructorApi.resolveBookingDispute(id, disputeReasons[id], completed);
            setDisputes(old => old.filter(b => b.id !== id));
        } catch (e: any) { setError(e.message); } finally { setBusy(undefined); }
    }
    return <div className="admin-page">
        <Link className="btn" to="/admin">← Админка</Link>
        <h1>Модерация отзывов</h1>
        <button className="btn" onClick={() => instructorApi.pendingBookingReviews().then(items => { setReviews(items); void markAdminViewed("reviews", items.map(item => item.id)); }).catch(e => setError(e.message))}>Обновить список</button>
        <p>Проверьте текст на оскорбления, внешние ссылки, рекламу и персональные данные. Обоснованная критика разрешена.</p>
        {error && <p className="im-error" role="alert">{error}</p>}
        {loading ? <p>Загрузка…</p> : reviews.length === 0 ? <p>Нет отзывов на модерации.</p> : null}
        <div className="order-list">{reviewPage.items.map(r => <article className="card instructor-order-card" key={r.id}>
            <h3>Отзыв #{r.id} · Занятие #{r.instructorBookingId}</h3>
            <p>{r.targetType === "INSTRUCTOR" ? "Клиент → инструктор" : "Инструктор → ученик"} · {r.userName}</p>
            <b>{r.rating}/5 · {"★".repeat(r.rating)}</b>
            <p style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{r.comment || "Без текста"}</p>
            <label>Причина отклонения<textarea className="input" rows={2} maxLength={500} value={reasons[r.id] || ""} onChange={e => setReasons(old => ({ ...old, [r.id]: e.target.value }))}/></label>
            <div className="booking-order-actions">
                <button className="btn btn-primary" disabled={busy !== undefined} onClick={() => void moderate(r.id, true)}>Одобрить</button>
                <button className="btn" disabled={busy !== undefined || !reasons[r.id]?.trim()} onClick={() => void moderate(r.id, false)}>Отклонить</button>
            </div>
        </article>)}</div>
        <Pagination current={reviewPage.current} total={reviewPage.total} setPage={reviewPage.setPage}/>
        <h2>Спорные занятия</h2>
        {!disputes.length && <p>Нет спорных занятий.</p>}
        <div className="order-list">{disputePage.items.map(b => <article className="card instructor-order-card" key={b.id}>
            <h3>Занятие #{b.id}</h3><p>{b.completionProblem}</p>
            <p>Клиент #{b.customerId} · Инструктор #{b.instructorId}</p>
            <label>Решение<textarea className="input" maxLength={900} value={disputeReasons[b.id] || ""} onChange={e => setDisputeReasons(old => ({ ...old, [b.id]: e.target.value }))}/></label>
            <div className="booking-order-actions">
                <button className="btn btn-primary" disabled={busy !== undefined || !disputeReasons[b.id]?.trim()} onClick={() => void resolve(b.id, true)}>Подтвердить проведение</button>
                <button className="btn" disabled={busy !== undefined || !disputeReasons[b.id]?.trim()} onClick={() => void resolve(b.id, false)}>Вернуть на подтверждение</button>
            </div>
        </article>)}</div>
        <Pagination current={disputePage.current} total={disputePage.total} setPage={disputePage.setPage}/>
    </div>;
}
