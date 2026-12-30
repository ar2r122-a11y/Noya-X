import { useEffect, useState } from "react";
import { useAuthStore } from "../lib/state/AuthStore";
import "../styles/account.css";

interface SessionRow {
    createdAt: number;
    current: boolean;
}

export default function AccountPanel() {
    const { user, logout } = useAuthStore();
    const [displayName, setDisplayName] = useState("");
    const [profileState, setProfileState] = useState<"idle" | "saving" | "saved" | "error">("idle");

    const [currentPassword, setCurrentPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [passwordState, setPasswordState] = useState<"idle" | "saving" | "saved">("idle");
    const [passwordError, setPasswordError] = useState<string | null>(null);

    const [sessions, setSessions] = useState<SessionRow[] | null>(null);
    const [sessionNote, setSessionNote] = useState<string | null>(null);

    const [recoveryLink, setRecoveryLink] = useState<string | null>(null);
    const [recoveryExpiry, setRecoveryExpiry] = useState<number | null>(null);
    const [recoveryState, setRecoveryState] = useState<"idle" | "making" | "copied" | "error">("idle");

    const loadSessions = async () => {
        try {
            const response = await fetch("/api/account/sessions");
            if (!response.ok) {
                setSessions([]);
                return;
            }
            const data = (await response.json()) as { sessions?: SessionRow[] };
            setSessions(data.sessions ?? []);
        } catch {
            setSessions([]);
        }
    };

    useEffect(() => {
        void loadSessions();
    }, []);

    useEffect(() => {
        if (user?.displayName) setDisplayName(user.displayName);
    }, [user?.displayName]);

    const saveProfile = async () => {
        setProfileState("saving");
        try {
            const response = await fetch("/api/account/profile", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ displayName }),
            });
            setProfileState(response.ok ? "saved" : "error");
        } catch {
            setProfileState("error");
        }
    };

    const changePassword = async () => {
        setPasswordError(null);
        if (newPassword.length < 8) {
            setPasswordError("New password needs at least 8 characters.");
            return;
        }
        if (newPassword !== confirmPassword) {
            setPasswordError("The two new passwords do not match.");
            return;
        }
        setPasswordState("saving");
        try {
            const response = await fetch("/api/account/password", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ currentPassword, newPassword }),
            });
            const data = (await response.json().catch(() => ({}))) as { error?: string; sessionsEnded?: number };
            if (!response.ok) {
                setPasswordState("idle");
                setPasswordError(
                    data.error === "wrong-password"
                        ? "That current password is not right."
                        : data.error === "password-too-short"
                          ? "New password needs at least 8 characters."
                          : "Could not change the password."
                );
                return;
            }
            setPasswordState("saved");
            setCurrentPassword("");
            setNewPassword("");
            setConfirmPassword("");
            setSessionNote(
                data.sessionsEnded
                    ? `Password changed. ${data.sessionsEnded} other device${data.sessionsEnded === 1 ? "" : "s"} signed out.`
                    : "Password changed."
            );
            await loadSessions();
        } catch {
            setPasswordState("idle");
            setPasswordError("Could not change the password.");
        }
    };

    const makeRecoveryLink = async () => {
        setRecoveryState("making");
        try {
            const response = await fetch("/api/account/recovery-link", { method: "POST" });
            const data = (await response.json().catch(() => ({}))) as { url?: string; expiresAt?: number };
            if (!response.ok || !data.url) {
                setRecoveryState("error");
                return;
            }
            setRecoveryLink(data.url);
            setRecoveryExpiry(data.expiresAt ?? null);
            setRecoveryState("idle");
        } catch {
            setRecoveryState("error");
        }
    };

    const copyRecoveryLink = async () => {
        if (!recoveryLink) return;
        try {
            await navigator.clipboard.writeText(recoveryLink);
            setRecoveryState("copied");
        } catch {
            setRecoveryState("error");
        }
    };

    const signOutOthers = async () => {
        const response = await fetch("/api/account/sessions/revoke", { method: "POST" });
        const data = (await response.json().catch(() => ({}))) as { sessionsEnded?: number };
        setSessionNote(
            data.sessionsEnded ? `${data.sessionsEnded} device${data.sessionsEnded === 1 ? "" : "s"} signed out.` : "No other devices were signed in."
        );
        await loadSessions();
    };

    if (!user) return null;

    const otherSessions = (sessions ?? []).filter((session) => !session.current);

    return (
        <>
            <div className="profile-section">
                <h3 className="section-label">Profile</h3>
                <p className="section-text">The name this account shows. Your email is {user.email}.</p>
                <div className="account-row">
                    <input
                        className="account-input"
                        type="text"
                        placeholder="Display name"
                        value={displayName}
                        maxLength={60}
                        onChange={(event) => {
                            setDisplayName(event.target.value);
                            setProfileState("idle");
                        }}
                    />
                    <button className="account-button" onClick={() => void saveProfile()} disabled={profileState === "saving"}>
                        {profileState === "saving" ? "Saving…" : profileState === "saved" ? "Saved" : "Save"}
                    </button>
                </div>
                {profileState === "error" && <p className="account-error">Could not save the name.</p>}
            </div>

            <div className="profile-section">
                <h3 className="section-label">Password</h3>
                <p className="section-text">Changing it signs out every other device.</p>
                <div className="account-stack">
                    <input
                        className="account-input"
                        type="password"
                        placeholder="Current password"
                        autoComplete="current-password"
                        value={currentPassword}
                        onChange={(event) => setCurrentPassword(event.target.value)}
                    />
                    <input
                        className="account-input"
                        type="password"
                        placeholder="New password (8+ characters)"
                        autoComplete="new-password"
                        value={newPassword}
                        onChange={(event) => setNewPassword(event.target.value)}
                    />
                    <input
                        className="account-input"
                        type="password"
                        placeholder="Repeat the new password"
                        autoComplete="new-password"
                        value={confirmPassword}
                        onChange={(event) => setConfirmPassword(event.target.value)}
                    />
                </div>
                <button
                    className="account-button"
                    onClick={() => void changePassword()}
                    disabled={passwordState === "saving" || !currentPassword || !newPassword}
                >
                    {passwordState === "saving" ? "Changing…" : passwordState === "saved" ? "Changed" : "Change password"}
                </button>
                {passwordError && <p className="account-error">{passwordError}</p>}
            </div>

            <div className="profile-section">
                <h3 className="section-label">Recovery link</h3>
                <p className="section-text">
                    For when the password is gone. Make a link, keep it somewhere safe, and open it to set a new password.
                    It works once, for one hour. It is never emailed, and it never contains the password itself.
                </p>
                {!recoveryLink ? (
                    <button
                        className="account-button"
                        onClick={() => void makeRecoveryLink()}
                        disabled={recoveryState === "making"}
                    >
                        {recoveryState === "making" ? "Making the link…" : "Generate recovery link"}
                    </button>
                ) : (
                    <>
                        <input
                            className="account-input account-link"
                            type="text"
                            readOnly
                            value={recoveryLink}
                            onFocus={(event) => event.currentTarget.select()}
                            aria-label="Recovery link"
                        />
                        <div className="account-row">
                            <button className="account-button" onClick={() => void copyRecoveryLink()}>
                                {recoveryState === "copied" ? "Copied" : "Copy link"}
                            </button>
                            <button className="account-button ghost" onClick={() => void makeRecoveryLink()}>
                                Make a new one
                            </button>
                        </div>
                        <p className="account-note">
                            {recoveryExpiry
                                ? `Good until ${new Date(recoveryExpiry).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}, once.`
                                : "Good for one hour, once."}
                        </p>
                    </>
                )}
                {recoveryState === "error" && <p className="account-error">Could not make the link. Try again.</p>}
            </div>

            <div className="profile-section">
                <h3 className="section-label">Devices</h3>
                <p className="section-text">
                    {sessions === null
                        ? "Checking signed-in devices…"
                        : otherSessions.length === 0
                          ? "Only this device is signed in."
                          : `${otherSessions.length} other device${otherSessions.length === 1 ? "" : "s"} signed in.`}
                </p>
                {otherSessions.length > 0 && (
                    <button className="account-button" onClick={() => void signOutOthers()}>
                        Sign out other devices
                    </button>
                )}
                <button
                    className="account-button ghost"
                    onClick={async () => {
                        await logout();
                        window.location.href = "/login";
                    }}
                >
                    Sign out of this device
                </button>
                {sessionNote && <p className="account-note">{sessionNote}</p>}
            </div>
        </>
    );
}
