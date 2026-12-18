import { Pagination, useListPagination } from "./ListControls";
import { InstructorBookingCard } from "./InstructorBookingCard";
import { useEffect, useMemo, useState } from "react";
import { instructorApi, type InstructorBooking } from "../api/instructorMarketplaceApi";
import { INSTRUCTOR_DIRECTIONS } from "../types/instructorDirections";
import { MonthCalendar, monthDays, resortToday } from "./MonthCalendar";
import { resortDate } from "./BookingCompletionActions";

export function InstructorWorkCalendar({ onSelect, unread }: { onSelect: (id: number) => void; unread: Record<number, number> }) {
    const [items, setItems] = useState<InstructorBooking[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [month, setMonth] = useState(() => resortToday().slice(0, 7));
    const [day, setDay] = useState(resortToday);
    const [period, setPeriod] = useState("month");
    const [from, setFrom] = useState(() => resortToday().slice(0, 7) + "-01");
    const [to, setTo] = useState(resortToday);
    const [direction, setDirection] = useState("");
    const [kind, setKind] = useState("");
    useEffect(() => {
        let active = true;
        const load = () => instructorApi.instructorBookings().then(data => { if (active) { setItems(data); setError(""); setLoading(false); } }).catch(() => { if (active) { setError("Не удалось загрузить историю работы"); setLoading(false); } });
        void load(); const timer = window.setInterval(load, 15000);
        return () => { active = false; window.clearInterval(timer); };
    }, []);
    const filtered = useMemo(() => items.filter(b => (!direction || b.activityType === direction) && (!kind || b.serviceType === kind)), [items, direction, kind]);
    const invalidRange = period === "range" && (!from || !to || from > to);
    const completed = filtered.filter(b => b.status === "COMPLETED" && (period === "all" || (period === "month" ? b.startAt.startsWith(month) : period === "year" ? b.startAt.startsWith(month.slice(0, 4)) : !invalidRange && b.startAt.slice(0, 10) >= from && b.startAt.slice(0, 10) <= to)));
    const hours = completed.reduce((sum, b) => sum + Math.max(0, (resortDate(b.endAt).getTime() - resortDate(b.startAt).getTime()) / 3600000), 0);
    const counts = Object.fromEntries(monthDays(month).map(date => [date, filtered.filter(b => b.startAt.slice(0, 10) === date).length]));
    const selected = filtered.filter(b => b.startAt.slice(0, 10) === day).sort((a, b) => a.startAt.localeCompare(b.startAt));
    const pagination = useListPagination(selected, JSON.stringify([day, direction, kind]), 10);
    return <section className="card im-account-section"><h2>Моя работа</h2><p className="help">Календарь заказов и статистика завершённых занятий.</p>
        <div className="tz-work-filters"><label>Период<select className="input" value={period} onChange={e => setPeriod(e.target.value)}><option value="month">Выбранный месяц</option><option value="year">Выбранный год</option><option value="range">Произвольный период</option><option value="all">За всё время</option></select></label><label>Направление<select className="input" value={direction} onChange={e => setDirection(e.target.value)}><option value="">Все направления</option>{INSTRUCTOR_DIRECTIONS.map(d => <option key={d.value} value={d.value}>{d.label}</option>)}</select></label><label>Тип занятия<select className="input" value={kind} onChange={e => setKind(e.target.value)}><option value="">Все занятия</option><option value="INDIVIDUAL">Индивидуальные</option><option value="GROUP">Групповые</option></select></label>{period === "range" && <><label>С<input className="input" type="date" value={from} onChange={e => setFrom(e.target.value)}/></label><label>По<input className="input" type="date" value={to} onChange={e => setTo(e.target.value)}/></label></>}</div>
        {invalidRange && <p role="alert" className="im-error">Проверьте даты периода.</p>}{error && <p role="alert" className="im-error">{error}</p>}
        <div className="tz-work-summary"><div>Завершено заказов<strong>{loading || error || invalidRange ? "—" : completed.length}</strong></div><div>Часов обучения<strong>{loading || error || invalidRange ? "—" : hours.toLocaleString("ru-RU", { maximumFractionDigits: 2 })}</strong></div></div>
        <MonthCalendar month={month} onMonth={value => { setMonth(value); setDay(value === resortToday().slice(0, 7) ? resortToday() : `${value}-01`); }} day={day} onDay={setDay} counts={counts}/>
        <p className="help">Число под датой — количество заказов и заявок с учётом выбранного направления и типа занятия. Статистика выше учитывает только завершённые занятия.</p>
        <h3>{new Date(`${day}T12:00:00Z`).toLocaleDateString("ru-RU", { dateStyle: "full", timeZone: "UTC" })}</h3>
        {loading ? <p>Загрузка…</p> : error ? null : selected.length ? <div className="tz-calendar-orders">{pagination.items.map(b => <InstructorBookingCard key={b.id} booking={b} unread={unread[b.conversationId || 0] || 0} onSelect={() => onSelect(b.id)}/>)}</div> : <p>Заказов в этот день нет.</p>}
        <Pagination current={pagination.current} total={pagination.total} setPage={pagination.setPage}/>
    </section>;
}
