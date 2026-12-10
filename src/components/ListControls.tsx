export const bookingFilters = [
    ["ALL", "Все"], ["ACTION", "Ожидают действий"], ["PENDING_INSTRUCTOR", "Новые заявки"], ["PENDING_PAYMENT", "Ожидают оплаты"], ["BOOKED", "Забронированы"], ["COMPLETION", "Ожидают завершения"], ["COMPLETED", "Завершены"], ["CANCELLED", "Отменены"], ["DISPUTED", "Спорные"]
] as const;
export function Pagination({ current, total, setPage }: {current: number; total: number; setPage: (page: number) => void}) {
    if (total <= 1) return null;
    return <nav className="tz-pagination" aria-label="Страницы"><button type="button" className="btn" disabled={current === 0} onClick={() => setPage(current - 1)}>← Назад</button><span>Страница {current + 1} из {total}</span><button type="button" className="btn" disabled={current + 1 >= total} onClick={() => setPage(current + 1)}>Далее →</button></nav>;
}
export function BookingFilters({value, onChange}: {value: string; onChange: (value: string) => void}) {
    return <div className="tz-filter-row" aria-label="Статус заказа">{bookingFilters.map(([id, title]) => <button key={id} type="button" className={`btn ${value === id ? "btn-primary" : ""}`} aria-pressed={value === id} onClick={() => onChange(id)}>{title}</button>)}</div>;
}
