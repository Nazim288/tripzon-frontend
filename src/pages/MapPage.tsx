import { useState } from "react";
import { Link } from "react-router-dom";
import { YandexMap } from "../components/maps/YandexMap";
import { useResort } from "../api/resort";
import { mapCategories, useResortMap } from "../api/resortMap";

export function MapPage() {
  const { resort } = useResort();
  const { markers, loading, error } = useResortMap(resort.code);
  const [category, setCategory] = useState("");
  const [expanded, setExpanded] = useState(false);
  const selected = markers.filter(marker => !category || marker.category === category);
  return <div className="card">
    <div className="im-row"><div><h1>Карта курорта</h1><p className="help">{resort.name}</p></div><Link className="btn" to="/services">К услугам</Link></div>
    <div className="im-choice-row">
      <button type="button" className={`btn ${!category ? "btn-primary" : ""}`} onClick={() => setCategory("")}>Все места</button>
      {mapCategories.map(item => <button type="button" key={item.path} className={`btn ${category === item.path ? "btn-primary" : ""}`} aria-pressed={category === item.path} onClick={() => setCategory(item.path)}>{item.label}</button>)}
      <button type="button" className="btn" onClick={() => setExpanded(value => !value)}>{expanded ? "Свернуть" : "Увеличить карту"}</button>
    </div>
    {loading ? <p className="help">Загрузка мест…</p> : error ? <p className="help">Не все места удалось загрузить.</p> : !selected.length && <p className="help">В «{resort.name}» места по выбранной категории не найдены. Проверьте населённый пункт в шапке сайта.</p>}
    <div style={{ height: expanded ? "78vh" : "min(58vh, 520px)", minHeight: 280, borderRadius: 16, overflow: "hidden" }}>
      <YandexMap key={resort.code} center={[resort.latitude, resort.longitude]} zoom={13} markers={selected} refreshKey={Number(expanded)} style={{ width: "100%", height: "100%" }}/>
    </div>
  </div>;
}
