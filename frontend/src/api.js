const TOKEN_KEY = "ca_token";

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (t) => localStorage.setItem(TOKEN_KEY, t);
export const clearToken = () => localStorage.removeItem(TOKEN_KEY);

async function request(path, { method = "GET", body } = {}) {
  const headers = { "Content-Type": "application/json" };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`/api${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  if (res.status === 401 && token) {
    clearToken();
    window.dispatchEvent(new Event("ca:signed-out"));
  }
  if (!res.ok) {
    let message = "Something went wrong. Please try again.";
    try {
      const data = await res.json();
      if (typeof data.detail === "string") message = data.detail;
      else if (Array.isArray(data.detail)) {
        message = data.detail
          .map((d) => (d.msg || "").replace(/^Value error, /, ""))
          .filter(Boolean)
          .join(". ");
      }
    } catch {
      /* keep default */
    }
    throw new Error(message);
  }
  return res.json();
}

export const api = {
  register: (body) => request("/auth/register", { method: "POST", body }),
  login: (body) => request("/auth/login", { method: "POST", body }),
  me: () => request("/auth/me"),
  dashboard: () => request("/dashboard"),
  saveFinancials: (body) => request("/financials", { method: "PUT", body }),
  latestAdvice: () => request("/advice/latest"),
  generateAdvice: () => request("/advice", { method: "POST" }),
};
