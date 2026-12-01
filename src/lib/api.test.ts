import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api, ApiRequestError } from "./api";

const ok = (body: unknown) => new Response(JSON.stringify(body), { status: 200 });

describe("api client", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal("fetch", fetchMock);
    api.setToken("test-token");
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    fetchMock.mockReset();
    api.setToken(null);
  });

  it("sends the bearer token", async () => {
    fetchMock.mockResolvedValueOnce(ok({ ok: true }));
    await api.get("/user/profile");
    const [, init] = fetchMock.mock.calls[0];
    expect(init.headers.Authorization).toBe("Bearer test-token");
  });

  it("retries a GET after a network failure", async () => {
    fetchMock.mockRejectedValueOnce(new TypeError("Failed to fetch")).mockResolvedValueOnce(ok({ id: 1 }));
    const pending = api.get("/timeline/list");
    await vi.runAllTimersAsync();
    await expect(pending).resolves.toEqual({ id: 1 });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("never retries a POST, so a split can't run twice", async () => {
    fetchMock.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    await expect(api.post("/timeline/split", { postId: "p" })).rejects.toThrow("Failed to fetch");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("does not retry server errors and surfaces the server's message", async () => {
    fetchMock.mockResolvedValueOnce(new Response(JSON.stringify({ error: "Timeline not found" }), { status: 404 }));
    await expect(api.get("/timeline/x")).rejects.toThrow("Timeline not found");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("tags HTTP errors with their status so callers can tell a 401 from an outage", async () => {
    fetchMock.mockResolvedValueOnce(new Response(JSON.stringify({ error: "Invalid or expired token" }), { status: 401 }));
    const error = await api.get<never>("/user/profile").catch((e: unknown) => e as ApiRequestError);
    expect(error).toBeInstanceOf(ApiRequestError);
    expect(error.status).toBe(401);
  });
});
