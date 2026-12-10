export const resortToday = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Moscow" });
export const monthDays = (month: string) => {
    const [year, value] = month.split("-").map(Number);
    return Array.from({ length: new Date(Date.UTC(year, value, 0)).getUTCDate() }, (_, i) => `${month}-${String(i + 1).padStart(2, "0")}`);
};
const monthOffset = (month: string, offset: number) => {
    const [year, value] = month.split("-").map(Number);
    return new Date(Date.UTC(year, value - 1 + offset, 1)).toISOString().slice(0, 7);
};
export function MonthCalendar({ month, onMonth, day, onDay, min, max, counts = {}, states = {} }: { month: string; onMonth: (month: string) => void; day: string; onDay: (day: string) => void; min?: string; max?: string; counts?: Record<string, number>; states?: Record<string, "open" | "booked" | "unset" | "closed"> }) {
    const days = monthDays(month);
    const first = (new Date(`${days[0]}T12:00:00Z`).getUTCDay() + 6) % 7;
    return <div className="tz-month-calendar">
        <div className="tz-month-navigation">
            <button type="button" className="btn" aria-label="Предыдущий месяц" disabled={!!min && month <= min.slice(0, 7)} onClick={() => onMonth(monthOffset(month, -1))}>‹</button>
            <label><span className="tz-month-title">{new Date(`${month}-01T12:00:00Z`).toLocaleDateString("ru-RU", { month: "long", year: "numeric", timeZone: "UTC" })}</span><input className="input" aria-label="Месяц и год" type="month" value={month} min={min?.slice(0, 7)} max={max?.slice(0, 7)} onChange={e => { if (/^\d{4}-(0[1-9]|1[0-2])$/.test(e.target.value) && (!min || e.target.value >= min.slice(0, 7)) && (!max || e.target.value <= max.slice(0, 7))) onMonth(e.target.value); }}/></label>
            <button type="button" className="btn" aria-label="Следующий месяц" disabled={!!max && month >= max.slice(0, 7)} onClick={() => onMonth(monthOffset(month, 1))}>›</button>
        </div>
        <div className="tz-calendar-grid">{["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"].map(name => <span className="tz-weekday" key={name}>{name}</span>)}{Array.from({ length: first }, (_, i) => <span key={`blank-${i}`}/>)}{days.map(date => <button type="button" key={date} className={`tz-calendar-day ${date === day ? "active" : ""} ${counts[date] ? "has-events" : ""} ${states[date] ? `tz-day-${states[date]}` : ""}`} disabled={!!min && date < min || !!max && date > max} aria-pressed={date === day} aria-label={`${date}${counts[date] ? `, записей: ${counts[date]}` : ""}${states[date] ? `, ${{open:"открыто для бронирования",booked:"есть бронирования",unset:"расписание не указано",closed:"закрыто"}[states[date]]}` : ""}`} onClick={() => onDay(date)}><b>{Number(date.slice(8))}</b>{!!counts[date] && <small>{counts[date]}</small>}</button>)}</div>
    </div>;
}
