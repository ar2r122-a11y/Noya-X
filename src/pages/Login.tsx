import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuthStore } from "../lib/state/AuthStore";
import { migrateLocalData } from "../lib/state/migrateLocalData";
import { LOGIN_STRINGS, readLang, writeLang, type Lang } from "../lib/loginStrings";
import "../styles/login.css";

/** The faces the app opens with: one cast, the same three everywhere. */
const CAST = [
    { name: "Huda", src: "/media/cc/cc-look-warm.jpg" },
    { name: "Layla", src: "/media/cc/cc-origin-east.jpg" },
    { name: "Farida", src: "/media/cc/cc-look-mysterious.jpg" },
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

    useEffect(() => {
        const timer = window.setInterval(() => setQuote((q) => (q + 1) % t.quotes.length), 5600);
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

    const speaker = CAST[quote % CAST.length];

    return (
        <div className="lg" dir={lang === "ar" ? "rtl" : "ltr"}>
            <div className="lg-grain" aria-hidden="true" />
            <div className="lg-glow" aria-hidden="true" />

            <header className="lg-top">
                <span className="lg-mark">
                    <span className="material-symbols-outlined" aria-hidden="true">auto_awesome</span>
                </span>
                <span className="lg-wordmark">{t.brand}</span>
                <button className="lg-lang" type="button" onClick={flipLanguage} aria-label={t.language}>
                    <span className="material-symbols-outlined" aria-hidden="true">translate</span>
                    {t.language}
                </button>
            </header>

            <main className="lg-main">
                <section className="lg-stage">
                    <div className="lg-faces" aria-hidden="true">
                        {CAST.map((face, index) => (
                            <figure className={`lg-face lg-face-${index}`} key={face.name}>
                                <img src={face.src} alt="" />
                                <figcaption>{t.names[face.name] ?? face.name}</figcaption>
                            </figure>
                        ))}
                    </div>

                    <h1 className="lg-headline">{t.headline}</h1>
                    <p className="lg-promise">{t.promise}</p>

                    {/* The best thing on the page: one of them is already talking. */}
                    <blockquote className="lg-quote">
                        <img className="lg-quote-face" src={speaker.src} alt="" aria-hidden="true" />
                        <div className="lg-quote-body">
                            <p key={quote}>{t.quotes[quote]}</p>
                            <cite>
                                {t.names[speaker.name] ?? speaker.name} · {t.quoteWho}
                            </cite>
                        </div>
                    </blockquote>
                </section>

                <section className="lg-panel">
                    <div className="lg-sheet">
                        <h2 className="lg-sheet-title">{mode === "login" ? t.sheetTitle.login : t.sheetTitle.register}</h2>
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

                        <p className="lg-trust">{t.legal}</p>

                        <button
                            className="lg-switch"
                            onClick={() => setMode(mode === "login" ? "register" : "login")}
                            type="button"
                        >
                            {mode === "login" ? t.noAccount : t.hasAccount}
                        </button>
                    </div>
                </section>
            </main>
        </div>
    );
}
