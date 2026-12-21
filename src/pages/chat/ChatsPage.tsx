import { useEffect, useState } from "react";
import { useAuth } from "../../auth/AuthProvider";
import { Link } from "react-router-dom";
import { useChatRealtime } from "../../api/chatRealtime";
import { chatApi, type Conversation, type ConversationPage } from "../../api/chatApi";
import { Pagination } from "../../components/ListControls";
import "./Chat.css";

function title(c: Conversation, personId?: number) {
    if (c.systemChannel === "TRIPZON_MANAGER") return "Tripzon Manager";
    if (c.title) return c.title;
    const other = c.participants.find(p => (p.id ?? p.personId) !== personId);
    return [other?.firstName, other?.lastName].filter(Boolean).join(" ") || "Диалог";
}
export function ChatList({ embedded = false }: { embedded?: boolean }) {
    const { user } = useAuth();
    const { revision } = useChatRealtime();
    const [filter, setFilter] = useState("ALL");
    const [query, setQuery] = useState("");
    const [page, setPage] = useState(0);
    const [data, setData] = useState<ConversationPage>({items: [], page: 0, totalPages: 0, totalElements: 0});
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    useEffect(() => {
        let active = true;
        const timer = window.setTimeout(() => {
            void chatApi.page(filter, query, page).then(result => { if (active) { setData(result); setError(""); setLoading(false); } }).catch(() => { if (active) { setError("Не удалось загрузить диалоги"); setLoading(false); } });
        }, 200);
        return () => { active = false; window.clearTimeout(timer); };
    }, [filter, query, page, revision]);
    return <><input className="input" aria-label="Поиск по диалогам" placeholder="Поиск по собеседнику или последнему сообщению" maxLength={150} value={query} onChange={e => { setQuery(e.target.value); setPage(0); setLoading(true); }}/>
        <div className="tz-filter-row">{[["ALL", "Все"], ["UNREAD", "Непрочитанные"], ["SYSTEM", "Уведомления"], ["PERSONAL", "Переписка"]].map(([value, label]) => <button type="button" className={`btn ${filter === value ? "btn-primary" : ""}`} aria-pressed={filter === value} key={value} onClick={() => { if (filter !== value || page !== 0) { setFilter(value); setPage(0); setLoading(true); } }}>{label}</button>)}</div>
        <div className="chat-list">{!loading && data.items.map(c => <Link className={`card chat-item ${c.unreadCount > 0 ? "unread" : ""}`} key={c.id} to={embedded ? `/profile?tab=messages&chat=${c.id}` : `/chat/${c.id}`}><div className="chat-round">{c.systemChannel ? "🏔" : "👤"}</div><div><b>{title(c, user?.personId)}</b>{["INSTRUCTOR_REQUESTS", "INSTRUCTOR_MANAGER"].includes(c.systemChannel || "") && <small>Архив уведомлений</small>}<p>{c.lastMessage?.content || "Начните общение"}</p><small>{new Date(c.updatedAt).toLocaleString("ru-RU")}</small></div>{c.unreadCount > 0 && <span className="chat-unread" aria-label={`Непрочитанных сообщений: ${c.unreadCount}`}>{c.unreadCount > 99 ? "99+" : c.unreadCount}</span>}</Link>)}</div>
        {error && <p className="im-error" role="alert">{error}</p>}{loading ? <p>Загрузка…</p> : !data.items.length && <div className="card">Диалогов по этому фильтру нет.</div>}<Pagination current={data.page} total={data.totalPages} setPage={p => {setPage(p);setLoading(true);}}/></>;
}
export function ChatsPage() {
    const { connected } = useChatRealtime();
    return <div className="chat-page"><Link to="/profile?tab=messages" className="btn chat-cabinet-link">← Личный кабинет</Link><div className="chat-list-head"><div><span className="im-kicker">Tripzon</span><h1>Сообщения</h1></div><small>{connected ? "Онлайн" : "Подключение…"}</small></div><ChatList/></div>;
}
