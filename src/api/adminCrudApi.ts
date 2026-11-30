import { apiFetch } from "./client";

export type AdminRecord = Record<string, unknown> & {
  id?: number;
  name?: string | null;
  title?: string | null;
  status?: string | null;
  isActive?: boolean | null;
  verificationStatus?: string | null;
  rejectionReason?: string | null;
  suspensionReason?: string | null;
};

async function readJson<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const text = await response.text().catch(() => "");
    throw new Error(text || `API error: ${response.status}`);
  }

  return (await response.json()) as T;
}

function adminPath(path: string) {
  const normalized = path.replace(/^\/+|\/+$/g, "");
  return `/api/admin/${normalized}`;
}

export const adminCrudApi = {
  async getAll(path: string): Promise<AdminRecord[]> {
    const response = await apiFetch(adminPath(path));
    return readJson<AdminRecord[]>(response);
  },

  async getById(path: string, id: number | string): Promise<AdminRecord> {
    const response = await apiFetch(`${adminPath(path)}/${id}`);
    return readJson<AdminRecord>(response);
  },

  async create(path: string, payload: AdminRecord): Promise<AdminRecord> {
    const response = await apiFetch(adminPath(path), {
      method: "POST",
      body: JSON.stringify(payload),
    });
    return readJson<AdminRecord>(response);
  },

  async update(
    path: string,
    id: number | string,
    payload: Partial<AdminRecord>,
  ): Promise<AdminRecord> {
    const response = await apiFetch(`${adminPath(path)}/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
    return readJson<AdminRecord>(response);
  },
};
