import { apiFetch } from "./client";
import type { AccountProfile } from "./accountApi";

export type LoginRequest = {
  email: string;
  password: string;
};

export type RegisterRequest = {
  email: string;
  password: string;
  confirmPassword: string;
  gender: string;
  birthDate: string;
  firstName: string;
  lastName: string;
  middleName: string;
  location: string;
  phoneNumber: string | null;
  phoneCountry: string | null;
};

export type LoginResponse = {
  token?: string;
  accessToken?: string;
  jwt?: string;
};


async function readJsonOrText(response: Response) {
  const contentType = response.headers.get("content-type") ?? "";
  if (contentType.includes("application/json") || contentType.includes("+json")) return response.json();
  return response.text();
}

export const authApi = {
  async login(payload: LoginRequest): Promise<LoginResponse> {
    const response = await apiFetch("/api/v1/login", {
      method: "POST",
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      if (response.status === 403) {
        const body = await readJsonOrText(response);
        if (body && typeof body === "object" && body.code === "EMAIL_NOT_VERIFIED") throw new Error("Подтвердите email перед входом в аккаунт");
        throw new Error("Доступ запрещён. Проверьте подключение или обратитесь в поддержку.");
      }
      throw new Error("Неверный email или пароль");
    }

    return readJsonOrText(response) as Promise<LoginResponse>;
  },

  async register(payload: RegisterRequest) {
    const response = await apiFetch("/api/v1/register", {
      method: "POST",
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      throw await readJsonOrText(response);
    }

    return response;
  },

  async profile(): Promise<AccountProfile> {
    const response = await apiFetch("/api/v1/account/profile");

    if (!response.ok) {
      throw new Error("Unauthorized");
    }

    return response.json();
  },

  async confirmEmail(payload: { email: string; code: string }) {
    const response = await apiFetch("/api/v1/email/confirm", {
      method: "POST",
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      throw new Error((await response.text()) || "Неверный код или email");
    }

    return response;
  },

  async resendConfirmationCode(payload: { email: string }) {
    const response = await apiFetch("/api/v1/email/confirm/send", {
      method: "POST",
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const error = new Error((await response.text()) || "Не удалось отправить код");
      if (response.status === 429) throw Object.assign(error, { retryAfter: Number(response.headers.get("Retry-After")) || 60 });
      throw error;
    }

    return response;
  },
};
