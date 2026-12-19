import { apiFetch } from "./client";

export type GenderType = "MALE" | "FEMALE" | string;

export type AccountProfile = {
  id: number;
  firstName?: string | null;
  lastName?: string | null;
  middleName?: string | null;
  gender?: GenderType | null;
  birthDate?: string | null;
  age: number;
  location?: string | null;
  email: string;
  emailVerified: boolean;
  phoneNumber?: string | null;
  phoneVerified: boolean;
  avatarUrl?: string | null;
  status?: string | null;
  locale?: string | null;
  roles: string[];
  createdAt?: string | null;
  updatedAt?: string | null;
};

export type AccountProfileUpdateRequest = {
  firstName?: string | null;
  lastName?: string | null;
  middleName?: string | null;
  gender?: GenderType | null;
  birthDate?: string | null;
  location?: string | null;
  locale?: string | null;
};

export type FavoriteTargetType =
  | "ACCOMMODATION"
  | "INSTRUCTOR"
  | "RENTAL_POINT"
  | "FOOD_PLACE"
  | "ACTIVITY"
  | "SKI_SLOPE"
  | "PLACE"
  | "TRANSPORT_SERVICE"
  | "EVENT"
  | "INFO_ARTICLE";

export type FavoriteResponse = {
  id: number;
  targetType: FavoriteTargetType;
  targetId: number;
  name: string;
  slug?: string | null;
  imageUrl?: string | null;
  createdAt: string;
};

export type OrderStatus = "PENDING" | "PROCESSING" | "COMPLETED" | "CANCELLED";
export type OrderPaymentStatus = "PENDING" | "PAID" | "FAILED" | "REFUNDED" | "PARTIALLY_REFUNDED";

export type OrderResponse = {
  id: number;
  orderNumber: string;
  targetType: "ACCOMMODATION" | "INSTRUCTOR" | "ACTIVITY" | "OTHER" | string;
  targetId?: number | null;
  title: string;
  quantity: number;
  unitPrice: number;
  totalAmount: number;
  currency: string;
  status: OrderStatus;
  paymentStatus: OrderPaymentStatus;
  comment?: string | null;
  createdAt: string;
  updatedAt: string;
};

async function parseError(response: Response, fallback: string): Promise<never> {
  const contentType = response.headers.get("content-type") ?? "";
  let message = fallback;

  try {
    if (contentType.includes("application/json")) {
      const body = (await response.json()) as Record<string, unknown>;
      message = String(body.message ?? body.error ?? body.detail ?? fallback);
    } else {
      const text = await response.text();
      if (text) message = text;
    }
  } catch {
    // fallback message is enough
  }

  throw new Error(message);
}

async function readJson<T>(response: Response, fallback: string): Promise<T> {
  if (!response.ok) return parseError(response, fallback);
  return (await response.json()) as T;
}

async function expectOk(response: Response, fallback: string): Promise<void> {
  if (!response.ok) await parseError(response, fallback);
}

export const accountApi = {
  async getProfile(signal?: AbortSignal): Promise<AccountProfile> {
    return readJson<AccountProfile>(
      await apiFetch("/api/v1/account/profile", { signal }),
      "Не удалось загрузить профиль",
    );
  },

  async updateProfile(payload: AccountProfileUpdateRequest): Promise<AccountProfile> {
    return readJson<AccountProfile>(
      await apiFetch("/api/v1/account/profile", {
        method: "PATCH",
        body: JSON.stringify(payload),
      }),
      "Не удалось обновить профиль",
    );
  },

  async uploadAvatar(file: File): Promise<AccountProfile> {
    const formData = new FormData();
    formData.append("file", file);

    return readJson<AccountProfile>(
      await apiFetch("/api/v1/account/avatar", {
        method: "POST",
        body: formData,
      }),
      "Не удалось загрузить фотографию",
    );
  },

  async deleteAvatar(): Promise<AccountProfile> {
    return readJson<AccountProfile>(
      await apiFetch("/api/v1/account/avatar", { method: "DELETE" }),
      "Не удалось удалить фотографию",
    );
  },

  async requestEmailChange(newEmail: string, currentPassword: string): Promise<void> {
    await expectOk(
      await apiFetch("/api/v1/account/email/change/request", {
        method: "POST",
        body: JSON.stringify({ newEmail, currentPassword }),
      }),
      "Не удалось отправить код подтверждения",
    );
  },

  async confirmEmailChange(newEmail: string, code: string): Promise<AccountProfile> {
    return readJson<AccountProfile>(
      await apiFetch("/api/v1/account/email/change/confirm", {
        method: "POST",
        body: JSON.stringify({ newEmail, code }),
      }),
      "Не удалось подтвердить новый email",
    );
  },

  async phoneVerificationAvailable(signal?: AbortSignal): Promise<boolean> {
    const result = await readJson<{ available: boolean }>(
      await apiFetch("/api/v1/account/phone/verification/availability", { signal }),
      "Не удалось проверить доступность SMS",
    );
    return result.available;
  },

  async requestPhoneChange(phoneNumber: string, currentPassword: string): Promise<void> {
    await expectOk(
      await apiFetch("/api/v1/account/phone/change/request", {
        method: "POST",
        body: JSON.stringify({ phoneNumber, currentPassword }),
      }),
      "Не удалось отправить код подтверждения",
    );
  },

  async confirmPhoneChange(phoneNumber: string, code: string): Promise<AccountProfile> {
    return readJson<AccountProfile>(
      await apiFetch("/api/v1/account/phone/change/confirm", {
        method: "POST",
        body: JSON.stringify({ phoneNumber, code }),
      }),
      "Не удалось подтвердить номер телефона",
    );
  },

  async changePassword(currentPassword: string, newPassword: string, confirmPassword: string): Promise<void> {
    await expectOk(
      await apiFetch("/api/v1/account/password/change", {
        method: "POST",
        body: JSON.stringify({ currentPassword, newPassword, confirmPassword }),
      }),
      "Не удалось изменить пароль",
    );
  },

  async getFavorites(type?: FavoriteTargetType, signal?: AbortSignal): Promise<FavoriteResponse[]> {
    const query = type ? `?type=${encodeURIComponent(type)}` : "";
    return readJson<FavoriteResponse[]>(
      await apiFetch(`/api/v1/account/favorites${query}`, { signal }),
      "Не удалось загрузить избранное",
    );
  },

  async addFavorite(type: FavoriteTargetType, targetId: number): Promise<FavoriteResponse> {
    return readJson<FavoriteResponse>(
      await apiFetch("/api/v1/account/favorites", {
        method: "POST",
        body: JSON.stringify({ targetType: type, targetId }),
      }),
      "Не удалось добавить в избранное",
    );
  },

  async checkFavorite(type: FavoriteTargetType, targetId: number): Promise<boolean> {
    const query = new URLSearchParams({ type, targetId: String(targetId) });
    const response = await readJson<{ favorite: boolean }>(
      await apiFetch(`/api/v1/account/favorites/check?${query.toString()}`),
      "Не удалось проверить избранное",
    );
    return response.favorite;
  },

  async removeFavorite(type: FavoriteTargetType, targetId: number): Promise<void> {
    const query = new URLSearchParams({ type, targetId: String(targetId) });
    await expectOk(
      await apiFetch(`/api/v1/account/favorites?${query.toString()}`, { method: "DELETE" }),
      "Не удалось удалить из избранного",
    );
  },

  async getOrders(status?: OrderStatus): Promise<OrderResponse[]> {
    const query = status ? `?status=${encodeURIComponent(status)}` : "";
    return readJson<OrderResponse[]>(
      await apiFetch(`/api/v1/account/orders${query}`),
      "Не удалось загрузить заказы",
    );
  },
};
