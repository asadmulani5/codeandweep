export const API = "http://localhost:4000";

// Every call sends the login cookie.
export function apiFetch(path, options = {}) {
  return fetch(`${API}${path}`, {
    ...options,
    credentials: "include",
    headers: { "Content-Type": "application/json", ...options.headers },
  });
}
