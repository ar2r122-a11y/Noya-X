import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";
import { generateImages, providerStatus, type ImageEnv } from "./src/lib/imageProviders";
import { chatCompletion, type ChatEnv } from "./src/lib/chatProviders";
import { synthesize, speechStatus, type SpeechEnv } from "./src/lib/speechProviders";


const chatRoutePlugin = {
    name: "chat-route",
    configureServer(server) {
        server.middlewares.use("/api/ai/chat", (req, res) => handleChatRoute(req, res));
    },
    configurePreviewServer(server) {
        server.middlewares.use("/api/ai/chat", (req, res) => handleChatRoute(req, res));
    }
};

function envForChat(): ChatEnv {
    const env = loadEnv("development", process.cwd(), "");
    return {
        MALIBU_API_KEY: process.env.MALIBU_API_KEY || env.MALIBU_API_KEY,
        MALIBU_CHAT_MODEL: process.env.MALIBU_CHAT_MODEL || env.MALIBU_CHAT_MODEL,
        EROQ_API_KEY: process.env.EROQ_API_KEY || env.EROQ_API_KEY,
        EROQ_CHAT_MODEL: process.env.EROQ_CHAT_MODEL || env.EROQ_CHAT_MODEL,
        OPENROUTER_API_KEY: process.env.OPENROUTER_API_KEY || env.OPENROUTER_API_KEY,
        GOOGLE_AI_API_KEY: process.env.GOOGLE_AI_API_KEY || env.GOOGLE_AI_API_KEY,
        GOOGLE_CHAT_MODEL: process.env.GOOGLE_CHAT_MODEL || env.GOOGLE_CHAT_MODEL
    };
}

async function handleChatRoute(req: any, res: any) {
    if (req.method !== "POST") {
        res.statusCode = 405;
        res.end("Method not allowed");
        return;
    }
    let body = "";
    req.on("data", (chunk: Buffer) => (body += chunk));
    req.on("end", async () => {
        const result = await chatCompletion(body, envForChat(), req.headers.cookie);
        res.statusCode = result.ok ? 200 : result.status;
        res.setHeader("Content-Type", "application/json");
        res.end(JSON.stringify(result.data));
    });
}

const speechRoutePlugin = {
    name: "speech-route",
    configureServer(server) {
        server.middlewares.use("/api/ai/speech", (req, res) => handleSpeechRoute(req, res));
    },
    configurePreviewServer(server) {
        server.middlewares.use("/api/ai/speech", (req, res) => handleSpeechRoute(req, res));
    }
};

function envForSpeech(): SpeechEnv {
    const env = loadEnv("development", process.cwd(), "");
    // Spread first so a style-specific voice id (FISH_VOICE_ID_SOFT, ...) set in
    // .env reaches the route without another line per style.
    return {
        ...(env as unknown as SpeechEnv),
        FISH_AUDIO_API_KEY: process.env.FISH_AUDIO_API_KEY || env.FISH_AUDIO_API_KEY,
        FISH_VOICE_ID: process.env.FISH_VOICE_ID || env.FISH_VOICE_ID,
        EROQ_API_KEY: process.env.EROQ_API_KEY || env.EROQ_API_KEY,
        EROQ_VOICE_MODEL: process.env.EROQ_VOICE_MODEL || env.EROQ_VOICE_MODEL,
        EROQ_VOICE_ID: process.env.EROQ_VOICE_ID || env.EROQ_VOICE_ID
    };
}

async function handleSpeechRoute(req: any, res: any) {
    const envs = envForSpeech();
    if (req.method === "GET") {
        res.setHeader("Content-Type", "application/json");
        res.end(JSON.stringify({ providers: speechStatus(envs) }));
        return;
    }
    if (req.method !== "POST") {
        res.statusCode = 405;
        res.end("Method not allowed");
        return;
    }
    let body = "";
    req.on("data", (chunk: Buffer) => (body += chunk));
    req.on("end", async () => {
        try {
            const result = await synthesize(JSON.parse(body || "{}"), envs);
            if (!result.ok || !result.audio) {
                res.statusCode = result.status;
                res.setHeader("Content-Type", "application/json");
                res.end(JSON.stringify({ error: result.error || "speech-failed" }));
                return;
            }
            res.statusCode = 200;
            res.setHeader("Content-Type", result.contentType || "audio/mpeg");
            res.end(Buffer.from(result.audio));
        } catch {
            res.statusCode = 502;
            res.end(JSON.stringify({ error: "speech-failed" }));
        }
    });
}

const passwordGatePlugin = {
    name: "password-gate",
    configureServer(server) {
        server.middlewares.use((req, res, next) => gate(req, res, next));
    },
    configurePreviewServer(server) {
        server.middlewares.use((req, res, next) => gate(req, res, next));
    }
};

function gate(req: any, res: any, next: () => void) {
    const env = loadEnv("development", process.cwd(), "");
    const expected = process.env.APP_PASSWORD || env.APP_PASSWORD;
    if (!expected) return next();
    if (req.url === "/api/health") return next();
    const header = req.headers.authorization || "";
    if (header.startsWith("Basic ")) {
        const decoded = Buffer.from(header.slice(6), "base64").toString();
        if (decoded.slice(decoded.indexOf(":") + 1) === expected) return next();
    }
    res.statusCode = 401;
    res.setHeader("WWW-Authenticate", 'Basic realm="Noya X", charset="UTF-8"');
    res.end("Authentication required");
}

const imageRoutePlugin = {
    name: "image-route",
    configureServer(server) {
        server.middlewares.use("/api/ai/image", (req, res) => handleImageRoute(req, res));
    },
    configurePreviewServer(server) {
        server.middlewares.use("/api/ai/image", (req, res) => handleImageRoute(req, res));
    }
};

function envForImages(): ImageEnv {
    const env = loadEnv("development", process.cwd(), "");
    return {
        CLOUDFLARE_ACCOUNT_ID: process.env.CLOUDFLARE_ACCOUNT_ID || env.CLOUDFLARE_ACCOUNT_ID,
        CLOUDFLARE_API_TOKEN: process.env.CLOUDFLARE_API_TOKEN || env.CLOUDFLARE_API_TOKEN,
        GOOGLE_AI_API_KEY: process.env.GOOGLE_AI_API_KEY || env.GOOGLE_AI_API_KEY
    };
}

async function handleImageRoute(req: any, res: any) {
    const envs = envForImages();
    if (req.method === "GET") {
        res.setHeader("Content-Type", "application/json");
        res.end(JSON.stringify({ providers: providerStatus(envs) }));
        return;
    }
    if (req.method !== "POST") {
        res.statusCode = 405;
        res.end("Method not allowed");
        return;
    }
    let body = "";
    req.on("data", (chunk: Buffer) => (body += chunk));
    req.on("end", async () => {
        try {
            const result = await generateImages(JSON.parse(body || "{}"), envs);
            res.statusCode = result.images.length ? 200 : 502;
            res.setHeader("Content-Type", "application/json");
            res.end(JSON.stringify(result));
        } catch {
            res.statusCode = 400;
            res.end(JSON.stringify({ images: [], provider: "none", error: "bad-request" }));
        }
    });
}

const apiProxyPlugin = {
    name: "api-proxy",
    configureServer(server) {
        server.middlewares.use("/api/ai/chat", async (req, res) => {
            if (req.method !== "POST") {
                res.statusCode = 405;
                res.end("Method not allowed");
                return;
            }

            const env = loadEnv("development", process.cwd(), "");
            const apiKey = env.OPENROUTER_API_KEY;
            if (!apiKey) {
                res.statusCode = 500;
                res.end("OpenRouter API key not configured.");
                return;
            }

            let body = "";
            req.on("data", (chunk) => (body += chunk));
            req.on("end", async () => {
                try {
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
                    res.statusCode = response.status;
                    res.setHeader("Content-Type", "application/json");
                    res.end(JSON.stringify(data));
                } catch {
                    res.statusCode = 500;
                    res.end("Internal server error");
                }
            });
        });
    }
};

export default defineConfig({
    plugins: [react(), passwordGatePlugin, chatRoutePlugin, imageRoutePlugin, speechRoutePlugin],
    server: {
        port: 5173,
        strictPort: true
    },
    resolve: {
        alias: {
            "@nova-x-ai/core": path.resolve(__dirname, "engines/core/src"),
            "@nova-x-ai/storage": path.resolve(__dirname, "engines/storage/src"),
            "@nova-x-ai/security": path.resolve(__dirname, "engines/security/src"),
            "@nova-x-ai/ai-router": path.resolve(__dirname, "engines/ai-router/src"),
            "@nova-x-ai/image": path.resolve(__dirname, "engines/image/src"),
            "@nova-x-ai/conversation": path.resolve(__dirname, "engines/conversation/src"),
            "@nova-x-ai/character": path.resolve(__dirname, "engines/character/src"),
            "@nova-x-ai/analytics": path.resolve(__dirname, "engines/analytics/src"),
            "@nova-x-ai/diagnostics": path.resolve(__dirname, "engines/diagnostics/src"),
            "@nova-x-ai/memory": path.resolve(__dirname, "engines/memory/src"),
            "@nova-x-ai/emotion": path.resolve(__dirname, "engines/emotion/src"),
            "@nova-x-ai/relationship": path.resolve(__dirname, "engines/relationship/src"),
            "@nova-x-ai/world": path.resolve(__dirname, "engines/world/src"),
            "@nova-x-ai/story": path.resolve(__dirname, "engines/story/src"),
            "@nova-x-ai/voice": path.resolve(__dirname, "engines/voice/src"),
            "@nova-x-ai/plugin": path.resolve(__dirname, "engines/plugin/src"),
            "@nova-x-ai/deployment-operations": path.resolve(__dirname, "engines/deployment-operations/src")
        }
    }
});
