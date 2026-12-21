import { type FormEvent, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { BookingReschedulePanel } from "../../components/BookingReschedulePanel";
import { workflowApi, type RescheduleDetails } from "../../api/workflowApi";
import { chatApi, type Message, type Conversation } from "../../api/chatApi";
import { CHAT_MESSAGE_EVENT, useChatRealtime } from "../../api/chatRealtime";
import "./Chat.css";

export function ChatPage() {
    const { id } = useParams();
    return <ChatConversation key={id} cid={Number(id)}/>;
}
function mergeMessages(old: Message[], incoming: Message[]) {
    const byId = new Map(old.map(m => [m.id, m]));
    incoming.forEach(m => byId.set(m.id, m));
    return Array.from(byId.values()).sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id - b.id);
}
export function ChatConversation({ cid, embedded = false }: { cid: number; embedded?: boolean }) {
    const navigate = useNavigate();
    const location = useLocation();
    const requestedReturn = location.state?.returnTo;
    const returnTo = typeof requestedReturn === "string" && requestedReturn.startsWith("/") && !requestedReturn.startsWith("//") ? requestedReturn : embedded ? "/profile?tab=messages" : "/chats";
    const [messages, setMessages] = useState<Message[]>([]);
    const messageBox = useRef<HTMLDivElement>(null);
    const scrollMode = useRef<"bottom" | {height:number;top:number} | null>(null);
    useLayoutEffect(() => {
        const box = messageBox.current, mode = scrollMode.current;
        if (box && mode) { box.scrollTop = mode === "bottom" ? box.scrollHeight : mode.top + box.scrollHeight - mode.height; scrollMode.current = null; }
    }, [messages]);
    const [hasOlder, setHasOlder] = useState(false);
    const [loadingOlder, setLoadingOlder] = useState(false);
    const [text, setText] = useState("");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const { refresh } = useChatRealtime();
    const [conversation,setConversation] = useState<Conversation>();
    const system = Boolean(conversation?.systemChannel || conversation?.contextType === "SYSTEM");
    const [bookingDetails, setBookingDetails] = useState<RescheduleDetails>();
    const customerBooking = bookingDetails?.customer;
    useEffect(() => {
        let active = true;
        setBookingDetails(undefined);
        if (conversation?.contextType === "INSTRUCTOR_REQUEST" && conversation.contextId) {
            workflowApi.reschedule(conversation.contextId).then(value => { if (active) setBookingDetails(value); }).catch(() => undefined);
        }
        return () => { active = false; };
    }, [conversation?.contextId, conversation?.contextType]);
    useEffect(() => {
        let active = true;
        setMessages([]); setHasOlder(false); setError("");
        async function load() {
            try {
                const [result, info] = await Promise.all([chatApi.messages(cid), chatApi.conversation(cid)]);
                if (!active) return;
                if (info.id !== cid) { navigate(embedded ? `/profile?tab=messages&chat=${info.id}` : `/chat/${info.id}`, { replace: true, state: location.state }); return; }
                setConversation(info);
                scrollMode.current = "bottom";
                setMessages(old => mergeMessages(old, result.content));
                setHasOlder(!result.last);
                await chatApi.read(cid);
                await refresh();
            } catch (e) {
                if (active) setError(e instanceof Error ? e.message : "Не удалось загрузить сообщения");
            }
        }
        void load();
        const onMessage = (e: Event) => {
            const message = (e as CustomEvent<Message>).detail;
            if (message?.conversationId !== cid) return;
            const box = messageBox.current;
            if (box && box.scrollHeight - box.scrollTop - box.clientHeight < 100) scrollMode.current = "bottom";
            setMessages(old => mergeMessages(old, [message]));
            void chatApi.read(cid).then(refresh).catch(() => undefined);
        };
        window.addEventListener(CHAT_MESSAGE_EVENT, onMessage);
        return () => { active = false; window.removeEventListener(CHAT_MESSAGE_EVENT, onMessage); };
    }, [cid, navigate, embedded]);

    async function loadOlder() {
        if (!messages.length || loadingOlder || !hasOlder) return;
        setLoadingOlder(true);
        try {
            const result = await chatApi.messages(cid, messages[0].id);
            const box = messageBox.current;
            if (box) scrollMode.current = {height: box.scrollHeight, top: box.scrollTop};
            setMessages(old => mergeMessages(old, result.content));
            setHasOlder(!result.last);
        } catch (e) { setError(e instanceof Error ? e.message : "Не удалось загрузить историю"); }
        finally { setLoadingOlder(false); }
    }

    async function send(e: FormEvent) {
        e.preventDefault();
        if (!conversation || system || !text.trim()) return;
        setBusy(true);
        try {
            const message = await chatApi.send(cid, text.trim());
            scrollMode.current = "bottom";
            setMessages(old => mergeMessages(old, [message]));
            setText("");
            setError("");
            await refresh();
        } catch (e) {
            setError(e instanceof Error ? e.message : "Не удалось отправить сообщение");
        } finally {
            setBusy(false);
        }
    }

    return <div className={embedded ? "chat-page chat-page-embedded" : "chat-page"}>
        <Link className="btn" to={returnTo}>{returnTo === "/chats" || returnTo === "/profile?tab=messages" ? "← Все сообщения" : "← Назад"}</Link>
        <section className="card chat-window">
            <header className="chat-conversation-heading">
                <div><b>{system ? conversation?.title || "Системные уведомления" : bookingDetails ? (customerBooking ? bookingDetails.booking.instructorName : bookingDetails.booking.customerName) || "Чат по бронированию" : conversation?.title || "Чат по бронированию"}</b></div>
                {!system && customerBooking === true && bookingDetails?.booking.instructorId && <Link className="btn chat-peer-profile" to={`/services/instructors/${bookingDetails.booking.instructorId}`}>Профиль инструктора</Link>}
            </header>
            {conversation?.contextType === "INSTRUCTOR_REQUEST" && conversation.contextId && <BookingReschedulePanel key={conversation.contextId} id={conversation.contextId}/>}
            {error && <div className="im-error">{error}</div>}
            <div className="chat-messages" ref={messageBox}>{hasOlder && <button type="button" className="btn" disabled={loadingOlder} onClick={() => void loadOlder()}>{loadingOlder ? "Загрузка…" : "Показать предыдущие 20 сообщений"}</button>}{messages.map(m => {
                const bookingId = m.bookingId ?? m.content.match(/(?:заявк\S*|бронировани\S*|заняти\S*)\s*№?\s*#?\s*(\d+)/i)?.[1];
                return <div key={m.id} className={`chat-message ${m.type !== "TEXT" ? "system" : ""} ${conversation?.systemChannel === "TRIPZON_MANAGER" ? "manager-message" : ""}`}>
                    <b>{m.senderName || "Tripzon"}</b><p>{m.content}</p>
                    {m.actionUrl && m.actionUrl.startsWith("/") && !m.actionUrl.startsWith("//") && (!m.actionUrl.endsWith("/payment") || system || customerBooking) ? <Link to={m.actionUrl}>{m.actionUrl.endsWith("/payment") ? "Перейти к оплате брони" : m.actionUrl.includes("tab=services") ? "Добавить услуги" : ["/support", "/admin/support"].includes(m.actionUrl) ? "Перейти в поддержку"  : m.actionUrl.includes("/profile?tab=orders") ? "Перейти в мои заказы" : "Перейти к заявкам"}</Link> : conversation?.contextType === "INSTRUCTOR_REQUEST" && conversation.contextId && m.type !== "TEXT" && customerBooking !== undefined && bookingId && Number(bookingId) === conversation.contextId ? <Link to={customerBooking ? `/profile?tab=orders#booking-${bookingId}` : `/instructor-account?tab=bookings#booking-${bookingId}`}>{customerBooking ? "Перейти в мои заказы" : "Перейти к заявкам"}</Link> : conversation?.systemChannel === "INSTRUCTOR_REQUESTS" && bookingId ? <Link to={`/instructor-account?tab=bookings#booking-${bookingId}`}>Перейти к заявкам</Link> : null}
                    <small>{new Date(m.createdAt).toLocaleString("ru-RU")}</small>
                </div>;
            })}</div>
            {conversation && !system && <form onSubmit={send}>
                <input className="input" value={text} onChange={e => setText(e.target.value)} placeholder="Напишите сообщение…"/>
                <button className="btn btn-primary" disabled={busy}>Отправить</button>
            </form>}
        </section>
    </div>;
}
