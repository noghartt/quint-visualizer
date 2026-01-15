// Request router

import { handleStaticAsset, isStaticAsset } from "./handlers/static";
import { handlePageRequest, handleRedirect, handlePageWithState } from "./handlers/get";
import { handlePostRequest } from "./handlers/post";
import { handleShortenRequest } from "./handlers/shorten";

export interface Env {
  URLS: KVNamespace;
}

export async function handleRequest(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const method = request.method;
  const pathname = url.pathname;

  // Handle POST to /shorten
  if (method === "POST" && pathname === "/shorten") {
    return handleShortenRequest(request, url, env.URLS);
  }

  // Handle POST requests (API)
  if (method === "POST") {
    return handlePostRequest(request, url, env.URLS);
  }

  // Handle GET requests
  if (method === "GET") {
    // Check for X-Redirect header
    if (request.headers.get("X-Redirect")) {
      return handleRedirect(request, url, env.URLS);
    }

    // Serve static assets
    if (isStaticAsset(pathname)) {
      const response = handleStaticAsset(pathname);
      if (response) return response;
    }

    // Handle /select route - requires ?s= parameter
    if (pathname === "/select" || pathname === "/select.html") {
      if (!url.searchParams.has("s")) {
        // Redirect to home if no state parameter
        return Response.redirect(new URL("/", url.origin).toString(), 302);
      }
      return handlePageWithState(url, env.URLS);
    }

    // Check for ?s= parameter (state: KV ID or local:compressed)
    if (url.searchParams.has("s")) {
      return handlePageWithState(url, env.URLS);
    }

    // Serve HTML pages
    return handlePageRequest(url);
  }

  // Handle OPTIONS for CORS
  if (method === "OPTIONS") {
    return new Response(null, {
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Accept, X-Redirect",
      },
    });
  }

  return new Response("Method Not Allowed", { status: 405 });
}
