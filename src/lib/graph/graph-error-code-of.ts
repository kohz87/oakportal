// Graph's error code from an error answer ({ "error": { "code": "..." } }), or null. Only a short identifier is kept, never free text.
export async function graphErrorCodeOf(res: Response): Promise<string | null> {
  try {
    const json = (await res.json()) as { error?: { code?: unknown } };
    const code = json.error?.code;
    return typeof code === "string" && /^[A-Za-z0-9_.-]{1,64}$/.test(code) ? code : null;
  } catch {
    return null;
  }
}
