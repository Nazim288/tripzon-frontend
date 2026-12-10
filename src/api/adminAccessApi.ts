import { apiFetch } from "./client";

export type AdminAccessUser = {
    id: number;
    email: string;
    status: string;
    emailVerified: boolean;
    roles: string[];
};

async function readUser(response: Response): Promise<AdminAccessUser> {
    if (!response.ok) {
        if (response.status === 403) throw new Error("Недостаточно прав доступа.");
        if (response.status === 404) throw new Error("Пользователь не найден.");
        const body = await response.json().catch(() => null);
        throw new Error(body?.message || `Ошибка запроса: ${response.status}`);
    }
    return await response.json() as AdminAccessUser;
}

export const adminAccessApi = {
    async find(email: string): Promise<AdminAccessUser> {
        return readUser(await apiFetch(`/api/admin/access/users?${new URLSearchParams({ email })}`));
    },
    async changeAdmin(id: number, grant: boolean): Promise<AdminAccessUser> {
        return readUser(await apiFetch(`/api/admin/access/users/${id}/admin`, { method: grant ? "PUT" : "DELETE" }));
    },
};
