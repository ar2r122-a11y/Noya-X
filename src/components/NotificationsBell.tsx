import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { readReminderState, waitedFor, writeReminderState, type Reminder } from "../lib/reminders";

/**
 * The bell in the top bar: reminders about a message of theirs that is still
 * waiting for an answer. Nothing here is generated - it is read from the
 * conversation this device holds.
 */
export default function NotificationsBell() {
    const navigate = useNavigate();
    const [open, setOpen] = useState(false);
    const [items, setItems] = useState<Reminder[]>([]);

    const refresh = () => setItems(readReminderState().items);

    useEffect(() => {
        refresh();
        const onChange = () => refresh();
        window.addEventListener("noya-reminders-changed", onChange);
        return () => window.removeEventListener("noya-reminders-changed", onChange);
    }, []);

    const clearAll = () => {
        const state = readReminderState();
        writeReminderState({ reminded: state.reminded, items: [] });
        setItems([]);
    };

    return (
        <div className="notif">
            <button
                className="top-navbar-btn"
                aria-label={items.length ? `Notifications, ${items.length} new` : "Notifications"}
                title="Notifications"
                type="button"
                onClick={() => setOpen((value) => !value)}
            >
                <span className="material-symbols-outlined" aria-hidden="true">
                    notifications
                </span>
                {items.length > 0 && <span className="notif-dot" aria-hidden="true" />}
            </button>

            {open && (
                <div className="notif-panel" role="dialog" aria-label="Notifications">
                    <div className="notif-head">
                        <strong>Notifications</strong>
                        {items.length > 0 && (
                            <button className="notif-clear" onClick={clearAll} type="button">
                                Clear
                            </button>
                        )}
                    </div>
                    {items.length === 0 ? (
                        <p className="notif-empty">Nothing waiting. They will show up here when a message of theirs sits unanswered for a day.</p>
                    ) : (
                        <ul className="notif-list">
                            {items.map((item) => (
                                <li key={item.id}>
                                    <button
                                        className="notif-item"
                                        type="button"
                                        onClick={() => {
                                            setOpen(false);
                                            navigate("/chat");
                                        }}
                                    >
                                        <span className="notif-title">
                                            {item.kind === "message"
                                                ? `${item.characterName} sent you a message`
                                                : `${item.characterName} is waiting for an answer`}
                                        </span>
                                        <span className="notif-body">{item.preview}</span>
                                        <span className="notif-meta">
                                            {item.kind === "message"
                                                ? "Just now"
                                                : `Waiting ${waitedFor(item.waitingSince, Date.now())}`}
                                        </span>
                                    </button>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            )}
        </div>
    );
}
