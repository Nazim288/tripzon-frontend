import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { informationMaps, mapFileError, bundleFileError, mapTypeLabels, type InformationMap, type InformationMapType } from "../../api/informationMaps";
import { useResort } from "../../api/resort";
import { Pagination, useListPagination } from "../../components/ListControls";
import { MapThumbnail } from "../../components/maps/MapThumbnail";
import { MapHtmlViewer } from "../../components/maps/MapHtmlViewer";
import { MapImageViewer } from "../../components/maps/MapImageViewer";
import "../MapPage.css";

type Draft = {
  id?: number;
  title: string;
  resortCode: string;
  mapType: InformationMapType;
  imageUrl?: string | null;
  contentUrl?: string | null;
  externalUrl: string;
  sortOrder: number;
  published: boolean;
  removeImage: boolean;
};
const empty = (resortCode: string): Draft => ({ title: "", resortCode, mapType: "IMAGE", externalUrl: "", sortOrder: 0, published: true, removeImage: false });

export function AdminInformationMapsPage() {
  const { resorts, resort } = useResort();
  const [maps, setMaps] = useState<InformationMap[]>([]);
  const [filter, setFilter] = useState("");
  const [draft, setDraft] = useState<Draft>(() => empty(resort.code));
  const [file, setFile] = useState<File>();
  const [bundle, setBundle] = useState<File>();
  const [preview, setPreview] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState<InformationMap>();
  const [viewing, setViewing] = useState<InformationMap>();
  const fileInput = useRef<HTMLInputElement>(null);
  const bundleInput = useRef<HTMLInputElement>(null);
  const editor = useRef<HTMLElement>(null);
  const pages = useListPagination(maps.filter(map => !filter || map.resortCode === filter), filter, 12);

  useEffect(() => {
    let active = true;
    void informationMaps.adminList().then(result => { if (active) setMaps(result); })
      .catch(e => { if (active) setError(e instanceof Error ? e.message : "Не удалось загрузить карты"); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);
  useEffect(() => {
    if (!file) { setPreview(""); return; }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  function clearFiles() {
    setFile(undefined);
    setBundle(undefined);
    if (fileInput.current) fileInput.current.value = "";
    if (bundleInput.current) bundleInput.current.value = "";
  }

  function reset() {
    setDraft(empty(resort.code));
    clearFiles();
  }

  function edit(map: InformationMap) {
    setDraft({ ...map, externalUrl: map.externalUrl || "", removeImage: false });
    clearFiles();
    setError("");
    setNotice("");
    editor.current?.scrollIntoView({ block: "start", behavior: "smooth" });
  }

  function changeType(mapType: InformationMapType) {
    setDraft(value => ({ ...value, mapType, removeImage: mapType === "IMAGE" ? false : value.removeImage }));
    setBundle(undefined);
    if (bundleInput.current) bundleInput.current.value = "";
    setError("");
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    setError("");
    setNotice("");
    if (!draft.title.trim() || !draft.resortCode) {
      setError("Укажите населённый пункт и название карты.");
      return;
    }
    if (draft.mapType === "IMAGE" && !file && (!draft.imageUrl || draft.removeImage)) {
      setError("Загрузите изображение карты.");
      return;
    }
    if (draft.mapType === "HTML" && !bundle && !draft.contentUrl) {
      setError("Загрузите HTML-файл или ZIP-архив карты.");
      return;
    }
    if (draft.mapType === "EXTERNAL") {
      try {
        const url = new URL(draft.externalUrl.trim());
        if (url.protocol !== "https:" || !url.hostname || url.username || url.password) throw new Error();
      } catch {
        setError("Укажите корректную ссылку HTTPS на официальный источник.");
        return;
      }
    }
    if (!Number.isInteger(draft.sortOrder) || draft.sortOrder < 0 || draft.sortOrder > 10000) {
      setError("Укажите целое число от 0 до 10000 для порядка показа.");
      return;
    }
    setBusy(true);
    try {
      const result = await informationMaps.save({ ...draft, image: file, bundle });
      setMaps(items => [...items.filter(item => item.id !== result.id), result].sort((a, b) => a.resortCode.localeCompare(b.resortCode) || a.sortOrder - b.sortOrder || a.id - b.id));
      setFilter(result.resortCode);
      reset();
      setNotice(result.published ? "Карта сохранена и доступна посетителям." : "Карта сохранена, но не опубликована.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Не удалось сохранить карту");
    } finally { setBusy(false); }
  }

  async function remove() {
    if (!deleting) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await informationMaps.remove(deleting.id);
      setMaps(items => items.filter(item => item.id !== deleting.id));
      if (draft.id === deleting.id) reset();
      setDeleting(undefined);
      setNotice("Карта удалена.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Не удалось удалить карту");
    } finally { setBusy(false); }
  }

  const previewUrl = preview || (!draft.removeImage ? draft.imageUrl : null);
  return <div className="admin-page tz-map-page">
    <Link to="/admin" className="btn">← Админка</Link>
    <section className="card">
      <h1>Информационные карты</h1>
      <p className="help">Посетители увидят опубликованные карты выбранного населённого пункта.</p>
      {notice && <p className="im-notice" role="status">{notice}</p>}
      {error && <p className="im-error" role="alert">{error}</p>}
      <label className="field">Населённый пункт
        <select className="input" value={filter} onChange={event => setFilter(event.target.value)}><option value="">Все населённые пункты</option>{resorts.map(item => <option key={item.code} value={item.code}>{item.name}</option>)}</select>
      </label>
      {loading ? <p>Загрузка…</p> : maps.length === 0 ? <p className="help">Карты пока не добавлены.</p> : pages.items.length === 0 ? <p className="help">В выбранном населённом пункте карт нет.</p> : <div className="tz-map-gallery">
        {pages.items.map(map => <article className="tz-map-tile" key={map.id}>
          <MapThumbnail map={map}/>
          <div className="tz-map-tile-body">
            <h3>{map.title}</h3>
            <span className="help">{resorts.find(item => item.code === map.resortCode)?.name || map.resortCode} · {mapTypeLabels[map.mapType]} · Порядок: {map.sortOrder}</span>
            <span className={`tz-map-status ${map.published ? "is-published" : ""}`}>{map.published ? "Опубликована" : "Не опубликована"}</span>
            <div className="tz-map-actions">
              <button type="button" className="btn" disabled={busy} onClick={() => edit(map)}>Изменить</button>
              {map.mapType === "EXTERNAL" ? <a className="btn" href={map.externalUrl || undefined} target="_blank" rel="noopener noreferrer">Открыть</a> :
                (map.published || map.mapType === "IMAGE") && <button type="button" className="btn" onClick={() => setViewing(map)}>Открыть</button>}
              <button type="button" className="btn" disabled={busy} onClick={() => setDeleting(map)}>Удалить</button>
            </div>
          </div>
        </article>)}
      </div>}
      <Pagination current={pages.current} total={pages.total} setPage={pages.setPage}/>
      {deleting && <div className="im-notice" role="group" aria-label="Подтверждение удаления карты"><p>Удалить карту «{deleting.title}»?</p><div className="tz-map-actions"><button type="button" className="btn btn-primary" disabled={busy} onClick={() => void remove()}>Удалить</button><button type="button" className="btn" disabled={busy} onClick={() => setDeleting(undefined)}>Отмена</button></div></div>}
    </section>
    <section className="card" ref={editor}>
      <h2>{draft.id ? "Редактирование карты" : "Добавить карту"}</h2>
      <form className="tz-map-editor" onSubmit={save}>
        <label className="field">Населённый пункт<select className="input" required disabled={busy} value={draft.resortCode} onChange={event => setDraft(value => ({ ...value, resortCode: event.target.value }))}>{resorts.map(item => <option key={item.code} value={item.code}>{item.name}</option>)}</select></label>
        <label className="field">Название карты<input className="input" required disabled={busy} maxLength={150} value={draft.title} placeholder="Например, схема горнолыжных трасс" onChange={event => setDraft(value => ({ ...value, title: event.target.value }))}/></label>
        <label className="field">Тип карты<select className="input" value={draft.mapType} disabled={busy} onChange={event => changeType(event.target.value as InformationMapType)}>
          <option value="IMAGE">Изображение (JPG, PNG, WEBP)</option><option value="HTML">Интерактивная карта (HTML / ZIP)</option><option value="EXTERNAL">Ссылка на официальный источник</option>
        </select></label>
        {draft.mapType === "HTML" && <label className="field">HTML-файл или ZIP-архив
          <input ref={bundleInput} className="input" disabled={busy} type="file" accept=".html,.htm,.zip" onChange={event => {
            const selected = event.target.files?.[0];
            const message = selected ? bundleFileError(selected) : "";
            setError(message);
            if (message) { event.target.value = ""; setBundle(undefined); return; }
            setBundle(selected);
          }}/>
          <small className="help">{draft.contentUrl && !bundle ? "Архив уже загружен. Выберите новый только для замены. " : ""}HTML до 5 МБ, ZIP до 10 МБ (до 30 МБ распакованным). В архиве поместите index.html и все необходимые локальные ресурсы. Используйте только собственные карты или материалы с разрешением; внешние скрипты и запросы недоступны.</small>
        </label>}
        {draft.mapType === "EXTERNAL" && <label className="field">Ссылка на официальный источник
          <input className="input" type="url" required disabled={busy} maxLength={2000} placeholder="https://..." value={draft.externalUrl} onChange={event => setDraft(value => ({ ...value, externalUrl: event.target.value }))}/>
          <small className="help">Откроется в новой вкладке на сайте источника.</small>
        </label>}
        <label className="field">{draft.mapType === "IMAGE" ? "Изображение карты" : "Обложка (необязательно)"}<input ref={fileInput} className="input" disabled={busy} type="file" accept="image/jpeg,image/png,image/webp" onChange={event => {
          const selected = event.target.files?.[0];
          const message = selected ? mapFileError(selected) : "";
          if (message) { setError(message); event.target.value = ""; setFile(undefined); return; }
          setError(""); setFile(selected);
          if (selected) setDraft(value => ({ ...value, removeImage: false }));
        }}/><small className="help">JPG, PNG или WEBP, до 5 МБ, до 8000 пикселей по стороне и до 32 Мп.</small></label>
        {previewUrl && <img className="tz-map-editor-preview" src={previewUrl} alt="Предпросмотр изображения"/>}
        {draft.mapType !== "IMAGE" && draft.imageUrl && !file && <label className="tz-map-check"><input type="checkbox" checked={draft.removeImage} disabled={busy} onChange={event => setDraft(value => ({ ...value, removeImage: event.target.checked }))}/> Удалить текущую обложку</label>}
        <label className="field">Порядок показа<input className="input" type="number" min={0} max={10000} step={1} required disabled={busy} value={Number.isNaN(draft.sortOrder) ? "" : draft.sortOrder} onChange={event => setDraft(value => ({ ...value, sortOrder: event.target.valueAsNumber }))}/><small className="help">Карты с меньшим числом показываются первыми.</small></label>
        <label className="tz-map-check"><input type="checkbox" checked={draft.published} disabled={busy} onChange={event => setDraft(value => ({ ...value, published: event.target.checked }))}/> Опубликовать карту</label>
        {error && <p className="im-error" role="alert">{error}</p>}
        <div className="tz-map-actions"><button className="btn btn-primary" disabled={busy}>{busy ? "Сохранение…" : "Сохранить карту"}</button>{draft.id && <button className="btn" type="button" disabled={busy} onClick={() => { reset(); setError(""); }}>Отмена</button>}</div>
      </form>
    </section>
    {viewing && (viewing.mapType === "HTML" ? <MapHtmlViewer key={viewing.id} map={viewing} onClose={() => setViewing(undefined)}/> :
      <MapImageViewer key={viewing.id} map={viewing} onClose={() => setViewing(undefined)}/>)}
  </div>;
}
