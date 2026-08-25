export default {
  async fetch(request: Request, env: Record<string, unknown>): Promise<Response> {
    const url = new URL(request.url);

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
