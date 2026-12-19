import { useCallback, useEffect, useRef, useState } from "react";
import { getHistory, type HistoryPage } from "../api/historyApi";

const empty: HistoryPage = { items: [], page: 0, totalPages: 0, totalElements: 0, counts: {} };
export function useHistoryPage(instructor: boolean, enabled: boolean, filter: string, requestedPage: number, target?: number, serviceType = "ALL", poll = true) {
    const [data, setData] = useState(empty);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const version = useRef(0);
    const refresh = useCallback(async () => {
        if (!enabled) return;
        const request = ++version.current;
        try {
            const result = await getHistory(instructor, filter, requestedPage, target, serviceType);
            if (version.current === request) { setData(result); setError(""); }
        } catch (e) { if (version.current === request) setError(e instanceof Error ? e.message : "Не удалось загрузить заказы"); }
        finally { if (version.current === request) setLoading(false); }
    }, [instructor, enabled, filter, requestedPage, target, serviceType]);
    useEffect(() => {
        if (!enabled) return;
        setLoading(true);
        void refresh();
        const timer = poll ? window.setInterval(refresh, instructor ? 15000 : 30000) : undefined;
        return () => { version.current++; if (timer !== undefined) window.clearInterval(timer); };
    }, [enabled, refresh, poll]);
    return { data, loading, error, refresh };
}
