import { afterEach, describe, expect, it, vi } from "vitest";
import { forensicsAPI, setAuthTokenProvider } from "./forensics";

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

function mockFetch(response) {
  const fn = vi.fn().mockResolvedValue(response);
  vi.stubGlobal("fetch", fn);
  return fn;
}

afterEach(() => {
  setAuthTokenProvider(null);
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("forensicsAPI", () => {
  it("sends a bearer token when a provider is set", async () => {
    setAuthTokenProvider(async () => "tok");
    const fetchMock = mockFetch(json([]));
    await forensicsAPI.listAssets();
    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBe("Bearer tok");
  });

  it("sends anonymously, with a warning, when minting a token fails", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    setAuthTokenProvider(async () => {
      throw new Error("no session");
    });
    const fetchMock = mockFetch(json([]));
    await forensicsAPI.listAssets();
    expect(fetchMock.mock.calls[0][1].headers).toEqual({});
    expect(console.warn).toHaveBeenCalled();
  });

  it("throws the server's detail message on errors", async () => {
    mockFetch(json({ detail: "Not yours" }, 403));
    await expect(forensicsAPI.listAssets()).rejects.toThrow("Not yours");
  });

  it("falls back to the status line when the error body is not JSON", async () => {
    mockFetch(new Response("boom", { status: 500, statusText: "Server Error" }));
    await expect(forensicsAPI.listAssets()).rejects.toThrow("500 Server Error");
  });

  it("resolves with the body on a 409 similar-image response instead of throwing", async () => {
    const body = { similar: true, detail: "similar exists" };
    mockFetch(json(body, 409));
    const result = await forensicsAPI.uploadOriginalAsset(new File(["x"], "a.png"));
    expect(result).toEqual(body);
  });

  it("still throws on a 409 that is not a similar-image response", async () => {
    mockFetch(json({ detail: "conflict" }, 409));
    await expect(forensicsAPI.uploadOriginalAsset(new File(["x"], "a.png"))).rejects.toThrow("conflict");
  });

  it("adds confirm_similar and scopes evidence checks in the form data", async () => {
    const fetchMock = mockFetch(json({}));
    await forensicsAPI.uploadOriginalAsset(new File(["x"], "a.png"), { confirmSimilar: true });
    expect(fetchMock.mock.calls[0][1].body.get("confirm_similar")).toBe("true");

    fetchMock.mockResolvedValue(json({}));
    await forensicsAPI.uploadEvidence(new File(["x"], "b.png"), { originalAssetId: "abc" });
    expect(fetchMock.mock.calls[1][1].body.get("original_asset_id")).toBe("abc");
  });
});
