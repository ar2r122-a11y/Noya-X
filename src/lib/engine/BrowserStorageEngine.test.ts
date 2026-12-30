import { describe, it, expect, beforeEach } from "vitest";
import { createBrowserStorageEngine } from "./BrowserStorageEngine";

class MemoryStorage {
    private store = new Map<string, string>();
    getItem(key: string) {
        return this.store.has(key) ? (this.store.get(key) as string) : null;
    }
    setItem(key: string, value: string) {
        this.store.set(key, value);
    }
    removeItem(key: string) {
        this.store.delete(key);
    }
}

function storedCharacters(): Array<{ id: string; data: string }> {
    const raw = (globalThis as unknown as { localStorage: MemoryStorage }).localStorage.getItem("nova-storage");
    return raw ? JSON.parse(raw).characters ?? [] : [];
}

describe("browser storage engine", () => {
    beforeEach(() => {
        (globalThis as unknown as { localStorage: MemoryStorage }).localStorage = new MemoryStorage();
    });

    it("persists a save made after a page load, not only in the session that created it", async () => {
        const first = createBrowserStorageEngine();
        await first.getRepository<{ id: string; data: string }>("characters").save({ id: "char-1", data: "old" });
        expect(storedCharacters()[0]?.data).toBe("old");

        // A reload: a new engine reads what is on disk.
        const second = createBrowserStorageEngine();
        await second.getRepository<{ id: string; data: string }>("characters").save({ id: "char-1", data: "new" });

        expect(storedCharacters()).toEqual([{ id: "char-1", data: "new" }]);
    });

    it("keeps what it loaded when a different collection is written", async () => {
        const first = createBrowserStorageEngine();
        await first.getRepository<{ id: string; data: string }>("characters").save({ id: "char-1", data: "kept" });

        const second = createBrowserStorageEngine();
        await second.getRepository<{ id: string; value: number }>("memories").save({ id: "mem-1", value: 1 });

        expect(storedCharacters()).toEqual([{ id: "char-1", data: "kept" }]);
    });
});
