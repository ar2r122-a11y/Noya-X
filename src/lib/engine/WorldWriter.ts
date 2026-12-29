import { WorldEngineClient } from "./WorldEngineClient";

/**
 * Writes into the world engine itself. Every call reports whether the engine
 * accepted the write, so the page can say plainly when it did not.
 */

export interface WorldWriteResult {
    ok: boolean;
    error?: string;
}

async function withEngine(
    run: (engine: Awaited<ReturnType<typeof WorldEngineClient.getEngine>>) => Promise<void>
): Promise<WorldWriteResult> {
    try {
        const engine = await WorldEngineClient.getEngine();
        if (!engine) return { ok: false, error: "engine-unavailable" };
        await run(engine);
        return { ok: true };
    } catch (error) {
        return { ok: false, error: error instanceof Error ? error.message : "engine-write-failed" };
    }
}

export function initializeWorld(worldId: string, name: string): Promise<WorldWriteResult> {
    return withEngine(async (engine) => {
        if (!engine) return;
        await engine.initializeWorld(worldId, name);
    });
}

export function advanceWorldTime(worldId: string, seconds: number): Promise<WorldWriteResult> {
    return withEngine(async (engine) => {
        if (!engine) return;
        await engine.advanceTime(worldId, seconds);
    });
}

export function setWorldFact(worldId: string, key: string, value: unknown, type = "string"): Promise<WorldWriteResult> {
    return withEngine(async (engine) => {
        if (!engine) return;
        await engine.setGlobalVariable(worldId, key, value, type);
    });
}

export function registerWorldPlace(
    worldId: string,
    place: { id: string; name: string; description?: string }
): Promise<WorldWriteResult> {
    return withEngine(async (engine) => {
        if (!engine) return;
        await engine.registerLocation(worldId, place);
    });
}

export function moveCharacterInWorld(worldId: string, characterId: string, locationId: string): Promise<WorldWriteResult> {
    return withEngine(async (engine) => {
        if (!engine) return;
        await engine.moveNpc(worldId, characterId, locationId);
    });
}

export async function readWorldState(worldId: string): Promise<string | null> {
    try {
        const engine = await WorldEngineClient.getEngine();
        if (!engine) return null;
        const state = await engine.getWorldState(worldId);
        return state?.state ?? null;
    } catch {
        return null;
    }
}
