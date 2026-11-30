import { apiFetch } from "./client";

export type ImageEntityType =
  | "ACCOMMODATION"
  | "ACCOMMODATION_UNIT"
  | "INSTRUCTOR"
  | "RENTAL_POINT"
  | "FOOD_PLACE"
  | "ACTIVITY"
  | "SKI_SLOPE"
  | "PLACE"
  | "TRANSPORT_SERVICE"
  | "EVENT"
  | "INFO_ARTICLE";

export type EntityImageDto = {
  id?: number;
  entityType: ImageEntityType;
  entityId: number;
  imageUrl: string;
  altText?: string | null;
  sortOrder?: number | null;
  mainImage?: boolean | null;
  isActive?: boolean | null;
};

async function readJson<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const text = await response.text().catch(() => "");
    throw new Error(text || `API error: ${response.status}`);
  }

  return (await response.json()) as T;
}

export const adminImageApi = {
  async getImages(
    entityType: ImageEntityType,
    entityId: number | string,
  ): Promise<EntityImageDto[]> {
    const response = await apiFetch(
      `/api/admin/images/${entityType}/${entityId}`,
    );
    return readJson<EntityImageDto[]>(response);
  },

  async uploadImage(params: {
    entityType: ImageEntityType;
    entityId: number | string;
    file: File;
    altText?: string;
    mainImage?: boolean;
  }): Promise<EntityImageDto> {
    const formData = new FormData();

    formData.append("file", params.file);

    if (params.altText) {
      formData.append("altText", params.altText);
    }

    formData.append("mainImage", String(Boolean(params.mainImage)));

    const response = await apiFetch(
      `/api/admin/images/${params.entityType}/${params.entityId}`,
      {
        method: "POST",
        body: formData,
      },
    );

    return readJson<EntityImageDto>(response);
  },

  async updateImage(
    id: number | string,
    payload: Partial<EntityImageDto>,
  ): Promise<EntityImageDto> {
    const response = await apiFetch(`/api/admin/images/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });

    return readJson<EntityImageDto>(response);
  },

  async deleteImage(id: number | string): Promise<void> {
    const response = await apiFetch(`/api/admin/images/${id}`, {
      method: "DELETE",
    });

    if (!response.ok) {
      const text = await response.text().catch(() => "");
      throw new Error(text || `API error: ${response.status}`);
    }
  },

  async changeMainImage(id: number | string): Promise<EntityImageDto> {
    const response = await apiFetch(`/api/admin/images/change-main/${id}`, {
      method: "PUT",
    });

    return readJson<EntityImageDto>(response);
  },
};
