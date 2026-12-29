import { create } from "zustand";

/**
 * Who is signed in. `enabled` is false when the Worker has no D1/KV bindings
 * (local dev without `wrangler dev`), and the app then runs without accounts
 * instead of locking the user out of their own machine.
 */

export interface AuthUser {
    id: string;
    email: string;
    role: string;
    displayName?: string | null;
}

interface AuthState {
    user: AuthUser | null;
    enabled: boolean;
    checked: boolean;
    error: string | null;
    check: () => Promise<void>;
    login: (email: string, password: string) => Promise<boolean>;
    register: (email: string, password: string) => Promise<boolean>;
    logout: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
    user: null,
    enabled: true,
    checked: false,
    error: null,

    check: async () => {
        try {
            const response = await fetch("/api/auth/me");
            if (response.status === 503) {
                set({ enabled: false, checked: true, user: null });
                return;
            }
            if (response.status === 401) {
                set({ enabled: true, checked: true, user: null });
                return;
            }
            const data = (await response.json()) as { user?: AuthUser };
            set({ enabled: true, checked: true, user: data.user ?? null });
        } catch {
            set({ enabled: false, checked: true, user: null });
        }
    },

    login: async (email, password) => {
        set({ error: null });
        const response = await fetch("/api/auth/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email, password }),
        });
        const data = (await response.json().catch(() => ({}))) as { user?: AuthUser; error?: string };
        if (!response.ok || !data.user) {
            set({ error: data.error ?? "login-failed" });
            return false;
        }
        set({ user: data.user, enabled: true, checked: true });
        return true;
    },

    register: async (email, password) => {
        set({ error: null });
        const response = await fetch("/api/auth/register", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email, password }),
        });
        const data = (await response.json().catch(() => ({}))) as { user?: AuthUser; error?: string };
        if (!response.ok || !data.user) {
            set({ error: data.error ?? "register-failed" });
            return false;
        }
        set({ user: data.user, enabled: true, checked: true });
        return true;
    },

    logout: async () => {
        await fetch("/api/auth/logout", { method: "POST" }).catch(() => undefined);
        set({ user: null });
    },
}));
