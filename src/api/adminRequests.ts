import { useEffect, useState } from "react";
import { workflowRequest } from "./workflowApi";

export type AdminCategory = "applications" | "changes" | "reviews" | "disputes" | "support";
export type AdminCounts = Partial<Record<AdminCategory, { pending: number; unread: number }>>;
const updated = "tripzon:admin-requests-updated";
export function refreshAdminRequests() {
    window.dispatchEvent(new Event(updated));
}
export async function markAdminViewed(category: AdminCategory, ids: number[], lastMessageId?: number) {
    if (!ids.length) return;
    try {
        for (let offset = 0; offset < ids.length; offset += 200) {
            await workflowRequest(`/api/admin/requests/${category}/viewed`, "POST", { ids: ids.slice(offset, offset + 200), lastMessageId });
        }
        window.dispatchEvent(new Event(updated));
    } catch { /* The list remains usable if acknowledgement fails. */ }
}
export function useAdminRequests(enabled: boolean) {
    const [counts, setCounts] = useState<AdminCounts>({});
    useEffect(() => {
        let active = true;
        if (!enabled) { setCounts({}); return; }
        const load = () => workflowRequest<AdminCounts>("/api/admin/requests").then(value => { if (active) setCounts(value); }).catch(() => undefined);
        void load(); const timer = window.setInterval(load, 15000);
        const refresh = () => { void load(); };
        window.addEventListener(updated, refresh);
        return () => { active = false; window.clearInterval(timer); window.removeEventListener(updated, refresh); };
    }, [enabled]);
    return counts;
}
