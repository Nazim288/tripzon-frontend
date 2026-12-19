import { defaultBookingLesson, hourlyTotal, lessonTypeName, participantLabel } from "../../../types/instructorTariffs";
import { useResort } from "../../../api/resort";
import { Pagination, useListPagination } from "../../../components/ListControls";
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { directionLabels, getDirections, instructorName, instructorLevels } from "../../../types/instructorDirections";
import { instructorApi, type Instructor, type ScheduleSlot, type ServiceOffer } from "../../../api/instructorMarketplaceApi";
import { publicReviewApi, type ReviewDto } from "../../../api/publicReviewApi";
import { useAuth } from "../../../auth/AuthProvider";
import "./InstructorMarketplace.css";
import { MonthCalendar, resortToday } from "../../../components/MonthCalendar";
import { InstructorFavoriteButton } from "../../../components/InstructorFavoriteButton";

const money = (n: number, c = "RUB") => new Intl.NumberFormat("ru-RU", { style: "currency", currency: c, maximumFractionDigits: 2 }).format(n);
const slotKey = (s: ScheduleSlot) => `${s.availableDate}T${s.startTime}`;

export function InstructorDetailPage() {
    const { id } = useParams();
    const { setResortCode } = useResort();
    const nav = useNavigate();
    const auth = useAuth();
    const iid = Number(id);
    const [x, setX] = useState<Instructor | null>(null);
    const [offers, setOffers] = useState<ServiceOffer[]>([]);
    const [day, setDay] = useState(resortToday);
    const [month, setMonth] = useState(() => resortToday().slice(0, 7));
    const [hours, setHours] = useState<Awaited<ReturnType<typeof instructorApi.availability>>>([]);
    const [hoursLoading, setHoursLoading] = useState(false);
    const [hoursError, setHoursError] = useState("");
    const [revision, setRevision] = useState(0);
    const [images, setImages] = useState<any[]>([]);
    const [reviews, setReviews] = useState<ReviewDto[]>([]);
    const reviewPage = useListPagination(reviews, String(iid), 10);
    const [direction, setDirection] = useState("");
    const [lessonType, setLessonType] = useState("");
    const [offer, setOffer] = useState<ServiceOffer | null>(null);
    const [duration, setDuration] = useState(60);
    const [selected, setSelected] = useState<ScheduleSlot[]>([]);
    const [note, setNote] = useState("");
    const [busy, setBusy] = useState(false);
    const [err, setErr] = useState("");
    const [bookingIssue, setBookingIssue] = useState<"offer" | "date" | "time" | null>(null);
    function clearBookingError() {
        setBookingIssue(null);
        setErr("");
    }
    function showBookingIssue(issue: "offer" | "date" | "time", message: string) {
        setBookingIssue(issue);
        setErr(message);
        requestAnimationFrame(() => {
            const target = document.getElementById(`im-choose-${issue}`);
            target?.focus({ preventScroll: true });
            target?.scrollIntoView({ behavior: "smooth", block: "start" });
        });
    }
    useEffect(() => {
        let cancelled = false;
        setSelected([]);
        setX(null);
        setReviews([]);
        setDay(resortToday());
        setMonth(resortToday().slice(0, 7));
        setDirection("");
        setOffer(null);
        setLessonType("");
        setDuration(60);
        setOffers([]);
        clearBookingError();
        Promise.all([instructorApi.get(iid), instructorApi.services(iid), instructorApi.images(iid)]).then(([a, b, d]) => {
            if (cancelled) return;
            setX(a);
            if (a.resortCode) setResortCode(a.resortCode);
            const available = b.filter(o => o.priceUnit === "HOUR" && o.durationMinutes === 60);
            setOffers(available);
            const firstDirection = available[0]?.activityType || "";
            const initialLesson = defaultBookingLesson(available, firstDirection);
            setDirection(firstDirection);
            setLessonType(initialLesson.lessonType);
            setOffer(initialLesson.offer);
            setImages(d);
        }).catch(e => { if (!cancelled) setErr(e.message); });
        publicReviewApi.getReviews("INSTRUCTOR", iid).then(a => { if (!cancelled) setReviews(a); }).catch(() => undefined);
        return () => { cancelled = true; };
    }, [iid, setResortCode]);
    useEffect(() => {
        let active = true;
        setHours([]);
        setHoursError("");
        setSelected([]);
        if (!day) {
            setHoursLoading(false);
            return;
        }
        setHoursLoading(true);
        instructorApi.availability(iid, day).then(result => { if (active) setHours(result); }).catch(() => { if (active) setHoursError("Не удалось загрузить доступность. Попробуйте ещё раз."); }).finally(() => { if (active) setHoursLoading(false); });
        return () => { active = false; };
    }, [iid, day, revision]);
    function chooseDay(value: string) {
        if (!offer) {
            showBookingIssue("offer", nextStep);
            return;
        }
        setDay(value);
        setSelected([]);
        setHours([]);
        setHoursLoading(true);
        setHoursError("");
        clearBookingError();
        if (value === day) setRevision(v => v + 1);
    }
    function chooseMonth(value: string) {
        setMonth(value);
        setDay("");
        setSelected([]);
        clearBookingError();
    }
    const requiresConfirmation = selected.some(s => hours.some(h => h.startTime === s.startTime && h.state === "REQUEST"));
    const group = lessonType === "GROUP";
    const directionOffers = offers.filter(o => o.activityType === direction);
    const groupRates = directionOffers.filter(o => o.serviceType === "GROUP").sort((a, b) => a.minParticipants - b.minParticipants);
    const individualRate = directionOffers.find(o => o.serviceType === "INDIVIDUAL");
    const people = offer?.minParticipants || 0;
    const directions = [...new Set(offers.map(o => o.activityType))];
    const total = offer ? hourlyTotal(offer.price, people, duration) : 0;
    const deposit = Math.round(Math.round(total * 100) * 8 / 100) / 100;
    const durationLabel = (minutes: number) => minutes === 90 ? "1 ч 30 мин" : `${minutes / 60} ч`;
    function chooseDirection(value: string) {
        const initialLesson = defaultBookingLesson(offers, value);
        setDirection(value);
        setOffer(initialLesson.offer);
        setSelected([]);
        setLessonType(initialLesson.lessonType);
        if (!day) { setDay(resortToday()); setMonth(resortToday().slice(0, 7)); }
        setDuration(60);
        clearBookingError();
    }
    function candidate(index: number): { state: (typeof hours)[number]["state"]; parts: typeof hours } {
        const parts = hours.slice(index, index + duration / 30);
        if (duration < 60 || duration % 30 !== 0 || parts.length !== duration / 30) return { state: "CLOSED", parts: [] };
        const states = parts.map(part => part.state);
        const state = states.includes("PAST") ? "PAST" : states.includes("BOOKED") ? "BOOKED" : states.includes("CLOSED") ? "CLOSED" : states.includes("REQUEST") ? "REQUEST" : "OPEN";
        return { state, parts };
    }
    function chooseStart(index: number) {
        const { parts, state } = candidate(index);
        if (!["OPEN", "REQUEST"].includes(state)) return;
        clearBookingError();
        setSelected(parts.map(part => ({ availableDate: day, startTime: part.startTime, endTime: part.endTime, available: true, isActive: true })));
    }
    function chooseLesson(type: string) {
        if (lessonType === type) return;
        setLessonType(type);
        setOffer(type === "INDIVIDUAL" ? individualRate || null : null);
        setDuration(60);
        if (!day) { setDay(resortToday()); setMonth(resortToday().slice(0, 7)); }
        setSelected([]);
        clearBookingError();
    }
    function chooseGroupRate(value: ServiceOffer) {
        if (offer?.id === value.id) return;
        setOffer(value);
        if (!day) { setDay(resortToday()); setMonth(resortToday().slice(0, 7)); }
        setSelected([]);
        clearBookingError();
    }
    const nextStep = !direction ? "Сначала выберите направление." : !lessonType ? "Сначала выберите вид занятия: индивидуальное или групповое." : !offer ? "Выберите количество участников группового занятия." : !day ? "Выберите день занятия в календаре." : !selected.length ? "Выберите доступное время занятия." : "";
    async function book() {
        if (!offers.length) { setErr("Инструктор пока не указал услуги. Отправить заявку нельзя."); return; }
        if (busy) return;
        if (!offer) { showBookingIssue("offer", nextStep); return; }
        if (!day) { showBookingIssue("date", nextStep); return; }
        if (hoursLoading) { showBookingIssue("time", "Расписание загружается. Дождитесь доступных интервалов."); return; }
        if (hoursError) { showBookingIssue("time", "Не удалось загрузить доступное время. Повторите загрузку."); return; }
        if (!selected.length || selected.length * 30 !== duration) { showBookingIssue("time", "Выберите свободный промежуток времени для занятия."); return; }
        if (!auth.isAuthenticated) { nav(`/login?redirect=${encodeURIComponent(window.location.pathname)}`); return; }
        setBusy(true);
        clearBookingError();
        try {
            const booking = await instructorApi.createBooking({ serviceOfferId: offer.id!, startAt: slotKey(selected[0]), participantsCount: people, durationMinutes: selected.length * 30, note });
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
                <div className="im-profile-photo">{(mainImage?.imageUrl || x.profileImageUrl) ? <img src={mainImage?.imageUrl || x.profileImageUrl} alt={`Фото ${x.firstName || "инструктора"}`}/> : <div className="im-avatar big">{x.firstName?.[0] || "И"}</div>}</div>
                {activeImages.length > 1 && <div className="im-profile-thumbs">{activeImages.map(img => <a key={img.id} href={img.imageUrl} target="_blank" rel="noreferrer" className={img.id === mainImage?.id ? "main" : ""}><img src={img.imageUrl} alt={img.altText || `Фото ${x.firstName || "инструктора"}`}/>{img.mainImage && <span>Главное</span>}</a>)}</div>}
            </div>
            <div className="im-profile-main">
                <div className="im-row"><span className="im-verified inline">✓ Профиль проверен</span><InstructorFavoriteButton id={iid}/></div>
                <h1>{instructorName(x)}</h1>
                <div className="im-tags">{getDirections(x).map(direction => <span key={direction}>{directionLabels[direction] || direction}</span>)}</div>
                <p>{x.description}</p>
                {x.videoUrl && /^https?:\/\//i.test(x.videoUrl) && <a className="btn" href={x.videoUrl} target="_blank" rel="noopener noreferrer">Смотреть видео</a>}
                <div className="im-stats"><div><b>{x.experienceYears ?? "—"}</b><small>лет опыта</small></div><div><b>{x.rating ? x.rating.toFixed(1) : "—"}</b><small>рейтинг</small></div><div><b>{x.languages || "—"}</b><small>языки</small></div></div>
                <div className="im-preview-field"><b>Уровни подготовки</b><div className="im-tags">{instructorLevels(x).length ? instructorLevels(x).map(level => <span key={level}>{level}</span>) : <span>Не указаны</span>}</div></div>{x.worksWithChildren && <div className="im-preview-field"><b>Возраст учеников</b><span>Работает с детьми</span></div>}
            </div>
        </section>
        <div className="im-detail-grid">
            <section className="card">
                <h2 id="im-choose-offer" tabIndex={-1}>1. Выберите занятие</h2>
                {bookingIssue === "offer" && <p className="im-booking-validation" role="alert">{err}</p>}
                {!offers.length && <p className="im-empty-note">Инструктор пока не указал услуги. Отправить заявку нельзя. Проверьте раздел услуг позже.</p>}
                {directions.length > 0 && <>
                    <h3 className="im-step-title">Направление</h3>
                    <div className="im-choice-row">{directions.map(value => <button type="button" className={`btn ${direction === value ? "btn-primary" : ""}`} key={value} aria-pressed={direction === value} onClick={() => { if (direction !== value) chooseDirection(value); }}>{directionLabels[value] || value}</button>)}</div>
                    <h3 className="im-step-title">Вид занятия</h3>
                    <p className="help im-choice-help">Нажмите на нужный вид занятия, чтобы выбрать его.</p>
                    {!direction ? <p className="im-booking-step-hint">Сначала выберите направление выше.</p> : <div className="im-lesson-choices">
                        {individualRate && <button type="button" aria-pressed={lessonType === "INDIVIDUAL"} className={`btn ${lessonType === "INDIVIDUAL" ? "btn-primary" : ""}`} onClick={() => chooseLesson("INDIVIDUAL")}>
                            <b>Индивидуальное</b><small>{money(individualRate.price, individualRate.currency)} / час</small>
                        </button>}
                        {!!groupRates.length && <button type="button" aria-pressed={group} className={`btn ${group ? "btn-primary" : ""}`} onClick={() => chooseLesson("GROUP")}>
                            <b>Групповое</b><small>От {money(Math.min(...groupRates.map(rate => rate.price)), groupRates[0].currency)} / чел.</small>
                        </button>}
                    </div>}
                    {group && <>
                        <h3 className="im-step-title">Количество участников</h3>
                        <div className="im-group-choices">{groupRates.map(rate => {
                            const chosen = offer?.id === rate.id;
                            return <button type="button" key={rate.id} aria-pressed={chosen} className={`btn ${chosen ? "btn-primary" : ""}`} aria-label={`${participantLabel(rate.minParticipants)}, ${money(rate.price, rate.currency)} за человека в час`} onClick={() => chooseGroupRate(rate)}>
                                <b>{rate.minParticipants} чел.</b><small>{rate.price.toLocaleString("ru-RU")} ₽</small>
                            </button>;
                        })}</div>
                        <p className="help im-choice-help">Цена за человека за 1 час.</p>
                        {!offer && <p className="im-booking-step-hint">Выберите численность группы, чтобы рассчитать стоимость и выбрать дату.</p>}
                    </>}
                    {direction && <><h3 className="im-step-title">Продолжительность</h3><div className="im-choice-row">{[60, 90, 120].map(minutes => <button type="button" key={minutes} className={`btn ${duration === minutes ? "btn-primary" : ""}`} aria-pressed={duration === minutes} onClick={() => { if (minutes !== duration) { setDuration(minutes); setSelected([]); clearBookingError(); } }}>{durationLabel(minutes)}</button>)}</div></>}
                    <h2 id="im-choose-date" tabIndex={-1}>2. Выберите день</h2>
                    {bookingIssue === "date" && <p className="im-booking-validation" role="alert">{err}</p>}
                    {!offer && <p className="help im-choice-help">{nextStep}</p>}
                    <MonthCalendar month={month} onMonth={chooseMonth} day={day} onDay={chooseDay} min={resortToday()}/>
                    <h2 id="im-choose-time" tabIndex={-1}>3. Выберите время</h2>
                    {bookingIssue === "time" && <p className="im-booking-validation" role="alert">{err}</p>}
                    {!offer || !day ? <div className="im-booking-step-hint">{nextStep} <button type="button" className="btn" onClick={() => showBookingIssue(!offer ? "offer" : "date", nextStep)}>{!offer ? "К выбору занятия" : "К выбору дня"}</button></div> : <>
                        <p className="help">Время по МСК. Зелёные интервалы открыты инструктором. Для незанятых интервалов «По запросу» требуется подтверждение.</p>
                        {hoursLoading ? <p>Проверяем время…</p> : hoursError ? <p role="alert">{hoursError} <button type="button" className="btn" onClick={() => setRevision(v => v + 1)}>Повторить</button></p> : <div className="im-hour-grid">{hours.map((h, index) => {
                            const { parts, state } = candidate(index);
                            if (!parts.length) return null;
                            const chosen = selected[0]?.startTime === h.startTime;
                            return <button type="button" key={h.startTime} className={`im-hour ${chosen ? "im-hour-selected" : state === "OPEN" ? "im-hour-free" : state === "REQUEST" ? "im-hour-request" : state === "BOOKED" ? "im-hour-booked" : "im-hour-expired"}`} disabled={!["OPEN", "REQUEST"].includes(state)} aria-pressed={chosen} onClick={() => chooseStart(index)}><b>{h.startTime.slice(0, 5)}–{parts[parts.length - 1].endTime.slice(0, 5)}</b><small>{{ OPEN: "Доступно для бронирования", REQUEST: "По запросу", BOOKED: "Занято", CLOSED: "Закрыто", PAST: "Прошло" }[state]}</small></button>;
                        })}</div>}
                        {!hoursLoading && !hoursError && !hours.some((_, index) => ["OPEN", "REQUEST"].includes(candidate(index).state)) && <p className="im-empty-note">На эту дату нет подходящих интервалов. Выберите другой день или продолжительность.</p>}
                    </>}
                </>}
            </section>
            <aside className="card im-bookbox">
                <h2>Бронирование</h2>
                <div className="im-summary im-framed-summary">
                    <SummaryValue title="Услуга" selected={!!direction && !!lessonType} value={direction && lessonType ? `${directionLabels[direction] || direction} · ${lessonTypeName(lessonType)}` : "Не выбрана"}/>
                    <SummaryValue title="Участники" selected={!!offer} value={offer ? participantLabel(people) : "Не выбраны"}/>
                    <SummaryValue title="Время" selected={selected.length > 0} value={selected.length ? `${selected[0].availableDate} ${selected[0].startTime.slice(0, 5)}–${selected[selected.length - 1].endTime.slice(0, 5)}` : day ? `${day} · время не выбрано` : "Не выбрано"}/>
                    <SummaryValue title="Продолжительность" selected={!!direction} value={direction ? durationLabel(duration) : "Не выбрана"}/>
                    <SummaryValue title="Тариф" selected={!!offer} value={offer ? `${money(offer.price, offer.currency)} / чел. / час` : "Не выбран"}/>
                </div>
                <label>Пожелания<textarea className="input" rows={3} maxLength={2000} value={note} onChange={e => setNote(e.target.value)} placeholder="Уровень, возраст, пожелания…"/></label>
                {offer && <div className="im-price"><span>Полная стоимость занятия</span><b>{money(total, offer.currency)}</b><span>Бронь (8%, после подтверждения)</span><strong>{money(deposit, offer.currency)}</strong></div>}
                {!offers.length ? <p className="im-empty-note">Инструктор пока не указал услуги. Отправить заявку нельзя.</p> : nextStep && <p className="im-booking-step-hint">{nextStep}</p>}
                {requiresConfirmation && <p className="im-empty-note">Это время ещё не открыто в расписании. Заявка не гарантирует бронь: дождитесь подтверждения инструктора.</p>}
                {err && <p className="im-error" role={bookingIssue ? undefined : "alert"}>{err}</p>}
                <button className="btn btn-primary im-wide" disabled={busy || !offers.length} onClick={book}>{busy ? "Отправляем заявку…" : "Отправить заявку инструктору"}</button>
                <p className="help tiny">Полная стоимость занятия оплачивается инструктору. Бронь оплачивается после принятия заявки.</p>
            </aside>
        </div>
        <section className="card im-reviews" aria-labelledby="instructor-reviews-heading">
            <h2 id="instructor-reviews-heading">Отзывы об инструкторе</h2>
            <div className="im-review-list">
                {reviews.length ? reviewPage.items.map(r => <article className="im-review" key={r.id}><b>{r.userName || "Ученик"} · {r.rating}/5</b><p>{r.comment}</p></article>) : <p className="help">Пока нет опубликованных отзывов.</p>}
            </div>
            <Pagination current={reviewPage.current} total={reviewPage.total} setPage={reviewPage.setPage}/>
        </section>
    </div>;
}

function SummaryValue({ title, selected, value }: { title: string; selected: boolean; value: string }) {
    return <span><span>{title}</span><b className={selected ? "im-summary-selected" : "im-summary-unselected"}>{value}</b></span>;
}
