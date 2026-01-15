// URL shortening handler

import { detectFormat, getPageForFormat } from "../lib/format-detector";
import { storeData, storeMacroData } from "../lib/kv";

interface ShortenRequestBody {
  // Single item (backward compatible)
  data?: unknown;
  // Multiple items (new)
  items?: Array<{ data: unknown; name: string }>;
}

export async function handleShortenRequest(
  request: Request,
  url: URL,
  kv: KVNamespace
): Promise<Response> {
  // Only accept POST
  if (request.method !== "POST") {
    return new Response("Method Not Allowed", { status: 405 });
  }

  // Parse JSON body (use arrayBuffer to avoid wrangler truncation bug)
  let body: ShortenRequestBody;
  try {
    const buffer = await request.arrayBuffer();
    const text = new TextDecoder().decode(buffer);
    body = JSON.parse(text);
  } catch (e) {
    console.error("Failed to parse request body:", e);
    return new Response("Invalid JSON", { status: 400 });
  }

  // Handle multiple items
  if (body.items && Array.isArray(body.items) && body.items.length > 0) {
    const { macroId, itemIds } = await storeMacroData(kv, body.items);

    // Determine primary page from first item (for redirect URL)
    const firstFormat = detectFormat(body.items[0].data);
    const page = getPageForFormat(firstFormat);

    const dataUrl = new URL(`/select`, url.origin);
    dataUrl.searchParams.set("s", macroId);

    return new Response(
      JSON.stringify({
        s: macroId,
        url: dataUrl.toString(),
        page,
        itemIds,
        isMacro: true,
      }),
      {
        headers: { "Content-Type": "application/json" },
      }
    );
  }

  // Handle single item (backward compatible)
  // Support both body.data (new) and direct body (old)
  const data = body.data ?? body;
  if (!data || typeof data !== "object") {
    return new Response("Missing data or items", { status: 400 });
  }

  // Detect data format and target page
  const format = detectFormat(data);
  const page = getPageForFormat(format);

  // Store in KV and get short ID
  const id = await storeData(kv, data);

  // Build URL with short ID
  const dataUrl = new URL(`/${page}`, url.origin);
  dataUrl.searchParams.set("s", id);

  return new Response(
    JSON.stringify({
      s: id,
      url: dataUrl.toString(),
      page,
      format,
    }),
    {
      headers: { "Content-Type": "application/json" },
    }
  );
}
