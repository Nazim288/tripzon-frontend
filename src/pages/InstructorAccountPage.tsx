import { INSTRUCTOR_DIRECTIONS, getDirections, formatDirections } from "../types/instructorDirections";
import { type FormEvent, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ApiError, instructorApi, type InstructorBooking, type InstructorProfile, type ScheduleSlot, type ServiceOffer, type InstructorImage } from "../api/instructorMarketplaceApi";
import { BookingCompletionActions, bookingStatusLabel, paymentStatusLabel, bookingTime } from "../components/BookingCompletionActions";
import { chatApi } from "../api/chatApi";
import { useChatRealtime } from "../api/chatRealtime";
import { useAuth } from "../auth/AuthProvider";
import "./services/instructors/InstructorMarketplace.css";
const WORK_AREAS = ["Архыз", "Романтик", "Лунная поляна", "Северный склон", "Южный склон"];
const EXPERIENCE_OPTIONS = Array.from({ length: 20 }, (_, i) => i + 1);
const blank: any = { type: "SKI", directions: ["SKI"], publicName: "", profileImageUrl: "", description: "", experienceYears: 1, languages: "Русский", hasOwnEquipment: false, worksWithChildren: false, worksWithBeginners: true, worksWithAdvanced: false, worksWithAmateurs: false, videoUrl: "", workArea: "Архыз", certifications: "" };
const blankVerification: any = { legalFirstName: "", legalLastName: "", legalMiddleName: "", passportSeries: "", passportNumber: "", passportIssuedBy: "", taxId: "", licenseNumber: "" };
type Tab = "home" | "profile" | "services" | "schedule" | "bookings" | "chats";
export function InstructorAccountPage() {
    const { hasRole, user } = useAuth(), isInstructor = hasRole("INSTRUCTOR");
    const { conversations, unreadCount: unread, refresh: refreshChats } = useChatRealtime();
    const [me, setMe] = useState<InstructorProfile | null>(null), [missing, setMissing] = useState(false), [form, setForm] = useState<any>(blank), [verification, setVerification] = useState<any>(blankVerification), [notice, setNotice] = useState(""), [err, setErr] = useState("");
    const [images, setImages] = useState<InstructorImage[]>([]);
    const [tab, setTab] = useState<Tab>(new URLSearchParams(window.location.search).get("tab") === "bookings" ? "bookings" : "home"), [offers, setOffers] = useState<ServiceOffer[]>([]), [slots, setSlots] = useState<ScheduleSlot[]>([]), [bookings, setBookings] = useState<InstructorBooking[]>([]);
    const [of, setOf] = useState<ServiceOffer>({ activityType: "SKI", serviceType: "INDIVIDUAL", priceUnit: "HOUR", name: "Индивидуальное занятие", description: "", price: 5000, currency: "RUB", durationMinutes: 60, minParticipants: 1, maxParticipants: 1, isActive: true });
    const [editingOffer, setEditingOffer] = useState<number | null>(null);
    const [sl, setSl] = useState<ScheduleSlot>({ availableDate: "", startTime: "09:00", endTime: "10:00", available: true, isActive: true });
    async function load() {
        setErr("");
        try {
            const m = await instructorApi.me();
            if (!m) {
                setMe(null);
                setMissing(true);
                setImages([]);
                setForm(blank);
                return;
            }
            setMe(m);
            setForm({ ...blank, ...m, directions: getDirections(m) });
            setMissing(false);
            try {
                setImages(await instructorApi.myImages());
            }
            catch (e: any) {
                setImages([]);
                setErr(e?.message || "Не удалось загрузить фотографии");
            }
            if (isInstructor) {
                const [servicesResult, scheduleResult, bookingsResult, conversationsResult] = await Promise.allSettled([
                    instructorApi.myServices(),
                    instructorApi.mySchedule(),
                    instructorApi.instructorBookings(),
                    chatApi.list()
                ]);
                if (servicesResult.status === "fulfilled")
                    setOffers(servicesResult.value);
                if (scheduleResult.status === "fulfilled")
                    setSlots(scheduleResult.value);
                if (bookingsResult.status === "fulfilled")
                    setBookings(bookingsResult.value);
                if (conversationsResult.status === "fulfilled")
                    void refreshChats();
            }
        }
        catch (e: any) {
            if (e instanceof ApiError && e.status === 404) {
                setMe(null);
                setMissing(true);
            }
            else
                setErr(e?.message || "Не удалось загрузить данные");
        }
    }
    useEffect(() => { void load(); }, [isInstructor]);
    useEffect(() => {
        if (!isInstructor)
            return;
        if (tab === "bookings" || tab === "home")
            void instructorApi.instructorBookings().then(setBookings).catch(() => { });
        if (tab === "chats" || tab === "home")
            void refreshChats();
    }, [tab, isInstructor]);
    useEffect(() => {
        if (tab !== "bookings" || !isInstructor) return;
        const refresh = () => instructorApi.instructorBookings().then(setBookings).catch(() => undefined);
        const timer = window.setInterval(refresh, 15000);
        return () => window.clearInterval(timer);
    }, [tab, isInstructor]);
    useEffect(() => {
        if (tab === "bookings" && window.location.hash.startsWith("#booking-")) {
            document.getElementById(window.location.hash.slice(1))?.scrollIntoView({ block: "center" });
        }
    }, [tab, bookings.length]);
    const pending = me?.verificationStatus === "PENDING_VERIFICATION", rejected = me?.verificationStatus === "REJECTED", suspended = me?.verificationStatus === "SUSPENDED";
    async function save(e: FormEvent) { e.preventDefault(); try {
        if (!getDirections(form).length)
            throw new Error("Выберите хотя бы одно направление");
        const creating = missing || !me;
        const m = creating ? await instructorApi.createProfile(form) : await instructorApi.updateProfile(form);
        let actual = m;
        if (!creating && isInstructor) {
            try {
                actual = (await instructorApi.me()) || m;
            }
            catch {
                actual = m;
            }
            if (!actual.pendingProfileChange) {
                actual = { ...actual, pendingProfileChange: { id: 0, instructorId: actual.id, status: "PENDING", requestedProfile: { ...form }, createdAt: new Date().toISOString() } } as InstructorProfile;
            }
        }
        setMe(actual);
        setForm({ ...blank, ...actual, ...(actual.pendingProfileChange?.requestedProfile || {}), directions: getDirections(actual.pendingProfileChange?.requestedProfile || actual) });
        if (!creating) setImages(await instructorApi.myImages());
        setMissing(false);
        setErr("");
        if (creating) {
            setImages([]);
            setNotice("Данные заявки сохранены. Теперь можно добавить до 8 фотографий.");
        }
        else
            setNotice(isInstructor ? "Изменения отправлены администратору на проверку" : "Данные заявки сохранены");
    }
    catch (e: any) {
        setErr(e?.message || "Не удалось сохранить");
    } }
    async function submit(e: FormEvent) { e.preventDefault(); try {
        setMe(await instructorApi.submitVerification(verification));
        setNotice("Заявка отправлена администратору. До решения повторная отправка недоступна.");
        setErr("");
    }
    catch (e: any) {
        setErr(e?.message || "Не удалось отправить заявку");
    } }
    async function addGalleryImage(file?: File) { if (!file)
        return; if (!me || missing) {
        setErr("Сначала сохраните основные данные заявки, затем добавьте фотографии");
        return;
    } if (images.length >= 8) {
        setErr("Можно загрузить не более 8 фотографий");
        return;
    } try {
        setErr("");
        const uploaded = await instructorApi.uploadImage(file);
        setImages((current: any[]) => { if (current.some(img => img.id === uploaded.id))
            return current.map(img => img.id === uploaded.id ? uploaded : img); return [...current, uploaded].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)); });
        setNotice("Фото добавлено в галерею");
    }
    catch (e: any) {
        setErr(e?.message || "Не удалось загрузить фото");
    } }
    async function removeGalleryImage(id: number) { try {
        await instructorApi.deleteImage(id);
        setImages(await instructorApi.myImages());
    }
    catch (e: any) {
        setErr(e?.message || "Не удалось удалить фото");
    } }
    async function addOffer(e: FormEvent) { e.preventDefault(); try {
        setErr("");
        if (of.minParticipants < 1 || of.maxParticipants < of.minParticipants)
            throw new Error("Проверьте количество участников: значение «до» не может быть меньше «от». ");
        if (of.durationMinutes < 1)
            throw new Error("Укажите длительность занятия в минутах");
        if (of.price < 0)
            throw new Error("Цена не может быть отрицательной");
        if (editingOffer && of.id) {
            await instructorApi.updateService(editingOffer, of);
            setNotice("Услуга обновлена");
        }
        else {
            await instructorApi.addService(of);
            setNotice("Услуга добавлена");
        }
        setOffers(await instructorApi.myServices());
        setEditingOffer(null);
    }
    catch (e: any) {
        setErr(e?.message || "Не удалось сохранить услугу");
    } }
    function editOffer(o: ServiceOffer) { setOf({ ...o, name: o.serviceType === "GROUP" ? "Групповое занятие" : "Индивидуальное занятие", durationMinutes: 60, priceUnit: "HOUR", minParticipants: o.serviceType === "GROUP" ? Math.min(10, Math.max(2, o.minParticipants)) : 1, maxParticipants: o.serviceType === "GROUP" ? Math.min(10, Math.max(2, o.maxParticipants)) : 1 }); setEditingOffer(o.id || null); }
    function dateOnly(d: Date) { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; }
    function slotState(s: ScheduleSlot) { const end = new Date(`${s.availableDate}T${s.endTime}`); if (end.getTime() < Date.now())
        return "expired"; const occupied = bookings.some(b => b.paymentStatus === "PAID" && ["CONFIRMED", "COMPLETED"].includes(b.status) && b.startAt.startsWith(`${s.availableDate}T`) && new Date(b.startAt) < new Date(`${s.availableDate}T${s.endTime}`) && new Date(b.endAt) > new Date(`${s.availableDate}T${s.startTime}`)); return occupied ? "booked" : "free"; }
    async function addSlot(e: FormEvent) { e.preventDefault(); try {
        setErr("");
        if (!sl.availableDate)
            throw new Error("Укажите дату");
        if (!sl.startTime || !sl.endTime)
            throw new Error("Укажите время начала и окончания");
        const start = new Date(`${sl.availableDate}T${sl.startTime}`), end = new Date(`${sl.availableDate}T${sl.endTime}`);
        const max = new Date();
        max.setDate(max.getDate() + 60);
        if (start.getTime() <= Date.now())
            throw new Error("Нельзя добавить прошедшее время");
        if (start >= end)
            throw new Error("Время окончания должно быть позже времени начала");
        if (start > max)
            throw new Error("Расписание можно добавить максимум на 60 дней вперёд");
        const overlap = slots.some(x => x.availableDate === sl.availableDate && new Date(`${x.availableDate}T${x.startTime}`) < end && new Date(`${x.availableDate}T${x.endTime}`) > start);
        if (overlap)
            throw new Error("Этот временной промежуток пересекается с уже добавленным");
        await instructorApi.addSchedule(sl);
        setSlots(await instructorApi.mySchedule());
        setNotice("Свободное время добавлено");
    }
    catch (e: any) {
        setErr(e?.message || "Не удалось добавить время");
    } }
    if (!isInstructor)
        return <div className="im-page"><div className="im-account-head"><div><span className="im-kicker">СТАТЬ ИНСТРУКТОРОМ</span><h1>Заявка инструктора</h1></div><Link className="btn" to="/profile">← Личный кабинет</Link></div>{notice && <div className="im-notice">{notice}</div>}{err && <div className="im-error">{err}</div>}{pending && <section className="card im-account-section"><h2>Заявка на рассмотрении</h2><p>Администратор проверяет ваши данные и документы. Пока проверка не завершена, изменить или повторно отправить заявку нельзя.</p></section>}{me?.verificationStatus === "VERIFIED" && <section className="card im-account-section"><h2>Заявка подтверждена</h2><p>Вам присвоена роль инструктора. Перезайдите в аккаунт, чтобы JWT получил новую роль и появился рабочий кабинет.</p></section>}{rejected && <section className="card im-account-section"><h2>Заявка возвращена на исправление</h2><div className="im-error">Причина: {me?.rejectionReason || "Администратор не указал причину"}</div><p>Исправьте данные ниже и отправьте заявку повторно.</p></section>}{!pending && me?.verificationStatus !== "VERIFIED" && <ApplicationForm form={form} setForm={setForm} verification={verification} setVerification={setVerification} save={save} submit={submit} images={images} galleryUpload={addGalleryImage} galleryRemove={removeGalleryImage} hasProfile={!missing}/>}</div>;
    return <div className="im-page"><div className="im-account-head"><div><span className="im-kicker">РАБОЧАЯ ПАНЕЛЬ</span><h1>Кабинет инструктора</h1></div><Link className="btn" to="/profile">← Личный кабинет</Link></div>{notice && <div className="im-notice">{notice}</div>}{err && <div className="im-error">{err}</div>}{suspended && <div className="im-error">Работа кабинета ограничена администратором. Причина: {me?.suspensionReason}</div>}
 <div className="im-cabinet-tabs">{([['home', 'Главная'], ['profile', 'Профиль'], ['services', 'Услуги и цены'], ['schedule', 'Расписание'], ['bookings', 'Заявки и история'], ['chats', `Чаты${unread ? ` (${unread})` : ''}`]] as [
        Tab,
        string
    ][]).map(([id, t]) => <button key={id} className={tab === id ? "btn btn-primary" : "btn"} onClick={() => setTab(id)}>{t}</button>)}</div>
 {tab === "home" && <section className="card im-account-section"><div className="im-home-profile"><div>{images[0]?.imageUrl ? <img className="im-home-avatar" src={(images.find(i => i.mainImage) || images[0]).imageUrl} alt="Фото инструктора"/> : <div className="im-avatar big">{(me?.publicName || me?.firstName || "И")[0]}</div>}</div><div><span className="im-kicker">ПРОФИЛЬ ИНСТРУКТОРА</span><h2>{me?.publicName || [me?.firstName, me?.lastName].filter(Boolean).join(" ") || "Инструктор"}</h2><p><b>{formatDirections(me)}</b> · стаж {me?.experienceYears ?? "—"} лет · {me?.workArea || "Зона не указана"}</p><p>{me?.description || "Добавьте информацию о себе в разделе «Профиль»."}</p><div className="im-tags">{me?.worksWithBeginners && <span>Начинающие</span>}{me?.worksWithAmateurs && <span>Любители</span>}{me?.worksWithAdvanced && <span>Продвинутые</span>}{me?.worksWithChildren && <span>Дети</span>}</div></div></div>{me?.pendingProfileChange && <div className="im-notice">Изменения профиля №{me.pendingProfileChange.id} находятся на проверке. До решения администратора посетители видят предыдущую подтверждённую версию.</div>}<div className="im-home-actions"><button className="btn" onClick={() => setTab("profile")}>Изменить профиль</button><button className="btn" onClick={() => setTab("services")}>Услуги и цены</button><button className="btn" onClick={() => setTab("schedule")}>Расписание</button><button className="btn btn-primary" onClick={() => setTab("bookings")}>Заявки ({bookings.filter(b => b.status === "PENDING_INSTRUCTOR").length})</button><button className="btn" onClick={() => setTab("chats")}>Чаты ({unread})</button></div></section>}
 {tab === "profile" && <section className="card im-account-section"><h2>Публичный профиль</h2><p className="help">Имя, фото, стаж, специализация и описание меняются только после проверки администратором.</p><InstructorGallery images={images} upload={addGalleryImage} remove={removeGalleryImage} mainUrl={form.profileImageUrl} selectMain={(url: string) => setForm({ ...form, profileImageUrl: url })} disabled={!!me?.pendingProfileChange}/><ProfileForm form={form} setForm={setForm} save={save} disabled={!!me?.pendingProfileChange}/>{me?.pendingProfileChange && <p className="help">Новый запрос на изменение можно отправить после решения по текущему.</p>}</section>}
 {tab === "services" && <section className="card im-account-section"><h2>Услуги и цены</h2><p className="help">Настройте стоимость, длительность занятия и допустимое количество участников. Все числовые поля подписаны.</p><div className="im-manage-list">{offers.map(o => <div key={o.id}><span><b>{o.name}</b><small>Цена: {o.price.toLocaleString()} ₽ · Длительность: {o.durationMinutes} мин · Участников: {o.minParticipants}–{o.maxParticipants}</small></span><span className="im-row-actions"><button className="btn" onClick={() => editOffer(o)}>Изменить</button><button className="btn" onClick={async () => { await instructorApi.deleteService(o.id!); setOffers(await instructorApi.myServices()); }}>Удалить</button></span></div>)}</div><form className="im-form-grid" onSubmit={addOffer}><label className="span2">Название услуги<select className="input" value={of.serviceType} onChange={e => {
    const group = e.target.value === "GROUP";
    setOf({ ...of, serviceType: e.target.value, name: group ? "Групповое занятие" : "Индивидуальное занятие", minParticipants: group ? 2 : 1, maxParticipants: group ? 2 : 1, durationMinutes: 60, priceUnit: "HOUR" });
}}><option value="INDIVIDUAL">Индивидуальное занятие</option><option value="GROUP">Групповое занятие</option></select></label><label>Цена, ₽<input className="input" type="number" min="0" value={of.price} onChange={e => setOf({ ...of, price: +e.target.value })}/></label><label>Тариф<input className="input" readOnly value="За 1 час"/></label><label>Участников от<select className="input" disabled={of.serviceType !== "GROUP"} value={of.minParticipants} onChange={e => setOf({ ...of, minParticipants: +e.target.value, maxParticipants: Math.max(of.maxParticipants, +e.target.value) })}>{(of.serviceType === "GROUP" ? Array.from({ length: 11 - (2) }, (_, i) => i + (2)) : [1]).map(n => <option key={n} value={n}>{n}</option>)}</select></label><label>Участников до<select className="input" disabled={of.serviceType !== "GROUP"} value={of.maxParticipants} onChange={e => setOf({ ...of, maxParticipants: +e.target.value })}>{(of.serviceType === "GROUP" ? Array.from({ length: 11 - (of.minParticipants) }, (_, i) => i + (of.minParticipants)) : [1]).map(n => <option key={n} value={n}>{n}</option>)}</select></label><button className="btn btn-primary">{editingOffer ? "Обновить услугу" : "Добавить услугу"}</button>{editingOffer && <button type="button" className="btn" onClick={() => setEditingOffer(null)}>Отмена</button>}</form></section>}
 {tab === "schedule" && <section className="card im-account-section"><h2>Расписание</h2><p className="help">Тут вы можете добавить свободные временные промежутки, которые будут отражаться при поиске инструкторов. Укажите конкретную дату и время. Добавлять можно только будущее время, максимум на 60 дней вперёд, без пересечений.</p><form className="im-form-grid im-schedule-form" onSubmit={addSlot}><label>Дата<input className="input" required type="date" min={dateOnly(new Date())} max={dateOnly(new Date(Date.now() + 60 * 86400000))} value={sl.availableDate} onChange={e => setSl({ ...sl, availableDate: e.target.value })}/></label><label>Часовой интервал<select className="input" value={sl.startTime} onChange={e => {
    const hour = Number(e.target.value.slice(0, 2));
    setSl({ ...sl, startTime: e.target.value, endTime: `${String(hour + 1).padStart(2, "0")}:00` });
}}>{Array.from({ length: 23 }, (_, h) => <option key={h} value={`${String(h).padStart(2, "0")}:00`}>{String(h).padStart(2, "0")}:00–{String(h + 1).padStart(2, "0")}:00</option>)}</select></label><button className="btn btn-primary">Добавить время</button></form><div className="im-calendar-head"><h3>{sl.availableDate ? `Интервалы на ${new Date(`${sl.availableDate}T00:00`).toLocaleDateString("ru-RU")}` : "Все добавленные даты"}</h3><small>Свободные интервалы доступны клиентам; оплаченные брони отмечаются как занятые.</small></div><div className="im-manage-list">{slots.filter(s => !sl.availableDate || s.availableDate === sl.availableDate).map(s => { const state = slotState(s); return <div key={s.id} className={`im-slot-${state}`}><span><b>{new Date(`${s.availableDate}T00:00`).toLocaleDateString("ru-RU")} · {s.startTime.slice(0, 5)}–{s.endTime.slice(0, 5)}</b><small>{state === "expired" ? "Просрочено" : state === "booked" ? "Забронировано и оплачено" : "Свободно для бронирования"}</small></span><button className="btn" onClick={async () => { await instructorApi.deleteSchedule(s.id!); setSlots(await instructorApi.mySchedule()); }}>Удалить</button></div>; })}</div></section>}
 {tab === "bookings" && <section className="card im-account-section">
    <h2>Заявки и вся история</h2>
    <div className="im-manage-list booking-cabinet-list">{bookings.map(b => <div key={b.id} id={`booking-${b.id}`}>
        <span><b>Заявка #{b.id} · {b.serviceName}</b><small>{bookingTime(b.startAt)} — {bookingTime(b.endAt)} · {b.participantsCount} чел.</small><small>{bookingStatusLabel(b.status)} · {paymentStatusLabel(b.paymentStatus)}</small>{b.customerNote && <small>Комментарий: {b.customerNote}</small>}</span>
        <strong>{b.totalAmount.toLocaleString()} ₽</strong>
        <span className="booking-order-actions">
            {b.conversationId && <Link className="btn" to={`/chat/${b.conversationId}`}>История переписки</Link>}
            {b.status === "PENDING_INSTRUCTOR" && <>
                <button className="btn btn-primary" onClick={async () => { try { await instructorApi.acceptBooking(b.id); setBookings(await instructorApi.instructorBookings()); await refreshChats(); } catch (e: any) { setErr(e.message); } }}>Принять</button>
                <button className="btn" onClick={async () => { try { await instructorApi.declineBooking(b.id); setBookings(await instructorApi.instructorBookings()); } catch (e: any) { setErr(e.message); } }}>Отклонить</button>
            </>}
            {["PENDING_PAYMENT", "CONFIRMED"].includes(b.status) && <button className="btn" onClick={async () => { try { await instructorApi.instructorCancelBooking(b.id); setBookings(await instructorApi.instructorBookings()); } catch (e: any) { setErr(e.message); } }}>Отменить</button>}
            <BookingCompletionActions booking={b} role="instructor" onUpdate={next => setBookings(old => old.map(item => item.id === next.id ? next : item))}/>
        </span>
    </div>)}</div>
    {!bookings.length && <p>Заявок пока нет.</p>}
 </section>}

 {tab === "chats" && <section className="card im-account-section"><h2>Чаты</h2><p className="help">Диалоги названы по собеседнику или системному каналу. Последнее сообщение показано отдельно, чтобы нужную переписку было легко найти.</p><div className="im-manage-list">{conversations.map(c => { const other = c.participants?.find((p: any) => p.login && p.login !== user?.username) || c.participants?.[0]; const personName = [(other as any)?.firstName, (other as any)?.lastName].filter(Boolean).join(" "); const chatName = c.title || personName || (c.systemChannel ? c.systemChannel.replaceAll("_", " ") : "Диалог"); return <div key={c.id}><span><b>{chatName}</b><small>{c.lastMessage?.content || "Сообщений пока нет"}</small><small>{c.updatedAt ? new Date(c.updatedAt).toLocaleString("ru-RU") : ""}</small></span>{c.unreadCount > 0 && <strong>{c.unreadCount}</strong>}<Link className="btn btn-primary" to={`/chat/${c.id}`}>Открыть</Link></div>; })}</div>{!conversations.length && <p>Диалогов пока нет.</p>}</section>}
 </div>;
}
function ProfileForm({ form, setForm, save, disabled = false, submitLabel = "Сохранить и отправить на проверку" }: any) {
    return <form className="im-form-grid" onSubmit={save}><div className="span2"><b>Направления обучения</b><div className="im-checks">{INSTRUCTOR_DIRECTIONS.map(x => <label key={x.value}><input type="checkbox" disabled={disabled} checked={getDirections(form).includes(x.value)} onChange={e => {
                const current = getDirections(form);
                const directions = e.target.checked ? [...current, x.value] : current.filter(value => value !== x.value);
                if (!directions.length)
                    return;
                setForm({ ...form, directions, type: directions.includes(form.type) ? form.type : directions[0] });
            }}/>{x.label}</label>)}</div><small className="help">Выберите одно или несколько направлений.</small></div><label>Отображаемое имя<input className="input" disabled={disabled} value={form.publicName || ""} onChange={e => setForm({ ...form, publicName: e.target.value })}/></label><label>Стаж<select className="input" disabled={disabled} value={Math.min(Math.max(Number(form.experienceYears) || 1, 1), 20)} onChange={e => setForm({ ...form, experienceYears: +e.target.value })}>{EXPERIENCE_OPTIONS.map(y => <option key={y} value={y}>{y === 20 ? "20+ лет" : `${y} ${y === 1 ? "год" : y < 5 ? "года" : "лет"}`}</option>)}</select></label><LanguagePicker value={form.languages || ""} disabled={disabled} onChange={(languages: string) => setForm({ ...form, languages })}/><label>Зона работы<select className="input" disabled={disabled} value={form.workArea || "Архыз"} onChange={e => setForm({ ...form, workArea: e.target.value })}>{WORK_AREAS.map(x => <option key={x}>{x}</option>)}</select></label><label>Ссылка на видео<input className="input" disabled={disabled} type="url" placeholder="https://…" value={form.videoUrl || ""} onChange={e => setForm({ ...form, videoUrl: e.target.value })}/></label><label className="span2">О себе<textarea className="input" disabled={disabled} rows={5} value={form.description || ""} onChange={e => setForm({ ...form, description: e.target.value })}/></label><label className="span2">Сертификаты и достижения<textarea className="input" disabled={disabled} value={form.certifications || ""} onChange={e => setForm({ ...form, certifications: e.target.value })}/></label><div className="span2"><b>С кем работает</b><div className="im-checks">{[["worksWithBeginners", "Начинающие"], ["worksWithAmateurs", "Любители"], ["worksWithAdvanced", "Продвинутые"], ["worksWithChildren", "Дети"], ["hasOwnEquipment", "Своё оборудование"]].map(([k, t]) => <label key={k}><input type="checkbox" disabled={disabled} checked={!!form[k]} onChange={e => setForm({ ...form, [k]: e.target.checked })}/>{t}</label>)}</div></div><button disabled={disabled} className="btn btn-primary">{disabled ? "На проверке у админа" : submitLabel}</button></form>;
}
function ApplicationForm({ form, setForm, verification, setVerification, save, submit, images, galleryUpload, galleryRemove, hasProfile }: any) { return <><section className="card im-account-section"><h2>1. Публичные данные</h2><InstructorGallery images={images} upload={galleryUpload} remove={galleryRemove} mainUrl={form.profileImageUrl} selectMain={(url: string) => setForm({ ...form, profileImageUrl: url })} disabled={!hasProfile}/>{!hasProfile && <p className="help">Сначала сохраните основные данные заявки. После этого здесь откроется загрузка до 8 фотографий.</p>}<ProfileForm form={form} setForm={setForm} save={save} submitLabel="Сохранить данные заявки"/></section>{hasProfile && <section className="card im-account-section"><h2>2. Данные для проверки</h2><p className="help">Эти данные не публикуются и доступны только администратору.</p><form className="im-form-grid" onSubmit={submit}><label>Имя по документам<input className="input" required value={verification.legalFirstName} onChange={e => setVerification({ ...verification, legalFirstName: e.target.value })}/></label><label>Фамилия<input className="input" required value={verification.legalLastName} onChange={e => setVerification({ ...verification, legalLastName: e.target.value })}/></label><label>Отчество<input className="input" value={verification.legalMiddleName} onChange={e => setVerification({ ...verification, legalMiddleName: e.target.value })}/></label><label>Серия паспорта<input className="input" value={verification.passportSeries} onChange={e => setVerification({ ...verification, passportSeries: e.target.value })}/></label><label>Номер паспорта<input className="input" value={verification.passportNumber} onChange={e => setVerification({ ...verification, passportNumber: e.target.value })}/></label><label>Лицензия / удостоверение<input className="input" value={verification.licenseNumber} onChange={e => setVerification({ ...verification, licenseNumber: e.target.value })}/></label><button className="btn btn-primary">Отправить заявку администратору</button></form></section>}</>; }
function InstructorGallery({ images, upload, remove, mainUrl, selectMain, disabled = false }: any) { return <div><div className="im-section-title"><div><b>Фотографии</b><small> До 8 фото. Выберите главное фото и сохраните профиль.</small></div><strong>{images.length}/8</strong></div><div className="im-gallery">{images.map((img: any) => <div className="im-gallery-item" key={img.id}><img src={img.imageUrl} alt={img.altText || "Фото инструктора"}/>{(mainUrl ? mainUrl === img.imageUrl : img.mainImage) ? <span>Главное фото</span> : !disabled && <button type="button" className="btn" onClick={() => selectMain(img.imageUrl)}>Сделать главной</button>}{!disabled && <button type="button" className="btn" onClick={() => remove(img.id)}>×</button>}</div>)}{images.length < 8 && !disabled ? <label className="im-gallery-add">+ Добавить фото<input hidden type="file" accept="image/*" onChange={e => upload(e.target.files?.[0])}/></label> : null}</div></div>; }

const LANGUAGES = ["Русский", "Английский", "Немецкий", "Французский", "Испанский", "Итальянский", "Турецкий", "Арабский", "Китайский", "Карачаево-балкарский", "Кабардино-черкесский"];
function LanguagePicker({ value, disabled, onChange }: { value: string; disabled?: boolean; onChange: (value: string) => void }) {
    const selected = value.split(",").map(x => x.trim()).filter(Boolean);
    const options = Array.from(new Set([...LANGUAGES, ...selected]));
    return <div><b>Языки</b><details><summary>{selected.join(", ") || "Выберите языки"}</summary><div className="im-checks">{options.map(language => <label key={language}><input type="checkbox" disabled={disabled} checked={selected.includes(language)} onChange={e => onChange((e.target.checked ? [...selected, language] : selected.filter(x => x !== language)).join(", "))}/>{language}</label>)}</div></details></div>;
}
