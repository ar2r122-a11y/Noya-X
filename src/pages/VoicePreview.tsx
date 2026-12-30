import { useState } from "react";
import { useNavigate } from "react-router-dom";
import "../styles/voice-preview.css";

/**
 * TEMPORARY page: pick the voice for each "How do they speak?" style.
 *
 * It is not part of the flow and nothing links to it. Each row asks the Worker
 * for the same sentence with one Fish voice id, so the same words can be
 * compared across voices. Delete this page once the ids are chosen and set as
 * FISH_VOICE_ID_SOFT / _PLAYFUL / _DIRECT / _LOW.
 */

const SENTENCE = "أنا هنا. قولي إيه اللي شاغلك، وأنا هسمعك للآخر.";

type Candidate = { id: string; name: string; note: string };

type StyleGroup = { style: string; label: string; english: string; candidates: Candidate[] };

const GROUPS: StyleGroup[] = [
    {
        style: "soft",
        label: "هادي (Soft)",
        english: "low, close, unhurried",
        candidates: [
            { id: "0b14f34a13a94ed88fe6113193749bb0", name: "فاطمة Fatima", note: "أنثى · هادية · Fish Official" },
            { id: "f56ab06c909549c0999efa80c3c62fdc", name: "سلمى Salma", note: "أنثى · واضحة · Fish Official" },
            { id: "706f61d83985440499ce9c51501153a3", name: "نورة Noura", note: "أنثى · واثقة · Fish Official" }
        ]
    },
    {
        style: "playful",
        label: "مرح (Playful)",
        english: "bright, quick",
        candidates: [
            { id: "5814f46c02f5486d9c72b31bd82217ba", name: "ليان Layan", note: "أنثى · شابة · Fish Official" },
            { id: "405bbcb793de4cbb87d1f2b913f92237", name: "هيا Haya", note: "أنثى · دافية (خليجي) · Fish Official" },
            { id: "a450104dab1d4f148101a6686ecf6f1c", name: "محمود Mahmoud", note: "ذكر · مصري · ودود · Fish Official" }
        ]
    },
    {
        style: "direct",
        label: "مباشر (Direct)",
        english: "plain, no padding",
        candidates: [
            { id: "893c2973de224346aa474f78fbe7ec6a", name: "فريدة Farida", note: "أنثى · مصري · الصوت الحالي" },
            { id: "b26519ebdcd14bec967c020c5aabc927", name: "يوسف Youssef", note: "ذكر · واضح وواثق · Fish Official" },
            { id: "ca2e8fd4e045468da050957a1818c7a9", name: "أمين Amine", note: "ذكر · شاب · Fish Official" }
        ]
    },
    {
        style: "low",
        label: "واطي (Low)",
        english: "quiet, deliberate",
        candidates: [
            { id: "7369e47ffa82437093d498b25af3bf24", name: "فوزية Fawzia", note: "أنثى · مصري · شخصية · Fish Official" },
            { id: "8522b905c9d047b6b7ecf5f24aa10cb8", name: "عمر Omar", note: "ذكر · هادي · Fish Official" },
            { id: "4d4e7fe1c3034ce6a36cf0eaec905ac3", name: "خالد Khalid", note: "ذكر · متوسط العمر · دافي · Fish Official" }
        ]
    }
];

const CURRENT_DEFAULT = "893c2973de224346aa474f78fbe7ec6a";

let player: HTMLAudioElement | null = null;

export default function VoicePreview() {
    const navigate = useNavigate();
    const [status, setStatus] = useState<Record<string, string>>({});
    const [playing, setPlaying] = useState<string | null>(null);

    const play = async (key: string, style: string | undefined, voice: string | undefined) => {
        setStatus((s) => ({ ...s, [key]: "بيحمّل…" }));
        try {
            if (player) {
                player.pause();
                player = null;
            }
            const response = await fetch("/api/ai/speech", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ text: SENTENCE, voiceStyle: style, voice, provider: "fish" })
            });
            if (!response.ok) {
                const detail = await response.text().catch(() => "");
                setStatus((s) => ({ ...s, [key]: `خطأ ${response.status}: ${detail.slice(0, 400)}` }));
                return;
            }
            const blob = await response.blob();
            if (!blob.size) {
                setStatus((s) => ({ ...s, [key]: "ملف فاضي" }));
                return;
            }
            const url = URL.createObjectURL(blob);
            const audio = new Audio(url);
            player = audio;
            audio.onended = () => {
                URL.revokeObjectURL(url);
                setPlaying((p) => (p === key ? null : p));
            };
            setStatus((s) => ({ ...s, [key]: `تمام (${Math.round(blob.size / 1024)} ك)` }));
            setPlaying(key);
            await audio.play();
        } catch (error) {
            setStatus((s) => ({ ...s, [key]: error instanceof Error ? error.message : "فشل" }));
            setPlaying(null);
        }
    };

    const row = (key: string, title: string, note: string, style?: string, voice?: string) => (
        <div key={key} className="vp-row">
            <button className="vp-play" onClick={() => void play(key, style, voice)}>
                {playing === key ? "■" : "▶"}
            </button>
            <div className="vp-meta">
                <strong>{title}</strong>
                <span>{note}</span>
                <code>{voice ?? "default"}</code>
            </div>
            <span className="vp-status">{status[key] ?? ""}</span>
        </div>
    );

    return (
        <div className="vp" dir="rtl">
            <div className="vp-head">
                <button className="cc-back" onClick={() => navigate("/home")} aria-label="Back">
                    <span className="material-symbols-outlined" aria-hidden="true">arrow_back</span>
                </button>
                <div>
                    <div className="cc-eyebrow">صفحة مؤقتة للتجربة</div>
                    <h1>اختار صوت كل نوع</h1>
                </div>
            </div>

            <p className="vp-lead">
                كل نوع بيقول نفس الجملة: «{SENTENCE}»
                <br />
                دوس ▶ على أي صوت، وقولي اسم الصوت اللي يعجبك لكل نوع (أو رقمه).
                <br />
                <small>كل نوع ليه ٣ أصوات، كلهم من Fish Official. دوس على أي واحد واسمعه.</small>
            </p>

            <section className="vp-group">
                <h2>الصوت الحالي (Farida)</h2>
                <p className="vp-note">ده اللي كل الشخصيات بتتكلم بيه دلوقتي، للمقارنة.</p>
                {row("default", "Farida — الافتراضي", "أنثى · مصري · بدون نوع صوت", undefined, undefined)}
            </section>

            {GROUPS.map((group) => (
                <section className="vp-group" key={group.style}>
                    <h2>
                        {group.label} <span className="vp-en">{group.english}</span>
                    </h2>
                    {group.candidates.map((candidate) =>
                        row(`${group.style}-${candidate.id}`, candidate.name, candidate.note, group.style, candidate.id)
                    )}
                </section>
            ))}

            <p className="vp-foot">
                ملاحظة: الصوت هو اللي بيفرق بين الأنواع (مش السرعة — موديل Fish المجاني بيرفض تغيير السرعة). لو صوت عاجبك في نوع تاني قولي.
            </p>
        </div>
    );
}
