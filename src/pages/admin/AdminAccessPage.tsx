import { useState } from "react";
import type { FormEvent } from "react";
import { Link } from "react-router-dom";
import { adminAccessApi, type AdminAccessUser } from "../../api/adminAccessApi";

export function AdminAccessPage() {
    const [email, setEmail] = useState("");
    const [user, setUser] = useState<AdminAccessUser | null>(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");

    async function find(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!email.trim() || busy) return;
        setBusy(true);
        setError("");
        setNotice("");
        setUser(null);
        try {
            setUser(await adminAccessApi.find(email.trim()));
        } catch (e) {
            setError(e instanceof Error ? e.message : "Не удалось найти пользователя.");
        } finally {
            setBusy(false);
        }
    }

    async function changeAdmin(grant: boolean) {
        if (!user || busy || user.roles.includes("ROLE_SUPER_ADMIN")) return;
        const action = grant ? "Назначить администратором" : "Отозвать права администратора";
        if (!window.confirm(`${action}: ${user.email}?`)) return;
        setBusy(true);
        setError("");
        setNotice("");
        try {
            setUser(await adminAccessApi.changeAdmin(user.id, grant));
            setNotice(grant ? "Роль назначена. Пользователю необходимо войти заново." : "Права администратора отозваны.");
        } catch (e) {
            setError(e instanceof Error ? e.message : "Не удалось изменить права.");
        } finally {
            setBusy(false);
        }
    }

    const isSuperAdmin = user?.roles.includes("ROLE_SUPER_ADMIN") ?? false;
    const isAdmin = user?.roles.includes("ROLE_ADMIN") ?? false;
    const canGrant = user?.status === "ACTIVE" && user.emailVerified;

    return (
        <div className="admin-page">
            <Link className="btn" to="/admin">← Админка</Link>
            <h1>Пользователи и права доступа</h1>
            <section className="card admin-card">
                <form onSubmit={find}>
                    <label>Email пользователя
                        <input className="input" value={email} required type="email" maxLength={254} disabled={busy}
                            onChange={event => { setEmail(event.target.value); setUser(null); setNotice(""); setError(""); }} />
                    </label>
                    <button className="btn btn-primary" type="submit" disabled={busy || !email.trim()}>Найти</button>
                </form>
                {error && <p className="im-error" role="alert">{error}</p>}
                {notice && <p role="status">{notice}</p>}
                {user && (
                    <article className="card admin-card">
                        <h2>{user.email} (#{user.id})</h2>
                        <p>Статус: {user.status}</p>
                        <p>Email: {user.emailVerified ? "подтверждён" : "не подтверждён"}</p>
                        <p>Роли: {user.roles.join(", ") || "Нет ролей"}</p>
                        {isSuperAdmin ? <p>Права суперадминистратора нельзя менять через этот раздел.</p> : (
                            <>
                                {!isAdmin && !canGrant && <p>Назначение возможно только для активного аккаунта с подтверждённым email.</p>}
                                <button className="btn btn-primary" disabled={busy || (!isAdmin && !canGrant)}
                                    onClick={() => void changeAdmin(!isAdmin)}>
                                    {isAdmin ? "Отозвать права администратора" : "Назначить администратором"}
                                </button>
                            </>
                        )}
                    </article>
                )}
            </section>
        </div>
    );
}
