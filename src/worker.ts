import { generateImages, providerStatus, type ImageEnv } from "./lib/imageProviders";
import { chatCompletion, type ChatEnv } from "./lib/chatProviders";
import { synthesize, speechStatus, type SpeechEnv } from "./lib/speechProviders";

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/**
 * One shared password in front of the whole app, so a public link cannot spend
 * the provider keys. Set it with `wrangler secret put APP_PASSWORD`; when the
 * secret is absent (local dev) the app stays open.
 */
function passwordGate(request: Request, env: Record<string, unknown>): Response | null {
  const expected = env.APP_PASSWORD as string | undefined;
  if (!expected) return null;
  const header = request.headers.get("Authorization") || "";
  if (header.startsWith("Basic ")) {
    try {
      const decoded = atob(header.slice(6));
      const password = decoded.slice(decoded.indexOf(":") + 1);
      if (timingSafeEqual(password, expected)) return null;
    } catch {
      // fall through to the challenge
    }
  }
  return new Response("Authentication required", {
    status: 401,
    headers: { "WWW-Authenticate": 'Basic realm="Noya X", charset="UTF-8"' }
  });
}

export default {
  async fetch(request: Request, env: Record<string, unknown>): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname !== "/api/health") {
      const denied = passwordGate(request, env);
      if (denied) return denied;
    }

    if (url.pathname === "/api/health") {
      return new Response(JSON.stringify({ ok: true }), { headers: { "Content-Type": "application/json" } });
    }

    if (url.pathname === "/api/ai/speech") {
      const envs = env as unknown as SpeechEnv;
      if (request.method === "GET") {
        return new Response(JSON.stringify({ providers: speechStatus(envs) }), {
          headers: { "Content-Type": "application/json" }
        });
      }
      if (request.method !== "POST") return new Response("Method not allowed", { status: 405 });
      try {
        const body = await request.json();
        const result = await synthesize(body, envs);
        if (!result.ok || !result.audio) {
          return new Response(JSON.stringify({ error: result.error || "speech-failed" }), {
            status: result.status,
            headers: { "Content-Type": "application/json" }
          });
        }
        return new Response(result.audio, {
          headers: { "Content-Type": result.contentType || "audio/mpeg" }
        });
      } catch {
        return new Response(JSON.stringify({ error: "speech-failed" }), { status: 502 });
      }
    }

    if (url.pathname === "/api/ai/image") {
      const envs = env as unknown as ImageEnv;
      if (request.method === "GET") {
        return new Response(JSON.stringify({ providers: providerStatus(envs) }), {
          headers: { "Content-Type": "application/json" }
        });
      }
      if (request.method === "POST") {
        try {
          const body = await request.json();
          const result = await generateImages(body, envs);
          return new Response(JSON.stringify(result), {
            status: result.images.length ? 200 : 502,
            headers: { "Content-Type": "application/json" }
          });
        } catch {
          return new Response(JSON.stringify({ images: [], provider: "none", error: "bad-request" }), {
            status: 400,
            headers: { "Content-Type": "application/json" }
          });
        }
      }
      return new Response("Method not allowed", { status: 405 });
    }

    if (url.pathname === "/api/ai/chat") {
      if (request.method !== "POST") return new Response("Method not allowed", { status: 405 });
      try {
        const body = await request.text();
        const result = await chatCompletion(body, env as unknown as ChatEnv, request.headers.get("cookie"));
        return new Response(JSON.stringify(result.data), {
          status: result.ok ? 200 : result.status,
          headers: { "Content-Type": "application/json" }
        });
      } catch {
        return new Response(JSON.stringify({ error: "chat-failed" }), {
          status: 502,
          headers: { "Content-Type": "application/json" }
        });
      }
    }

    if (url.pathname === "/api/ai/image") {
      const envs = env as unknown as ImageEnv;
      if (request.method === "GET") {
        return new Response(JSON.stringify({ providers: providerStatus(envs) }), {
          headers: { "Content-Type": "application/json" }
        });
      }
      if (request.method === "POST") {
        try {
          const body = await request.json();
          const result = await generateImages(body, envs);
          return new Response(JSON.stringify(result), {
            status: result.images.length ? 200 : 502,
            headers: { "Content-Type": "application/json" }
          });
        } catch {
          return new Response(JSON.stringify({ images: [], provider: "none", error: "bad-request" }), {
            status: 400,
            headers: { "Content-Type": "application/json" }
          });
        }
      }
      return new Response("Method not allowed", { status: 405 });
    }

    if (url.pathname === "/api/ai/chat" && request.method === "POST") {
      try {
        const body = await request.text();
        const apiKey = env.OPENROUTER_API_KEY as string;

        const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
            "HTTP-Referer": "http://localhost:5173",
            "X-Title": "Nova X AI"
          },
          body
        });

        const data = await response.json();
        return new Response(JSON.stringify(data), {
          status: response.status,
          headers: { "Content-Type": "application/json" }
        });
      } catch {
        return new Response("Internal server error", { status: 500 });
      }
    }

    return (env.ASSETS as { fetch: (req: Request) => Promise<Response> }).fetch(request);
  }
};
