import { useEffect, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { FiHeart } from "react-icons/fi";
import { accountApi } from "../api/accountApi";
import { useAuth } from "../auth/AuthProvider";

export function InstructorFavoriteButton({ id }: { id: number }) {
    const { isAuthenticated } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    const [favorite, setFavorite] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    useEffect(() => {
        let active = true;
        setFavorite(false); setError("");
        if (isAuthenticated) accountApi.checkFavorite("INSTRUCTOR", id).then(value => { if (active) setFavorite(value); }).catch(() => undefined);
        return () => { active = false; };
    }, [id, isAuthenticated]);
    async function toggle() {
        if (!isAuthenticated) { navigate(`/login?redirect=${encodeURIComponent(location.pathname + location.search)}`); return; }
        if (busy) return;
        setBusy(true); setError("");
        try {
            if (favorite) await accountApi.removeFavorite("INSTRUCTOR", id);
            else await accountApi.addFavorite("INSTRUCTOR", id);
            setFavorite(!favorite);
        } catch { setError("Не удалось обновить избранное"); }
        finally { setBusy(false); }
    }
    return <span className="im-favorite-wrap"><button type="button" className={`btn im-favorite ${favorite ? "active" : ""}`} disabled={busy} aria-pressed={favorite} aria-label={favorite ? "Удалить инструктора из избранного" : "Добавить инструктора в избранное"} onClick={() => void toggle()}><FiHeart aria-hidden="true"/>{favorite ? "В избранном" : "В избранное"}</button>{error && <small className="im-error" role="alert">{error}</small>}</span>;
}
