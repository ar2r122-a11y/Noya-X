import clsx from "clsx";

export default function TopNavbar() {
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
                    type="button"
                >
                    <span className="material-symbols-outlined" aria-hidden="true">
                        settings
                    </span>
                </button>
                <div className="top-navbar-avatar" role="img" aria-label="User profile">
                    <img
                        src="https://lh3.googleusercontent.com/aida-public/AB6AXuAsDfSWNI-TA99-n6GPL8m6b77IoVzDRUierjyt4uQ60iLNsGyRXL7IAUOFk1xOY6nVK8GH-ggZijFVCea5RNZKNhJAU7iU88DZeL6dE0RSd1o6f25zWpIz1lsVXzNMENQPYszQy0T13elmwX8-wCiEFN-YjbViqt6zL0S97dsEXt68bjIKnvLC3eJ8m7pigC7LhH7gX5nnMLw5KuSTg48hzPPdKjMJM7p9ow48AT79eU0CoDvX2noh4w"
                        alt=""
                        loading="lazy"
                    />
                </div>
            </div>
        </header>
    );
}
