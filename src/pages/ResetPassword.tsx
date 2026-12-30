import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "../styles/login.css";

type LinkState = "checking" | "valid" | "invalid";

export default function ResetPassword() {
    const navigate = useNavigate();
    const token = new URLSearchParams(window.location.search).get("token") || "";
    const [linkState, setLinkState] = useState<LinkState>("checking");
    const [password, setPassword] = useState("");
    const [repeat, setRepeat] = useState("");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [done, setDone] = useState(false);

    useEffect(() => {
        if (!token) {
            setLinkState("invalid");
            return;
        }
        let mounted = true;
        (async () => {
            try {
                const response = await fetch(`/api/auth/reset-password?token=${encodeURIComponent(token)}`);
                const data = (await response.json().catch(() => ({}))) as { valid?: boolean };
                if (!mounted) return;
                setLinkState(data.valid ? "valid" : "invalid");
            } catch {
                if (mounted) setLinkState("invalid");
            }
        })();
        return () => {
            mounted = false;
        };
    }, [token]);

    const submit = async (event: React.FormEvent) => {
        event.preventDefault();
        setError(null);
        if (password.length < 8) {
            setError("The new password needs at least 8 characters.");
            return;
        }
        if (password !== repeat) {
            setError("The two passwords do not match.");
            return;
        }
        setBusy(true);
        try {
            const response = await fetch("/api/auth/reset-password", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ token, newPassword: password }),
            });
            const data = (await response.json().catch(() => ({}))) as { error?: string };
            if (!response.ok) {
                setBusy(false);
                setError(
                    data.error === "link-invalid-or-expired"
                        ? "This link is used up or expired. Make a new one from Settings."
                        : data.error === "password-too-short"
                          ? "The new password needs at least 8 characters."
                          : "Could not set the new password."
                );
                if (data.error === "link-invalid-or-expired") setLinkState("invalid");
                return;
            }
            setDone(true);
        } catch {
            setBusy(false);
            setError("Could not set the new password.");
        }
    };

    return (
        <div className="lg">
            <div className="lg-card">
                <div className="lg-eyebrow">Noya X</div>
                <h1>Set a new password</h1>

                {done ? (
                    <>
                        <p className="lg-sub">Done. Every device on this account is signed out, so sign in again with the new password.</p>
                        <button className="lg-btn" onClick={() => navigate("/login")}>
                            Go to sign in
                        </button>
                    </>
                ) : linkState === "checking" ? (
                    <p className="lg-sub">Checking the link…</p>
                ) : linkState === "invalid" ? (
                    <>
                        <p className="lg-sub">
                            This link is used up or expired. Links work once, for one hour. Open Settings and make a new one.
                        </p>
                        <Link className="lg-btn" to="/login">
                            Go to sign in
                        </Link>
                    </>
                ) : (
                    <>
                        <p className="lg-sub">Pick the new password for this account. The link stops working the moment you save.</p>
                        <form onSubmit={submit} className="lg-form">
                            <label className="lg-field">
                                <span>New password</span>
                                <input
                                    type="password"
                                    value={password}
                                    onChange={(event) => setPassword(event.target.value)}
                                    autoComplete="new-password"
                                    required
                                />
                            </label>
                            <label className="lg-field">
                                <span>Repeat it</span>
                                <input
                                    type="password"
                                    value={repeat}
                                    onChange={(event) => setRepeat(event.target.value)}
                                    autoComplete="new-password"
                                    required
                                />
                            </label>
                            {error && <p className="lg-error">{error}</p>}
                            <button className="lg-btn" type="submit" disabled={busy}>
                                {busy ? "Saving…" : "Save the new password"}
                            </button>
                        </form>
                    </>
                )}
            </div>
        </div>
    );
}
