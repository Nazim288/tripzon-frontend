import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { saveResort, useResort, type Resort } from "../../api/resort";

const blank = { code: "", name: "", latitude: "", longitude: "" };
export function AdminResortsPage() {
  const { resorts, reloadResorts } = useResort();
  const [form, setForm] = useState(blank);
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  function edit(value: Resort) {
    setEditing(true);
    setForm({ code: value.code, name: value.name, latitude: String(value.latitude), longitude: String(value.longitude) });
    setError("");
  }
  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await saveResort({ ...form, latitude: Number(form.latitude), longitude: Number(form.longitude) }, editing);
      await reloadResorts();
      setEditing(false);
      setForm(blank);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Не удалось сохранить курорт");
    } finally { setBusy(false); }
  }
  return <div className="admin-page"><Link to="/admin" className="btn">← Админка</Link><section className="card admin-card">
    <h1>Курорты</h1>
    <div className="im-manage-list">{resorts.map(resort => <div key={resort.code}><span><b>{resort.name}</b><small>{resort.code} · {resort.latitude}, {resort.longitude}</small></span><button type="button" className="btn" onClick={() => edit(resort)}>Изменить</button></div>)}</div>
    <h2>{editing ? "Редактирование курорта" : "Новый курорт"}</h2>
    <form className="im-form-grid" onSubmit={submit}>
      <label>Код<input className="input" required disabled={editing} pattern="[a-z0-9][a-z0-9-]{0,62}" value={form.code} onChange={event => setForm({ ...form, code: event.target.value })} placeholder="resort-code"/></label>
      <label>Название<input className="input" required maxLength={120} value={form.name} onChange={event => setForm({ ...form, name: event.target.value })}/></label>
      <label>Широта<input className="input" required type="number" step="any" min="-90" max="90" value={form.latitude} onChange={event => setForm({ ...form, latitude: event.target.value })}/></label>
      <label>Долгота<input className="input" required type="number" step="any" min="-180" max="180" value={form.longitude} onChange={event => setForm({ ...form, longitude: event.target.value })}/></label>
      {error && <p role="alert" className="im-error">{error}</p>}
      <button className="btn btn-primary" disabled={busy}>{busy ? "Сохранение…" : "Сохранить"}</button>
      {editing && <button className="btn" type="button" onClick={() => { setEditing(false); setForm(blank); setError(""); }}>Отмена</button>}
    </form>
  </section></div>;
}
