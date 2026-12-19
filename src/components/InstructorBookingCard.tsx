import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { chatApi } from "../api/chatApi";
import { useChatRealtime } from "../api/chatRealtime";
import type { InstructorBooking } from "../api/instructorMarketplaceApi";
import { bookingStatusLabel, bookingTime, resortDate } from "./BookingCompletionActions";
import "./Workflow.css";

export function useBookingUnread(enabled: boolean) {
    const { revision } = useChatRealtime();
    const [counts, setCounts] = useState<Record<number, number>>({});
    useEffect(() => {
        let active = true;
        if (!enabled) { setCounts({}); return; }
        chatApi.unreadByConversation().then(items => { if (active) setCounts(items); }).catch(() => undefined);
        return () => { active = false; };
    }, [enabled, revision]);
    return counts;
}

export function InstructorBookingCard({ booking: b, unread = 0, onSelect, compact = false, showDate = false }: { booking: InstructorBooking; unread?: number; onSelect?: () => void; compact?: boolean; showDate?: boolean }) {
    const location = useLocation();
    const returnState = { returnTo: location.pathname + location.search + location.hash };
    const path = `/instructor-account?tab=bookings#booking-${b.id}`;
    const start = resortDate(b.startAt), end = resortDate(b.endAt);
    const time = (date: Date) => date.toLocaleTimeString("ru-RU", { timeZone: "Europe/Moscow", hour: "2-digit", minute: "2-digit" });
    const minutes = Math.round((end.getTime() - start.getTime()) / 60000);
    const duration = `${Math.floor(minutes / 60) ? `${Math.floor(minutes / 60)} ч` : ""}${minutes % 60 ? ` ${minutes % 60} мин` : ""}`.trim();
    if (compact) return <article className="tz-compact-booking">
        <div className="tz-compact-booking-info"><strong>{b.customerName || `Клиент #${b.customerId}`}</strong><small>{showDate || b.startAt.slice(0, 10) !== b.endAt.slice(0, 10) ? `${bookingTime(b.startAt)} — ${b.startAt.slice(0, 10) !== b.endAt.slice(0, 10) ? bookingTime(b.endAt) : time(end)}` : `${time(start)}–${time(end)}`} · {duration}{b.status === "PENDING_PAYMENT" ? " · Ожидает оплаты" : ""}</small></div>
        <div className="tz-compact-booking-actions">{onSelect ? <button type="button" className="btn" onClick={onSelect}>К заявке</button> : <Link className="btn" to={path}>К заявке</Link>}{b.conversationId && <Link className="btn" to={`/chat/${b.conversationId}`} state={returnState}>Переписка {unread > 0 && <span className="chat-global-badge">{unread}</span>}</Link>}</div>
    </article>;
    return <article className="tz-day-booking"><div className="tz-day-booking-heading"><strong>{bookingTime(b.startAt)} — {bookingTime(b.endAt)}</strong><small>{bookingStatusLabel(b.status)}</small></div>
        <b>{b.customerName || `Клиент #${b.customerId}`}</b><span>Заявка №{b.id} · {b.serviceName} · {b.participantsCount} чел.</span>
        <div className="booking-order-actions">{onSelect ? <button className="btn" onClick={onSelect}>К заявке</button> : <Link className="btn" to={path}>К заявке</Link>}
            {b.conversationId && <Link className="btn" to={`/chat/${b.conversationId}`} state={returnState}>Переписка {unread > 0 && <span className="chat-global-badge">{unread}</span>}</Link>}
            {b.conversationId && ["PENDING_INSTRUCTOR", "PENDING_PAYMENT", "CONFIRMED"].includes(b.status) && <Link className="btn" to={`/chat/${b.conversationId}#reschedule`} state={returnState}>Предложить перенос</Link>}
        </div></article>;
}
