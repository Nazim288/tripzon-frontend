import { useResort } from "../../api/resort";
import { Pagination, useListPagination } from "../../components/ListControls";
import { refreshAdminRequests } from "../../api/adminRequests";
import { directionLabels, getDirections } from "../../types/instructorDirections";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { instructorApi, type InstructorProfileChange, type InstructorImage } from "../../api/instructorMarketplaceApi";
import "./InstructorProfileChangesPage.css";

type Difference = { title: string; before: string; after: string };
const text = (value: unknown) => value === null || value === undefined || String(value).trim() === "" ? "Не указано" : String(value).trim();
const yesNo = (value: unknown) => value ? "Да" : "Нет";
const ordered = (value: string[]) => [...new Set(value)].sort().join(", ");
const directions = (value: any) => ordered(getDirections(value).map(direction => directionLabels[direction] || direction));
const languages = (value: unknown) => ordered(String(value || "").split(",").map(item => item.trim()).filter(Boolean));
const mainPhoto = (images: InstructorImage[] = []) => images.find(image => image.mainImage)?.imageUrl || images[0]?.imageUrl || "";

function differences(change: InstructorProfileChange, resortName: (code: string) => string) {
    const current = change.currentProfile;
    const requested = change.requestedProfile || {};
    const fields: Array<{ key: string; title: string; format?: (value: any) => string }> = [
        { key: "directions", title: "Направления обучения" },
        { key: "experienceYears", title: "Стаж" },
        { key: "resortCode", title: "Населённый пункт", format: value => value ? resortName(value) : "Не указано" },
        { key: "languages", title: "Языки", format: value => text(languages(value)) },
        { key: "description", title: "О себе" },
        { key: "certifications", title: "Сертификаты и достижения" },
        { key: "videoUrl", title: "Ссылка на видео" },
        { key: "hasOwnEquipment", title: "Собственное снаряжение", format: yesNo },
        { key: "worksWithBeginners", title: "Начинающие", format: yesNo },
        { key: "worksWithAmateurs", title: "Любители", format: yesNo },
        { key: "worksWithAdvanced", title: "Продвинутые", format: yesNo },
        { key: "worksWithChildren", title: "Работает с детьми", format: yesNo },
    ];
    return fields.flatMap(({ key, title, format = text }): Difference[] => {
        if (key !== "directions" && (requested[key] === undefined || requested[key] === null && ["resortCode", "worksWithAmateurs"].includes(key))) return [];
        const before = current ? key === "directions" ? text(directions(current)) : format(current[key]) : "Нет данных для сравнения";
        const after = key === "directions" ? text(directions(requested)) : format(requested[key]);
        return before !== after ? [{ title, before, after }] : [];
    });
}

function Photo({ url, title }: { url?: string; title: string }) {
    return <figure className="admin-change-photo">{url ? <a href={url} target="_blank" rel="noreferrer"><img loading="lazy" src={url} alt={title}/></a> : <div>Нет фото</div>}<figcaption>{title}</figcaption></figure>;
}

export function InstructorProfileChangesPage() {
    const { resorts } = useResort();
    const [items, setItems] = useState<InstructorProfileChange[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [busy, setBusy] = useState<number | null>(null);
    const [rejectId, setRejectId] = useState<number | null>(null);
    const [reason, setReason] = useState("");
    const pagination = useListPagination(items);
    const resortName = (code: string) => resorts.find(resort => resort.code === code)?.name || code;

    async function load() {
        try {
            setError("");
            setItems(await instructorApi.adminProfileChanges());
            refreshAdminRequests();
        } catch (e) {
            setError(e instanceof Error ? e.message : "Не удалось загрузить изменения");
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => { void load(); }, []);

    async function decide(id: number, approve: boolean) {
        if (busy !== null || !approve && !reason.trim()) return;
        setBusy(id);
        setError("");
        try {
            if (approve) await instructorApi.adminApproveProfileChange(id);
            else await instructorApi.adminRejectProfileChange(id, reason.trim());
            setItems(current => current.filter(item => item.id !== id));
            setRejectId(null);
            setReason("");
            refreshAdminRequests();
            await load();
        } catch (e) {
            setError(e instanceof Error ? e.message : "Не удалось сохранить решение");
        } finally {
            setBusy(null);
        }
    }

    return <div className="admin-page admin-instructor-changes">
        <section className="hero"><h1>Изменения инструкторов</h1><p>Проверяйте только изменённые данные. Заявка остаётся в очереди до принятия решения.</p></section>
        <section className="card admin-card">
            <div className="admin-toolbar"><h2>На рассмотрении: {items.length}</h2><Link className="btn" to="/admin">Все разделы</Link></div>
            {error && <div className="error" role="alert">{error} <button type="button" className="btn" onClick={() => void load()}>Обновить</button></div>}
            {loading ? <p role="status">Загрузка изменений…</p> : !items.length ? <p className="help">Изменений на проверке нет.</p> : <div className="admin-change-list">
                {pagination.items.map(change => {
                    const changed = differences(change, resortName);
                    const currentMain = mainPhoto(change.currentImages) || change.currentProfile?.profileImageUrl;
                    const nextMain = change.requestedProfile?.profileImageUrl || currentMain;
                    const mainChanged = currentMain !== nextMain;
                    const photos = change.pendingImages || [];
                    return <article className="admin-change-card" key={change.id}>
                        <header className="admin-change-header"><div><h3>{change.instructorName || `Инструктор #${change.instructorId}`}</h3><span>Заявка №{change.id} · {new Date(change.createdAt).toLocaleString("ru-RU")}</span></div><span className="admin-change-status">Требует решения</span></header>
                        {changed.length > 0 && <div className="admin-change-diff">{changed.map(field => <div className="admin-change-field" key={field.title}><h4>{field.title}</h4><div className="admin-change-values"><div><small>Сейчас</small><p>{field.before}</p></div><div className="admin-change-new"><small>Предлагается</small><p>{field.after}</p></div></div></div>)}</div>}
                        {mainChanged && <section><h4>Главное фото</h4><div className="admin-change-photos"><Photo url={currentMain} title="Сейчас"/><Photo url={nextMain} title="Предлагается"/></div></section>}
                        {photos.length > 0 && <section><h4>Добавленные фотографии ({photos.length})</h4><div className="admin-change-photos">{photos.map(photo => <Photo key={photo.id} url={photo.imageUrl} title={photo.imageUrl === nextMain ? "Новое главное фото" : "Новое фото"}/>)}</div></section>}
                        {!changed.length && !mainChanged && !photos.length && <p className="help">Отличий в публичных данных не обнаружено.</p>}
                        {rejectId === change.id ? <div className="admin-change-reject"><label>Причина отклонения<textarea className="input" value={reason} onChange={event => setReason(event.target.value)} rows={3} required/></label><div className="admin-change-actions"><button className="btn" disabled={busy !== null} onClick={() => { setRejectId(null); setReason(""); }}>Отмена</button><button className="btn btn-primary" disabled={busy !== null || !reason.trim()} onClick={() => void decide(change.id, false)}>Отклонить изменения</button></div></div> : <div className="admin-change-actions"><button type="button" className="btn" disabled={busy !== null} onClick={() => { setRejectId(change.id); setReason(""); }}>Отклонить</button><button type="button" className="btn btn-primary" disabled={busy !== null || !change.currentProfile} onClick={() => void decide(change.id, true)}>{busy === change.id ? "Сохраняем…" : "Подтвердить"}</button></div>}
                    </article>;
                })}
            </div>}
            <Pagination current={pagination.current} total={pagination.total} setPage={pagination.setPage}/>
        </section>
    </div>;
}
