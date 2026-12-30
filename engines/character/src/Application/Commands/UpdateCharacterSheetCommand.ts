import { ICommand } from "@nova-x-ai/core";

/**
 * Edits the character sheet the chat reads: the detailed description, the life
 * around other people, the backstory and the opening line. Characters made
 * before those fields existed can be filled in here instead of being rebuilt.
 */
export class UpdateCharacterSheetCommand implements ICommand {
    constructor(
        public readonly characterId: string,
        public readonly description: string,
        public readonly socialLife: string,
        public readonly biography: string,
        public readonly openingMessage: string,
        public readonly requesterId: string,
        public readonly claims: { roles: string[]; permissions: string[] }
    ) {}
}
