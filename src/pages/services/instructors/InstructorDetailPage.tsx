import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { directionLabels, getDirections } from "../../../types/instructorDirections";
import { instructorApi, type Instructor, type ScheduleSlot, type ServiceOffer } from "../../../api/instructorMarketplaceApi";
import { publicReviewApi, type ReviewDto } from "../../../api/publicReviewApi";
import { resortDate } from "../../../components/BookingCompletionActions";
import { useAuth } from "../../../auth/AuthProvider";
import "./InstructorMarketplace.css";
import { MonthCalendar, resortToday } from "../../../components/MonthCalendar";
import { InstructorFavoriteButton } from "../../../components/InstructorFavoriteButton";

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
    const [day, setDay] = useState(resortToday);
    const [month, setMonth] = useState(() => resortToday().slice(0, 7));
    const [hours, setHours] = useState<Awaited<ReturnType<typeof instructorApi.availability>>>([]);
    const [hoursLoading, setHoursLoading] = useState(true);
    const [hoursError, setHoursError] = useState("");
    const [revision, setRevision] = useState(0);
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
        Promise.all([instructorApi.get(iid), instructorApi.services(iid), instructorApi.images(iid)]).then(([a, b, d]) => {
            if (cancelled) return;
            setX(a);
            setOffers(b);
            setImages(d);
            setOffer(null);
        }).catch(e => { if (!cancelled) setErr(e.message); });
        publicReviewApi.getReviews("INSTRUCTOR", iid).then(a => { if (!cancelled) setReviews(a); }).catch(() => undefined);
        return () => { cancelled = true; };
    }, [iid]);
    useEffect(() => {
        let active = true;
        setHours([]); setHoursLoading(true); setHoursError(""); setSelected([]);
        instructorApi.availability(iid, day).then(result => { if (active) setHours(result); }).catch(() => { if (active) setHoursError("Не удалось загрузить доступность. Попробуйте ещё раз."); }).finally(() => { if (active) setHoursLoading(false); });
        return () => { active = false; };
    }, [iid, day, revision]);
    function chooseDay(value: string) { setDay(value); setSelected([]); setErr(""); }
    function chooseMonth(value: string) { setMonth(value); chooseDay(value === resortToday().slice(0, 7) ? resortToday() : `${value}-01`); }
    const requiresConfirmation = selected.some(s => hours.some(h => h.startTime === s.startTime && h.state === "REQUEST"));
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
        if (!offers.length) { setErr("Инструктор пока не указал услуги. Отправить заявку нельзя."); return; }
        if (!offer || !selected.length) { setErr(!offer && !selected.length ? "Выберите услугу, дату и время." : !offer ? "Выберите услугу." : "Выберите дату и свободное время."); return; }
        if (!auth.isAuthenticated) { nav(`/login?redirect=${encodeURIComponent(window.location.pathname)}`); return; }
        if (group && !participantOptions.includes(people)) { setPeopleError(true); setErr("Укажите количество участников группового занятия."); return; }
        if (fixedHours !== null && selected.length !== fixedHours) { setErr(`Для этой услуги требуется ${fixedHours} ч.`); return; }
        setBusy(true);
        setErr("");
        try {
            const booking = await instructorApi.createBooking({ serviceOfferId: offer.id!, startAt: slotKey(selected[0]), participantsCount: group ? people : 1, hours: selected.length, note });
            nav(`/instructor-bookings/${booking.id}/payment`, { state: { booking, instructor: x } });
        } catch (e: any) {
            setErr(e.message);
            setRevision(v => v + 1);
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
                <div className="im-row"><span className="im-verified inline">✓ Профиль проверен</span><InstructorFavoriteButton id={iid}/></div>
                <h1>{[x.firstName, x.lastName].filter(Boolean).join(" ") || x.publicName}</h1>
                <div className="im-tags">{getDirections(x).map(direction => <span key={direction}>{directionLabels[direction] || direction}</span>)}</div>
                <p>{x.description}</p>
                {x.videoUrl && /^https?:\/\//i.test(x.videoUrl) && <a className="btn" href={x.videoUrl} target="_blank" rel="noopener noreferrer">Смотреть видео</a>}
                <div className="im-stats"><div><b>{x.experienceYears ?? "—"}</b><small>лет опыта</small></div><div><b>{x.rating ? x.rating.toFixed(1) : "—"}</b><small>рейтинг</small></div><div><b>{x.languages || "—"}</b><small>языки</small></div></div>
                <div className="im-tags">{x.worksWithBeginners && <span>Начинающие</span>}{x.worksWithChildren && <span>Дети</span>}{x.worksWithAmateurs && <span>Любители</span>}{x.worksWithAdvanced && <span>Продвинутые</span>}</div>
            </div>
        </section>
        <div className="im-detail-grid">
            <section className="card">
                <h2>Выберите занятие</h2>{!offers.length && <p className="im-empty-note">Инструктор пока не указал услуги. Отправить заявку нельзя. Проверьте раздел услуг позже.</p>}
                <div className="im-offers">{offers.map(o => <button type="button" key={o.id} className={`im-offer ${offer?.id === o.id ? "active" : ""}`} onClick={() => { setOffer(o); setPeople(0); setPeopleError(false); setErr(""); }}><span><b>{o.name}</b><small>{o.priceUnit === "HOUR" ? "За час" : `${o.durationMinutes} мин`} · до {o.maxParticipants} чел.</small></span><strong>{money(o.price, o.currency)}</strong></button>)}</div>
                <h2>Свободное время</h2>
                <p className="help">Выберите один или несколько последовательных часовых интервалов. Начало занятия в целый час. Время указано по Архызу.</p>
                <MonthCalendar month={month} onMonth={chooseMonth} day={day} onDay={chooseDay} min={resortToday()}/>
                <p className="help">Зелёные часы открыты инструктором. По остальным незанятым часам можно отправить запрос: инструктор подтвердит возможность занятия.</p>
                {hoursLoading ? <p>Проверяем время…</p> : hoursError ? <p role="alert">{hoursError} <button type="button" className="btn" onClick={() => setRevision(v => v + 1)}>Повторить</button></p> : <div className="im-hour-grid">{hours.map(h => {
                    const slot: ScheduleSlot = { availableDate: day, startTime: h.startTime, endTime: h.endTime, available: true, isActive: true };
                    const chosen = selected.some(v => slotKey(v) === slotKey(slot));
                    return <button type="button" key={h.startTime} className={`im-hour ${chosen ? "im-hour-selected" : h.state === "OPEN" ? "im-hour-free" : h.state === "REQUEST" ? "im-hour-request" : h.state === "BOOKED" ? "im-hour-booked" : "im-hour-expired"}`} disabled={!offers.length || !["OPEN", "REQUEST"].includes(h.state)} aria-pressed={chosen} onClick={() => toggleSlot(slot)}><b>{h.startTime.slice(0, 5)}–{h.endTime.slice(0, 5)}</b><small>{{ OPEN: "Открыто для бронирования", REQUEST: "По запросу", BOOKED: "Занято", CLOSED: "Закрыто", PAST: "Прошло" }[h.state]}</small></button>;
                })}</div>}
                <h2>Отзывы об инструкторе</h2>
                {reviews.length ? reviews.map(r => <article className="card" key={r.id}><b>{r.userName || "Ученик"} · {r.rating}/5</b><p style={{ overflowWrap: "anywhere", whiteSpace: "pre-wrap" }}>{r.comment}</p></article>) : <p className="help">Пока нет опубликованных отзывов.</p>}
            </section>
            <aside className="card im-bookbox">
                <h2>Бронирование</h2>
                <div className="im-summary"><span>Услуга <b>{offer?.name || "—"}</b></span><span>Время <b>{selected.length ? `${selected[0].availableDate} ${selected[0].startTime.slice(0, 5)}–${selected[selected.length - 1].endTime.slice(0, 5)}` : "Выберите"}</b></span><span>Продолжительность <b>{selected.length} ч.</b></span></div>
                {group ? <label>Количество участников *<select className="input" aria-invalid={peopleError} value={people || ""} onChange={e => { setPeople(Number(e.target.value)); setPeopleError(false); setErr(""); }}><option value="">Выберите количество человек</option>{participantOptions.map(n => <option key={n} value={n}>{n} чел.</option>)}</select>{peopleError && <small className="im-error">Укажите количество участников.</small>}{!participantOptions.length && <small>У услуги нет доступного диапазона от 2 до 10 человек.</small>}</label> : <p>Количество участников: 1</p>}
                <label>Пожелания<textarea className="input" rows={3} maxLength={2000} value={note} onChange={e => setNote(e.target.value)} placeholder="Уровень, возраст, пожелания…"/></label>
                {offer && <div className="im-price"><span>Полная стоимость занятия</span><b>{selected.length ? money(total, offer.currency) : "—"}</b><span>Бронь (8%, после подтверждения)</span><strong>{selected.length ? money(total * .08, offer.currency) : "—"}</strong></div>}
                {!offers.length ? <p className="im-empty-note">Инструктор пока не указал услуги. Отправить заявку нельзя.</p> : (!offer || !selected.length) && <p className="help">{!offer && !selected.length ? "Сначала выберите услугу, дату и время." : !offer ? "Выберите услугу." : "Выберите дату и время."}</p>}
                {requiresConfirmation && <p className="im-empty-note">Это время ещё не открыто в расписании. Заявка не гарантирует бронь: дождитесь подтверждения инструктора.</p>}
                {err && <p className="im-error" role="alert">{err}</p>}
                <button className="btn btn-primary im-wide" disabled={busy || !offers.length || hoursLoading || !!hoursError} onClick={book}>{busy ? "Отправляем заявку…" : "Отправить заявку инструктору"}</button>
                <p className="help tiny">Полная стоимость занятия оплачивается инструктору. Бронь оплачивается после принятия заявки.</p>
            </aside>
        </div>
    </div>;
}
