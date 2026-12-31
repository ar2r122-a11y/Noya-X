import { useEffect, useState } from "react";
import { useAuthStore } from "../lib/state/AuthStore";
import { useAppLang } from "../lib/shellStrings";
import { ACCOUNT_STRINGS } from "../lib/accountStrings";
import "../styles/account.css";

interface SessionRow {
    createdAt: number;
    current: boolean;
}

export default function AccountPanel() {
    const lang = useAppLang();
    const t = ACCOUNT_STRINGS[lang];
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
            setPasswordError(t.errShort);
            return;
        }
        if (newPassword !== confirmPassword) {
            setPasswordError(t.errMismatch);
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
                        ? t.errWrong
                        : data.error === "password-too-short"
                          ? t.errShort
                          : t.errChange
                );
                return;
            }
            setPasswordState("saved");
            setCurrentPassword("");
            setNewPassword("");
            setConfirmPassword("");
            setSessionNote(t.changedNote(data.sessionsEnded ?? 0));
            await loadSessions();
        } catch {
            setPasswordState("idle");
            setPasswordError(t.errChange);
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
        setSessionNote(data.sessionsEnded ? t.signedOutNote(data.sessionsEnded) : t.noOthersNote);
        await loadSessions();
    };

    if (!user) return null;

    const otherSessions = (sessions ?? []).filter((session) => !session.current);

    return (
        <>
            <div className="profile-section">
                <h3 className="section-label">{t.profile}</h3>
                <p className="section-text">{t.profileText}</p>
                <p className="section-text account-email" dir="ltr">{user.email}</p>
                <div className="account-row">
                    <input
                        className="account-input"
                        type="text"
                        placeholder={t.displayName}
                        value={displayName}
                        maxLength={60}
                        onChange={(event) => {
                            setDisplayName(event.target.value);
                            setProfileState("idle");
                        }}
                    />
                    <button className="account-button" onClick={() => void saveProfile()} disabled={profileState === "saving"}>
                        {profileState === "saving" ? t.saving : profileState === "saved" ? t.saved : t.save}
                    </button>
                </div>
                {profileState === "error" && <p className="account-error">{t.saveError}</p>}
            </div>

            <div className="profile-section">
                <h3 className="section-label">{t.password}</h3>
                <p className="section-text">{t.passwordText}</p>
                <div className="account-stack">
                    <input
                        className="account-input"
                        type="password"
                        placeholder={t.currentPassword}
                        autoComplete="current-password"
                        value={currentPassword}
                        onChange={(event) => setCurrentPassword(event.target.value)}
                    />
                    <input
                        className="account-input"
                        type="password"
                        placeholder={t.newPassword}
                        autoComplete="new-password"
                        value={newPassword}
                        onChange={(event) => setNewPassword(event.target.value)}
                    />
                    <input
                        className="account-input"
                        type="password"
                        placeholder={t.repeatPassword}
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
                    {passwordState === "saving" ? t.changing : passwordState === "saved" ? t.changed : t.changePassword}
                </button>
                {passwordError && <p className="account-error">{passwordError}</p>}
            </div>

            <div className="profile-section">
                <h3 className="section-label">{t.recovery}</h3>
                <p className="section-text">{t.recoveryText}</p>
                {!recoveryLink ? (
                    <button
                        className="account-button"
                        onClick={() => void makeRecoveryLink()}
                        disabled={recoveryState === "making"}
                    >
                        {recoveryState === "making" ? t.making : t.generate}
                    </button>
                ) : (
                    <>
                        <input
                            className="account-input account-link"
                            type="text"
                            readOnly
                            value={recoveryLink}
                            onFocus={(event) => event.currentTarget.select()}
                            aria-label={t.recovery}
                        />
                        <div className="account-row">
                            <button className="account-button" onClick={() => void copyRecoveryLink()}>
                                {recoveryState === "copied" ? t.copied : t.copyLink}
                            </button>
                            <button className="account-button ghost" onClick={() => void makeRecoveryLink()}>
                                {t.makeNew}
                            </button>
                        </div>
                        <p className="account-note">
                            {recoveryExpiry
                                ? t.recoveryUntil(new Date(recoveryExpiry).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }))
                                : t.recoveryOnce}
                        </p>
                    </>
                )}
                {recoveryState === "error" && <p className="account-error">{t.recoveryError}</p>}
            </div>

            <div className="profile-section">
                <h3 className="section-label">{t.devices}</h3>
                <p className="section-text">
                    {sessions === null
                        ? t.checking
                        : otherSessions.length === 0
                          ? t.onlyThis
                          : t.others(otherSessions.length)}
                </p>
                {otherSessions.length > 0 && (
                    <button className="account-button" onClick={() => void signOutOthers()}>
                        {t.signOutOthers}
                    </button>
                )}
                <button
                    className="account-button ghost"
                    onClick={async () => {
                        await logout();
                        window.location.href = "/login";
                    }}
                >
                    {t.signOutThis}
                </button>
                {sessionNote && <p className="account-note">{sessionNote}</p>}
            </div>
        </>
    );
}
