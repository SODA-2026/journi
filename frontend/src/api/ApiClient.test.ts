import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api, ApiError, clearCsrf } from "./ApiClient";
import { requestPasswordReset } from "../features/users/PasswordResetApi";

const fetchMock = vi.fn();
beforeEach(() => { clearCsrf(); vi.stubGlobal("fetch", fetchMock); });
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); fetchMock.mockReset(); });
describe("session API client", () => {
    it("lets the browser set the multipart boundary for photo uploads", async () => {
        fetchMock.mockResolvedValueOnce(new Response(JSON.stringify({ headerName: "X-CSRF-TOKEN", token: "token" })))
            .mockResolvedValueOnce(new Response(JSON.stringify({ id: 42 })));
        const body = new FormData();
        body.append("photo", new File(["photo"], "avatar.png", { type: "image/png" }));
        await api("/api/users/me/photo", { method: "POST", body });
        const options = fetchMock.mock.calls[1][1];
        expect(options.body).toBe(body);
        expect(options.headers.has("Content-Type")).toBe(false);
        expect(options.headers.get("X-CSRF-TOKEN")).toBe("token");
        expect(options.credentials).toBe("include");
    });

    it("refreshes a stale CSRF session once for a public reset request", async () => {
        fetchMock.mockResolvedValueOnce(new Response(JSON.stringify({ headerName: "X-CSRF-TOKEN", token: "old" })))
            .mockResolvedValueOnce(new Response('{"message":"Authentication required"}', { status: 401 }))
            .mockResolvedValueOnce(new Response(JSON.stringify({ headerName: "X-CSRF-TOKEN", token: "fresh" })))
            .mockResolvedValueOnce(new Response('{"message":"Om kontot finns"}', { status: 202 }));
        await expect(requestPasswordReset("user@example.com")).resolves.toBeUndefined();
        expect(fetchMock).toHaveBeenCalledTimes(4);
        expect(fetchMock.mock.calls[3][1].headers.get("X-CSRF-TOKEN")).toBe("fresh");
    });
    it("accepts the password reset 202 JSON response through the real API client", async () => {
        fetchMock.mockResolvedValueOnce(new Response(JSON.stringify({ headerName: "X-CSRF-TOKEN", token: "token" })))
            .mockResolvedValueOnce(new Response(JSON.stringify({ message: "Om kontot finns skickar vi ett mejl med en återställningslänk." }), { status: 202 }));
        await expect(requestPasswordReset("user@example.com")).resolves.toBeUndefined();
        expect(fetchMock.mock.calls[1][0]).toBe("http://localhost:8080/api/auth/password-reset/request");
    });
    it("sends credentials and fetches CSRF before a mutation", async () => {
        fetchMock.mockResolvedValueOnce(new Response(JSON.stringify({ headerName: "X-CSRF-TOKEN", token: "token" })))
            .mockResolvedValueOnce(new Response(JSON.stringify({ id: 42 })));
        await expect(api("/trips/create", { method: "POST", body: "{}" })).resolves.toEqual({ id: 42 });
        expect(fetchMock.mock.calls[0][0]).toBe("http://localhost:8080/api/auth/csrf");
        const options = fetchMock.mock.calls[1][1];
        expect(options.credentials).toBe("include");
        expect(options.headers.get("X-CSRF-TOKEN")).toBe("token");
    });
    it("handles logout without attempting to parse a 204 body", async () => {
        fetchMock.mockResolvedValueOnce(new Response(JSON.stringify({ headerName: "X-CSRF-TOKEN", token: "token" })))
            .mockResolvedValueOnce(new Response(null, { status: 204 }));
        await expect(api("/api/auth/logout", { method: "POST" })).resolves.toBeUndefined();
    });
    it("announces an expired session and preserves the HTTP error", async () => {
        const listener = vi.fn();
        window.addEventListener("session-expired", listener);
        fetchMock.mockResolvedValueOnce(new Response('{"message":"Authentication required"}', { status: 401 }));
        await expect(api("/api/auth/me")).rejects.toMatchObject({ status: 401, message: "Authentication required" });
        expect(listener).toHaveBeenCalledOnce();
        window.removeEventListener("session-expired", listener);
    });
    it("does not retry a rejected mutation", async () => {
        fetchMock.mockResolvedValueOnce(new Response(JSON.stringify({ headerName: "X-CSRF-TOKEN", token: "token" })))
            .mockResolvedValueOnce(new Response(null, { status: 403 }));
        await expect(api("/trips/create", { method: "POST", body: "{}" })).rejects.toBeInstanceOf(ApiError);
        expect(fetchMock).toHaveBeenCalledTimes(2);
    });
});
