NOVA X AI

Frontend Master Plan & Product Experience Blueprint

Version 1.0 — Stable Frontend Reference

Purpose: one fixed reference for UI/UX, visual direction, motion, imagery, screen flows, architecture integration, and execution.

1. Reference Hierarchy

Nova X AI SDS / SDS Master Review — authoritative for architecture, domain ownership, contracts, security, data, and engine integration.

Existing UI/UX Intervention Master Plan — baseline for the current frontend audit and priorities.

Competitive benchmark — UX/UI reference only; never an architectural authority.

This Frontend Master Plan — stable frontend interpretation and execution reference.

Current code — implementation that must conform to the approved reference.

2. Product Vision

Nova X AI should feel like a premium global AI companion platform: character-centered, visual-first, conversation-first, connected, attractive, simple, fast, and alive.

Characters are the primary visual objects.

Chat is the core repeat-use surface.

Images are a product capability, not a side utility.

Voice, memory, emotion, relationship, story, and world should feel like capabilities of the same companion.

Every screen should naturally lead to the next useful action.

3. Competitive Benchmark Direction

Use SpicyChat, Candy AI, Replika, and similar leading products to benchmark character creation, visual generation, discovery, persistent companion context, voice/image integration, and relationship-oriented UX.

Character creation should feel visual, not like a database form.

Appearance choices should use images/cards/swatches wherever practical.

Image generation belongs inside the character journey.

Characters remain central across Home, Discover, Profile, Chat, and Gallery.

Adapt patterns; do not copy competitor identity or architecture.

4. Non-Negotiable Frontend Rules

Respect SDS and existing engine/client contracts.

Never bypass domain ownership or create duplicate sources of truth.

Do not rewrite engines to solve UI problems.

Keep interventions small and independently testable.

Prefer minimal file changes and avoid unnecessary dependencies.

Every intervention: typecheck → build → commit → preview → visual verification.

Do not reopen completed screens without a bug, regression, or approved plan change.

Do not let the coding agent invent unrelated UX patterns.

Every important screen defines appropriate loading, empty, error, retry, success, and processing states.

Desktop, tablet, mobile, RTL/LTR, accessibility, and reduced motion are required.

5. Visual Design System

Dark-first premium/cinematic Nova X AI language.

Controlled purple/indigo accents.

Image-first cards and high-quality character imagery.

Strong typography hierarchy and consistent spacing.

Consistent cards, buttons, inputs, chips, avatars, modals, drawers, tabs, and states.

Controlled glow/gradients; avoid excessive neon and visual noise.

Consistent image ratios and cropping.

Use skeletons and purposeful processing states.

6. Motion & Animation

Subtle page fade/slide transitions.

Card hover/tap image scale or elevation.

Favorite confirmation micro-animation.

Smooth message entrance and streaming indicators.

Character creation step transitions.

Image generation: Preparing → Generating → Candidates → Selected → Saved.

Gallery open/fullscreen transitions.

Voice: Recording → Processing → Playback.

Subtle mood/relationship transitions where supported.

Respect reduced motion; never block the primary action.

7. Image-First Strategy

Character → Avatar → Character Gallery → Chat Image → Story Scene → World Scene → Global Gallery

Use visual selectors in Character Creation.

Complete character configuration before final generation.

Final visual description/prompt is editable before generation.

Generate multiple candidates when provider/cost allows.

Selected candidate becomes primary avatar.

Generated chat images appear inside the conversation.

Gallery persists generated visual content.

Future candidate target: 8–16 where feasible.

8. Information Architecture

Home
Discover
Chats
Characters

Create
  Character
  Image
  Story
  World

My Creations
  Characters
  Images
  Stories
  Worlds

Favorites
Gallery
Settings

9. Screen Map

Welcome — first entry and product introduction.

Home — continuation, characters, discovery, trending, stories/worlds, recent images.

Discover — visual discovery, search, filters, categories, tags/language where supported, sorting.

Chats — active/recent conversations.

Characters — user's character collection.

Character Create — Identity → Appearance → Personality → Final Prompt → Generate → Candidates → Choose → Save.

Character Detail — hero, identity, actions, voice, gallery, personality, mood, relationship, memories, story.

Image Create — supported image generation.

Gallery — global visual collection and actions.

Story — chapter, scene, objectives, progress, choices.

World — location, time, environment, participating characters.

Settings — account, appearance, language, chat, voice, images, memory, privacy, providers, advanced.

10. Character Card Standard

Image-first.

Name + short title/tagline.

2–3 user-facing personality signals.

Favorite.

Start Chat.

Minimal metadata.

No raw engine scores.

Consistent image ratio.

Responsive/accessibility.

Subtle interaction feedback.

11. Character Profile Standard

Hero Image
↓
Name + Identity
↓
Start Chat
Voice / Gallery
↓
Mood / Relationship
↓
Personality
↓
Memories
↓
Story / Related Content

Memory, emotion, and relationship are user-facing projections. Do not expose raw engine structures as the product experience.

12. Character Creator 3.0

Identity
↓
Appearance
↓
Personality
↓
Final Visual Description / Prompt
↓
Generate
↓
Candidates
↓
Choose
↓
Primary Avatar
↓
Save

Remove large empty preview space during early steps.

Keep Identity compact.

Use visual cards/swatches for supported appearance choices: skin, body, hair, eyes, outfit, style, etc.

Use progressive disclosure for advanced fields.

Keep final visual description editable before generation.

Generate only after configuration is complete.

Show multiple candidates for selection.

Selected candidate becomes primary avatar.

Preserve Character Engine and Image Engine integration and all supported character data.

13. Chat 3.0

┌──────────────────────────────┐
│ Character Header             │
├──────────────────────────────┤
│            Messages          │
│                              │
├──────────────────────────────┤
│ +   Message       Voice Send │
└──────────────────────────────┘

Composer fixed to bottom of chat viewport.

Message area fills remaining height.

Character-aware header.

Streaming responses appear as real message states.

Composer supports text, voice, image/upload where supported, and image generation actions where supported.

Generated images appear inside conversation.

Message actions: copy, regenerate, speak, delete, and supported actions.

Use existing Conversation, Image, Voice, Story, World, Character, Memory, Emotion, Relationship integrations.

Mobile composer remains usable above the keyboard.

14. Voice

Tap/Hold → Recording → Processing → Playback

Clear recording state.

Clear processing state.

Playback controls.

Error/retry.

Existing Voice Engine contract.

No provider implementation details exposed.

15. Story & World

Story: chapter, scene, objective, progress, choices.

World: location, time, weather/environment where supported, participating characters.

Show context when useful.

Avoid technical dashboards.

Use existing Story and World data.

16. Memory, Emotion & Relationship

Memory appears as relevant remembered context.

Emotion appears as understandable mood/status.

Relationship appears as meaningful user-facing state.

UI changes engine-owned state only through defined contracts.

Do not expose raw PAD/internal aggregate structures unless explicitly approved.

17. Gallery

Visual grid first.

Filters for supported image types.

Search/filter/sort.

Fullscreen viewer.

Set avatar.

Favorite.

Regenerate.

Delete.

Loading/empty/error states.

Responsive grid.

18. Home & Discover

Continue Conversation
↓
Your Characters
↓
Discover
↓
Trending
↓
Stories / Worlds
↓
Recent Images

Home is a companion dashboard, not an administration page. Discover is an image-first visual discovery surface.

19. Responsive & Accessibility

Desktop: persistent navigation and wide grids.

Tablet: adaptive navigation and grids.

Mobile: drawer/bottom navigation as appropriate, touch-first controls, full-width composer.

No horizontal overflow.

Keyboard/focus management.

Semantic controls/dialogs.

Meaningful alt text.

RTL/LTR.

Reduced motion.

Accessible icon labels.

Visible focus.

Do not rely on color alone.

20. Architecture Integration

Character Engine owns character identity/profile/state.

Conversation Engine owns conversation lifecycle, turns, streaming, history.

Image Engine owns image generation.

Voice Engine owns synthesis/transcription/audio.

Story Engine owns narrative progression.

World Engine owns world/environment context.

Emotion Engine owns emotion/mood.

Relationship Engine owns relationship state.

Memory Engine owns memory.

Nova Core remains runtime/orchestration foundation.

Frontend presents projections and invokes defined clients/contracts; it is not a second domain layer.

21. Frontend Action Plan

F00 — Reference Lock

Create/commit the four reference files. No new UI redesign before lock.

F01 — Character Data Truth

Canonical IDs, duplicate prevention, correct counts, create/reload stability, profile/chat identity.

F02 — App Shell

Navigation hierarchy, desktop shell, mobile navigation, headers, layout primitives, transitions.

F03 — Home

Companion dashboard hierarchy and visual content.

F04 — Discover

Image-first discovery, search, filters, categories, sorting.

F05 — Character Cards

Card anatomy, imagery, actions, responsive behavior, micro-interactions.

F06 — Character Profile

Hero, identity, actions, mood/relationship, gallery, personality, memories, story.

F07 — Character Creator

Compact visual creator and final prompt → generation → candidates → selection → save.

F08 — Image Experience

Unify character, chat, story/world images and global gallery.

F09 — Chat Layout

Viewport architecture, bottom composer, message hierarchy, header, mobile keyboard.

F10 — Chat Actions

Voice, image/upload, generation, message actions, streaming, loading/error.

F11 — Voice

Recording, processing, playback, supported live voice.

F12 — Story + World

Contextual narrative/world state.

F13 — Memory + Emotion + Relationship

User-facing signals without engine internals.

F14 — Settings

Account, appearance, language, chat, voice, images, memory, privacy, providers, advanced.

F15 — Responsive + Accessibility

Desktop/tablet/mobile and accessibility/reduced-motion pass.

F16 — Integration Checkpoint

Welcome → Create → Generate → Choose → Save → Profile → Chat → AI → Voice → Image → Gallery.

F17 — Final Product Audit

Visual, functional, responsive, accessibility, data consistency, architecture, performance, regression.

22. Small Intervention Method

Each stage is split into 3–5 small interventions. Every intervention has a narrow scope and a visible acceptance result.

Read:
docs/frontend/FRONTEND_REFERENCE.md
docs/frontend/FRONTEND_SCREEN_MAP.md
docs/frontend/FRONTEND_ACTION_PLAN.md

Execute ONLY the current intervention.
Do not redesign unrelated screens.
Do not invent new UX patterns.
Do not bypass existing engines/contracts.
Keep changes minimal.
Run typecheck and build.

Return only:
DONE
Typecheck: PASS/FAIL
Build: PASS/FAIL
Files changed: ...
Blockers: ...

23. Definition of Done

Scope complete.

Typecheck PASS.

Build PASS.

No unrelated regression.

Architecture/contracts preserved.

Preview visually checked.

Affected surface works desktop/mobile.

Relevant states handled.

Changes committed.

Next intervention can start without reopening completed work.

24. Final Quality Gate

Same Nova product language?

Primary action obvious within seconds?

Visual enough?

Uses existing Nova functionality?

Images add real value?

Animations purposeful and fast?

Flow connected?

Understandable without technical knowledge?

Works on mobile?

Preserves SDS architecture?

25. Core Happy Path

Welcome
↓
App Shell
↓
Create Character
↓
Generate Candidates
↓
Choose Avatar
↓
Save Character
↓
Character Profile
↓
Start Chat
↓
AI Response
↓
Voice
↓
Generate Image
↓
Gallery

26. Governance

This document is a stable frontend reference, not a disposable prompt.

Changes require an explicit decision and version update.

Agents must not silently rewrite it.

Architectural constraints discovered during implementation are recorded and deliberately resolved.

SDS remains higher authority for architecture/domain behavior.

Competitive benchmark changes must be translated into explicit Nova decisions before implementation.

27. Immediate Next Step

Create and commit the four frontend reference files under docs/frontend/. Then execute the Action Plan one intervention at a time. Do not continue UI work through improvisation