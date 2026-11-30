import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { directionLabels, getDirections } from "../../../types/instructorDirections";
import { instructorApi, type Instructor, type ScheduleSlot, type ServiceOffer } from "../../../api/instructorMarketplaceApi";
import { publicReviewApi, type ReviewDto } from "../../../api/publicReviewApi";
import { resortDate } from "../../../components/BookingCompletionActions";
import { useAuth } from "../../../auth/AuthProvider";
import "./InstructorMarketplace.css";

const money = (n: number, c = "RUB") => new Intl.NumberFormat("ru-RU", { style: "currency", currency: c, maximumFractionDigits: 2 }).format(n);
const slotKey = (s: ScheduleSlot) => `${s.availableDate}T${s.startTime}`;
const hourMs = 3600000;

export function InstructorDetailPage() {
    const { id } = useParams();
    const nav = useNavigate();
    const auth = useAuth();
    const iid = Number(id);
    const [x, setX] = useState<Instructor | null>(null);
    const [offers, setOffers] = useState<ServiceOffer[]>([]);
    const [slots, setSlots] = useState<ScheduleSlot[]>([]);
    const [images, setImages] = useState<any[]>([]);
    const [reviews, setReviews] = useState<ReviewDto[]>([]);
    const [offer, setOffer] = useState<ServiceOffer | null>(null);
    const [selected, setSelected] = useState<ScheduleSlot[]>([]);
    const [people, setPeople] = useState(0);
    const [note, setNote] = useState("");
    const [busy, setBusy] = useState(false);
    const [err, setErr] = useState("");
    const [peopleError, setPeopleError] = useState(false);
    useEffect(() => {
        let cancelled = false;
        setSelected([]);
        setX(null);
        setPeople(0);
        setErr("");
        Promise.all([instructorApi.get(iid), instructorApi.services(iid), instructorApi.schedule(iid), instructorApi.images(iid)]).then(([a, b, c, d]) => {
            if (cancelled) return;
            setX(a);
            setOffers(b);
            setSlots(c);
            setImages(d);
            setOffer(b[0] || null);
        }).catch(e => { if (!cancelled) setErr(e.message); });
        publicReviewApi.getReviews("INSTRUCTOR", iid).then(a => { if (!cancelled) setReviews(a); }).catch(() => undefined);
        return () => { cancelled = true; };
    }, [iid]);
    const futureSlots = useMemo(() => slots.filter(s => s.available !== false && s.isActive !== false && resortDate(slotKey(s)).getTime() > Date.now()).sort((a, b) => slotKey(a).localeCompare(slotKey(b))), [slots]);
    const dates = useMemo(() => [...new Set(futureSlots.map(s => s.availableDate))].slice(0, 60), [futureSlots]);
    const group = offer?.serviceType === "GROUP";
    const participantOptions = offer && group ? Array.from({ length: 9 }, (_, i) => i + 2).filter(n => n >= offer.minParticipants && n <= offer.maxParticipants) : [];
    const total = offer ? offer.price * (offer.priceUnit === "HOUR" ? selected.length : 1) : 0;
    const fixedHours = offer?.priceUnit !== "HOUR" ? (offer?.durationMinutes || 60) / 60 : null;
    function toggleSlot(s: ScheduleSlot) {
        setErr("");
        const key = slotKey(s);
        if (selected.some(v => slotKey(v) === key)) {
            const next = selected.filter(v => slotKey(v) !== key);
            if (next.length > 1 && resortDate(slotKey(next[next.length - 1])).getTime() - resortDate(slotKey(next[0])).getTime() !== (next.length - 1) * hourMs) {
                setErr("Чтобы сохранить непрерывное занятие, снимите крайний интервал.");
                return;
            }
            setSelected(next);
            return;
        }
        if (selected.length && s.availableDate !== selected[0].availableDate) {
            setSelected([s]);
            return;
        }
        const next = [...selected, s].sort((a, b) => slotKey(a).localeCompare(slotKey(b)));
        if (resortDate(slotKey(next[next.length - 1])).getTime() - resortDate(slotKey(next[0])).getTime() !== (next.length - 1) * hourMs) {
            setErr("Выберите последовательные часовые интервалы без пропусков.");
            return;
        }
        setSelected(next);
    }
    async function book() {
        if (!auth.isAuthenticated) { nav("/login"); return; }
        if (group && !participantOptions.includes(people)) { setPeopleError(true); setErr("Укажите количество участников группового занятия."); return; }
        if (!offer || !selected.length) { setErr("Выберите услугу и свободное время."); return; }
        if (fixedHours !== null && selected.length !== fixedHours) { setErr(`Для этой услуги требуется ${fixedHours} ч.`); return; }
        setBusy(true);
        setErr("");
        try {
            const booking = await instructorApi.createBooking({ serviceOfferId: offer.id!, startAt: slotKey(selected[0]), participantsCount: group ? people : 1, hours: selected.length, note });
            nav(`/instructor-bookings/${booking.id}/payment`, { state: { booking, instructor: x } });
        } catch (e: any) {
            setErr(e.message);
            void instructorApi.schedule(iid).then(setSlots).catch(() => undefined);
        } finally { setBusy(false); }
    }
    if (!x) return <div className="card">{err || "Загрузка профиля…"}</div>;
    const activeImages = images.filter(i => i.isActive !== false);
    const mainImage = activeImages.find(i => i.mainImage) || activeImages[0];
    return <div className="im-page">
        <Link className="btn" to="/services/instructors">← К инструкторам</Link>
        <section className="card im-profile">
            <div className="im-profile-gallery">
                <div className="im-profile-photo">{mainImage?.imageUrl ? <img src={mainImage.imageUrl} alt={`Фото ${x.firstName || "инструктора"}`}/> : <div className="im-avatar big">{x.firstName?.[0] || "И"}</div>}</div>
                {activeImages.length > 1 && <div className="im-profile-thumbs">{activeImages.map(img => <a key={img.id} href={img.imageUrl} target="_blank" rel="noreferrer" className={img.id === mainImage?.id ? "main" : ""}><img src={img.imageUrl} alt={img.altText || `Фото ${x.firstName || "инструктора"}`}/>{img.mainImage && <span>Главное</span>}</a>)}</div>}
            </div>
            <div className="im-profile-main">
                <span className="im-verified inline">✓ Профиль проверен</span>
                <h1>{[x.firstName, x.lastName].filter(Boolean).join(" ") || x.publicName}</h1>
                <div className="im-tags">{getDirections(x).map(direction => <span key={direction}>{directionLabels[direction] || direction}</span>)}</div>
                <p>{x.description}</p>
                {x.videoUrl && /^https?:\/\//i.test(x.videoUrl) && <a className="btn" href={x.videoUrl} target="_blank" rel="noopener noreferrer">Смотреть видео</a>}
                <div className="im-stats"><div><b>{x.experienceYears ?? "—"}</b><small>лет опыта</small></div><div><b>{x.rating ? x.rating.toFixed(1) : "—"}</b><small>рейтинг</small></div><div><b>{x.languages || "—"}</b><small>языки</small></div></div>
                <div className="im-tags">{x.worksWithBeginners && <span>Начинающие</span>}{x.worksWithChildren && <span>Дети</span>}{x.worksWithAmateurs && <span>Любители</span>}{x.worksWithAdvanced && <span>Продвинутые</span>}{x.hasOwnEquipment && <span>Своё оборудование</span>}</div>
            </div>
        </section>
        <div className="im-detail-grid">
            <section className="card">
                <h2>Выберите занятие</h2>
                <div className="im-offers">{offers.map(o => <button type="button" key={o.id} className={`im-offer ${offer?.id === o.id ? "active" : ""}`} onClick={() => { setOffer(o); setPeople(0); setPeopleError(false); setSelected([]); setErr(""); }}><span><b>{o.name}</b><small>{o.priceUnit === "HOUR" ? "За час" : `${o.durationMinutes} мин`} · до {o.maxParticipants} чел.</small></span><strong>{money(o.price, o.currency)}</strong></button>)}</div>
                <h2>Свободное время</h2>
                <p className="help">Выберите один или несколько соседних часов. Время указано по Архызу.</p>
                {dates.map(d => <div className="im-day" key={d}><b>{new Date(`${d}T12:00:00+03:00`).toLocaleDateString("ru-RU", { timeZone: "Europe/Moscow", weekday: "short", day: "numeric", month: "short" })}</b><div>{futureSlots.filter(s => s.availableDate === d).map(s => <button type="button" key={slotKey(s)} aria-pressed={selected.some(v => slotKey(v) === slotKey(s))} className={selected.some(v => slotKey(v) === slotKey(s)) ? "active" : ""} onClick={() => toggleSlot(s)}>{s.startTime.slice(0, 5)}–{s.endTime.slice(0, 5)}</button>)}</div></div>)}
                {!futureSlots.length && <p className="help">Инструктор пока не открыл свободные даты.</p>}
                <h2>Отзывы об инструкторе</h2>
                {reviews.length ? reviews.map(r => <article className="card" key={r.id}><b>{r.userName || "Ученик"} · {r.rating}/5</b><p style={{ overflowWrap: "anywhere", whiteSpace: "pre-wrap" }}>{r.comment}</p></article>) : <p className="help">Пока нет опубликованных отзывов.</p>}
            </section>
            <aside className="card im-bookbox">
                <h2>Бронирование</h2>
                <div className="im-summary"><span>Услуга <b>{offer?.name || "—"}</b></span><span>Время <b>{selected.length ? `${selected[0].availableDate} ${selected[0].startTime.slice(0, 5)}–${selected[selected.length - 1].endTime.slice(0, 5)}` : "Выберите"}</b></span><span>Продолжительность <b>{selected.length} ч.</b></span></div>
                {group ? <label>Количество участников *<select className="input" aria-invalid={peopleError} value={people || ""} onChange={e => { setPeople(Number(e.target.value)); setPeopleError(false); setErr(""); }}><option value="">Выберите количество человек</option>{participantOptions.map(n => <option key={n} value={n}>{n} чел.</option>)}</select>{peopleError && <small className="im-error">Укажите количество участников.</small>}{!participantOptions.length && <small>У услуги нет доступного диапазона от 2 до 10 человек.</small>}</label> : <p>Количество участников: 1</p>}
                <label>Пожелания<textarea className="input" rows={3} maxLength={2000} value={note} onChange={e => setNote(e.target.value)} placeholder="Уровень, возраст, пожелания…"/></label>
                {offer && <div className="im-price"><span>Полная стоимость занятия</span><b>{selected.length ? money(total, offer.currency) : "—"}</b><span>Бронь (8%, после подтверждения)</span><strong>{selected.length ? money(total * .08, offer.currency) : "—"}</strong></div>}
                {err && <p className="im-error" role="alert">{err}</p>}
                <button className="btn btn-primary im-wide" disabled={busy || !offer || !selected.length} onClick={book}>{busy ? "Отправляем заявку…" : "Отправить заявку инструктору"}</button>
                <p className="help tiny">Полная стоимость занятия оплачивается инструктору. Бронь оплачивается после принятия заявки.</p>
            </aside>
        </div>
    </div>;
}
