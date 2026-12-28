import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuthStore } from "../lib/state/AuthStore";
import { migrateLocalData } from "../lib/state/migrateLocalData";
import "../styles/login.css";

const ERROR_TEXT: Record<string, string> = {
    "invalid-credentials": "That email and password do not match.",
    "email-taken": "That email already has an account.",
    "invalid-email-or-password": "Use a real email and at least 8 characters.",
    "account-disabled": "This account is switched off.",
};

export default function Login() {
    const navigate = useNavigate();
    const login = useAuthStore((s) => s.login);
    const register = useAuthStore((s) => s.register);
    const error = useAuthStore((s) => s.error);

    const [mode, setMode] = useState<"login" | "register">("login");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [busy, setBusy] = useState(false);

    const submit = async (event: React.FormEvent) => {
        event.preventDefault();
        setBusy(true);
        const ok = mode === "login" ? await login(email, password) : await register(email, password);
        if (ok) {
            await migrateLocalData();
            navigate("/home");
        }
        setBusy(false);
    };

    return (
        <div className="lg">
            <div className="lg-card">
                <div className="lg-eyebrow">Noya X</div>
                <h1>{mode === "login" ? "Welcome back" : "Make an account"}</h1>
                <p className="lg-sub">
                    {mode === "login"
                        ? "Sign in and your characters, conversations and memories are where you left them."
                        : "The first account on this app becomes the admin."}
                </p>

                <form onSubmit={submit} className="lg-form">
                    <label className="lg-field">
                        <span>Email</span>
                        <input
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            autoComplete="email"
                            required
                        />
                    </label>
                    <label className="lg-field">
                        <span>Password</span>
                        <input
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            autoComplete={mode === "login" ? "current-password" : "new-password"}
                            minLength={8}
                            required
                        />
                    </label>

                    {error && <div className="lg-error">{ERROR_TEXT[error] ?? error}</div>}

                    <button className="lg-btn" type="submit" disabled={busy}>
                        {busy ? "One moment…" : mode === "login" ? "Sign in" : "Create account"}
                    </button>
                </form>

                <button
                    className="lg-switch"
                    onClick={() => setMode(mode === "login" ? "register" : "login")}
                    type="button"
                >
                    {mode === "login" ? "No account yet? Create one" : "Already have an account? Sign in"}
                </button>
            </div>
        </div>
    );
}
