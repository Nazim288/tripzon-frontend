import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { FiExternalLink, FiMaximize2, FiMinimize2 } from "react-icons/fi";
import { YandexMap } from "../components/maps/YandexMap";
import arkhyzMapUrl from "../components/maps/data/arkhyz-offline-map.html?url";
import { MapHtmlViewer } from "../components/maps/MapHtmlViewer";
import { MapThumbnail } from "../components/maps/MapThumbnail";
import { MapImageViewer } from "../components/maps/MapImageViewer";
import { useResort } from "../api/resort";
import { mapCategories, useResortMap } from "../api/resortMap";
import { informationMaps, type InformationMap } from "../api/informationMaps";
import "./MapPage.css";

export function MapPage() {
  const { resort } = useResort();
  const [maps, setMaps] = useState<InformationMap[]>([]);
  const [mapsLoading, setMapsLoading] = useState(true);
  const [mapsError, setMapsError] = useState(false);
  const [selectedMap, setSelectedMap] = useState<InformationMap>();
  const [revision, setRevision] = useState(0);
  const visibleMaps = maps.filter(map => map.resortCode === resort.code);
  useEffect(() => {
    const controller = new AbortController();
    setMaps([]);
    setSelectedMap(undefined);
    setMapsLoading(true);
    setMapsError(false);
    void informationMaps.list(resort.code, controller.signal).then(result => {
      if (!controller.signal.aborted) setMaps(result);
    }).catch(() => { if (!controller.signal.aborted) setMapsError(true); })
      .finally(() => { if (!controller.signal.aborted) setMapsLoading(false); });
    return () => controller.abort();
  }, [resort.code, revision]);

  return <div className="tz-map-page">
    <section className="card">
      <div className="tz-map-heading"><div><h1>Карта</h1><p className="help">{resort.name}</p></div><Link className="btn" to="/services">К услугам</Link></div>
      {resort.code === "arkhyz" ? <ArkhyzOfflineMap/> : <OtherResortMap key={resort.code}/>}
    </section>
    <section className="card">
      <h2>Информационные карты</h2>
      {mapsLoading ? <p className="help">Загрузка карт…</p> : mapsError ? <div className="tz-map-actions"><p className="help">Не удалось загрузить карты.</p><button className="btn" type="button" onClick={() => setRevision(value => value + 1)}>Повторить</button></div> : !visibleMaps.length ? <p className="help">Для населённого пункта «{resort.name}» информационные карты пока не добавлены.</p> :
        <div className="tz-map-gallery">
          {visibleMaps.map(map => map.mapType === "EXTERNAL" ?
            <a key={map.id} className="tz-map-tile tz-map-open" href={map.externalUrl || undefined} target="_blank" rel="noopener noreferrer">
              <MapThumbnail map={map}/><span className="tz-map-tile-body"><strong>{map.title}</strong><span className="tz-map-open-label"><FiExternalLink/> Официальный источник</span></span>
            </a> :
            <button key={map.id} type="button" className="tz-map-tile tz-map-open" onClick={() => setSelectedMap(map)} aria-label={`Открыть карту: ${map.title}`}>
              <MapThumbnail map={map}/><span className="tz-map-tile-body"><strong>{map.title}</strong><span className="tz-map-open-label"><FiMaximize2/> {map.mapType === "HTML" ? "Интерактивная карта" : "Открыть карту"}</span></span>
            </button>)}
        </div>}
    </section>
    {selectedMap && selectedMap.resortCode === resort.code && (selectedMap.mapType === "HTML" ?
      <MapHtmlViewer key={selectedMap.id} map={selectedMap} onClose={() => setSelectedMap(undefined)}/> :
      <MapImageViewer key={selectedMap.id} map={selectedMap} onClose={() => setSelectedMap(undefined)}/>)}
  </div>;
}


function ArkhyzOfflineMap() {
  return <div className="tz-offline-map">
    <div className="tz-offline-map-actions">
      <a className="btn" href={arkhyzMapUrl} target="_blank" rel="noopener noreferrer"><FiMaximize2/> Открыть на весь экран</a>
    </div>
    <iframe className="tz-offline-map-frame" title="Интерактивная карта Архыза" src={arkhyzMapUrl}
            sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox" referrerPolicy="no-referrer"/>
  </div>;
}

function OtherResortMap() {
  const { resort } = useResort();
  const { markers, loading, error } = useResortMap(resort.code);
  const [category, setCategory] = useState("");
  const [expanded, setExpanded] = useState(false);
  const selected = useMemo(() => markers.filter(marker => !category || marker.category === category), [markers, category]);
  return <>
      <div className="im-choice-row">
        <button type="button" className={`btn ${!category ? "btn-primary" : ""}`} aria-pressed={!category} onClick={() => setCategory("")}>Все места</button>
        {mapCategories.map(item => <button type="button" key={item.path} className={`btn ${category === item.path ? "btn-primary" : ""}`} aria-pressed={category === item.path} onClick={() => setCategory(item.path)}>{item.label}</button>)}
      </div>
      {loading ? <p className="help">Загрузка мест…</p> : error ? <p className="help">Не все места удалось загрузить.</p> : !selected.length && <p className="help">В «{resort.name}» места по выбранной категории не найдены.</p>}
      <div className={`tz-live-map ${expanded ? "is-expanded" : ""}`}>
        <YandexMap key={resort.code} center={[resort.latitude, resort.longitude]} zoom={13} markers={selected} refreshKey={Number(expanded)} style={{ width: "100%", height: "100%" }}/>
        <button type="button" className="btn tz-live-map-expand" aria-expanded={expanded} onClick={() => setExpanded(value => !value)}>{expanded ? <FiMinimize2/> : <FiMaximize2/>}{expanded ? "Свернуть карту" : "Увеличить карту"}</button>
      </div>
  </>;
}
