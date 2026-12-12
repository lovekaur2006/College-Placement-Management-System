/**
 * One place where every request to the backend goes through.
 *
 * Handles: base URL, the Authorization header, JSON vs FormData,
 * non-JSON error responses, and automatic logout on an expired token.
 */

export const API_BASE =
    import.meta.env.VITE_API_URL || "http://localhost:5000";

export const TOKEN_KEY = "token";
export const USER_KEY = "currentUser";

export const getToken = () => localStorage.getItem(TOKEN_KEY);

export const setSession = (token, user) => {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
};

export const clearSession = () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
};

export const getStoredUser = () => {
    try {
        return JSON.parse(localStorage.getItem(USER_KEY) || "null");
    } catch {
        return null;
    }
};

/**
 * Thrown for any non-2xx response, so callers can use try/catch
 * instead of checking response.ok everywhere.
 */
export class ApiError extends Error {
    constructor(message, status, data) {
        super(message);
        this.name = "ApiError";
        this.status = status;
        this.data = data;
    }
}

const buildUrl = (path, params) => {
    const url = new URL(
        path.startsWith("/") ? path : `/${path}`,
        API_BASE
    );

    if (params) {
        Object.entries(params).forEach(([key, value]) => {
            if (value !== undefined && value !== null && value !== "") {
                url.searchParams.append(key, value);
            }
        });
    }

    return url.toString();
};

export const request = async (
    path,
    { method = "GET", body, params, auth = true, signal } = {}
) => {
    const headers = {};

    if (auth) {
        const token = getToken();
        if (token) headers.Authorization = `Bearer ${token}`;
    }

    let payload = body;

    // Never set Content-Type manually for FormData - the browser has
    // to add the multipart boundary itself.
    const isFormData =
        typeof FormData !== "undefined" && body instanceof FormData;

    if (body && !isFormData) {
        headers["Content-Type"] = "application/json";
        payload = JSON.stringify(body);
    }

    let response;

    try {
        response = await fetch(buildUrl(path, params), {
            method,
            headers,
            body: payload,
            signal
        });
    } catch (networkError) {
        if (networkError.name === "AbortError") throw networkError;

        throw new ApiError(
            "Cannot reach the CPMS server. Is the backend running on " +
                `${API_BASE}?`,
            0,
            null
        );
    }

    // A crash, a 404 HTML page or a CORS rejection is not JSON.
    const contentType = response.headers.get("content-type") || "";

    const data = contentType.includes("application/json")
        ? await response.json().catch(() => ({}))
        : { message: await response.text().catch(() => "") };

    if (!response.ok) {
        // Expired or tampered token: drop the session and send the
        // user back to login rather than showing a confusing error.
        if (
            response.status === 401 &&
            ["TOKEN_EXPIRED", "TOKEN_INVALID"].includes(data.code)
        ) {
            clearSession();

            if (!window.location.pathname.startsWith("/login")) {
                window.location.href = "/login?expired=1";
            }
        }

        throw new ApiError(
            data.message || `Request failed (${response.status})`,
            response.status,
            data
        );
    }

    return data;
};

export const get = (path, params, options) =>
    request(path, { ...options, method: "GET", params });

export const post = (path, body, options) =>
    request(path, { ...options, method: "POST", body });

export const put = (path, body, options) =>
    request(path, { ...options, method: "PUT", body });

export const patch = (path, body, options) =>
    request(path, { ...options, method: "PATCH", body });

export const del = (path, options) =>
    request(path, { ...options, method: "DELETE" });

/** Turns "/uploads/jd/x.pdf" into a full URL the browser can open. */
export const fileUrl = (path) => {
    if (!path) return null;
    if (/^https?:\/\//i.test(path)) return path;

    const normalized = String(path).replace(/\\/g, "/");

    return `${API_BASE}${
        normalized.startsWith("/") ? "" : "/"
    }${normalized}`;
};
