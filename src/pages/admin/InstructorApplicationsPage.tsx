import { Pagination, useListPagination } from "../../components/ListControls";
import { formatDirections } from "../../types/instructorDirections";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { instructorApi, type InstructorApplicationAdmin } from "../../api/instructorMarketplaceApi";
const labels: Record<string, string> = { PENDING_VERIFICATION: "Ожидает проверки", REJECTED: "Отклонена" };
export function InstructorApplicationsPage() { const [items, setItems] = useState<InstructorApplicationAdmin[]>([]), [error, setError] = useState(""); const pagination = useListPagination(items); async function load() { try {
    setItems((await instructorApi.adminApplications()).filter(item => item.verificationStatus === "PENDING_VERIFICATION"));
    setError("");
}
catch (e) {
    setError(e instanceof Error ? e.message : "Не удалось загрузить заявки");
} } useEffect(() => { void load(); }, []); return <div className="admin-page"><section className="hero"><h1>Заявки инструкторов</h1><p>Проверка анкет и документов кандидатов до присвоения роли инструктора.</p></section><section className="card admin-card"><div className="admin-toolbar"><div><h2 style={{ margin: 0 }}>Заявки</h2><div className="help">Всего: {items.length}</div></div><Link className="btn" to="/admin">Все разделы</Link></div>{error && <div className="error admin-state">{error}</div>}<div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>ID</th><th>Кандидат</th><th>Направление</th><th>Статус</th><th>Дата</th><th>Действия</th></tr></thead><tbody>{pagination.items.map(x => <tr key={x.instructorId}><td>{x.instructorId}</td><td>{[x.accountFirstName, x.accountLastName].filter(Boolean).join(" ") || x.publicName || "—"}</td><td>{formatDirections(x)}</td><td>{labels[x.verificationStatus] || x.verificationStatus}</td><td>{x.submittedAt ? new Date(x.submittedAt).toLocaleString("ru-RU") : "—"}</td><td><Link className="btn btn-primary" to={`/admin/instructor-applications/${x.instructorId}`}>Открыть заявку</Link></td></tr>)}{items.length === 0 && <tr><td colSpan={6} className="admin-empty">Заявок на проверку нет.</td></tr>}</tbody></table></div><Pagination current={pagination.current} total={pagination.total} setPage={pagination.setPage}/></section></div>; }
