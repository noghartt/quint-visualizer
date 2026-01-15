// POST request handler

import { compress } from "../lib/lz-string";
import { detectFormat, getPageForFormat } from "../lib/format-detector";
import { storeData } from "../lib/kv";
import { generateStandaloneHTML } from "../standalone/generator";

export async function handlePostRequest(
  request: Request,
  url: URL,
  kv: KVNamespace
): Promise<Response> {
  // Parse JSON body (use arrayBuffer to avoid wrangler truncation bug)
  let data: unknown;
  try {
    const buffer = await request.arrayBuffer();
    const text = new TextDecoder().decode(buffer);
    data = JSON.parse(text);
  } catch (e) {
    console.error("Failed to parse request body:", e);
    return new Response("Invalid JSON", { status: 400 });
  }

  // Determine response format from Accept header
  const accept = request.headers.get("Accept") || "text/plain";

  // Detect data format and target page
  const format = detectFormat(data);
  const page = getPageForFormat(format);

  // Store in KV and get short ID
  const id = await storeData(kv, data);

  // Build URL with short ID
  const dataUrl = new URL(`/${page}`, url.origin);
  dataUrl.searchParams.set("s", id);
  const urlString = dataUrl.toString();

  // Return based on Accept header
  if (accept.includes("application/json")) {
    return new Response(
      JSON.stringify({ url: urlString, s: id }),
      {
        headers: { "Content-Type": "application/json" },
      }
    );
  }

  if (accept.includes("text/html")) {
    const html = generateStandaloneHTML({ data, page });
    return new Response(html, {
      headers: { "Content-Type": "text/html; charset=utf-8" },
    });
  }

  // Default: text/plain - just the URL
  return new Response(urlString, {
    headers: { "Content-Type": "text/plain" },
  });
}
