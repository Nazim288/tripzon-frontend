import { type FormEvent, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { workflowApi, type RescheduleDetails } from "../api/workflowApi";
import { bookingStatusLabel, bookingTime } from "./BookingCompletionActions";
import "./Workflow.css";

export function BookingReschedulePanel({ id }: { id: number }) {
    const [details, setDetails] = useState<RescheduleDetails>();
    const [date, setDate] = useState("");
    const [time, setTime] = useState("09:00");
    const [open, setOpen] = useState(window.location.hash === "#reschedule");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    useEffect(() => {
        let active = true;
        const load = () => workflowApi.reschedule(id).then(value => { if (active) setDetails(value); }).catch(e => { if (active) setError(e.message); });
        void load(); const timer = window.setInterval(load, 5000);
        return () => { active = false; window.clearInterval(timer); };
    }, [id]);
    async function propose(e: FormEvent) {
        e.preventDefault(); if (!date || busy) return;
        setBusy(true); setError("");
        try { setDetails(await workflowApi.propose(id, `${date}T${time}:00`)); setOpen(false); }
        catch (e) { setError(e instanceof Error ? e.message : "Не удалось предложить перенос"); }
        finally { setBusy(false); }
    }
    async function respond(accept: boolean) {
        if (!details?.proposal || busy) return;
        setBusy(true); setError("");
        try { setDetails(await workflowApi.respond(id, details.proposal.id, accept)); }
        catch (e) { setError(e instanceof Error ? e.message : "Не удалось обработать предложение"); }
        finally { setBusy(false); }
    }
    return <div id="reschedule" className="tz-reschedule">{error && <p className="im-error" role="alert">{error}</p>}{details && <><div className="tz-reschedule-heading"><span><b>Заявка #{id} · {details.booking.serviceName}</b><small>{bookingTime(details.booking.startAt)} — {bookingTime(details.booking.endAt)} · {bookingStatusLabel(details.booking.status)}</small></span><Link className="btn btn-primary tz-reschedule-order-link" to={details.customer ? `/profile?tab=orders#booking-${id}` : `/instructor-account?tab=bookings#booking-${id}`}>{details.customer ? "Перейти в мои заказы" : "Перейти к заявкам"}</Link>{details.canPropose && <button type="button" className="btn" onClick={() => setOpen(v => !v)}>{open ? "Скрыть форму" : "Предложить перенос"}</button>}</div>
        <p className="help">{details.customer ? "Здесь вы можете задать инструктору вопросы и обсудить детали занятия." : "Здесь вы можете задать клиенту вопросы и согласовать детали занятия."}</p>
        {details.proposal && <div className="tz-reschedule-proposal"><b>Предложение переноса</b><p>{bookingTime(details.proposal.startAt)} — {bookingTime(details.proposal.endAt)}. Стоимость не меняется.</p>{details.canRespond ? <div className="tz-reschedule-actions"><button type="button" className="btn btn-primary" disabled={busy} onClick={() => void respond(true)}>Подтвердить перенос</button> <button type="button" className="btn" disabled={busy} onClick={() => void respond(false)}>Отклонить</button></div> : <small>Ожидается решение клиента. Прежнее время пока сохраняется.</small>}</div>}
        {details.canPropose && open && <form className="tz-work-filters" onSubmit={propose}><label>Новая дата<input className="input" required type="date" min={new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Moscow" })} value={date} onChange={e => setDate(e.target.value)}/></label><label>Начало<select className="input" value={time} onChange={e => setTime(e.target.value)}>{Array.from({ length: 26 }, (_, i) => `${String(9 + Math.floor(i / 2)).padStart(2, "0")}:${i % 2 ? "30" : "00"}`).map(value => <option key={value}>{value}</option>)}</select></label><button className="btn btn-primary" disabled={busy || !date}>Отправить предложение</button><p className="help">Длительность и стоимость сохраняются. Новое время бронируется только после подтверждения клиентом.</p></form>}
        </>}</div>;
}
