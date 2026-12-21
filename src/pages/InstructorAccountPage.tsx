import { PhotoPreview } from "../components/PhotoPreview";
import { emptyOffer, groupOffers, groupTemplatesByDirection, lessonTypeName, MAX_HOURLY_PRICE, participantLabel, sizesFor, templateKey, templatePayload, validateOfferDraft, type OfferDraft, type OfferFieldErrors } from "../types/instructorTariffs";
import { useResort } from "../api/resort";
import { INSTRUCTOR_DIRECTIONS, getDirections, formatDirections, instructorName, instructorLevels } from "../types/instructorDirections";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ApiError, instructorApi, type InstructorBooking, type InstructorProfile, type ScheduleSlot, type ServiceOffer, type InstructorImage } from "../api/instructorMarketplaceApi";
import { InstructorBookingCard, useBookingUnread } from "../components/InstructorBookingCard";
import { InstructorWorkCalendar } from "../components/InstructorWorkCalendar";
import { SupportPanel } from "../components/SupportPanel";
import { MonthCalendar, monthDays } from "../components/MonthCalendar";
import { BookingCompletionActions, bookingStatusLabel, paymentStatusLabel, bookingTime } from "../components/BookingCompletionActions";
import { useHistoryPage } from "../components/useHistoryPage";
import { BookingFilters, Pagination } from "../components/ListControls";
import { ImageCropModal } from "../components/admin/ImageCropModal";
import { FiHome, FiUser, FiCalendar, FiList, FiBarChart2, FiHelpCircle, FiSettings, FiTag } from "react-icons/fi";
import { useChatRealtime } from "../api/chatRealtime";
import { useAuth } from "../auth/AuthProvider";
import "./services/instructors/InstructorMarketplace.css";
const CANCEL_REASONS = [
    ["ILLNESS", "Болезнь или травма"], ["PERSONAL", "Личные обстоятельства"],
    ["WEATHER", "Погодные условия или закрытие трасс"], ["SCHEDULE_CONFLICT", "Изменение расписания"], ["OTHER", "Другая причина"]
];
const timeLabel = (hour: number) => `${String(Math.floor(hour)).padStart(2, "0")}:${hour % 1 ? "30" : "00"}`;
const hourValue = (value: string) => Number(value.slice(0, 2)) + Number(value.slice(3, 5)) / 60;
const workIntervals = Array.from({ length: 26 }, (_, i) => 9 + i / 2);
const reservedBooking = (b: InstructorBooking) => ["PENDING_PAYMENT", "CONFIRMED"].includes(b.status)
    && (b.status !== "PENDING_PAYMENT" || !b.paymentExpiresAt || Date.parse(b.paymentExpiresAt.slice(0, 19) + "+03:00") > Date.now());
const resortDay = (offset = 0) => new Date(Date.now() + offset * 86400000).toLocaleDateString("sv-SE", { timeZone: "Europe/Moscow" });
const initialScheduleDay = () => {
    const date = new URLSearchParams(window.location.search).get("day");
    return date && /^\d{4}-\d{2}-\d{2}$/.test(date) && date >= resortDay() && date <= resortDay(60) && !Number.isNaN(Date.parse(`${date}T12:00:00+03:00`)) ? date : resortDay(1);
};
const EXPERIENCE_OPTIONS = Array.from({ length: 20 }, (_, i) => i + 1);
const blank: any = { type: "SKI", directions: ["SKI"], publicName: "", profileImageUrl: "", description: "", experienceYears: 1, languages: "Русский", hasOwnEquipment: false, worksWithChildren: false, worksWithBeginners: true, worksWithAdvanced: false, worksWithAmateurs: false, videoUrl: "", workArea: "", resortCode: "", certifications: "" };
const blankVerification: any = { legalFirstName: "", legalLastName: "", legalMiddleName: "", passportSeries: "", passportNumber: "", passportIssuedBy: "", taxId: "", licenseNumber: "" };
type Tab = "home" | "profile" | "services" | "schedule" | "bookings" | "work" | "support";
export function InstructorAccountPage() {
    const navigate = useNavigate();
    const location = useLocation();
    const { hasRole } = useAuth(), isInstructor = hasRole("INSTRUCTOR");
    const { resorts } = useResort();
    const { refresh: refreshChats } = useChatRealtime();
    const [me, setMe] = useState<InstructorProfile | null>(null), [missing, setMissing] = useState(false), [form, setForm] = useState<any>(blank), [verification, setVerification] = useState<any>(blankVerification), [notice, setNotice] = useState(""), [err, setErr] = useState("");
    const [images, setImages] = useState<InstructorImage[]>([]);
    const [servicesLoaded, setServicesLoaded] = useState(false);
    const [tab, setTab] = useState<Tab>((() => { const requested = new URLSearchParams(window.location.search).get("tab"); return (["home", "profile", "services", "schedule", "bookings", "work", "support"] as Tab[]).includes(requested as Tab) ? requested as Tab : "home"; })()), [offers, setOffers] = useState<ServiceOffer[]>([]), [slots, setSlots] = useState<ScheduleSlot[]>([]), [bookings, setBookings] = useState<InstructorBooking[]>([]);
    const [of, setOf] = useState<OfferDraft>(emptyOffer);
    const [offerError, setOfferError] = useState("");
    const [offerSubmitted, setOfferSubmitted] = useState(false);
    const offerDirections = getDirections(me || form);
    const offerErrors: OfferFieldErrors = offerSubmitted ? validateOfferDraft(of, offerDirections) : {};
    const offerTitle = INSTRUCTOR_DIRECTIONS.find(item => item.value === of.activityType)?.label || "";
    const templates = groupOffers(offers);
    const directionTemplates = groupTemplatesByDirection(templates);
    const [offerBusy, setOfferBusy] = useState(false);
    const [editingOffer, setEditingOffer] = useState<string | null>(null);
    const templateExists = (activity: string, type: string) => templates.some(rates => templateKey(rates[0].activityType, rates[0].serviceType) === templateKey(activity, type));
    const [sl, setSl] = useState<ScheduleSlot>({ availableDate: initialScheduleDay(), startTime: "09:00", endTime: "16:00", available: true, isActive: true });
    const [scheduleBusy, setScheduleBusy] = useState(false);
    const [scheduleMonth, setScheduleMonth] = useState(() => initialScheduleDay().slice(0, 7));
    const [occupiedLoading, setOccupiedLoading] = useState(true);
    const [occupiedError, setOccupiedError] = useState("");
    const [occupiedDay, setOccupiedDay] = useState("");
    const [monthBookings, setMonthBookings] = useState<InstructorBooking[]>([]);
    const [monthError, setMonthError] = useState("");
    const [monthLoaded, setMonthLoaded] = useState(false);
    const [bookingFilter, setBookingFilter] = useState<string>(() => new URLSearchParams(location.search).get("filter") === "COMPLETION" ? "COMPLETION" : "ALL");
    const [requestedBookingPage, setRequestedBookingPage] = useState(0);
    const [targetBooking, setTargetBooking] = useState(() => Number(window.location.hash.match(/^#booking-(\d+)$/)?.[1]) || undefined);
    const targetScrolled = useRef(false);
    const history = useHistoryPage(true, isInstructor, bookingFilter, requestedBookingPage, targetBooking);
    const bookingPage = history.data;
    const setBookingPage = (page: number) => { setTargetBooking(undefined); setRequestedBookingPage(page); };
    const visibleBookings = bookingPage.items.flatMap(item => item.kind === "booking" ? [item.booking] : []);
    useEffect(() => {
        if (tab === "bookings" && targetBooking && !targetScrolled.current && !history.loading) {
            const target = document.getElementById(`booking-${targetBooking}`);
            if (target) { target.scrollIntoView({ block: "center" }); targetScrolled.current = true; }
        }
    }, [tab, targetBooking, bookingPage, history.loading]);
    useEffect(() => {
        if (!isInstructor || tab !== "schedule") return;
        let active = true;
        setOccupiedLoading(true); setOccupiedError(""); setBookings([]); setOccupiedDay("");
        const load = () => instructorApi.occupied(sl.availableDate).then(items => { if (active) { setBookings(items); setOccupiedError(""); setOccupiedDay(sl.availableDate); setOccupiedLoading(false); } }).catch(() => { if (active) { setOccupiedError("Не удалось проверить бронирования. Повторяем загрузку автоматически."); setOccupiedLoading(false); } });
        void load(); const timer = window.setInterval(load, 15000);
        return () => { active = false; window.clearInterval(timer); };
    }, [isInstructor, tab, sl.availableDate]);
    useEffect(() => {
        if (!isInstructor || tab !== "schedule") return;
        let active = true;
        setMonthBookings([]); setMonthError(""); setMonthLoaded(false);
        const loadMonth = () => instructorApi.calendar(scheduleMonth).then(items => { if (active) { setMonthBookings(items); setMonthError(""); setMonthLoaded(true); } }).catch(() => { if (active) { setMonthError("Не удалось загрузить бронирования месяца"); setMonthLoaded(false); } });
        void loadMonth();
        const timer = window.setInterval(loadMonth, 15000);
        return () => { active = false; window.clearInterval(timer); };
    }, [isInstructor, tab, scheduleMonth]);
    const bookingUnread = useBookingUnread(isInstructor);
    const [nextBooking, setNextBooking] = useState<InstructorBooking>();
    useEffect(() => {
        if (!isInstructor) return;
        let active = true;
        const loadNext = () => instructorApi.nextBooking().then(item => {
            if (active) setNextBooking(item);
        }).catch(() => undefined);
        void loadNext(); const timer = window.setInterval(loadNext, 15000);
        return () => { active = false; window.clearInterval(timer); };
    }, [isInstructor]);
    function openBooking(id: number) {
        setTab("bookings"); setBookingFilter("ALL"); setRequestedBookingPage(0);
        targetScrolled.current = false; setTargetBooking(id);
        navigate(`/instructor-account?tab=bookings&day=${sl.availableDate}#booking-${id}`);
    }
    function switchTab(value: Tab) {
        setTab(value);
        if (value === "bookings") { setTargetBooking(undefined); targetScrolled.current = false; }
        navigate(`/instructor-account?tab=${value}${value === "schedule" ? `&day=${sl.availableDate}` : ""}`);
    }
    useEffect(() => {
        const query = new URLSearchParams(location.search);
        const requested = query.get("tab") as Tab | null;
        if (requested && (["home", "profile", "services", "schedule", "bookings", "work", "support"] as Tab[]).includes(requested)) setTab(requested);
        else setTab("home");
        const date = query.get("day");
        if (date && /^\d{4}-\d{2}-\d{2}$/.test(date) && date >= resortDay() && date <= resortDay(60) && !Number.isNaN(Date.parse(`${date}T12:00:00+03:00`))) {
            setSl(previous => ({ ...previous, availableDate: date })); setScheduleMonth(date.slice(0, 7));
        }
        const id = Number(location.hash.match(/^#booking-(\d+)$/)?.[1]) || undefined;
        if (requested === "bookings" && id) {
            setBookingFilter("ALL"); setRequestedBookingPage(0); targetScrolled.current = false; setTargetBooking(id);
        } else if (requested === "bookings") {
            if (query.get("filter") === "COMPLETION") { setBookingFilter("COMPLETION"); setRequestedBookingPage(0); }
            setTargetBooking(undefined);
        }
    }, [location.search, location.hash]);
    const [cancelTarget, setCancelTarget] = useState<InstructorBooking | null>(null);
    const [cancelReason, setCancelReason] = useState("");
    const [cancelBusy, setCancelBusy] = useState(false);
    const [cancelError, setCancelError] = useState("");
    function openCancel(booking: InstructorBooking) {
        setCancelTarget(booking); setCancelReason(""); setCancelError("");
    }
    async function confirmCancel() {
        if (!cancelTarget || !cancelReason || cancelBusy) return;
        setCancelBusy(true); setCancelError("");
        try {
            await (cancelTarget.status === "PENDING_INSTRUCTOR"
                ? instructorApi.declineBooking(cancelTarget.id, cancelReason)
                : instructorApi.instructorCancelBooking(cancelTarget.id, cancelReason));
            void history.refresh();
            setCancelTarget(null); setNotice("Заявка отменена. Клиенту отправлено уведомление.");
            void refreshChats();
        } catch (e: any) { setCancelError(e?.message || "Не удалось отменить заявку"); }
        finally { setCancelBusy(false); }
    }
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
                const [servicesResult, scheduleResult] = await Promise.allSettled([
                    instructorApi.myServices(),
                    instructorApi.mySchedule()
                ]);
                if (servicesResult.status === "fulfilled") {
                    setOffers(servicesResult.value); setServicesLoaded(true);
                } else { setServicesLoaded(false); setErr("Не удалось загрузить услуги инструктора"); }
                if (scheduleResult.status === "fulfilled")
                    setSlots(scheduleResult.value);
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
        if (isInstructor && (tab === "bookings" || tab === "home")) void history.refresh();
        if (isInstructor && tab === "home") void refreshChats();
    }, [tab, isInstructor]);
    const pending = me?.verificationStatus === "PENDING_VERIFICATION", rejected = me?.verificationStatus === "REJECTED", suspended = me?.verificationStatus === "SUSPENDED";
    async function save(e: FormEvent) { e.preventDefault(); try {
        if (!form.resortCode) throw new Error("Выберите населённый пункт");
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
    async function addGalleryImage(file?: File, mainImage = false) { if (!file)
        return; if (!me || missing) {
        setErr("Сначала сохраните основные данные заявки, затем добавьте фотографии");
        return;
    } if (images.length >= 8) {
        setErr("Можно загрузить не более 8 фотографий");
        return;
    } try {
        setErr("");
        const uploaded = await instructorApi.uploadImage(file, mainImage);
        if (mainImage || uploaded.mainImage) setForm((current: any) => ({ ...current, profileImageUrl: uploaded.imageUrl }));
        setImages((current: any[]) => { if (current.some(img => img.id === uploaded.id))
            return current.map(img => img.id === uploaded.id ? uploaded : img); return [...current, uploaded].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)); });
        if (isInstructor) { const updated = await instructorApi.me(); if (updated) setMe(updated); }
        setNotice(isInstructor ? "Фото отправлено администратору на проверку" : "Фото добавлено в галерею");
    }
    catch (e: any) {
        setErr(e?.message || "Не удалось загрузить фото");
    } }
    async function removeGalleryImage(id: number) {
        setErr("");
        setNotice("");
        try {
            await instructorApi.deleteImage(id);
            const [remaining, updated] = await Promise.all([instructorApi.myImages(), instructorApi.me()]);
            setImages(remaining);
            if (updated) setMe(updated);
            const main = updated?.pendingProfileChange?.requestedProfile?.profileImageUrl ?? updated?.profileImageUrl;
            setForm((current: any) => ({
                ...current,
                profileImageUrl: remaining.some(image => image.imageUrl === current.profileImageUrl) ? current.profileImageUrl : main || ""
            }));
            setNotice("Фотография удалена");
        } catch (e: unknown) {
            setErr(e instanceof Error ? e.message : "Не удалось удалить фото");
        }
    }
    function resetOffer() {
        setEditingOffer(null);
        setOf(emptyOffer());
        setOfferSubmitted(false);
        setOfferError("");
    }
    function updateOffer(patch: Partial<OfferDraft>) {
        setOf(current => ({ ...current, ...patch }));
        setOfferError("");
    }
    function chooseOfferType(serviceType: "INDIVIDUAL" | "GROUP") {
        if (of.serviceType !== serviceType) updateOffer({ serviceType, prices: {} });
    }
    function setRate(count: number, price: number | "") {
        setOf(current => ({ ...current, prices: { ...current.prices, [count]: price } }));
        setOfferError("");
    }
    function stepOfferPrice(count: number, direction: 1 | -1) {
        const price = Number(of.prices[count] || 0);
        const next = direction === 1 ? (Math.floor(price / 100) + 1) * 100 : (Math.ceil(price / 100) - 1) * 100;
        setRate(count, Math.min(MAX_HOURLY_PRICE, Math.max(0, next)));
    }
    async function addOffer(e: FormEvent) {
        e.preventDefault();
        if (offerBusy) return;
        setErr("");
        setNotice("");
        setOfferError("");
        setOfferSubmitted(true);
        const errors = validateOfferDraft(of, offerDirections);
        const first = Object.keys(errors)[0];
        if (first) {
            requestAnimationFrame(() => {
                const input = document.getElementById(`im-offer-${first}`);
                input?.focus({ preventScroll: true });
                input?.scrollIntoView({ behavior: "smooth", block: "nearest" });
            });
            return;
        }
        if (!editingOffer && templateExists(of.activityType, of.serviceType)) {
            setOfferError("Такая услуга уже добавлена. Измените её в списке выше.");
            return;
        }
        try {
            setOfferBusy(true);
            await instructorApi.saveServiceTemplate(templatePayload(of), editingOffer !== null);
            setNotice(editingOffer ? "Услуга обновлена" : "Услуга добавлена");
            resetOffer();
            setOffers(await instructorApi.myServices());
        } catch (e: unknown) {
            setOfferError(e instanceof Error ? e.message : "Не удалось сохранить услугу");
        } finally {
            setOfferBusy(false);
        }
    }
    function editOffer(rates: ServiceOffer[]) {
        const first = rates[0];
        setOfferError("");
        setOfferSubmitted(false);
        setOf({ activityType: first.activityType, serviceType: first.serviceType, prices: Object.fromEntries(rates.map(rate => [rate.minParticipants, rate.price])) });
        setEditingOffer(templateKey(first.activityType, first.serviceType));
        requestAnimationFrame(() => document.querySelector(".im-service-editor")?.scrollIntoView({ behavior: "smooth", block: "start" }));
    }
    async function deleteTemplate(rates: ServiceOffer[]) {
        if (offerBusy || !window.confirm("Удалить услугу и все её тарифы? Уже оформленные заказы сохранятся.")) return;
        const first = rates[0];
        setOfferBusy(true);
        setErr("");
        try {
            await instructorApi.deleteServiceTemplate(first.activityType, first.serviceType);
            if (editingOffer === templateKey(first.activityType, first.serviceType)) resetOffer();
            setOffers(await instructorApi.myServices());
        } catch (e: unknown) {
            setErr(e instanceof Error ? e.message : "Не удалось удалить услугу");
        } finally {
            setOfferBusy(false);
        }
    }
    function occupiedHour(hour: number) {
        const start = Date.parse(`${sl.availableDate}T${timeLabel(hour)}:00+03:00`);
        const end = start + 1800000;
        return bookings.some(b => ["PENDING_PAYMENT", "CONFIRMED"].includes(b.status)
            && (b.status !== "PENDING_PAYMENT" || !b.paymentExpiresAt || Date.parse(b.paymentExpiresAt.slice(0, 19) + "+03:00") > Date.now())
            && Date.parse(b.startAt.slice(0, 19) + "+03:00") < end && Date.parse(b.endAt.slice(0, 19) + "+03:00") > start);
    }
    const daySlots = slots.filter(s => s.availableDate === sl.availableDate && s.isActive !== false);
    function hourOpen(hour: number) {
        return daySlots.some(slot => slot.available !== false && slot.startTime.slice(0, 5) <= timeLabel(hour) && (slot.endTime.slice(0, 5) === "00:00" || slot.endTime.slice(0, 5) >= timeLabel(hour + .5)));
    }
    function chooseScheduleDay(day: string) { setSl(previous => ({ ...previous, availableDate: day })); navigate(`/instructor-account?tab=schedule&day=${day}`, { replace: true }); setErr(""); setNotice(""); }
    function chooseScheduleMonth(month: string) { setScheduleMonth(month); chooseScheduleDay(month === resortDay().slice(0, 7) ? resortDay() : `${month}-01`); }
    const scheduleCounts: Record<string, number> = {};
    const scheduleStates: Record<string, "open" | "booked" | "unset" | "closed"> = {};
    if (monthLoaded) for (const date of monthDays(scheduleMonth)) {
        const dailySlots = slots.filter(s => s.availableDate === date && s.isActive !== false);
        const booked = monthBookings.filter(b => reservedBooking(b) && b.startAt.slice(0, 10) <= date && b.endAt.slice(0, 10) >= date);
        scheduleStates[date] = booked.length ? "booked" : dailySlots.some(s => s.available !== false) ? "open" : dailySlots.length ? "closed" : "unset";
        if (booked.length) scheduleCounts[date] = booked.length;
    }
    async function addRange(start: number, end: number) {
        if (scheduleBusy) return;
        setErr(""); setNotice("");
        try {
            setScheduleBusy(true);
            await instructorApi.toggleScheduleRange({ ...sl, startTime: timeLabel(start), endTime: timeLabel(end) });
            setSlots(await instructorApi.mySchedule());
            setNotice("Расписание обновлено. Забронированные часы сохранены.");
        } catch (e: any) { setErr(e?.message || "Не удалось добавить время"); }
        finally { setScheduleBusy(false); }
    }
    function presetOpen(start: number, end: number) {
        const available = workIntervals.filter(hour => hour >= start && hour < end && !occupiedHour(hour) && Date.parse(`${sl.availableDate}T${timeLabel(hour)}:00+03:00`) > Date.now());
        return available.length > 0 && available.every(hourOpen);
    }
    function openPreset(start: number, end: number) {
        const first = workIntervals.find(hour => hour >= start && hour < end && Date.parse(`${sl.availableDate}T${timeLabel(hour)}:00+03:00`) > Date.now());
        if (first === undefined) { setErr("Выбранный рабочий период уже закончился."); return; }
        void addRange(first, end);
    }
    if (!isInstructor)
        return <div className="im-page"><div className="im-account-head"><div><span className="im-kicker">СТАТЬ ИНСТРУКТОРОМ</span><h1>Заявка инструктора</h1></div><Link className="btn" to="/profile">← Личный кабинет</Link></div>{notice && <div className="im-notice">{notice}</div>}{err && <div className="im-error">{err}</div>}{pending && <section className="card im-account-section"><h2>Заявка на рассмотрении</h2><p>Администратор проверяет ваши данные и документы. Пока проверка не завершена, изменить или повторно отправить заявку нельзя.</p></section>}{me?.verificationStatus === "VERIFIED" && <section className="card im-account-section"><h2>Заявка подтверждена</h2><p>Вам присвоена роль инструктора. Перезайдите в аккаунт, чтобы JWT получил новую роль и появился рабочий кабинет.</p></section>}{rejected && <section className="card im-account-section"><h2>Заявка возвращена на исправление</h2><div className="im-error">Причина: {me?.rejectionReason || "Администратор не указал причину"}</div><p>Исправьте данные ниже и отправьте заявку повторно.</p></section>}{!pending && me?.verificationStatus !== "VERIFIED" && <ApplicationForm form={form} setForm={setForm} verification={verification} setVerification={setVerification} save={save} submit={submit} images={images} galleryUpload={addGalleryImage} galleryRemove={removeGalleryImage} hasProfile={!missing}/>}</div>;
    return <div className="im-page"><div className="im-account-head"><div><span className="im-kicker">РАБОЧАЯ ПАНЕЛЬ</span><h1>Кабинет инструктора</h1></div><Link className="btn" to="/profile">← Личный кабинет</Link></div>{notice && <div className="im-notice">{notice}</div>}{err && <div className="im-error">{err}</div>}{suspended && <div className="im-error">Работа кабинета ограничена администратором. Причина: {me?.suspensionReason}</div>}
 <nav className="im-cabinet-tabs im-cabinet-navigation" aria-label="Разделы кабинета инструктора">
     {([
        ["home", "Главная", FiHome], ["profile", "Профиль", FiUser], ["services", "Услуги и цены", FiTag],
        ["schedule", "Расписание", FiCalendar], ["bookings", "Заявки и история", FiList],
        ["work", "Моя работа", FiBarChart2], ["support", "Поддержка", FiHelpCircle]
     ] as const).map(([id, title, Icon]) => <button key={id} type="button" className={tab === id ? "btn btn-primary" : "btn"} aria-pressed={tab === id} onClick={() => switchTab(id)}><Icon aria-hidden="true"/><span>{title}</span>{id === "bookings" && !!bookingPage.counts.PENDING_INSTRUCTOR && <span className="im-cabinet-count">{bookingPage.counts.PENDING_INSTRUCTOR}</span>}</button>)}
     <Link className="btn" to="/profile?tab=notifications"><FiSettings aria-hidden="true"/><span>Уведомления</span></Link>
 </nav>
 {(tab === "home" || tab === "profile") && <InstructorCabinetPreview profile={me} images={images} resortName={resorts.find(r => r.code === me?.resortCode)?.name}/>}
 {me?.pendingProfileChange && <div className="im-notice">Изменения профиля находятся на проверке. Посетители пока видят подтверждённую версию.</div>}
 {me?.verificationStatus === "VERIFIED" && me.status === "PUBLISHED" && servicesLoaded && offers.length === 0 && <div className="im-notice">Ваша страница активна, но услуги не указаны. Пользователи не смогут отправлять заявки. <button className="btn" onClick={() => switchTab("services")}>Добавить услуги</button></div>}
 {tab === "home" && <section className="card tz-next-booking"><h2>Ближайшее занятие</h2>{nextBooking ? <InstructorBookingCard compact showDate booking={nextBooking} unread={bookingUnread[nextBooking.conversationId || 0] || 0} onSelect={() => openBooking(nextBooking.id)}/> : <p className="help">Предстоящих занятий пока нет.</p>}</section>}
 {tab === "profile" && <section className="card im-account-section"><h2>Публичный профиль</h2><p className="help">Новые фотографии и изменения профиля проходят проверку. Удаление своих фотографий выполняется сразу.</p><InstructorGallery images={images} upload={addGalleryImage} remove={removeGalleryImage} mainUrl={form.profileImageUrl} selectMain={(url: string) => setForm({ ...form, profileImageUrl: url })} disabled={!!me?.pendingProfileChange} allowRemove/><ProfileForm form={form} setForm={setForm} save={save} disabled={!!me?.pendingProfileChange}/>{me?.pendingProfileChange && <p className="help">Новый запрос на изменение можно отправить после решения по текущему.</p>}</section>}
 {tab === "services" && <section className="card im-account-section">
    <h2>Услуги и цены</h2>
    <p className="help">Для каждого направления можно создать одно индивидуальное и одно групповое занятие. Укажите тариф за одного человека на 1 час. Для 1,5 и 2 часов стоимость рассчитается автоматически.</p>
    <div className="im-service-heading"><h3>Мои услуги</h3><span>{templates.length} добавлено</span></div>
    {!templates.length && <p className="im-empty-note">Услуг пока нет. Добавьте первую ниже.</p>}
    <div className="im-tariff-list">
        {directionTemplates.map(({ direction, templates: directionRates }) => <section className="im-tariff-direction" key={direction}>
            <h4>{INSTRUCTOR_DIRECTIONS.find(d => d.value === direction)?.label || direction}</h4>
            <div className="im-tariff-direction-body">{directionRates.map(rates => {
                const first = rates[0];
                return <article className="im-tariff-card" key={templateKey(first.activityType, first.serviceType)}>
                    <div className="im-row im-tariff-card-header">
                        <b>{lessonTypeName(first.serviceType)}</b>
                        <div className="im-row-actions">
                            <button type="button" className="btn" disabled={offerBusy} onClick={() => editOffer(rates)}>Изменить</button>
                            <button type="button" className="btn" disabled={offerBusy} onClick={() => deleteTemplate(rates)}>Удалить</button>
                        </div>
                    </div>
                    <div className="im-tariff-rates">{rates.map(rate => <div key={rate.id}>
                        <span>{participantLabel(rate.minParticipants)}</span>
                        <strong>{rate.price.toLocaleString("ru-RU")} ₽ / {rate.minParticipants > 1 ? "чел. / " : ""}час</strong>
                    </div>)}</div>
                    {first.serviceType === "GROUP" && <p className="help im-tariff-caption">Стоимость за одного человека из группы за 1 час.</p>}
                </article>;
            })}</div>
        </section>)}
    </div>
    <div className="im-service-editor">
        <h3>{editingOffer ? "Редактирование услуги" : "Новая услуга"}</h3>
        <form className="im-offer-form" onSubmit={addOffer} noValidate>
            <label className="im-offer-field">Направление
                <select id="im-offer-activityType" className="input" required disabled={!!editingOffer || offerBusy} aria-invalid={!!offerErrors.activityType} value={of.activityType} onChange={e => updateOffer({ activityType: e.target.value, serviceType: "", prices: {} })}>
                    <option value="" disabled>Выберите направление</option>
                    {INSTRUCTOR_DIRECTIONS.filter(d => offerDirections.includes(d.value)).map(d => <option key={d.value} value={d.value}>{d.label}</option>)}
                </select>
                {offerErrors.activityType && <small className="im-field-error">{offerErrors.activityType}</small>}
            </label>
            <fieldset className="im-offer-field im-offer-type">
                <legend>Вид занятия</legend>
                <div className="im-offer-flags">
                    {(["INDIVIDUAL", "GROUP"] as const).map((value, index) => {
                        const exists = !!of.activityType && !editingOffer && templateExists(of.activityType, value);
                        return <label key={value} className={`im-offer-flag ${of.serviceType === value ? "is-selected" : ""} ${offerErrors.serviceType ? "is-invalid" : ""} ${exists ? "is-unavailable" : ""}`}>
                            <input id={index === 0 ? "im-offer-serviceType" : "im-offer-serviceType-group"} type="radio" name="instructor-offer-type" checked={of.serviceType === value} disabled={!!editingOffer || offerBusy || exists} aria-invalid={!!offerErrors.serviceType} onChange={() => chooseOfferType(value)}/>
                            <span>{value === "INDIVIDUAL" ? "Индивидуальное" : "Групповое"}{exists && <small>Уже добавлено</small>}</span>
                        </label>;
                    })}
                </div>
                {offerErrors.serviceType && <small className="im-field-error">{offerErrors.serviceType}</small>}
            </fieldset>
            {of.serviceType && <div className="im-offer-field">
                <b>{of.serviceType === "GROUP" ? "Групповые тарифы" : "Индивидуальный тариф"}</b>
                <small className="help">{of.serviceType === "GROUP" ? "Укажите цену за одного человека из группы за 1 час. Оставьте поле пустым, если не работаете с группой такой численности." : "1 человек · цена за 1 час."} Шаг цены — 100 ₽.</small>
                <div className="im-tariff-editor-grid">
                    {sizesFor(of.serviceType).map(count => {
                        const price = of.prices[count] ?? "";
                        const error = offerErrors[`price-${count}`];
                        const warning = typeof price === "number" && price >= 0 ? price < 500 ? "Цена ниже 500 ₽. Проверьте сумму." : price > 20000 ? "Цена выше 20 000 ₽. Проверьте сумму." : "" : "";
                        return <div key={count} className="im-tariff-field">
                            <label htmlFor={`im-offer-price-${count}`}>{participantLabel(count)}</label>
                            <div className="im-offer-price-stepper">
                                <button type="button" className="btn" aria-label="Уменьшить цену на 100 рублей" disabled={offerBusy || price === "" || price <= 0} onClick={() => stepOfferPrice(count, -1)}>−</button>
                                <input id={`im-offer-price-${count}`} className="input" type="number" inputMode="numeric" min="0" max={MAX_HOURLY_PRICE} step="100" disabled={offerBusy} aria-invalid={!!error} value={price} placeholder="₽ / чел." onChange={e => setRate(count, e.target.value === "" ? "" : Number(e.target.value))}/>
                                <button type="button" className="btn" aria-label="Увеличить цену на 100 рублей" disabled={offerBusy || typeof price === "number" && price >= MAX_HOURLY_PRICE} onClick={() => stepOfferPrice(count, 1)}>+</button>
                            </div>
                            {count > 1 && <small className="help im-tariff-field-caption">Цена за одного человека из группы{typeof price === "number" ? `: ${price.toLocaleString("ru-RU")} ₽ / час` : " за 1 час."}</small>}
                            {typeof price === "number" && price % 100 !== 0 && !error && <small className="help">При сохранении округлите старый тариф до шага 100 ₽.</small>}
                            {error && <small className="im-field-error" role="alert">{error}</small>}
                            {warning && <small className="im-price-warning">{warning}</small>}
                        </div>;
                    })}
                </div>
            </div>}
            {offerError && <p className="im-error im-offer-error" role="alert">{offerError}</p>}
            <div className="im-offer-footer">
                {offerTitle && <strong className="im-offer-title">{offerTitle}{of.serviceType ? ` · ${lessonTypeName(of.serviceType)}` : ""}</strong>}
                <button type="submit" className="btn btn-primary" disabled={offerBusy}>{offerBusy ? "Сохранение…" : editingOffer ? "Сохранить тарифы" : "Добавить услугу"}</button>
                {editingOffer && <button type="button" className="btn" disabled={offerBusy} onClick={resetOffer}>Отмена</button>}
            </div>
        </form>
    </div>
</section>}
 {tab === "schedule" && <section className="card im-account-section">
    <h2>Расписание</h2><p className="help">Выберите месяц и день. Нажмите на интервал 30 минут или выберите диапазон, чтобы изменить доступность для бронирования. Рабочее время 09:00–22:00 по местному времени (МСК).</p>
    <div className="tz-schedule-overview"><div className="tz-schedule-month"><MonthCalendar month={scheduleMonth} onMonth={chooseScheduleMonth} day={sl.availableDate} onDay={chooseScheduleDay} min={resortDay()} max={resortDay(60)} counts={scheduleCounts} states={scheduleStates}/>
    <p className="help tz-calendar-count-hint">Число под датой показывает количество бронирований на этот день.</p>
    <div className="tz-calendar-legend"><span className="tz-day-open">Открыто для бронирования</span><span className="tz-day-booked">Есть бронирования</span><span className="tz-day-unset">Расписание не указано</span><span className="tz-day-closed">Закрыто</span></div>{monthError && <p className="im-error">{monthError}</p>}</div>
    <aside className="tz-schedule-agenda"><header><h3>Бронирования</h3><span>{new Date(`${sl.availableDate}T12:00:00+03:00`).toLocaleDateString("ru-RU", { day: "numeric", month: "long", timeZone: "Europe/Moscow" })}</span></header>
        <p className="help tz-agenda-hint">Выберите день в календаре, чтобы увидеть бронирования на эту дату.</p>
        {occupiedLoading || occupiedDay !== sl.availableDate && !occupiedError ? <p className="help">Загрузка…</p> : occupiedError ? <p className="help">Не удалось загрузить бронирования.</p> : bookings.filter(reservedBooking).length ? <div className="tz-day-bookings">{bookings.filter(reservedBooking).sort((a, b) => a.startAt.localeCompare(b.startAt)).map(b => <InstructorBookingCard key={b.id} compact booking={b} unread={bookingUnread[b.conversationId || 0] || 0} onSelect={() => openBooking(b.id)}/>)}</div> : <p className="help">Бронирований нет.</p>}
    </aside></div>
    <div className="im-calendar-head tz-calendar-heading"><div><h3>{new Date(`${sl.availableDate}T12:00:00+03:00`).toLocaleDateString("ru-RU", { dateStyle: "full", timeZone: "Europe/Moscow" })}</h3><small>{bookings.some(reservedBooking) ? workIntervals.some(hourOpen) && workIntervals.filter(hourOpen).every(occupiedHour) ? "Все открытые интервалы забронированы" : "Есть бронирования в этот день" : "Выберите доступное время"}</small></div></div>
    <div className="tz-schedule-presets">{[
        { start: 9, end: 22, label: "весь день" },
        { start: 9, end: 16, label: "дневное время" },
        { start: 18, end: 22, label: "вечернее время" },
    ].map(({ start, end, label }) => {
        const open = presetOpen(start, end);
        return <div key={label}>
            <button className={open ? "btn btn-primary" : "btn"} aria-pressed={open} type="button" disabled={scheduleBusy || occupiedLoading || !!occupiedError || occupiedDay !== sl.availableDate} onClick={() => openPreset(start, end)}>{open ? "Закрыть" : "Открыть"} {label} для бронирования</button>
            <small>{timeLabel(start)}–{timeLabel(end)}: повторное нажатие закрывает свободные часы. Брони сохраняются.</small>
        </div>;
    })}</div>
    <div className="tz-schedule-range">
        <label>С<select className="input" value={sl.startTime} onChange={e => setSl(previous => ({ ...previous, startTime: e.target.value, endTime: timeLabel(Math.max(hourValue(e.target.value) + .5, hourValue(previous.endTime))) }))}>{workIntervals.map(hour => <option key={hour} value={timeLabel(hour)}>{timeLabel(hour)}</option>)}</select></label>
        <label>До<select className="input" value={sl.endTime} onChange={e => setSl(previous => ({ ...previous, endTime: e.target.value }))}>{workIntervals.map(hour => hour + .5).filter(hour => hour > hourValue(sl.startTime)).map(hour => <option key={hour} value={timeLabel(hour)}>{timeLabel(hour)}</option>)}</select></label>
        <button className="btn" type="button" disabled={scheduleBusy || occupiedLoading || !!occupiedError || occupiedDay !== sl.availableDate} onClick={() => openPreset(hourValue(sl.startTime), hourValue(sl.endTime))}>{presetOpen(hourValue(sl.startTime), hourValue(sl.endTime)) ? "Закрыть для бронирования" : "Открыть для бронирования"}</button>
    </div>
    {occupiedError && <p className="im-error" role="alert">{occupiedError}</p>}{occupiedLoading && <p className="help">Проверяем бронирования…</p>}
    <p className="help">Доступно — можно бронировать. Закрыто — недоступно для бронирования.</p>
    <div className="im-hour-grid">{workIntervals.map(h => {
        const past = Date.parse(`${sl.availableDate}T${timeLabel(h)}:00+03:00`) <= Date.now();
        const state = occupiedHour(h) ? "booked" : past ? "expired" : hourOpen(h) ? "free" : "closed";
        return <button key={h} type="button" className={`im-hour im-hour-${state}`} aria-pressed={state === "free"} title={state === "free" ? "Доступно для бронирования" : state === "closed" ? "Закрыто для бронирования" : state === "booked" ? "Забронировано" : "Прошло"} disabled={scheduleBusy || occupiedLoading || !!occupiedError || occupiedDay !== sl.availableDate || state === "booked" || state === "expired"} onClick={() => {
            void addRange(h, h + .5);
        }}><b>{timeLabel(h)}–{timeLabel(h + .5)}</b><small>{{ free: "Доступно", booked: "Забронировано", expired: "Прошло", closed: "Закрыто" }[state]}</small></button>;
    })}</div>

 </section>}
 {tab === "bookings" && <section className="card im-account-section">
    <h2>Заявки и вся история</h2><button className="btn" onClick={() => switchTab("schedule")}>← К расписанию</button>
    <div className="tz-booking-summary">{[["ACTION", "Ожидают действий"], ["BOOKED", "Забронированы"], ["COMPLETION", "Ожидают завершения"]].map(([id, label]) => <button type="button" className="btn" key={id} onClick={() => { setBookingFilter(id); setBookingPage(0); }}><strong>{bookingPage.counts[id] || 0}</strong> {label}</button>)}</div>
    <BookingFilters value={bookingFilter} onChange={value => { setBookingFilter(value); setBookingPage(0); }}/>
    <div className="im-manage-list booking-cabinet-list">{!history.loading && visibleBookings.map(b => <div key={b.id} id={`booking-${b.id}`} className={`tz-booking-${b.status.toLowerCase()}`}>
        <span><b>Заявка #{b.id} · {b.serviceName}</b><small>{b.customerName || `Клиент #${b.customerId}`}</small><small>{bookingTime(b.startAt)} — {bookingTime(b.endAt)} · {b.participantsCount} чел.</small><small><BookingStatusText status={b.status}/> · {paymentStatusLabel(b.paymentStatus)}</small>{b.customerNote && <small>Комментарий: {b.customerNote}</small>}{b.cancellationReason && <small>Причина отмены: {b.cancellationReason}</small>}</span>
        <strong>{b.totalAmount.toLocaleString()} ₽</strong>
        <span className="booking-order-actions">
            {b.conversationId && <Link className="btn" to={`/chat/${b.conversationId}`} state={{ returnTo: location.pathname + location.search + location.hash }}>История переписки{bookingUnread[b.conversationId] ? ` (${bookingUnread[b.conversationId]})` : ""}</Link>}
            {b.conversationId && ["PENDING_INSTRUCTOR", "PENDING_PAYMENT", "CONFIRMED"].includes(b.status) && <Link className="btn" to={`/chat/${b.conversationId}#reschedule`} state={{ returnTo: location.pathname + location.search + location.hash }}>Предложить перенос</Link>}
            {b.status === "PENDING_INSTRUCTOR" && <>
                <button className="btn btn-primary" onClick={async () => { try { await instructorApi.acceptBooking(b.id); void history.refresh(); await refreshChats(); } catch (e: any) { setErr(e.message); } }}>Принять</button>
                <button className="btn" onClick={() => openCancel(b)}>Отклонить</button>
            </>}
            {["PENDING_PAYMENT", "CONFIRMED"].includes(b.status) && <button className="btn" onClick={() => openCancel(b)}>Отменить</button>}
            <BookingCompletionActions booking={b} role="instructor" onUpdate={() => void history.refresh()}/>
        </span>
        <div className="tz-booking-status-end"><BookingStatusText status={b.status}/></div>
    </div>)}</div>
    {history.error && <p className="im-error" role="alert">{history.error}</p>}{history.loading ? <p>Загрузка заявок…</p> : !visibleBookings.length && <p>Заявок по этому фильтру нет.</p>}
    <Pagination current={bookingPage.page} total={bookingPage.totalPages} setPage={setBookingPage}/>
 </section>}

 {tab === "work" && <InstructorWorkCalendar unread={bookingUnread} onSelect={openBooking}/>}
 {tab === "support" && <SupportPanel/>}
 {cancelTarget && <CancellationDialog booking={cancelTarget} reason={cancelReason} onReason={setCancelReason} busy={cancelBusy} error={cancelError} close={() => { if (!cancelBusy) setCancelTarget(null); }} confirm={confirmCancel}/>}
 </div>;
}
function BookingStatusText({ status }: { status: string }) {
    return <span className={`tz-status-text tz-status-${status.toLowerCase()}`}>{bookingStatusLabel(status)}</span>;
}
function CancellationDialog({ booking, reason, onReason, busy, error, close, confirm }: { booking: InstructorBooking; reason: string; onReason: (value: string) => void; busy: boolean; error: string; close: () => void; confirm: () => void }) {
    useEffect(() => {
        const dialog = document.getElementById("im-cancellation-dialog") as HTMLDialogElement | null;
        dialog?.showModal();
        return () => dialog?.close();
    }, []);
    const decline = booking.status === "PENDING_INSTRUCTOR";
    return <dialog id="im-cancellation-dialog" className="im-cancellation-dialog" aria-labelledby="im-cancel-title" onCancel={event => { event.preventDefault(); close(); }}>
        <h2 id="im-cancel-title">{decline ? "Отклонить заявку?" : "Отменить бронирование?"}</h2><p>Заявка №{booking.id} · {booking.serviceName}. Клиент получит уведомление с причиной.</p>
        {booking.paymentStatus === "PAID" && <p className="im-empty-note">Оплаченный залог будет возвращён клиенту.</p>}
        <form onSubmit={e => { e.preventDefault(); confirm(); }}>
            <label>Причина отмены<select className="input" required value={reason} onChange={e => onReason(e.target.value)} disabled={busy}><option value="">Выберите причину</option>{CANCEL_REASONS.map(([key, title]) => <option key={key} value={key}>{title}</option>)}</select></label>
            {error && <p className="im-error" role="alert">{error}</p>}
            <div className="im-row-actions"><button type="button" className="btn" onClick={close} disabled={busy}>Назад</button><button type="submit" className="btn im-danger-btn" disabled={busy || !reason}>{busy ? "Отменяем…" : "Подтвердить отмену"}</button></div>
        </form>
    </dialog>;
}
function ProfileForm({ form, setForm, save, disabled = false, submitLabel = "Сохранить и отправить на проверку" }: any) {
    const { resorts } = useResort();
    return <form className="im-form-grid" onSubmit={save}><div className="span2"><b>Направления обучения</b><div className="im-checks">{INSTRUCTOR_DIRECTIONS.map(x => <label key={x.value}><input type="checkbox" disabled={disabled} checked={getDirections(form).includes(x.value)} onChange={e => {
                const current = getDirections(form);
                const directions = e.target.checked ? [...current, x.value] : current.filter(value => value !== x.value);
                if (!directions.length)
                    return;
                setForm({ ...form, directions, type: directions.includes(form.type) ? form.type : directions[0] });
            }}/>{x.label}</label>)}</div><small className="help">Выберите одно или несколько направлений.</small></div><div className="span2 im-name-info"><b>Имя в публичном профиле</b><span>{form.firstName ? instructorName(form) : "Имя и фамилия будут взяты из данных для проверки."}</span><small className="help">После подтверждения отображаются имя и фамилия по документам.</small></div><label>Стаж<select className="input" disabled={disabled} value={Math.min(Math.max(Number(form.experienceYears) || 1, 1), 20)} onChange={e => setForm({ ...form, experienceYears: +e.target.value })}>{EXPERIENCE_OPTIONS.map(y => <option key={y} value={y}>{y === 20 ? "20+ лет" : `${y} ${y === 1 ? "год" : y < 5 ? "года" : "лет"}`}</option>)}</select></label><LanguagePicker value={form.languages || ""} disabled={disabled} onChange={(languages: string) => setForm({ ...form, languages })}/><label>Населённый пункт<select className="input" required disabled={disabled} value={form.resortCode || ""} onChange={e => setForm({ ...form, resortCode: e.target.value })}><option value="">Выберите населённый пункт</option>{resorts.map(x => <option key={x.code} value={x.code}>{x.name}</option>)}</select></label><label>Ссылка на видео<input className="input" disabled={disabled} type="url" placeholder="https://…" value={form.videoUrl || ""} onChange={e => setForm({ ...form, videoUrl: e.target.value })}/></label><label className="span2">О себе<textarea className="input" disabled={disabled} rows={5} value={form.description || ""} onChange={e => setForm({ ...form, description: e.target.value })}/></label><label className="span2">Сертификаты и достижения<textarea className="input" disabled={disabled} value={form.certifications || ""} onChange={e => setForm({ ...form, certifications: e.target.value })}/></label><div className="span2"><b>Уровни подготовки и возраст учеников</b><div className="im-checks">{[["worksWithBeginners", "Начинающие"], ["worksWithAmateurs", "Любители"], ["worksWithAdvanced", "Продвинутые"], ["worksWithChildren", "Дети"]].map(([k, t]) => <label key={k}><input type="checkbox" disabled={disabled} checked={!!form[k]} onChange={e => setForm({ ...form, [k]: e.target.checked })}/>{t}</label>)}</div></div><button disabled={disabled} className="btn btn-primary">{disabled ? "На проверке у админа" : submitLabel}</button></form>;
}
function ApplicationForm({ form, setForm, verification, setVerification, save, submit, images, galleryUpload, galleryRemove, hasProfile }: any) { return <><section className="card im-account-section"><h2>1. Публичные данные</h2><InstructorGallery images={images} upload={galleryUpload} remove={galleryRemove} mainUrl={form.profileImageUrl} selectMain={(url: string) => setForm({ ...form, profileImageUrl: url })} disabled={!hasProfile}/>{!hasProfile && <p className="help">Сначала сохраните основные данные заявки. После этого здесь откроется загрузка до 8 фотографий.</p>}<ProfileForm form={form} setForm={setForm} save={save} submitLabel="Сохранить данные заявки"/></section>{hasProfile && <section className="card im-account-section"><h2>2. Данные для проверки</h2><p className="help">Эти данные не публикуются и доступны только администратору.</p><form className="im-form-grid" onSubmit={submit}><label>Имя по документам<input className="input" required value={verification.legalFirstName} onChange={e => setVerification({ ...verification, legalFirstName: e.target.value })}/></label><label>Фамилия<input className="input" required value={verification.legalLastName} onChange={e => setVerification({ ...verification, legalLastName: e.target.value })}/></label><label>Отчество<input className="input" value={verification.legalMiddleName} onChange={e => setVerification({ ...verification, legalMiddleName: e.target.value })}/></label><label>Серия паспорта<input className="input" value={verification.passportSeries} onChange={e => setVerification({ ...verification, passportSeries: e.target.value })}/></label><label>Номер паспорта<input className="input" value={verification.passportNumber} onChange={e => setVerification({ ...verification, passportNumber: e.target.value })}/></label><label>Лицензия / удостоверение<input className="input" value={verification.licenseNumber} onChange={e => setVerification({ ...verification, licenseNumber: e.target.value })}/></label><button className="btn btn-primary">Отправить заявку администратору</button></form></section>}</>; }
function InstructorCabinetPreview({ profile, images, resortName }: { profile: InstructorProfile | null; images: InstructorImage[]; resortName?: string }) {
    const active = images.filter(image => image.isActive !== false);
    const photo = active.find(image => image.mainImage)?.imageUrl || active[0]?.imageUrl || profile?.profileImageUrl;
    const name = instructorName(profile);
    const levels = instructorLevels(profile);
    return <section className="card im-instructor-preview" aria-label="Как выглядит подтверждённый профиль">
        {photo ? <PhotoPreview className="im-preview-photo" src={photo} alt={name}/> : <div className="im-preview-photo"><span>{name[0]}</span></div>}
        <div className="im-preview-info">
            <h2>{name}</h2>
            <div className="im-preview-meta">{resortName && <span>{resortName}</span>}<span>Стаж: {profile?.experienceYears ?? "—"} лет</span>{profile?.verificationStatus === "VERIFIED" && <span className="im-preview-approved">✓ Проверен</span>}</div>
            <div className="im-preview-field"><b>Направления обучения</b><span>{formatDirections(profile)}</span></div>
            <div className="im-preview-field"><b>Уровни подготовки</b><div className="im-tags">{levels.length ? levels.map(level => <span key={level}>{level}</span>) : <span>Не указаны</span>}</div></div>
            {profile?.worksWithChildren && <div className="im-preview-field"><b>Возраст учеников</b><span>Работает с детьми</span></div>}
            <div className="im-preview-field"><b>Языки</b><span>{profile?.languages || "Не указаны"}</span></div>
        </div>
        {profile?.description && <div className="im-preview-field im-preview-text"><b>О себе</b><p>{profile.description}</p></div>}
        {profile?.certifications && <div className="im-preview-field im-preview-text"><b>Сертификаты и достижения</b><p>{profile.certifications}</p></div>}
    </section>;
}

function InstructorGallery({ images, upload, remove, mainUrl, selectMain, disabled = false, allowRemove = false }: { images: InstructorImage[]; upload: (file: File, mainImage?: boolean) => Promise<void>; remove: (id: number) => Promise<void>; mainUrl?: string; selectMain: (url: string) => void; disabled?: boolean; allowRemove?: boolean }) {
    const [candidate, setCandidate] = useState<{ url: string; name: string } | null>(null);
    const [mainImage, setMainImage] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [removing, setRemoving] = useState<number | null>(null);
    const [error, setError] = useState("");
    useEffect(() => () => { if (candidate) URL.revokeObjectURL(candidate.url); }, [candidate]);
    function choose(file?: File) {
        if (!file) return;
        setError("");
        if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) { setError("Выберите JPG, PNG или WEBP."); return; }
        if (file.size > 20 * 1024 * 1024) { setError("Исходное фото должно быть не больше 20 МБ."); return; }
        if (!images.length) setMainImage(true);
        setCandidate({ url: URL.createObjectURL(file), name: file.name });
    }
    async function send(file: File) {
        setCandidate(null);
        setUploading(true);
        try { await upload(file, mainImage); }
        catch (e) { setError(e instanceof Error ? e.message : "Не удалось загрузить фото"); }
        finally { setUploading(false); }
    }
    async function confirmRemove(id: number) {
        if (removing !== null || !window.confirm("Удалить эту фотографию из профиля инструктора?")) return;
        setRemoving(id);
        try {
            await remove(id);
        } finally {
            setRemoving(null);
        }
    }
    return <div className="im-gallery-section">
        <div className="im-section-title"><div><b>Фотографии</b><small>До 8 фото. Выберите область кадрирования. Фото сжимается до 200 КБ. После отправки действующего профиля дождитесь проверки.</small></div><strong>{images.length}/8</strong></div>
        {error && <p className="im-error" role="alert">{error}</p>}
        {!disabled && images.length > 0 && <label className="im-gallery-main-choice"><input type="checkbox" checked={mainImage} onChange={e => setMainImage(e.target.checked)}/> Следующее фото сделать главным</label>}
        <div className="im-gallery">
            {images.map(img => <div className="im-gallery-item" key={img.id}><PhotoPreview className="im-gallery-preview" src={img.imageUrl} alt={img.altText || "Фото инструктора"}/>{(mainUrl ? mainUrl === img.imageUrl : img.mainImage) ? <span>Главное фото</span> : !disabled && <button type="button" className="btn im-gallery-main" onClick={() => selectMain(img.imageUrl)}>Сделать главной</button>}{img.isActive === false && <small className="im-photo-pending">На проверке</small>}{(!disabled || allowRemove) && <button type="button" className="btn im-gallery-remove" aria-label="Удалить фото" disabled={removing !== null || uploading} onClick={() => void confirmRemove(img.id)}>{removing === img.id ? "…" : "×"}</button>}</div>)}
            {images.length < 8 && !disabled && !uploading && <label className="im-gallery-add">+ Добавить фото<input hidden type="file" accept="image/jpeg,image/png,image/webp" onChange={e => { choose(e.target.files?.[0]); e.target.value = ""; }}/></label>}
        </div>
        {uploading && <p role="status">Загружаем фото…</p>}
        {candidate && <ImageCropModal imageUrl={candidate.url} fileName={candidate.name} aspect={1} recommendedSize="1000×1000" maxBytes={200 * 1024} maxDimension={1000} onCancel={() => setCandidate(null)} onCropDone={file => void send(file)}/>}
    </div>;
}

const LANGUAGES = ["Русский", "Английский", "Немецкий", "Французский", "Испанский", "Итальянский", "Турецкий", "Арабский", "Китайский"];
function LanguagePicker({ value, disabled, onChange }: { value: string; disabled?: boolean; onChange: (value: string) => void }) {
    const selected = value.split(",").map(x => x.trim()).filter(Boolean);
    const options = LANGUAGES;
    return <div><b>Языки</b><div className="im-checks im-language-checks">{options.map(language => <label key={language}><input type="checkbox" disabled={disabled} checked={selected.includes(language)} onChange={e => onChange((e.target.checked ? [...selected, language] : selected.filter(x => x !== language)).filter(x => LANGUAGES.includes(x)).join(", "))}/>{language}</label>)}</div></div>;
}
