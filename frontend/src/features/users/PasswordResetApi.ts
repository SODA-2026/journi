import { api, ApiError, clearCsrf } from "../../api/ApiClient";

async function postReset(path: string, data: unknown): Promise<void> {
    const options = { method: "POST", body: JSON.stringify(data) };
    try {
        await api<void>(path, options);
    } catch (error) {
        if (!(error instanceof ApiError) || (error.status !== 401 && error.status !== 403)) throw error;
        // A backend restart invalidates the session backing the cached CSRF token.
        // These public endpoints can retry once after obtaining a fresh token.
        clearCsrf();
        await api<void>(path, options);
    }
}

export function requestPasswordReset(email: string): Promise<void> {
    return postReset("/api/auth/password-reset/request", { email });
}

export async function resetPassword(token: string, password: string): Promise<void> {
    await postReset("/api/auth/password-reset/confirm", { token, password });
    clearCsrf();
    window.dispatchEvent(new Event("session-expired"));
}
