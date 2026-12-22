import { afterEach, describe, expect, it, vi } from "vitest";
import { createOpenRouterProvider } from "./openrouter-provider";

type FetchMock = ReturnType<typeof vi.fn<(input: string, init?: RequestInit) => Promise<Response>>>;

const TEST_KEY = "test-key-123";

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

function okBody() {
  return {
    model: "openai/gpt-4o-mini",
    choices: [{ message: { content: "Draft ready for Kopi Lane Holdings" } }],
    usage: { prompt_tokens: 12, completion_tokens: 7, total_tokens: 19 },
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("createOpenRouterProvider", () => {
  it("posts a chat completion with the key and default model", async () => {
    const fetchMock: FetchMock = vi.fn(async () => jsonResponse(okBody()));
    const provider = createOpenRouterProvider({
      apiKey: TEST_KEY,
      defaultModel: "openai/gpt-4o-mini",
      fetchImpl: fetchMock as unknown as typeof fetch,
    });

    const result = await provider.complete({
      messages: [{ role: "user", content: "Summarise the Kopi Lane file" }],
      maxTokens: 200,
    });

    expect(result).toEqual({
      text: "Draft ready for Kopi Lane Holdings",
      model: "openai/gpt-4o-mini",
      usage: { promptTokens: 12, completionTokens: 7, totalTokens: 19 },
    });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://openrouter.ai/api/v1/chat/completions");
    expect(init?.method).toBe("POST");
    expect((init?.headers as Record<string, string>).Authorization).toBe("Bearer " + TEST_KEY);
    expect(JSON.parse(init?.body as string)).toEqual({
      model: "openai/gpt-4o-mini",
      messages: [{ role: "user", content: "Summarise the Kopi Lane file" }],
      max_tokens: 200,
    });
  });

  it("passes the abort signal to the request, so a time limit ends it", async () => {
    const fetchMock: FetchMock = vi.fn(async () => jsonResponse(okBody()));
    const provider = createOpenRouterProvider({ apiKey: TEST_KEY, defaultModel: "openai/gpt-4o-mini", fetchImpl: fetchMock as unknown as typeof fetch });
    const signal = AbortSignal.timeout(60_000);
    await provider.complete({ messages: [{ role: "user", content: "hi" }], signal });
    expect(fetchMock.mock.calls[0][1]?.signal).toBe(signal);
  });

  it("uses the model from the request when one is given", async () => {
    const fetchMock: FetchMock = vi.fn(async () => jsonResponse(okBody()));
    const provider = createOpenRouterProvider({
      apiKey: TEST_KEY,
      defaultModel: "openai/gpt-4o-mini",
      fetchImpl: fetchMock as unknown as typeof fetch,
    });
    await provider.complete({ model: "anthropic/claude-haiku", messages: [{ role: "user", content: "hi" }] });
    const body = JSON.parse(fetchMock.mock.calls[0][1]?.body as string);
    expect(body.model).toBe("anthropic/claude-haiku");
  });

  it("uses the global fetch when none is injected", async () => {
    const fetchMock: FetchMock = vi.fn(async () => jsonResponse(okBody()));
    vi.stubGlobal("fetch", fetchMock);
    const provider = createOpenRouterProvider({ apiKey: TEST_KEY, defaultModel: "openai/gpt-4o-mini" });
    const result = await provider.complete({ messages: [{ role: "user", content: "hi" }] });
    expect(result.text).toBe("Draft ready for Kopi Lane Holdings");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("throws on HTTP errors without including the API key", async () => {
    const fetchMock: FetchMock = vi.fn(async () => new Response("unauthorized", { status: 401 }));
    const provider = createOpenRouterProvider({
      apiKey: TEST_KEY,
      defaultModel: "openai/gpt-4o-mini",
      fetchImpl: fetchMock as unknown as typeof fetch,
    });
    const err = await provider.complete({ messages: [{ role: "user", content: "hi" }] }).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(Error);
    expect((err as Error).message).toMatch(/HTTP 401/);
    expect((err as Error).message).not.toContain(TEST_KEY);
  });

  it("rejects an unexpected response shape", async () => {
    const fetchMock: FetchMock = vi.fn(async () => jsonResponse({ unexpected: true }));
    const provider = createOpenRouterProvider({
      apiKey: TEST_KEY,
      defaultModel: "openai/gpt-4o-mini",
      fetchImpl: fetchMock as unknown as typeof fetch,
    });
    await expect(provider.complete({ messages: [{ role: "user", content: "hi" }] })).rejects.toThrow(
      /unexpected response/,
    );
  });
});
