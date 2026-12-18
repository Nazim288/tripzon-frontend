import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { adminPersonApi, type AdminHistoryRow, type AdminHistorySection, type AdminMessage, type AdminPage, type AdminPerson, type AdminThreadType } from "../../api/adminPersonApi";
import { Pagination } from "../../components/ListControls";
import { bookingStatusLabel, paymentStatusLabel } from "../../components/BookingCompletionActions";
import { directionLabels } from "../../types/instructorDirections";
import avatarDefault from "../../images/avatar-default.png";
import "./AdminPersonPage.css";

type Tab = "PROFILE" | "CABINETS" | Exclude<AdminHistorySection, "OFFERS">;
type Thread = { id: number; type: AdminThreadType; title: string };
const tabs: { value: Tab; label: string }[] = [
    { value: "PROFILE", label: "Личные данные" },
    { value: "CABINETS", label: "Кабинеты" },
    { value: "CHATS", label: "Переписка" },
    { value: "SUPPORT", label: "Обращения" },
    { value: "FAVORITES", label: "Избранное" },
    { value: "REVIEWS", label: "Отзывы" },
    { value: "ORDERS", label: "Заказы" }
];
const roles: Record<string, string> = { ROLE_USER: "Пользователь", ROLE_INSTRUCTOR: "Инструктор", ROLE_ADMIN: "Администратор", ROLE_SUPER_ADMIN: "Суперадминистратор" };
const statuses: Record<string, string> = {
    ACTIVE: "Активен", BANNED: "Заблокирован", BLOCKED: "Заблокирован", INACTIVE: "Неактивен", PENDING: "Ожидает", CONFIRMED: "Подтверждён", COMPLETED: "Завершён", CANCELLED: "Отменён", EXPIRED: "Истёк", PAID: "Оплачен", PROCESSING: "В работе", REFUNDED: "Возвращён", FAILED: "Ошибка", DELETED: "Удалён",
    DRAFT: "Черновик", PUBLISHED: "Опубликован", ARCHIVED: "В архиве", VERIFIED: "Подтверждён",
    PENDING_VERIFICATION: "На проверке", PENDING_REVIEW: "На проверке", REJECTED: "Отклонён", SUSPENDED: "Приостановлен",
    WAITING: "Ожидает ответа", ANSWERED: "Есть ответ", CLOSED: "Закрыто"
};
const targets: Record<string, { label: string; route?: string }> = {
    ACCOMMODATION: { label: "Жильё", route: "accommodation" }, INSTRUCTOR: { label: "Инструктор", route: "instructors" },
    STUDENT: { label: "Ученик" }, RENTAL_POINT: { label: "Прокат", route: "rental-points" },
    FOOD_PLACE: { label: "Кафе и рестораны", route: "food-places" }, ACTIVITY: { label: "Активность", route: "activities" },
    SKI_SLOPE: { label: "Трасса", route: "ski-slopes" }, PLACE: { label: "Место", route: "places" },
    TRANSPORT_SERVICE: { label: "Транспорт", route: "transport-services" }, EVENT: { label: "Событие", route: "events" },
    INFO_ARTICLE: { label: "Статья", route: "info-articles" }
};
const label = (value?: string) => value ? statuses[value] || value : "—";
const errorText = (error: unknown) => error instanceof Error ? error.message : "Не удалось загрузить данные";
function dateText(value?: string) {
    if (!value) return "—";
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? value : date.toLocaleString("ru-RU");
}
function money(value?: number, currency = "RUB") {
    return value == null ? "—" : `${value.toLocaleString("ru-RU")} ${currency === "RUB" ? "₽" : currency}`;
}
function targetLink(type?: string, id?: number) {
    const route = type && targets[type]?.route;
    if (!route || id == null) return undefined;
    return type === "ACCOMMODATION" || type === "INSTRUCTOR" ? `/services/${route}/${id}` : `/services/${route}?item=${id}`;
}
function Target({ row, title }: { row: AdminHistoryRow; title?: string }) {
    const type = row.target_type || "";
    const name = title || row.target_name || `${targets[type]?.label || type || "Объект"}${row.target_id != null ? ` #${row.target_id}` : ""}`;
    const href = targetLink(type, row.target_id);
    return href ? <Link to={href}>{name}</Link> : <span>{name}</span>;
}
function Details({ items }: { items: [string, string | number | undefined][] }) {
    return <dl className="admin-person-details">{items.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value == null || value === "" ? "—" : value}</dd></div>)}</dl>;
}

export function AdminPersonPage() {
    const { personId } = useParams();
    const [params] = useSearchParams();
    const id = Number(personId);
    const ticket = Number(params.get("ticket"));
    const page = Math.min(2147483647, Math.max(0, Math.trunc(Number(params.get("page")) || 0)));
    const back = Number.isSafeInteger(ticket) && ticket > 0 ? `/admin/support?ticket=${ticket}&page=${page}` : "/admin/support";
    return <PersonView key={personId} id={id} back={back}/>;
}

function PersonView({ id, back }: { id: number; back: string }) {
    const [person, setPerson] = useState<AdminPerson>();
    const [error, setError] = useState("");
    const [tab, setTab] = useState<Tab>("PROFILE");
    const [thread, setThread] = useState<Thread>();
    useEffect(() => {
        let active = true;
        if (!Number.isSafeInteger(id) || id < 1) {
            setError("Некорректный ID пользователя");
            return;
        }
        void adminPersonApi.profile(id).then(result => { if (active) setPerson(result); }).catch(e => { if (active) setError(errorText(e)); });
        return () => { active = false; };
    }, [id]);

    const count = (value: Tab) => {
        if (!person) return undefined;
        switch (value) {
            case "CHATS": return person.chats;
            case "SUPPORT": return person.support_tickets;
            case "FAVORITES": return person.favorites;
            case "REVIEWS": return person.reviews_written + person.reviews_received;
            case "ORDERS": return person.customer_bookings + person.instructor_bookings + person.accommodation_bookings + person.other_orders;
            case "CABINETS": return person.instructor_id ? 1 : 0;
            default: return undefined;
        }
    };
    return <div className="admin-person-page">
        <Link className="btn" to={back}>← К обращениям в поддержку</Link>
        {error && <p className="im-error" role="alert">{error}</p>}
        {!person && !error && <p>Загрузка аккаунта…</p>}
        {person && <>
            <section className="card admin-person-header">
                <img src={person.avatar_url || avatarDefault} alt="Фото пользователя" onError={e => { if (!e.currentTarget.src.endsWith(avatarDefault)) e.currentTarget.src = avatarDefault; }}/>
                <div><h1>{[person.last_name, person.first_name, person.middle_name].filter(Boolean).join(" ") || "Пользователь"}</h1>
                    <p>Аккаунт #{person.id} · {label(person.status)}</p><p>{person.email}</p>
                    <small>Зарегистрирован: {dateText(person.registered_at)}</small>
                </div>
            </section>
            <nav className="admin-person-tabs" aria-label="Разделы аккаунта">
                {tabs.map(item => <button key={item.value} type="button" className={`btn ${tab === item.value ? "btn-primary" : ""}`} aria-pressed={tab === item.value} onClick={() => { setTab(item.value); setThread(undefined); }}>{item.label}{count(item.value) !== undefined && <span className="admin-person-count">{count(item.value)}</span>}</button>)}
            </nav>
            {tab === "PROFILE" && <section className="card admin-person-section">
                <h2>Личные данные</h2>
                <Details items={[
                    ["Имя", person.first_name], ["Фамилия", person.last_name], ["Отчество", person.middle_name],
                    ["Дата рождения", person.birth_date], ["Город", person.location], ["Пол", person.gender === "MALE" ? "Мужской" : person.gender === "FEMALE" ? "Женский" : person.gender],
                    ["Email", person.email], ["Статус Email", person.email_verified ? "Подтверждён" : "Не подтверждён"],
                    ["Телефон", person.phone_number], ["Статус телефона", person.phone_verified ? "Подтверждён" : "Не подтверждён"],
                    ["Язык", person.locale], ["Роли", person.roles?.split(", ").map(role => roles[role] || role).join(", ")]
                ]}/>
            </section>}
            {tab === "CABINETS" && <section className="card admin-person-section">
                <h2>Подключённые кабинеты</h2>
                {person.instructor_id ? <>
                    <h3>Кабинет инструктора #{person.instructor_id}</h3>
                    <Details items={[
                        ["Публичное имя", person.public_name], ["Статус профиля", label(person.instructor_status)],
                        ["Проверка", label(person.verification_status)], ["Активность", person.instructor_active ? "Активен" : "Неактивен"],
                        ["Дата создания", dateText(person.instructor_profile_created_at)], ["Инструктор с", dateText(person.instructor_since)],
                        ["Направления", person.directions?.split(", ").map(direction => directionLabels[direction] || direction).join(", ")],
                        ["Рабочая зона", person.work_area], ["Стаж, лет", person.experience_years], ["Языки", person.languages]
                    ]}/>
                    {person.description && <p className="admin-person-description">{person.description}</p>}
                    {person.rejection_reason && <p>Причина отклонения: {person.rejection_reason}</p>}
                    {person.suspension_reason && <p>Причина приостановки: {person.suspension_reason}</p>}
                    {person.instructor_status === "PUBLISHED" && <Link className="btn" to={`/services/instructors/${person.instructor_id}`}>Публичная страница инструктора</Link>}
                    <h3>Услуги и цены</h3><HistoryList personId={id} section="OFFERS" onThread={setThread}/>
                </> : <p className="help">Дополнительные кабинеты не подключены.</p>}
            </section>}
            {tab !== "PROFILE" && tab !== "CABINETS" && <section className="card admin-person-section">
                <h2>{tabs.find(item => item.value === tab)?.label}</h2>
                <div hidden={!!thread}><HistoryList key={tab} personId={id} section={tab} onThread={setThread}/></div>
                {thread && <MessageHistory key={`${thread.type}-${thread.id}`} personId={id} thread={thread} onBack={() => setThread(undefined)}/>}
            </section>}
        </>}
    </div>;
}

function HistoryList({ personId, section, onThread }: { personId: number; section: AdminHistorySection; onThread: (thread: Thread) => void }) {
    const [page, setPage] = useState(0);
    const [data, setData] = useState<AdminPage<AdminHistoryRow>>();
    const [error, setError] = useState("");
    useEffect(() => {
        let active = true;
        setData(undefined);
        setError("");
        void adminPersonApi.history(personId, section, page).then(result => { if (active) setData(result); }).catch(e => { if (active) setError(errorText(e)); });
        return () => { active = false; };
    }, [personId, section, page]);
    if (error) return <p className="im-error" role="alert">{error}</p>;
    if (!data) return <p>Загрузка…</p>;
    if (!data.items.length) return <p className="help">Записей пока нет.</p>;
    return <><div className="admin-person-history">
        {data.items.map(row => {
            const chatTitle = row.system_channel === "TRIPZON_MANAGER" ? "Tripzon Manager" : row.participants || row.title || `Диалог #${row.id}`;
            return <article className="admin-person-record" key={`${row.kind || section}-${row.id}`}>
                <small className="admin-person-date">{dateText(row.created_at)}</small>
                {section === "CHATS" && <><h3>{chatTitle}</h3><p className="admin-person-meta">Диалог #{row.id} · Сообщений: {row.message_count}</p><p className="admin-person-preview">{row.last_message || "Нет сообщений"}</p><button className="btn" onClick={() => onThread({ id: row.id, type: "CHAT", title: chatTitle })}>Посмотреть переписку</button></>}
                {section === "SUPPORT" && <><h3>Обращение №{row.id} · {label(row.status)}</h3><p className="admin-person-meta">Сообщений: {row.message_count}</p><p className="admin-person-preview">{row.last_message || "Нет сообщений"}</p><button className="btn" onClick={() => onThread({ id: row.id, type: "SUPPORT", title: `Обращение №${row.id}` })}>Посмотреть историю</button></>}
                {section === "FAVORITES" && <><h3><Target row={row}/></h3><p className="admin-person-meta">{targets[row.target_type || ""]?.label || row.target_type} · ID {row.target_id}</p></>}
                {section === "REVIEWS" && <><h3>{row.review_role === "WRITTEN" ? "Оставленный отзыв" : "Полученный отзыв"} · <Target row={row}/></h3><p className="admin-person-meta">Автор: {row.author_name || "Пользователь"} · Оценка: {row.rating}{row.instructor_booking_id ? "/5" : "/10"} · {row.is_blocked ? "Заблокирован" : row.is_approved ? (row.instructor_booking_id && !row.published_at ? "Одобрен, ожидает публикации" : "Опубликован") : "Не опубликован"}</p><p>{row.comment || "Без комментария"}</p>{row.moderation_reason && <p>Причина модерации: {row.moderation_reason}</p>}{row.instructor_booking_id && <small>Заявка #{row.instructor_booking_id}</small>}</>}
                {section === "ORDERS" && <><h3><Target row={row} title={row.title}/></h3><p className="admin-person-meta">{row.kind === "INSTRUCTOR" ? "Заявка инструктора" : row.kind === "ACCOMMODATION" ? "Бронирование жилья" : "Заказ"} #{row.id} · {row.booking_role === "INSTRUCTOR" ? "Как инструктор" : "Как клиент"}</p><p>{row.kind === "INSTRUCTOR" ? bookingStatusLabel(row.status || "") : label(row.status)} · {row.kind === "INSTRUCTOR" ? paymentStatusLabel(row.payment_status || "") : label(row.payment_status)} · {money(row.total_amount, row.currency)}</p>{row.start_at && <p>{row.start_at} — {row.end_at}</p>}{row.conversation_id && <button className="btn" onClick={() => onThread({ id: row.conversation_id!, type: "CHAT", title: `Переписка по заявке #${row.id}` })}>Посмотреть переписку</button>}</>}
                {section === "OFFERS" && <><h3>{directionLabels[row.activity_type || ""] || row.activity_type} · {row.name}</h3><p>{money(row.price, row.currency)} / {row.duration_minutes} мин · {row.min_participants}–{row.max_participants} участн. · {row.is_active ? "Активна" : "Неактивна"}</p></>}
            </article>;
        })}
    </div><Pagination current={data.page} total={data.totalPages} setPage={setPage}/></>;
}

function MessageHistory({ personId, thread, onBack }: { personId: number; thread: Thread; onBack: () => void }) {
    const [page, setPage] = useState(0);
    const [data, setData] = useState<AdminPage<AdminMessage>>();
    const [error, setError] = useState("");
    useEffect(() => {
        let active = true;
        setData(undefined);
        setError("");
        void adminPersonApi.messages(personId, thread.type, thread.id, page).then(result => { if (active) setData(result); }).catch(e => { if (active) setError(errorText(e)); });
        return () => { active = false; };
    }, [personId, thread, page]);
    return <div className="admin-person-thread">
        <button className="btn" type="button" onClick={onBack}>← К списку</button>
        <h3>{thread.title}</h3><p className="help">Только просмотр · Страница 1 содержит самые новые сообщения.</p>
        {error && <p className="im-error" role="alert">{error}</p>}
        {!data && !error && <p>Загрузка переписки…</p>}
        {data && <><div className="admin-person-history">
            {!data.items.length && <p>Сообщений пока нет.</p>}
            {[...data.items].reverse().map(message => <article key={message.id} className={`admin-person-record ${message.sender_id === personId ? "is-user-message" : ""}`}>
                <small className="admin-person-date">{dateText(message.created_at)}</small>
                <h3>{message.sender_type === "SYSTEM" || message.sender_id == null ? "Tripzon" : message.sender_name || `Пользователь #${message.sender_id}`}{message.sender_id === personId ? " · Владелец аккаунта" : message.sender_type === "ADMIN" ? " · Поддержка" : ""}</h3>
                <p>{message.content || "Системное событие"}</p>{message.booking_id && <small>Заявка #{message.booking_id}</small>}
            </article>)}
        </div><Pagination current={data.page} total={data.totalPages} setPage={setPage}/></>}
    </div>;
}
