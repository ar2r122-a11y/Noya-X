import { useEffect, useState } from "react";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { StoryEngineClient } from "../lib/engine/StoryEngineClient";
import { useAppStore } from "../lib/state/CharacterStore";
import clsx from "clsx";

interface StoryChapter {
    chapterId: string;
    title: string;
    status: string;
    order: number;
    sceneIds: string[];
}

interface StoryScene {
    sceneId: string;
    chapterId: string;
    title: string;
    description: string;
    status: string;
    type: string;
    choices: Array<{ choiceId: string; text: string; targetSceneId: string; branchId?: string }>;
    order: number;
}

interface StoryQuest {
    questId: string;
    title: string;
    description: string;
    status: string;
    progress: number;
    objectives: Array<{
        objectiveId: string;
        description: string;
        status: string;
        progress: number;
    }>;
}

interface StoryBranch {
    branchId: string;
    sourceSceneId: string;
    targetSceneId: string;
    condition: string;
    isActive: boolean;
}

interface StoryData {
    storyId: string;
    title: string;
    description: string;
    state: string;
    status: string;
    chapters: StoryChapter[];
    scenes: StoryScene[];
    quests: StoryQuest[];
    branches: StoryBranch[];
}

interface StoryProgress {
    currentChapterId: string | null;
    currentSceneId: string | null;
    completedScenes: string[];
    activeQuests: string[];
    completedQuests: string[];
    narrativeFlags: Record<string, unknown>;
}

export default function Story() {
    const { storyId } = useParams<{ storyId: string }>();
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const characterId = searchParams.get("characterId");
    const characters = useAppStore((s) => s.characters);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [story, setStory] = useState<StoryData | null>(null);
    const [progress, setProgress] = useState<StoryProgress | null>(null);
    const [branches, setBranches] = useState<StoryBranch[]>([]);
    const [advancing, setAdvancing] = useState(false);

    const character = characterId ? characters.find((c) => c.id === characterId) : null;
    const requesterId = characterId || "user";

    useEffect(() => {
        if (!storyId) return;

        let cancelled = false;
        setLoading(true);
        setError(null);

        async function load() {
            if (!storyId) return;
            try {
                const engine = await StoryEngineClient.getEngine();
                if (!engine || cancelled) return;

                const [storyData, progressData] = await Promise.all([
                    engine.getStory({ storyId, requesterId }),
                    engine.getStoryProgress({ storyId, requesterId }),
                ]);

                if (cancelled) return;

                if (!storyData) {
                    setError("Story not found");
                    setLoading(false);
                    return;
                }

                setStory(storyData as unknown as StoryData);
                setProgress(progressData as unknown as StoryProgress);

                const currentSceneId = progressData?.currentSceneId || storyData.scenes[0]?.sceneId;
                if (currentSceneId) {
                    const branchData = await engine.getAvailableBranches({
                        storyId,
                        sceneId: currentSceneId,
                        context: {},
                        requesterId,
                    });
                    if (!cancelled) {
                        setBranches(branchData as unknown as StoryBranch[]);
                    }
                }
            } catch (err) {
                if (!cancelled) {
                    setError(err instanceof Error ? err.message : "Failed to load story");
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        }

        load();

        return () => {
            cancelled = true;
        };
    }, [storyId, requesterId]);

    const handleSelectChoice = async (choiceId: string, branchId: string) => {
        if (!storyId || !progress?.currentSceneId) return;
        setAdvancing(true);
        try {
            const engine = await StoryEngineClient.getEngine();
            if (!engine) return;
            await engine.selectChoice({
                storyId,
                sceneId: progress.currentSceneId,
                choiceId,
                branchId,
                claims: { roles: ["user"] },
            });

            const [newStory, newProgress] = await Promise.all([
                engine.getStory({ storyId, requesterId }),
                engine.getStoryProgress({ storyId, requesterId }),
            ]);

            if (newStory) {
                setStory(newStory as unknown as StoryData);
                setProgress(newProgress as unknown as StoryProgress);

                const newSceneId = newProgress?.currentSceneId || newStory.scenes[0]?.sceneId;
                if (newSceneId) {
                    const branchData = await engine.getAvailableBranches({
                        storyId,
                        sceneId: newSceneId,
                        context: {},
                        requesterId,
                    });
                    setBranches(branchData as unknown as StoryBranch[]);
                } else {
                    setBranches([]);
                }
            }
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to select choice");
        } finally {
            setAdvancing(false);
        }
    };

    const handleAdvanceScene = async () => {
        if (!storyId || !progress?.currentSceneId) return;
        setAdvancing(true);
        try {
            const engine = await StoryEngineClient.getEngine();
            if (!engine) return;
            const result = await engine.advanceScene({
                storyId,
                sceneId: progress.currentSceneId,
                claims: { roles: ["user"] },
            });

            setStory(result as unknown as StoryData);
            const newProgress = await engine.getStoryProgress({ storyId, requesterId });
            setProgress(newProgress as unknown as StoryProgress);

            const newSceneId = newProgress?.currentSceneId || result.scenes[0]?.sceneId;
            if (newSceneId) {
                const branchData = await engine.getAvailableBranches({
                    storyId,
                    sceneId: newSceneId,
                    context: {},
                    requesterId,
                });
                setBranches(branchData as unknown as StoryBranch[]);
            } else {
                setBranches([]);
            }
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to advance scene");
        } finally {
            setAdvancing(false);
        }
    };

    if (!storyId) {
        return (
            <div className="story-page">
                <div className="story-content">
                    <p>No story selected.</p>
                    <button className="primary" onClick={() => navigate("/home")}>
                        Go Home
                    </button>
                </div>
            </div>
        );
    }

    if (loading) {
        return (
            <div className="story-page">
                <div className="loading-state">
                    <div className="spinner" />
                    <p>Loading story…</p>
                </div>
            </div>
        );
    }

    if (error || !story) {
        return (
            <div className="story-page">
                <div className="error-state">
                    <span className="error-icon" aria-hidden="true">⚠️</span>
                    <p className="error-message">{error || "Story not found"}</p>
                    <button className="primary" onClick={() => navigate("/home")}>
                        Go Home
                    </button>
                </div>
            </div>
        );
    }

    const currentChapter = story.chapters.find((c) => c.chapterId === progress?.currentChapterId) || story.chapters[0];
    const currentScene = story.scenes.find((s) => s.sceneId === progress?.currentSceneId) || story.scenes[0];
    const activeQuests = story.quests.filter((q) => progress?.activeQuests.includes(q.questId));
    const availableChoices = currentScene
        ? currentScene.choices.filter((c) => branches.some((b) => b.targetSceneId === c.targetSceneId && b.isActive))
        : [];

    return (
        <div className="story-page">
            <div className="story-header">
                <button className="secondary" onClick={() => navigate(-1)}>
                    ← Back
                </button>
                <div className="story-header-info">
                    <h1 className="story-title">{story.title}</h1>
                    <p className="story-description">{story.description}</p>
                    {character && (
                        <div className="story-context">
                            <span className="context-label">With</span>
                            <span className="context-name">{character.name}</span>
                        </div>
                    )}
                </div>
            </div>

            <div className="story-content">
                {currentChapter && (
                    <div className="story-section">
                        <h2 className="section-label">Current Chapter</h2>
                        <div className="chapter-card">
                            <h3 className="chapter-title">{currentChapter.title}</h3>
                            <span className={clsx("chapter-status", currentChapter.status)}>
                                {currentChapter.status}
                            </span>
                        </div>
                    </div>
                )}

                {currentScene && (
                    <div className="story-section">
                        <h2 className="section-label">Current Scene</h2>
                        <div className="story-scene">
                            <h4 className="scene-title">{currentScene.title}</h4>
                            <p className="scene-description">{currentScene.description}</p>
                        </div>
                    </div>
                )}

                {activeQuests.length > 0 && (
                    <div className="story-section">
                        <h2 className="section-label">Story Objectives</h2>
                        <div className="quests-list">
                            {activeQuests.map((quest) => (
                                <div key={quest.questId} className="quest-item">
                                    <div className="quest-header">
                                        <span className="quest-title">{quest.title}</span>
                                        <span className={clsx("quest-status", quest.status)}>
                                            {quest.status}
                                        </span>
                                    </div>
                                    <p className="quest-description">{quest.description}</p>
                                    <div className="quest-progress-bar">
                                        <div
                                            className="quest-progress-fill"
                                            style={{ width: `${quest.progress}%` }}
                                        />
                                    </div>
                                    {quest.objectives.length > 0 && (
                                        <div className="objectives-list">
                                            {quest.objectives.map((obj) => (
                                                <div key={obj.objectiveId} className="objective-item">
                                                    <span className={clsx("objective-status", obj.status)}>
                                                        {obj.status === "completed"
                                                            ? "✓"
                                                            : obj.status === "active"
                                                                ? "●"
                                                                : "○"}
                                                    </span>
                                                    <span className="objective-text">{obj.description}</span>
                                                    <span className="objective-progress">{obj.progress}%</span>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {availableChoices.length > 0 && (
                    <div className="story-section">
                        <h2 className="section-label">Available Choices</h2>
                        <div className="choices-list">
                            {availableChoices.map((choice) => (
                                <button
                                    key={choice.choiceId}
                                    className="choice-btn"
                                    onClick={() =>
                                        handleSelectChoice(
                                            choice.choiceId,
                                            choice.branchId || ""
                                        )
                                    }
                                    disabled={advancing}
                                >
                                    {choice.text}
                                </button>
                            ))}
                        </div>
                    </div>
                )}

                {availableChoices.length === 0 && currentScene && (
                    <div className="story-section">
                        <button
                            className="primary"
                            onClick={handleAdvanceScene}
                            disabled={advancing}
                        >
                            {advancing ? "Advancing…" : "Advance Scene"}
                        </button>
                    </div>
                )}

                {progress && (
                    <div className="story-section">
                        <h2 className="section-label">Story Progress</h2>
                        <div className="story-progress">
                            <div className="progress-meta">
                                <span>Chapter: {progress.currentChapterId || "—"}</span>
                                <span>Scenes completed: {progress.completedScenes.length}</span>
                                <span>Active quests: {progress.activeQuests.length}</span>
                                <span>Completed quests: {progress.completedQuests.length}</span>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
