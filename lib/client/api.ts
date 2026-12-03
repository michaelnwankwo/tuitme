export class ClientApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ClientApiError";
    this.status = status;
  }
}

export async function api<T>(url: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (!headers.has("Content-Type") && init.body) {
    headers.set("Content-Type", "application/json");
  }

  let response: Response;
  try {
    response = await fetch(url, {
      ...init,
      headers,
      cache: "no-store"
    });
  } catch {
    throw new ClientApiError("Network connection lost. Check your connection and try again.", 0);
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message =
      typeof data?.error === "string"
        ? data.error
        : `Request failed (${response.status}). Please try again.`;
    throw new ClientApiError(message, response.status);
  }
  return data as T;
}

export function postJson<T>(url: string, body?: unknown) {
  return api<T>(url, {
    method: "POST",
    body: body === undefined ? undefined : JSON.stringify(body)
  });
}

export function patchJson<T>(url: string, body: unknown) {
  return api<T>(url, {
    method: "PATCH",
    body: JSON.stringify(body)
  });
}
