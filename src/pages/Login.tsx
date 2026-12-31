import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuthStore } from "../lib/state/AuthStore";
import { migrateLocalData } from "../lib/state/migrateLocalData";
import { LOGIN_STRINGS, readLang, writeLang, type Lang } from "../lib/loginStrings";
import "../styles/login.css";

/** The three faces on the way in: characters from the creation flow. */
const FACES = [
    { src: "/media/cc/cc-look-warm.jpg", name: "Huda", line: 0 },
    { src: "/media/cc/cc-origin-east.jpg", name: "Layla", line: 1 },
    { src: "/media/cc/cc-look-mysterious.jpg", name: "Farida", line: 2 },
];

export default function Login() {
    const navigate = useNavigate();
    const login = useAuthStore((s) => s.login);
    const register = useAuthStore((s) => s.register);
    const error = useAuthStore((s) => s.error);

    const [lang, setLang] = useState<Lang>(readLang);
    const [mode, setMode] = useState<"login" | "register">("login");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [busy, setBusy] = useState(false);
    const [quote, setQuote] = useState(0);
    const t = LOGIN_STRINGS[lang];

    // The quote rotates, so the page is alive before anyone types.
    useEffect(() => {
        const timer = window.setInterval(() => setQuote((q) => (q + 1) % t.quotes.length), 5200);
        return () => window.clearInterval(timer);
    }, [t.quotes.length]);

    const flipLanguage = () => {
        const next: Lang = lang === "en" ? "ar" : "en";
        writeLang(next);
        setLang(next);
    };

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
        <div className="lg" dir={lang === "ar" ? "rtl" : "ltr"}>
            <div className="lg-glow" aria-hidden="true" />

            <section className="lg-stage" aria-hidden={false}>
                <div className="lg-brand">
                    <span className="lg-mark">
                        <span className="material-symbols-outlined" aria-hidden="true">auto_awesome</span>
                    </span>
                    <span className="lg-brand-name">{t.brand}</span>
                    <button className="lg-lang" type="button" onClick={flipLanguage} aria-label={t.language}>
                        <span className="material-symbols-outlined" aria-hidden="true">translate</span>
                        {t.language}
                    </button>
                </div>

                <div className="lg-faces">
                    {FACES.map((face, index) => (
                        <figure className={`lg-face lg-face-${index}`} key={face.name}>
                            <img src={face.src} alt="" loading="eager" />
                            <figcaption>{face.name}</figcaption>
                        </figure>
                    ))}
                </div>

                <h1 className="lg-headline">
                    {t.headline}
                    <span>{t.headlineAccent}</span>
                </h1>
                <p className="lg-promise">{t.promise}</p>

                <blockquote className="lg-quote">
                    <span className="lg-quote-mark" aria-hidden="true">“</span>
                    <p key={quote}>{t.quotes[quote]}</p>
                    <cite>{FACES[quote % FACES.length].name} · {t.quoteWho}</cite>
                </blockquote>

                <ul className="lg-features">
                    {t.features.map((feature) => (
                        <li key={feature}>
                            <span className="material-symbols-outlined" aria-hidden="true">check</span>
                            {feature}
                        </li>
                    ))}
                </ul>
            </section>

            <section className="lg-panel">
                <div className="lg-sheet">
                    <div className="lg-sheet-grab" aria-hidden="true" />
                    <div className="lg-tabs" role="tablist">
                        <button
                            role="tab"
                            aria-selected={mode === "login"}
                            className={mode === "login" ? "active" : ""}
                            onClick={() => setMode("login")}
                            type="button"
                        >
                            {t.signIn}
                        </button>
                        <button
                            role="tab"
                            aria-selected={mode === "register"}
                            className={mode === "register" ? "active" : ""}
                            onClick={() => setMode("register")}
                            type="button"
                        >
                            {t.createAccount}
                        </button>
                    </div>

                    <p className="lg-sub">{mode === "login" ? t.signInSub : t.createSub}</p>

                    <form onSubmit={submit} className="lg-form">
                        <label className="lg-field">
                            <span>{t.email}</span>
                            <input
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                autoComplete="email"
                                placeholder={t.emailPlaceholder}
                                required
                            />
                        </label>
                        <label className="lg-field">
                            <span>{t.password}</span>
                            <input
                                type="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                autoComplete={mode === "login" ? "current-password" : "new-password"}
                                placeholder={t.passwordPlaceholder}
                                minLength={8}
                                required
                            />
                        </label>

                        {error && (
                            <div className="lg-error" role="alert">
                                <span className="material-symbols-outlined" aria-hidden="true">error</span>
                                {t.errors[error] ?? error}
                            </div>
                        )}

                        <button className="lg-btn" type="submit" disabled={busy}>
                            {busy ? (
                                <>
                                    <span className="lg-spinner" aria-hidden="true" />
                                    {t.busy}
                                </>
                            ) : mode === "login" ? (
                                t.signIn
                            ) : (
                                t.createAccount
                            )}
                        </button>
                    </form>

                    <div className="lg-foot">
                        <button className="lg-switch" onClick={() => setMode(mode === "login" ? "register" : "login")} type="button">
                            {mode === "login" ? t.noAccount : t.hasAccount}
                        </button>
                        <span className="lg-legal">{t.legal}</span>
                    </div>
                </div>
            </section>
        </div>
    );
}
