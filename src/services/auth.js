import axios from "axios";

export const API_BASE =
  process.env.REACT_APP_API_URL || "http://localhost:8081";

export const ROLES = {
  ADMIN: "ADMIN",
  DRIVER: "DRIVER",
  CUSTOMER: "CUSTOMER",
};

/* ---------- SESSION ---------- */

export const getToken = () => localStorage.getItem("token");

export const getRole = () => localStorage.getItem("role");

export const getUser = () => {
  try {
    return JSON.parse(localStorage.getItem("user"));
  } catch {
    return null;
  }
};

// Returns true when the token is a JWT whose "exp" claim has passed.
// Non-JWT tokens are treated as valid; the backend decides.
const isTokenExpired = (token) => {
  try {
    const payload = token.split(".")[1];
    const json = atob(payload.replace(/-/g, "+").replace(/_/g, "/"));
    const { exp } = JSON.parse(json);
    return typeof exp === "number" && exp * 1000 < Date.now();
  } catch {
    return false;
  }
};

export const isLoggedIn = () => {
  const token = getToken();

  if (token && isTokenExpired(token)) {
    clearSession();
    return false;
  }

  return !!getRole();
};

export const saveSession = (data) => {
  if (data.token) {
    localStorage.setItem("token", data.token);
  }

  localStorage.setItem("role", data.role);
  localStorage.setItem("user", JSON.stringify(data));
};

export const clearSession = () => {
  localStorage.removeItem("token");
  localStorage.removeItem("role");
  localStorage.removeItem("user");
};

export const homeForRole = (role) => {
  switch (role) {
    case ROLES.ADMIN:
      return "/admin/dashboard";
    case ROLES.DRIVER:
      return "/driver/dashboard";
    default:
      return "/";
  }
};

/* ---------- ERRORS ---------- */

// Backend errors may be a plain string or an object like { message } / { error }.
export const getErrorMessage = (error, fallback) => {
  const data = error?.response?.data;

  if (typeof data === "string" && data.trim()) return data;
  if (data?.message) return data.message;
  if (data?.error) return data.error;
  if (!error?.response) return "Unable to reach server. Please try again.";

  return fallback;
};

/* ---------- AUTH HEADER + 401 HANDLING ---------- */

const isApiUrl = (url) => typeof url === "string" && url.startsWith(API_BASE);

const isAuthUrl = (url) => url.startsWith(`${API_BASE}/api/auth/`);

const handleUnauthorized = (url) => {
  // Wrong password on /login also returns 401 — only expire real sessions.
  if (isAuthUrl(url) || !getToken()) return;

  clearSession();

  if (window.location.pathname !== "/login") {
    window.location.assign("/login?expired=1");
  }
};

let installed = false;

// Attaches "Authorization: Bearer <token>" to every request sent to our API
// (axios and fetch), and logs the user out when the API rejects the token.
export const setupAuthInterceptors = () => {
  if (installed) return;
  installed = true;

  axios.interceptors.request.use((config) => {
    const token = getToken();

    if (token && isApiUrl(config.url)) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  });

  axios.interceptors.response.use(
    (response) => response,
    (error) => {
      const url = error?.config?.url;

      if (error?.response?.status === 401 && isApiUrl(url)) {
        handleUnauthorized(url);
      }

      return Promise.reject(error);
    }
  );

  const originalFetch = window.fetch.bind(window);

  window.fetch = async (input, init = {}) => {
    const url = typeof input === "string" ? input : input?.url;

    if (!isApiUrl(url)) {
      return originalFetch(input, init);
    }

    const headers = new Headers(
      init.headers || (input instanceof Request ? input.headers : undefined)
    );
    const token = getToken();

    if (token && !headers.has("Authorization")) {
      headers.set("Authorization", `Bearer ${token}`);
    }

    const response = await originalFetch(input, { ...init, headers });

    if (response.status === 401) {
      handleUnauthorized(url);
    }

    return response;
  };
};
