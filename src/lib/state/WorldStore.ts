import { create } from "zustand";
import { persist } from "zustand/middleware";

/**
 * A character's world: the place they live in, the places around it, and the
 * small facts that should stay true between conversations. The world engine
 * keeps its own state; this store is what the page reads and edits.
 */

export interface WorldPlace {
    id: string;
    name: string;
    description: string;
    addedAt: number;
}

export interface CharacterWorld {
    characterId: string;
    worldId: string;
    name: string;
    description: string;
    places: WorldPlace[];
    currentPlaceId: string | null;
    notes: string;
    minutesElapsed: number;
    /** What the world engine last reported for this world, if it answered. */
    engineState: string | null;
    updatedAt: number;
}

interface WorldState {
    worlds: Record<string, CharacterWorld>;
    ensureWorld: (characterId: string, seed?: { name?: string; description?: string; place?: string }) => CharacterWorld;
    updateWorld: (characterId: string, patch: Partial<Omit<CharacterWorld, "characterId">>) => void;
    addPlace: (characterId: string, place: { name: string; description: string }) => WorldPlace;
    setCurrentPlace: (characterId: string, placeId: string) => void;
    removePlace: (characterId: string, placeId: string) => void;
    setEngineState: (characterId: string, state: string | null) => void;
}

function worldIdFor(characterId: string): string {
    return `world-${characterId}`;
}

export const useWorldStore = create<WorldState>()(
    persist(
        (set, get) => ({
            worlds: {},

            ensureWorld: (characterId, seed) => {
                const existing = get().worlds[characterId];
                if (existing) return existing;
                const world: CharacterWorld = {
                    characterId,
                    worldId: worldIdFor(characterId),
                    name: seed?.name ?? "An unnamed place",
                    description: seed?.description ?? "",
                    places: seed?.place
                        ? [{ id: `place-${Date.now()}`, name: seed.place, description: "", addedAt: Date.now() }]
                        : [],
                    currentPlaceId: null,
                    notes: "",
                    minutesElapsed: 0,
                    engineState: null,
                    updatedAt: Date.now(),
                };
                if (world.places.length) world.currentPlaceId = world.places[0].id;
                set((state) => ({ worlds: { ...state.worlds, [characterId]: world } }));
                return world;
            },

            updateWorld: (characterId, patch) => {
                set((state) => {
                    const world = state.worlds[characterId];
                    if (!world) return state;
                    return {
                        worlds: {
                            ...state.worlds,
                            [characterId]: { ...world, ...patch, updatedAt: Date.now() },
                        },
                    };
                });
            },

            addPlace: (characterId, place) => {
                const created: WorldPlace = {
                    id: `place-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
                    name: place.name,
                    description: place.description,
                    addedAt: Date.now(),
                };
                set((state) => {
                    const world = state.worlds[characterId];
                    if (!world) return state;
                    return {
                        worlds: {
                            ...state.worlds,
                            [characterId]: {
                                ...world,
                                places: [...world.places, created],
                                currentPlaceId: world.currentPlaceId ?? created.id,
                                updatedAt: Date.now(),
                            },
                        },
                    };
                });
                return created;
            },

            setCurrentPlace: (characterId, placeId) => {
                set((state) => {
                    const world = state.worlds[characterId];
                    if (!world) return state;
                    return {
                        worlds: { ...state.worlds, [characterId]: { ...world, currentPlaceId: placeId, updatedAt: Date.now() } },
                    };
                });
            },

            removePlace: (characterId, placeId) => {
                set((state) => {
                    const world = state.worlds[characterId];
                    if (!world) return state;
                    const places = world.places.filter((place) => place.id !== placeId);
                    return {
                        worlds: {
                            ...state.worlds,
                            [characterId]: {
                                ...world,
                                places,
                                currentPlaceId: world.currentPlaceId === placeId ? places[0]?.id ?? null : world.currentPlaceId,
                                updatedAt: Date.now(),
                            },
                        },
                    };
                });
            },

            setEngineState: (characterId, engineState) => {
                set((state) => {
                    const world = state.worlds[characterId];
                    if (!world) return state;
                    return { worlds: { ...state.worlds, [characterId]: { ...world, engineState } } };
                });
            },
        }),
        { name: "nova-x-world" }
    )
);

export function currentPlaceOf(world: CharacterWorld | undefined): WorldPlace | null {
    if (!world) return null;
    return world.places.find((place) => place.id === world.currentPlaceId) ?? world.places[0] ?? null;
}
