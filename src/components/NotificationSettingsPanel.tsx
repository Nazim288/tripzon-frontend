import { useEffect, useState } from "react";
import { workflowApi, type NotificationSettings } from "../api/workflowApi";
import "./Workflow.css";

const EVENTS = [
    ["NEW_REQUEST", "Новая заявка"], ["REQUEST_ACCEPTED", "Принятие заявки"], ["BOOKING_PAID", "Оплата бронирования"],
    ["BOOKING_CANCELLED", "Отмена бронирования"], ["RESCHEDULE_PROPOSED", "Предложение переноса"], ["RESCHEDULE_CONFIRMED", "Подтверждение переноса"],
    ["REMINDER_12H", "Напоминание за 12 часов"], ["REMINDER_2H", "Напоминание за 2 часа"], ["SUPPORT_REPLY", "Ответ службы поддержки"], ["NEW_MESSAGE", "Новое сообщение"]
];
export function NotificationSettingsPanel() {
    const [settings, setSettings] = useState<NotificationSettings>();
    const [busy, setBusy] = useState(false);
    const [notice, setNotice] = useState("");
    const [error, setError] = useState("");
    useEffect(() => { let active = true; workflowApi.notificationSettings().then(value => { if (active) setSettings(value); }).catch(e => { if (active) setError(e.message); }); return () => { active = false; }; }, []);
    async function save(next: NotificationSettings) {
        if (busy) return;
        setBusy(true); setNotice(""); setError("");
        try { setSettings(await workflowApi.saveNotificationSettings(next)); setNotice("Настройки сохранены"); }
        catch (e) { setError(e instanceof Error ? e.message : "Не удалось сохранить настройки"); }
        finally { setBusy(false); }
    }
    return <section className="card tz-workflow"><h2>Настройки уведомлений</h2><p className="help">Внутри Tripzon все уведомления всегда включены. Дополнительно можно получать выбранные события на подтверждённую почту.</p>
        {error && <p role="alert" className="im-error">{error}</p>}{notice && <p role="status">{notice}</p>}
        {!settings ? <p>{error ? "Обновите страницу для повторной загрузки." : "Загрузка…"}</p> : <><label className="tz-notification-toggle"><input type="checkbox" checked={settings.emailEnabled} disabled={busy} onChange={e => void save({ ...settings, emailEnabled: e.target.checked })}/> Получать уведомления на email</label>
        <div className="tz-table-scroll"><table className="tz-notification-table"><thead><tr><th>Событие</th><th>Tripzon</th><th>Email</th></tr></thead><tbody>{EVENTS.map(([event, title]) => <tr key={event}><td>{title}</td><td><span aria-label="Всегда включено">✓</span></td><td><input aria-label={title + " на email"} type="checkbox" checked={settings.emailEnabled && settings.emailEvents.includes(event)} disabled={!settings.emailEnabled || busy} onChange={e => void save({ ...settings, emailEvents: e.target.checked ? [...settings.emailEvents, event] : settings.emailEvents.filter(value => value !== event) })}/></td></tr>)}<tr><td>Выбрать все</td><td>—</td><td><input type="checkbox" aria-label="Все email-уведомления" checked={settings.emailEnabled && EVENTS.every(([event]) => settings.emailEvents.includes(event))} disabled={!settings.emailEnabled || busy} onChange={e => void save({ ...settings, emailEvents: e.target.checked ? EVENTS.map(([event]) => event) : [] })}/></td></tr></tbody></table></div></>}
    </section>;
}
