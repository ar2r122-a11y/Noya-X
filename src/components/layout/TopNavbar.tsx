import clsx from "clsx";
import { useNavigate } from "react-router-dom";

export default function TopNavbar() {
    const navigate = useNavigate();
    return (
        <header className="top-navbar">
            <div className="top-navbar-search">
                <input
                    type="text"
                    placeholder="Search characters, stories, or memories..."
                    aria-label="Search"
                />
                <span className="material-symbols-outlined search-icon" aria-hidden="true">
                    search
                </span>
            </div>

            <div className="top-navbar-actions">
                <button
                    className="top-navbar-btn"
                    aria-label="Notifications"
                    type="button"
                >
                    <span className="material-symbols-outlined" aria-hidden="true">
                        notifications
                    </span>
                </button>
                <button
                    className="top-navbar-btn"
                    aria-label="Settings"
                    title="Settings"
                    type="button"
                    onClick={() => navigate("/settings")}
                >
                    <span className="material-symbols-outlined" aria-hidden="true">
                        settings
                    </span>
                </button>
                <button
                    className="top-navbar-avatar"
                    aria-label="Account"
                    title="Account"
                    type="button"
                    onClick={() => navigate("/settings")}
                >
                    <img
                        src="https://lh3.googleusercontent.com/aida-public/AB6AXuAsDfSWNI-TA99-n6GPL8m6b77IoVzDRUierjyt4uQ60iLNsGyRXL7IAUOFk1xOY6nVK8GH-ggZijFVCea5RNZKNhJAU7iU88DZeL6dE0RSd1o6f25zWpIz1lsVXzNMENQPYszQy0T13elmwX8-wCiEFN-YjbViqt6zL0S97dsEXt68bjIKnvLC3eJ8m7pigC7LhH7gX5nnMLw5KuSTg48hzPPdKjMJM7p9ow48AT79eU0CoDvX2noh4w"
                        alt=""
                        loading="lazy"
                    />
                </button>
            </div>
        </header>
    );
}
