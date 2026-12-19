import { apiFetch, fetchWithTimeout } from "./client";

export type InformationMapType = "IMAGE" | "HTML" | "EXTERNAL";
export type InformationMap = {
  id: number;
  resortCode: string;
  title: string;
  imageUrl: string | null;
  mapType: InformationMapType;
  externalUrl: string | null;
  contentUrl: string | null;
  sortOrder: number;
  published: boolean;
};
export const MAP_MAX_BYTES = 5 * 1024 * 1024;
export const mapTypeLabels: Record<InformationMapType, string> = {
  IMAGE: "Изображение",
  HTML: "Интерактивная карта",
  EXTERNAL: "Внешняя карта",
};

type SaveMap = {
  id?: number;
  resortCode: string;
  title: string;
  mapType: InformationMapType;
  externalUrl?: string;
  sortOrder: number;
  published: boolean;
  removeImage?: boolean;
  image?: File;
  bundle?: File;
};

async function responseData<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.message || "Не удалось выполнить операцию с картой");
  }
  return response.status === 204 ? undefined as T : response.json();
}

export const informationMaps = {
  async list(resortCode: string, signal?: AbortSignal): Promise<InformationMap[]> {
    return responseData(await fetchWithTimeout(`/api/resort-maps?resortCode=${encodeURIComponent(resortCode)}`, { signal }));
  },
  async adminList(): Promise<InformationMap[]> {
    return responseData(await apiFetch("/api/admin/resort-maps"));
  },
  async save(data: SaveMap): Promise<InformationMap> {
    const body = new FormData();
    body.set("resortCode", data.resortCode);
    body.set("title", data.title.trim());
    body.set("mapType", data.mapType);
    body.set("sortOrder", String(data.sortOrder));
    body.set("published", String(data.published));
    body.set("removeImage", String(!!data.removeImage));
    if (data.mapType === "EXTERNAL") body.set("externalUrl", data.externalUrl?.trim() || "");
    if (data.image) body.set("image", data.image);
    if (data.mapType === "HTML" && data.bundle) body.set("bundle", data.bundle);
    return responseData(await apiFetch(data.id ? `/api/admin/resort-maps/${data.id}` : "/api/admin/resort-maps", { method: data.id ? "PUT" : "POST", body }));
  },
  async remove(id: number): Promise<void> {
    return responseData(await apiFetch(`/api/admin/resort-maps/${id}`, { method: "DELETE" }));
  },
};

export function mapFileError(file: File) {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) return "Выберите файл JPG, PNG или WEBP.";
  if (!file.size || file.size > MAP_MAX_BYTES) return "Размер изображения должен быть от 1 байта до 5 МБ.";
  return "";
}

export function bundleFileError(file: File) {
  const zip = /\.zip$/i.test(file.name);
  if (!zip && !/\.html?$/i.test(file.name)) return "Выберите файл HTML или ZIP.";
  const limit = zip ? 10 : 5;
  if (!file.size || file.size > limit * 1024 * 1024) return `Размер файла не должен превышать ${limit} МБ.`;
  return "";
}
