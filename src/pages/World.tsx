import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { WorldEngineClient } from "../lib/engine/WorldEngineClient";
import { useAppStore } from "../lib/state/CharacterStore";
import { LocationId, WorldId } from "@nova-x-ai/world";
import clsx from "clsx";

interface RegionInfo {
    id: string;
    name: string;
    description: string;
    locationIds: readonly string[];
}

interface LocationInfo {
    id: string;
    regionId: string;
    name: string;
    description: string;
    capacity: number;
}

export default function World() {
    const navigate = useNavigate();
    const characters = useAppStore((s) => s.characters);

    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [worldState, setWorldState] = useState<{ state: string; version: number } | null>(null);
    const [clockData, setClockData] = useState<{
        timeOfDay: string;
        calendarDate: string;
        season: string;
        tickCount: number;
    } | null>(null);
    const [regions, setRegions] = useState<RegionInfo[]>([]);
    const [locations, setLocations] = useState<LocationInfo[]>([]);
    const [presentNpcsByLocation, setPresentNpcsByLocation] = useState<Record<string, readonly string[]>>({});

    const WORLD_ID = "default";

    useEffect(() => {
        let cancelled = false;

        async function loadWorld() {
            setIsLoading(true);
            setError(null);

            try {
                const engine = await WorldEngineClient.getEngine();
                if (!engine || cancelled) return;

                const worldIdVo = WorldId.create(WORLD_ID);

                const [state, clock, regionRegistry] = await Promise.all([
                    engine.getWorldState(WORLD_ID),
                    engine.clockRepository.findByWorldId(worldIdVo),
                    engine.regionRegistryRepository.findByWorldId(worldIdVo),
                ]);

                if (cancelled) return;

                setWorldState(state);

                if (clock) {
                    setClockData({
                        timeOfDay: clock.getTimeOfDay().toString(),
                        calendarDate: clock.getCalendarDate().toString(),
                        season: clock.getSeason().getValue(),
                        tickCount: clock.getTickCount(),
                    });
                }

                if (regionRegistry) {
                    const allRegions = regionRegistry.getAllRegions().map((r) => ({
                        id: r.getId().getValue(),
                        name: r.getName(),
                        description: r.getDescription(),
                        locationIds: r.getLocationIds(),
                    }));

                    const allLocations = regionRegistry.getAllLocations().map((l) => ({
                        id: l.getId().getValue(),
                        regionId: l.getRegionId().getValue(),
                        name: l.getName(),
                        description: l.getDescription(),
                        capacity: l.getCapacity(),
                    }));

                    const npcMap: Record<string, readonly string[]> = {};
                    const now = Date.now();
                    for (const location of allLocations) {
                        const presentIds = regionRegistry.getNpcPresenceAtLocation(
                            LocationId.create(location.id),
                            now
                        );
                        if (presentIds.length > 0) {
                            npcMap[location.id] = presentIds;
                        }
                    }

                    setRegions(allRegions);
                    setLocations(allLocations);
                    setPresentNpcsByLocation(npcMap);
                }
            } catch (err) {
                if (!cancelled) {
                    setError(err instanceof Error ? err.message : "Failed to load world data");
                }
            } finally {
                if (!cancelled) {
                    setIsLoading(false);
                }
            }
        }

        loadWorld();

        return () => {
            cancelled = true;
        };
    }, []);

    const getCharacterName = (characterId: string) => {
        const character = characters.find((c) => c.id === characterId);
        return character?.name || characterId;
    };

    const groupedLocations = locations
        .map((loc) => ({
            ...loc,
            regionName: regions.find((r) => r.id === loc.regionId)?.name || loc.regionId,
        }))
        .reduce<Record<string, LocationInfo[]>>((acc, loc) => {
            if (!acc[loc.regionName]) acc[loc.regionName] = [];
            acc[loc.regionName].push(loc);
            return acc;
        }, {});

    const allPresentNpcIds = Object.values(presentNpcsByLocation).flat();
    const uniquePresentNpcIds = Array.from(new Set(allPresentNpcIds));

    const uninitialized = !isLoading && !error && !worldState;

    return (
        <div className="world-page">
            <div className="world-header">
                <button className="icon-btn" onClick={() => navigate("/home")} aria-label="Back">
                    ←
                </button>
                <div className="world-header-info">
                    <h1 className="world-title">World</h1>
                    <span className="world-subtitle">Explore the current world state and environment</span>
                </div>
            </div>

            <div className="world-content">
                {isLoading && (
                    <div className="loading-state">
                        <div className="spinner" />
                        <p>Loading world data…</p>
                    </div>
                )}

                {error && (
                    <div className="error-state">
                        <span className="error-icon" aria-hidden="true">⚠️</span>
                        <p className="error-message">{error}</p>
                        <button className="primary" onClick={() => window.location.reload()}>
                            Retry
                        </button>
                    </div>
                )}

                {uninitialized && (
                    <div className="empty-state">
                        <div className="empty-icon" aria-hidden="true">🌍</div>
                        <h2>No world initialized</h2>
                        <p>Start a conversation to initialize the world and see environment data here.</p>
                        <button className="primary" onClick={() => navigate("/chats")}>
                            Go to Chats
                        </button>
                    </div>
                )}

                {!isLoading && !error && worldState && (
                    <div className="world-sections">
                        <div className="story-section">
                            <h2 className="chapter-title">World Status</h2>
                            <div className="world-grid">
                                <div className="world-info-card">
                                    <span className="world-info-label">State</span>
                                    <span className={clsx("world-info-value", `state-${worldState.state}`)}>
                                        {worldState.state}
                                    </span>
                                </div>
                                <div className="world-info-card">
                                    <span className="world-info-label">Version</span>
                                    <span className="world-info-value">#{worldState.version}</span>
                                </div>
                            </div>
                        </div>

                        {clockData && (
                            <div className="story-section">
                                <h2 className="chapter-title">World Clock</h2>
                                <div className="world-grid">
                                    <div className="world-info-card">
                                        <span className="world-info-label">Current Time</span>
                                        <span className="world-info-value">{clockData.timeOfDay}</span>
                                    </div>
                                    <div className="world-info-card">
                                        <span className="world-info-label">Date</span>
                                        <span className="world-info-value">{clockData.calendarDate}</span>
                                    </div>
                                    <div className="world-info-card">
                                        <span className="world-info-label">Season</span>
                                        <span className="world-info-value">{clockData.season}</span>
                                    </div>
                                    <div className="world-info-card">
                                        <span className="world-info-label">Tick Count</span>
                                        <span className="world-info-value">{clockData.tickCount}</span>
                                    </div>
                                </div>
                            </div>
                        )}

                        {regions.length > 0 && (
                            <div className="story-section">
                                <h2 className="chapter-title">Regions & Locations</h2>
                                <div className="world-regions">
                                    {Object.entries(groupedLocations).map(([regionName, regionLocations]) => (
                                        <div key={regionName} className="region-card">
                                            <div className="region-header">
                                                <h3 className="region-name">{regionName}</h3>
                                                <span className="region-description">
                                                    {regions.find((r) => r.name === regionName)?.description}
                                                </span>
                                            </div>
                                            <div className="locations-list">
                                                {regionLocations.map((location) => {
                                                    const presentHere = presentNpcsByLocation[location.id] || [];
                                                    return (
                                                        <div key={location.id} className="location-card">
                                                            <div className="location-header">
                                                                <span className="location-name">{location.name}</span>
                                                                <span className="location-capacity">Capacity: {location.capacity}</span>
                                                            </div>
                                                            <span className="location-description">{location.description}</span>
                                                            {presentHere.length > 0 && (
                                                                <div className="location-npcs">
                                                                    <span className="panel-subtitle">Present</span>
                                                                    {presentHere.map((charId) => (
                                                                        <div key={charId} className="participant-item">
                                                                            <div className="participant-avatar">
                                                                                <span>{getCharacterName(charId).charAt(0).toUpperCase()}</span>
                                                                            </div>
                                                                            <div className="participant-info">
                                                                                <span className="participant-name">{getCharacterName(charId)}</span>
                                                                                <span className="participant-status">Present</span>
                                                                            </div>
                                                                        </div>
                                                                    ))}
                                                                </div>
                                                            )}
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {uniquePresentNpcIds.length > 0 && (
                            <div className="story-section">
                                <h2 className="chapter-title">Participating Characters</h2>
                                <div className="participants-list">
                                    {uniquePresentNpcIds.map((charId) => (
                                        <div key={charId} className="participant-item">
                                            <div className="participant-avatar">
                                                <span>{getCharacterName(charId).charAt(0).toUpperCase()}</span>
                                            </div>
                                            <div className="participant-info">
                                                <span className="participant-name">{getCharacterName(charId)}</span>
                                                <span className="participant-status">In world</span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {!clockData && regions.length === 0 && (
                            <div className="story-section">
                                <p className="panel-empty">World context will appear here as the world unfolds.</p>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}
