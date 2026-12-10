import { markAdminViewed } from "../../api/adminRequests";
import { formatDirections } from "../../types/instructorDirections";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { instructorApi, type InstructorProfileChange } from "../../api/instructorMarketplaceApi";
export function InstructorProfileChangesPage() { const [a, setA] = useState<InstructorProfileChange[]>([]), [error, setError] = useState(""); async function load() { try {
    const items = await instructorApi.adminProfileChanges();
    setA(items); void markAdminViewed("changes", items.map(item => item.id));
}
catch (e: any) {
    setError(e?.message || "Ошибка загрузки");
} } useEffect(() => { void load(); }, []); async function reject(id: number) { const reason = window.prompt("Причина отклонения изменений"); if (!reason)
    return; await instructorApi.adminRejectProfileChange(id, reason); await load(); } return <div className="admin-page"><section className="hero"><h1>Изменения инструкторов</h1><p>Подтверждение изменений публичных профилей действующих инструкторов.</p></section><section className="card admin-card"><div className="admin-toolbar"><div><h2>На проверке: {a.length}</h2></div><Link className="btn" to="/admin">Все разделы</Link></div>{error && <div className="error">{error}</div>}<div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Инструктор</th><th>Новые данные</th><th>Отправлено</th><th>Решение</th></tr></thead><tbody>{a.map(x => <tr key={x.id}><td>{x.instructorName || `#${x.instructorId}`}</td><td><div><b>Имя:</b> {x.requestedProfile?.publicName || "—"}</div><div><b>Направления:</b> {formatDirections(x.requestedProfile)}</div><div><b>Стаж:</b> {x.requestedProfile?.experienceYears ?? "—"}</div><div><b>Зона:</b> {x.requestedProfile?.workArea || "—"}</div>{x.pendingImages?.length ? <div><b>Новые фото:</b><div className="instructor-admin-gallery">{x.pendingImages.map(i => <img key={i.id} src={i.imageUrl}/>)}</div></div> : null}<details><summary>Все новые данные</summary><pre style={{ whiteSpace: "pre-wrap" }}>{JSON.stringify(x.requestedProfile, null, 2)}</pre></details></td><td>{new Date(x.createdAt).toLocaleString("ru-RU")}</td><td><button className="btn btn-primary" onClick={async () => { await instructorApi.adminApproveProfileChange(x.id); await load(); }}>Подтвердить</button> <button className="btn" onClick={() => void reject(x.id)}>Отклонить</button></td></tr>)}{!a.length && <tr><td colSpan={4}>Изменений на проверке нет.</td></tr>}</tbody></table></div></section></div>; }
