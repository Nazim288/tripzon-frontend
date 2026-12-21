import { useEffect, useState } from "react";

export const bookingFilters = [
    ["ALL", "Все"], ["ACTION", "Ожидают действий"], ["PENDING_INSTRUCTOR", "Новые заявки"], ["PENDING_PAYMENT", "Ожидают оплаты"], ["BOOKED", "Забронированы"], ["COMPLETION", "Ожидают завершения"], ["COMPLETED", "Завершены"], ["CANCELLED", "Отменены"], ["DISPUTED", "Спорные"]
] as const;
export function Pagination({ current, total, setPage }: {current: number; total: number; setPage: (page: number) => void}) {
    if (total <= 1) return null;
    const numbers = [...new Set([0, current - 1, current, current + 1, total - 1].filter(page => page >= 0 && page < total))].sort((a, b) => a - b);
    return <nav className="tz-pagination" aria-label="Страницы"><button type="button" className="btn" disabled={current === 0} onClick={() => setPage(current - 1)}>← Назад</button>{numbers.map((page, index) => <span className="tz-page-number" key={page}>{index > 0 && page - numbers[index - 1] > 1 && <span aria-hidden="true">…</span>}<button type="button" className={`btn ${page === current ? "btn-primary" : ""}`} aria-label={`Страница ${page + 1}`} aria-current={page === current ? "page" : undefined} onClick={() => setPage(page)}>{page + 1}</button></span>)}<button type="button" className="btn" disabled={current + 1 >= total} onClick={() => setPage(current + 1)}>Далее →</button><span className="tz-page-info">{current + 1} из {total}</span></nav>;
}
export function BookingFilters({value, onChange, general = false, select = false}: {value: string; onChange: (value: string) => void; general?: boolean; select?: boolean}) {
    const filters = general ? [["ALL", "Все"], ["ACTION", "Ожидают действий"], ["BOOKED", "В обработке"], ["COMPLETED", "Завершены"], ["CANCELLED", "Отменены"]] : bookingFilters;
    if (select) return <label>Статус заказа<select className="input" value={value} onChange={event => onChange(event.target.value)}>{filters.map(([id, title]) => <option key={id} value={id}>{title}</option>)}</select></label>;
    return <div className="tz-filter-row" aria-label="Статус заказа">{filters.map(([id, title]) => <button key={id} type="button" className={`btn ${value === id ? "btn-primary" : ""}`} aria-pressed={value === id} onClick={() => onChange(id)}>{title}</button>)}</div>;
}

export function useListPagination<T>(items: readonly T[], resetKey = "", size = 20) {
    const [page, setPage] = useState(0);
    const total = Math.ceil(items.length / size);
    const current = Math.min(page, Math.max(0, total - 1));
    useEffect(() => { setPage(0); }, [resetKey]);
    useEffect(() => { if (page !== current) setPage(current); }, [page, current]);
    return { items: items.slice(current * size, (current + 1) * size), current, total, setPage };
}
