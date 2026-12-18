import { Link, useSearchParams } from "react-router-dom";
import { Pagination, useListPagination } from "./ListControls";
import { markAdminViewed } from "../api/adminRequests";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { workflowApi, type SupportCard, type SupportMessage, type SupportTicket } from "../api/workflowApi";
import { bookingStatusLabel, bookingTime } from "./BookingCompletionActions";
import "./Workflow.css";

const statusLabels: Record<string, string> = { WAITING: "Ожидает ответа", ANSWERED: "Есть ответ", CLOSED: "Закрыто" };
const dateText = (value?: string) => value ? new Date(value).toLocaleString("ru-RU") : "Нет данных";
export function SupportPanel({ admin = false }: { admin?: boolean }) {
    const [params] = useSearchParams();
    const [tickets, setTickets] = useState<SupportTicket[]>([]);
    const [selected, setSelected] = useState<number | undefined>(() => admin ? Number(params.get("ticket")) || undefined : undefined);
    const [messages, setMessages] = useState<SupportMessage[]>([]);
    const [card, setCard] = useState<SupportCard>();
    const [page, setPage] = useState(() => admin ? Math.min(2147483647, Math.max(0, Math.trunc(Number(params.get("page")) || 0))) : 0);
    const [totalPages, setTotalPages] = useState(0);
    const [currentPage, setCurrentPage] = useState(0);
    const userPage = useListPagination(tickets, "", 20);
    const [text, setText] = useState("");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [loaded, setLoaded] = useState(false);
    const [creating, setCreating] = useState(false);
    const creatingRef = useRef(false);
    const cursor = useRef(0);
    const view = useRef<HTMLDivElement>(null);
    const current = tickets.find(ticket => ticket.id === selected);
    const activeTicket = tickets.find(ticket => ticket.status !== "CLOSED");
    async function fetchTickets() {
        if (!admin) return { items: await workflowApi.tickets(), page: 0, totalPages: 0 };
        return workflowApi.adminTicketPage(page);
    }
    async function loadTickets() {
        const response = await fetchTickets();
        const result = response.items;
        setCurrentPage(response.page); setTotalPages(response.totalPages);
        setTickets(result); setLoaded(true);
        if (!creatingRef.current) setSelected(old => old && result.some(t => t.id === old) ? old : result[0]?.id);
    }
    useEffect(() => {
        let active = true;
        const load = () => (admin ? workflowApi.adminTicketPage(page) : workflowApi.tickets().then(items => ({ items, page: 0, totalPages: 0 }))).then(response => { if (active) { const result = response.items; setCurrentPage(response.page); setTotalPages(response.totalPages); setTickets(result); setLoaded(true); if (!creatingRef.current) setSelected(old => old && result.some(t => t.id === old) ? old : result[0]?.id); } }).catch(e => { if (active) setError(e.message); });
        void load(); const timer = window.setInterval(load, 5000);
        return () => { active = false; window.clearInterval(timer); };
    }, [admin, page]);
    useEffect(() => {
        setMessages([]); setCard(undefined); cursor.current = 0;
        if (!selected) return;
        let active = true, loading = false;
        const load = async () => {
            if (loading) return;
            loading = true;
            try {
                let batch: SupportMessage[];
                do {
                    batch = await workflowApi.supportMessages(selected, admin, cursor.current);
                    if (!active) return;
                    if (batch.length) { cursor.current = batch[batch.length - 1].id; setMessages(old => [...old, ...batch]); if (admin) void markAdminViewed("support", [selected], cursor.current); }
                } while (batch.length === 200);
            } catch (e) { if (active) setError(e instanceof Error ? e.message : "Не удалось загрузить чат"); }
            finally { loading = false; }
        };
        if (admin) workflowApi.supportCard(selected).then(value => { if (active) setCard(value); }).catch(e => { if (active) setError(e.message); });
        void load(); const timer = window.setInterval(load, 3000);
        return () => { active = false; window.clearInterval(timer); };
    }, [selected, admin]);
    useEffect(() => { if (view.current) view.current.scrollTop = view.current.scrollHeight; }, [messages]);
    function selectTicket(id: number) {
        creatingRef.current = false; setCreating(false); setSelected(id); setText(""); setError("");
    }
    function startTicket() {
        creatingRef.current = true; setCreating(true); setSelected(undefined); setText(""); setError("");
    }
    const newTicket = !admin && !activeTicket && (creating || loaded && !tickets.length);
    const canCompose = loaded && (newTicket || !!current && current.status !== "CLOSED" && (admin || activeTicket?.id === current.id));
    async function send(e: FormEvent) {
        e.preventDefault(); if (!text.trim() || busy || !canCompose) return;
        setBusy(true); setError("");
        try {
            if (admin) { if (!selected) return; await workflowApi.replySupport(selected, text.trim()); }
            else if (newTicket) { const result = await workflowApi.sendSupport(text.trim()); selectTicket(result.id); }
            else if (selected) { await workflowApi.replyUserSupport(selected, text.trim()); }
            setText(""); await loadTickets();
        } catch (e) { setError(e instanceof Error ? e.message : "Не удалось отправить сообщение"); await loadTickets().catch(() => undefined); }
        finally { setBusy(false); }
    }
    async function close() {
        if (!selected || !window.confirm("Закрыть обращение?")) return;
        setBusy(true); setError("");
        try { await workflowApi.closeSupport(selected); await loadTickets(); }
        catch (e) { setError(e instanceof Error ? e.message : "Не удалось закрыть обращение"); }
        finally { setBusy(false); }
    }
    return <section className="card tz-workflow"><h2>{admin ? "Обращения в поддержку" : "Tripzon Support"}</h2><p className="help">{admin ? "Новые обращения и сообщения со статусом «Ожидает ответа» находятся в начале списка." : "Задавайте вопросы о кабинете инструктора, заказах и работе Tripzon. Команда поддержки ответит здесь."}</p>
        {error && <p className="im-error" role="alert">{error}</p>}{!loaded && <p>Загрузка…</p>}
        <div className={admin ? "tz-support-layout" : "tz-support-user"}>
            {!!tickets.length && <aside className="tz-ticket-list">{(admin ? tickets : userPage.items).map(ticket => <button key={ticket.id} type="button" className={`tz-ticket-item ${selected === ticket.id ? "is-selected" : ""} ${admin && ticket.status === "WAITING" ? "is-waiting" : ""}`} disabled={busy} onClick={() => selectTicket(ticket.id)}><b>Обращение №{ticket.id}</b>{admin && <span>{ticket.first_name || ""} {ticket.last_name || ""}</span>}<small>{admin && ticket.email}</small><small>{statusLabels[ticket.status] || ticket.status}</small>{admin && ticket.last_message && <small className="tz-ticket-preview">{ticket.last_message}</small>}</button>)}{admin ? <Pagination current={currentPage} total={totalPages} setPage={setPage}/> : <Pagination current={userPage.current} total={userPage.total} setPage={userPage.setPage}/>}</aside>}
            <div className="tz-support-chat">{current && <header className="tz-support-chat-header"><b>Обращение №{current.id}</b><span>{statusLabels[current.status]}</span>{admin && current.person_id && <Link className="btn" to={`/admin/users/${current.person_id}?ticket=${current.id}&page=${currentPage}`}>Открыть аккаунт</Link>}</header>}<div className="tz-support-messages" ref={view}>{messages.map(message => <article key={message.id} className={`tz-support-message tz-support-${message.sender_type.toLowerCase()}`}><b>{message.sender_type === "USER" ? admin ? "Пользователь" : "Вы" : "Tripzon Support"}</b><p>{message.content}</p><small>{dateText(message.created_at)}</small></article>)}{!messages.length && <p className="help">{admin ? "Выберите обращение." : current?.status === "CLOSED" ? "Загрузка истории обращения…" : "Напишите первое сообщение."}</p>}</div>
                {canCompose ? <form className="tz-support-compose" onSubmit={send}><label>{newTicket ? "Новое обращение" : "Сообщение"}<textarea className="input" rows={3} placeholder="Введите сообщение..." maxLength={4000} value={text} onChange={e => setText(e.target.value)}/></label><button className="btn btn-primary" disabled={busy || !text.trim() || !loaded}>Отправить</button></form> : null}
                {current?.status === "CLOSED" && <div className="tz-support-closed" role="status"><strong>Обращение закрыто</strong><small>История доступна для просмотра. Отправка сообщений невозможна.</small>{!admin && !activeTicket && <button type="button" className="btn" disabled={busy} onClick={startTicket}>Создать новое обращение</button>}</div>}
                {!admin && activeTicket && activeTicket.id !== selected && <button type="button" className="btn" disabled={busy} onClick={() => selectTicket(activeTicket.id)}>Перейти к открытому обращению</button>}
                {admin && current && current.status !== "CLOSED" && <button className="btn" title={current.status === "WAITING" ? "Сначала ответьте пользователю" : undefined} disabled={busy || current.status === "WAITING"} onClick={() => void close()}>Закрыть обращение</button>}
            </div>
            {admin && card && <aside className="tz-support-person"><h3>{[card.last_name, card.first_name, card.middle_name].filter(Boolean).join(" ") || "Пользователь"}</h3><Link className="btn btn-primary" to={`/admin/users/${card.id}?ticket=${selected}&page=${currentPage}`}>Открыть аккаунт пользователя</Link><dl><dt>ID / статус</dt><dd>#{card.id} · {card.status}</dd><dt>Email</dt><dd>{card.email} {card.email_verified && "✓"}</dd><dt>Телефон</dt><dd>{card.phone_number || "—"} {card.phone_verified && "✓"}</dd><dt>Дата рождения</dt><dd>{card.birth_date || "—"}</dd><dt>Пользователь с</dt><dd>{dateText(card.registered_at)}</dd><dt>Роли</dt><dd>{card.roles}</dd><dt>Дополнительные кабинеты</dt><dd>{card.instructor_id ? `Инструктор #${card.instructor_id} · ${card.verification_status}` : "Кабинет инструктора отсутствует"}</dd>{card.instructor_id && <><dt>Инструктор с</dt><dd>{dateText(card.instructor_since)}</dd><dt>Профиль создан</dt><dd>{dateText(card.instructor_profile_created_at)}</dd></>}</dl><h4>История заказов</h4><p>Как клиент: {card.customer_bookings}<br/>Как инструктор: {card.instructor_bookings}<br/>Завершено как инструктор: {card.completed_bookings}<br/>Другие заказы: {card.other_orders}</p>{card.recent_bookings.map(b => <div key={b.id} className="tz-support-order">#{b.id} · {b.service_name}<br/><small>{bookingTime(b.start_at)} · {bookingStatusLabel(b.status)} · {b.booking_role === "CUSTOMER" ? "Клиент" : "Инструктор"}</small></div>)}</aside>}
        </div></section>;
}
