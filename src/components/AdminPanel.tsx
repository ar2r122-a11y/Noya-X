import { useEffect, useState } from "react";
import "../styles/admin.css";

interface AdminUser {
    id: string;
    email: string;
    role: string;
    is_active: number;
    daily_message_cap: number | null;
    created_at: number;
    last_login_at: number | null;
    messages: number;
    images: number;
    voice: number;
}

export default function AdminPanel() {
    const [users, setUsers] = useState<AdminUser[]>([]);
    const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
    const [busy, setBusy] = useState<string | null>(null);

    const load = async () => {
        try {
            const response = await fetch("/api/admin/users");
            if (!response.ok) {
                setStatus("error");
                return;
            }
            const data = (await response.json()) as { users?: AdminUser[] };
            setUsers(data.users ?? []);
            setStatus("ready");
        } catch {
            setStatus("error");
        }
    };

    useEffect(() => {
        void load();
    }, []);

    const patch = async (id: string, body: { isActive?: boolean; dailyCap?: number | null }) => {
        setBusy(id);
        try {
            await fetch(`/api/admin/users/${id}`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(body),
            });
            await load();
        } finally {
            setBusy(null);
        }
    };

    const totalMessages = users.reduce((sum, user) => sum + Number(user.messages ?? 0), 0);
    const totalImages = users.reduce((sum, user) => sum + Number(user.images ?? 0), 0);
    const totalVoice = users.reduce((sum, user) => sum + Number(user.voice ?? 0), 0);

    return (
        <div className="profile-section">
            <h3 className="section-label">Admin</h3>
            <p className="section-text">Accounts, today's usage and the daily message cap.</p>

            <div className="admin-totals">
                <div className="admin-total">
                    <span className="admin-total-value">{users.length}</span>
                    <span className="admin-total-label">accounts</span>
                </div>
                <div className="admin-total">
                    <span className="admin-total-value">{totalMessages}</span>
                    <span className="admin-total-label">messages today</span>
                </div>
                <div className="admin-total">
                    <span className="admin-total-value">{totalImages}</span>
                    <span className="admin-total-label">images today</span>
                </div>
                <div className="admin-total">
                    <span className="admin-total-value">{totalVoice}</span>
                    <span className="admin-total-label">voice today</span>
                </div>
            </div>

            {status === "loading" && <p className="section-text">Loading accounts…</p>}
            {status === "error" && <p className="section-text">Could not load accounts.</p>}

            {status === "ready" && (
                <div className="admin-table">
                    <div className="admin-row admin-row-head">
                        <span>Email</span>
                        <span>Role</span>
                        <span>Today</span>
                        <span>Cap</span>
                        <span>Active</span>
                    </div>
                    {users.map((user) => (
                        <div className="admin-row" key={user.id}>
                            <span className="admin-email" title={user.id}>
                                {user.email}
                            </span>
                            <span className="admin-role">{user.role}</span>
                            <span className="admin-usage">
                                {user.messages} msg · {user.images} img · {user.voice} voice
                            </span>
                            <span>
                                <input
                                    className="admin-cap"
                                    type="number"
                                    min={0}
                                    placeholder="none"
                                    defaultValue={user.daily_message_cap ?? ""}
                                    disabled={busy === user.id}
                                    onBlur={(event) => {
                                        const raw = event.target.value.trim();
                                        const next = raw === "" ? null : Number(raw);
                                        if (next !== (user.daily_message_cap ?? null)) {
                                            void patch(user.id, { dailyCap: next });
                                        }
                                    }}
                                />
                            </span>
                            <span>
                                <button
                                    className={`admin-toggle ${user.is_active ? "on" : "off"}`}
                                    disabled={busy === user.id}
                                    onClick={() => void patch(user.id, { isActive: !user.is_active })}
                                >
                                    {user.is_active ? "On" : "Off"}
                                </button>
                            </span>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
