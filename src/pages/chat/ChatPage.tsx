import { type FormEvent, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { instructorApi } from "../../api/instructorMarketplaceApi";
import { chatApi, type Message } from "../../api/chatApi";
import { CHAT_MESSAGE_EVENT, useChatRealtime } from "../../api/chatRealtime";
import "./Chat.css";

export function ChatPage() {
    const { id } = useParams();
    const cid = Number(id);
    const [messages, setMessages] = useState<Message[]>([]);
    const [text, setText] = useState("");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const { conversations, refresh } = useChatRealtime();
    const conversation = conversations.find(c => c.id === cid);
    const system = Boolean(conversation?.systemChannel || conversation?.contextType === "SYSTEM");
    const [customerBooking, setCustomerBooking] = useState(false);
    useEffect(() => {
        let active = true;
        setCustomerBooking(false);
        if (conversation?.contextType === "INSTRUCTOR_REQUEST" && conversation.contextId) {
            instructorApi.myBookings().then(list => { if (active) setCustomerBooking(list.some(b => b.id === conversation.contextId)); }).catch(() => undefined);
        }
        return () => { active = false; };
    }, [conversation?.contextId, conversation?.contextType]);
    useEffect(() => {
        async function load() {
            try {
                const result = await chatApi.messages(cid);
                setMessages([...result.content].reverse());
                await chatApi.read(cid);
                await refresh();
            } catch (e) {
                setError(e instanceof Error ? e.message : "Не удалось загрузить сообщения");
            }
        }
        void load();
        const onMessage = (e: Event) => {
            const message = (e as CustomEvent<Message>).detail;
            if (message?.conversationId !== cid) return;
            setMessages(old => old.some(v => v.id === message.id) ? old : [...old, message]);
            void chatApi.read(cid).then(refresh);
        };
        window.addEventListener(CHAT_MESSAGE_EVENT, onMessage);
        return () => window.removeEventListener(CHAT_MESSAGE_EVENT, onMessage);
    }, [cid]);

    async function send(e: FormEvent) {
        e.preventDefault();
        if (!conversation || system || !text.trim()) return;
        setBusy(true);
        try {
            const message = await chatApi.send(cid, text.trim());
            setMessages(old => old.some(v => v.id === message.id) ? old : [...old, message]);
            setText("");
            setError("");
            await refresh();
        } catch (e) {
            setError(e instanceof Error ? e.message : "Не удалось отправить сообщение");
        } finally {
            setBusy(false);
        }
    }

    return <div className="chat-page">
        <Link className="btn" to="/chats">← Все сообщения</Link>
        <section className="card chat-window">
            <header><b>{system ? conversation?.title || "Системные уведомления" : "Чат по бронированию"}</b></header>
            {error && <div className="im-error">{error}</div>}
            <div className="chat-messages">{messages.map(m => {
                const bookingId = m.bookingId ?? m.content.match(/(?:заявк\S*|бронировани\S*)\s*№?\s*#?\s*(\d+)/i)?.[1];
                return <div key={m.id} className={`chat-message ${m.type !== "TEXT" ? "system" : ""}`}>
                    <b>{m.senderLogin || "Tripzon"}</b><p>{m.content}</p>
                    {m.actionUrl && m.actionUrl.startsWith("/") && !m.actionUrl.startsWith("//") && (!m.actionUrl.endsWith("/payment") || system || customerBooking) ? <Link to={m.actionUrl}>{m.actionUrl.endsWith("/payment") ? "Перейти к оплате брони" : "Перейти к заявке"}</Link> : conversation?.systemChannel === "INSTRUCTOR_REQUESTS" && bookingId ? <Link to={`/instructor-account?tab=bookings#booking-${bookingId}`}>Перейти к заявке</Link> : null}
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
