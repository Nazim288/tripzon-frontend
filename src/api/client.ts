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

  const response = await fetch(input, { ...init, headers });

  if (response.status === 401) {
    clearAuthToken();
  }

  return response;
}
