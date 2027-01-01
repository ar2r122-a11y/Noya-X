# Building and shipping this branch

Branch: `fix/threads-sync-avatar`, cut from `edit-characters` (`878a66f`).
`main` is not touched, and nothing here has been deployed or verified yet.

## What this branch changes

1. **`GET /api/account/state`** (in `src/worker.ts`) — returns the signed-in
   account's characters, messages and memories from D1. Until now the app only
   pushed to D1 (`POST /api/account/migrate`) and nothing ever read it back.
   Rows stored with `character_id = "unknown"` (older uploads did not send a
   character id) are restored to the account's character when the account has
   exactly one.
2. **`nova-x-chat-v2`** (`src/lib/state/ChatStore.ts`) — one conversation thread
   per character instead of one thread per browser. The old single-thread
   `nova-x-chat-v1` copy is read once and folded into the new shape.
3. **`src/lib/state/syncAccountState.ts`** (new) — on app open with a session:
   pull the account copy, write each character's engine record back into the
   engine store, merge the cards into the app store, and seed every thread.
   It only ever adds; it never deletes a message this browser already has.
4. **`src/lib/state/migrateLocalData.ts`** — uploads each message with its
   character id, and carries the engine's own character record (`__engine`)
   with the card so another device can rebuild the exact sheet.
5. **`src/lib/avatarFallback.ts`** (new) + `CharacterCreate.tsx` + `Chat.tsx` —
   a character whose portrait failed to generate gets a real picture built from
   the name instead of an empty coloured square.

## Install

`husky`'s `prepare` script fails in a directory that is not a git checkout, and
peer resolution trips on this dependency set. These flags work:

```bash
npm install --legacy-peer-deps --ignore-scripts
```

## Build

```bash
npx tsc -b && npx vite build
```

`npx vite build` alone produces `dist/` if the type check is too slow; run the
type check before merging.

## Preview (never the live domain first)

```bash
npx wrangler versions upload --config wrangler.jsonc
```

This prints a preview URL and leaves the live deployment untouched.

## Live

Only after all six checks pass:

```bash
npx wrangler deploy --config wrangler.jsonc
```

## The six checks

1. **Chat with a character** — open a character, send a message, get a reply.
2. **A second character, then back** — chat with character B, go back to A: A's
   messages are still there (this is what `nova-x-chat-v2` fixes).
3. **Incognito, same account** — sign in in a private window: the characters and
   the threads appear.
4. **Avatar** — the character picture renders; a character with no portrait
   shows its initial on a coloured square, not an empty box.
5. **The four creation fields reach the model** — capture the `POST
   /api/ai/chat` body: the system prompt contains the description ("Who they
   are, in the owner's own words"), the social life ("Their life around other
   people"), the background ("Their story so far") and the opening line ("The
   first thing you said to them").
6. **The opening line is the first message** in the thread.

A unit test passing is not evidence for any of these. Each one is checked on
the deployed build, in a browser, with a real signed-in account.
