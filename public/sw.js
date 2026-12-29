/*
 * Offline shell for Noya X.
 *
 * The app itself (HTML, JS, CSS, fonts, icons) is cached so it opens without a
 * network. Anything under /api is never cached: chat, images and accounts are
 * live data and a stale answer would be a wrong answer.
 */
const VERSION = "noya-x-v1";
const SHELL = `${VERSION}-shell`;
const ASSETS = `${VERSION}-assets`;
const SHELL_FILES = ["/", "/index.html", "/manifest.webmanifest", "/icons/icon-192.png", "/icons/icon-512.png", "/icons/apple-touch-icon.png"];

self.addEventListener("install", (event) => {
    event.waitUntil(
        (async () => {
            const cache = await caches.open(SHELL);
            await cache.addAll(SHELL_FILES).catch(() => {});
            await self.skipWaiting();
        })()
    );
});

self.addEventListener("activate", (event) => {
    event.waitUntil(
        (async () => {
            const keys = await caches.keys();
            await Promise.all(keys.filter((key) => !key.startsWith(VERSION)).map((key) => caches.delete(key)));
            await self.clients.claim();
        })()
    );
});

self.addEventListener("fetch", (event) => {
    const request = event.request;
    if (request.method !== "GET") return;

    const url = new URL(request.url);
    if (url.origin !== self.location.origin) return;
    if (url.pathname.startsWith("/api/")) return;

    // Navigations: the network keeps the app fresh, the shell keeps it open.
    if (request.mode === "navigate") {
        event.respondWith(
            (async () => {
                try {
                    const response = await fetch(request);
                    const cache = await caches.open(SHELL);
                    cache.put("/index.html", response.clone()).catch(() => {});
                    return response;
                } catch {
                    const cache = await caches.open(SHELL);
                    return (await cache.match("/index.html")) || (await cache.match("/")) || Response.error();
                }
            })()
        );
        return;
    }

    // Built assets carry a content hash, so a cache hit is always the right file.
    if (url.pathname.startsWith("/assets/") || url.pathname.startsWith("/icons/") || url.pathname.startsWith("/media/")) {
        event.respondWith(
            (async () => {
                const cache = await caches.open(ASSETS);
                const cached = await cache.match(request);
                if (cached) return cached;
                const response = await fetch(request);
                if (response.ok) cache.put(request, response.clone()).catch(() => {});
                return response;
            })()
        );
    }
});

self.addEventListener("message", (event) => {
    if (event.data === "skip-waiting") self.skipWaiting();
});
