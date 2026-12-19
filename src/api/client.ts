function normalizeAuthHeader(token: string) {
  return token.startsWith("Bearer ") ? token : `Bearer ${token}`;
}

function clearAuthToken() {
  localStorage.removeItem("accessToken");

  window.dispatchEvent(
    new StorageEvent("storage", {
      key: "accessToken",
      newValue: null,
    }),
  );
}

const READ_TIMEOUT_MS = 15_000;
const WRITE_TIMEOUT_MS = 60_000;

export async function fetchWithTimeout(input: RequestInfo | URL, init: RequestInit = {}) {
  const request = input instanceof Request ? input : undefined;
  const method = (init.method || request?.method || "GET").toUpperCase();
  const reading = method === "GET" || method === "HEAD";
  const signal = init.signal ?? request?.signal;
  const controller = new AbortController();
  const cancel = () => controller.abort(signal?.reason);
  if (signal?.aborted) cancel();
  else signal?.addEventListener("abort", cancel, { once: true });

  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, reading ? READ_TIMEOUT_MS : WRITE_TIMEOUT_MS);

  try {
    const response = await fetch(input, { ...init, signal: controller.signal });
    // API-ответы не являются потоковыми. Дожидаемся тела в пределах того же тайм-аута,
    // сохраняя исходный Response для обычных вызовов json() и text().
    if (response.body) await response.clone().arrayBuffer();
    return response;
  } catch (error) {
    if (timedOut) {
      throw new Error(reading
        ? "Сервер не ответил вовремя. Проверьте подключение и повторите попытку."
        : "Ответ сервера не получен вовремя. Проверьте результат операции перед повторной отправкой.");
    }
    throw error;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", cancel);
  }
}

export async function apiFetch(
  input: RequestInfo | URL,
  init: RequestInit = {},
) {
  const token = localStorage.getItem("accessToken");
  const headers = new Headers(init.headers || {});

  if (!headers.has("Content-Type") && !(init.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }

  if (token) {
    headers.set("Authorization", normalizeAuthHeader(token));
  }

  const response = await fetchWithTimeout(input, { ...init, headers });

  if (response.status === 401 && token && localStorage.getItem("accessToken") === token) {
    clearAuthToken();
  }

  return response;
}
