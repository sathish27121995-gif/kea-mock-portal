import { useEffect, useState, type ReactNode } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
type Q = {
  subject: string;
  en: string;
  kn: string;
  options: string[];
  optionsKn: string[];
  answer: number;
  why: string;
  whyKn: string;
};
const qs: Q[] = [{
  subject: "Indian Polity",
  en: "Which Article guarantees the Right to Life and Personal Liberty?",
  kn: "ಜೀವಿಸುವ ಹಕ್ಕು ಮತ್ತು ವೈಯಕ್ತಿಕ ಸ್ವಾತಂತ್ರ್ಯವನ್ನು ಯಾವ ವಿಧಿಯು ಖಾತರಿಪಡಿಸುತ್ತದೆ?",
  options: ["Article 14", "Article 19", "Article 21", "Article 32"],
  optionsKn: ["ವಿಧಿ 14", "ವಿಧಿ 19", "ವಿಧಿ 21", "ವಿಧಿ 32"],
  answer: 2,
  why: "Article 21 protects life and personal liberty.",
  whyKn: "ವಿಧಿ 21 ಜೀವ ಮತ್ತು ವೈಯಕ್ತಿಕ ಸ್ವಾತಂತ್ರ್ಯವನ್ನು ರಕ್ಷಿಸುತ್ತದೆ."
}, {
  subject: "Karnataka GK",
  en: "Who is popularly known as Rashtrakavi in Karnataka?",
  kn: "ಕರ್ನಾಟಕದಲ್ಲಿ ರಾಷ್ಟ್ರಕವಿ ಎಂದು ಪ್ರಸಿದ್ಧರಾದವರು ಯಾರು?",
  options: ["D. R. Bendre", "Kuvempu", "Masti", "G. S. Shivarudrappa"],
  optionsKn: ["ಡಿ. ಆರ್. ಬೇಂದ್ರೆ", "ಕುವೆಂಪು", "ಮಾಸ್ತಿ", "ಜಿ. ಎಸ್. ಶಿವರುದ್ರಪ್ಪ"],
  answer: 1,
  why: "Kuvempu (K. V. Puttappa) was honoured with the title Rashtrakavi.",
  whyKn: "ಕುವೆಂಪು ಅವರಿಗೆ ರಾಷ್ಟ್ರಕವಿ ಎಂಬ ಬಿರುದು ನೀಡಲಾಗಿದೆ."
}, {
  subject: "Indian History",
  en: "The Dandi March of 1930 was associated with which movement?",
  kn: "1930ರ ದಂಡಿ ಯಾತ್ರೆಯು ಯಾವ ಚಳವಳಿಗೆ ಸಂಬಂಧಿಸಿದೆ?",
  options: ["Quit India", "Non-Cooperation", "Civil Disobedience", "Swadeshi"],
  optionsKn: ["ಭಾರತ ಬಿಟ್ಟು ತೊಲಗಿ", "ಅಸಹಕಾರ", "ನಾಗರಿಕ ಅವಿಧೇಯತೆ", "ಸ್ವದೇಶಿ"],
  answer: 2,
  why: "The Salt March launched the Civil Disobedience Movement.",
  whyKn: "ಉಪ್ಪಿನ ಸತ್ಯಾಗ್ರಹವು ನಾಗರಿಕ ಅವಿಧೇಯತಾ ಚಳವಳಿಗೆ ಚಾಲನೆ ನೀಡಿತು."
}, {
  subject: "Geography",
  en: "Which major Indian river flows westward into the Arabian Sea?",
  kn: "ಪಶ್ಚಿಮಕ್ಕೆ ಹರಿದು ಅರಬ್ಬಿ ಸಮುದ್ರ ಸೇರುವ ಪ್ರಮುಖ ನದಿ ಯಾವುದು?",
  options: ["Godavari", "Krishna", "Narmada", "Mahanadi"],
  optionsKn: ["ಗೋದಾವರಿ", "ಕೃಷ್ಣಾ", "ನರ್ಮದಾ", "ಮಹಾನದಿ"],
  answer: 2,
  why: "The Narmada flows west through a rift valley.",
  whyKn: "ನರ್ಮದಾ ನದಿಯು ಬಿರುಕು ಕಣಿವೆಯ ಮೂಲಕ ಪಶ್ಚಿಮಕ್ಕೆ ಹರಿಯುತ್ತದೆ."
}, {
  subject: "Computer Knowledge",
  en: "What is the full form of CPU?",
  kn: "CPU ಯ ಪೂರ್ಣ ರೂಪ ಯಾವುದು?",
  options: ["Central Processing Unit", "Computer Primary Unit", "Central Program Utility", "Control Processing User"],
  optionsKn: ["ಸೆಂಟ್ರಲ್ ಪ್ರೊಸೆಸಿಂಗ್ ಯುನಿಟ್", "ಕಂಪ್ಯೂಟರ್ ಪ್ರೈಮರಿ ಯುನಿಟ್", "ಸೆಂಟ್ರಲ್ ಪ್ರೋಗ್ರಾಂ ಯುಟಿಲಿಟಿ", "ಕಂಟ್ರೋಲ್ ಪ್ರೊಸೆಸಿಂಗ್ ಯೂಸರ್"],
  answer: 0,
  why: "CPU stands for Central Processing Unit.",
  whyKn: "CPU ಎಂದರೆ Central Processing Unit."
}, {
  subject: "Karnataka GK",
  en: "What is the capital of Karnataka?",
  kn: "ಕರ್ನಾಟಕದ ರಾಜಧಾನಿ ಯಾವುದು?",
  options: ["Mysuru", "Belagavi", "Bengaluru", "Kalaburagi"],
  optionsKn: ["ಮೈಸೂರು", "ಬೆಳಗಾವಿ", "ಬೆಂಗಳೂರು", "ಕಲಬುರಗಿ"],
  answer: 2,
  why: "Bengaluru is the capital city of Karnataka.",
  whyKn: "ಬೆಂಗಳೂರು ಕರ್ನಾಟಕದ ರಾಜಧಾನಿಯಾಗಿದೆ."
}, {
  subject: "Indian Polity",
  en: "Which institution is regarded as the guardian of the Constitution?",
  kn: "ಸಂವಿಧಾನದ ರಕ್ಷಕ ಎಂದು ಯಾವ ಸಂಸ್ಥೆಯನ್ನು ಕರೆಯಲಾಗುತ್ತದೆ?",
  options: ["Parliament", "Supreme Court", "Election Commission", "NITI Aayog"],
  optionsKn: ["ಸಂಸತ್ತು", "ಸುಪ್ರೀಂ ಕೋರ್ಟ್", "ಚುನಾವಣಾ ಆಯೋಗ", "ನೀತಿ ಆಯೋಗ"],
  answer: 1,
  why: "The Supreme Court safeguards the Constitution through judicial review.",
  whyKn: "ನ್ಯಾಯಾಂಗ ಪರಿಶೀಲನೆಯ ಮೂಲಕ ಸುಪ್ರೀಂ ಕೋರ್ಟ್ ಸಂವಿಧಾನವನ್ನು ರಕ್ಷಿಸುತ್ತದೆ."
}, {
  subject: "English",
  en: "Choose the correctly spelt word.",
  kn: "ಸರಿಯಾದ ಕಾಗುಣಿತ ಹೊಂದಿರುವ ಇಂಗ್ಲಿಷ್ ಪದವನ್ನು ಆಯ್ಕೆಮಾಡಿ.",
  options: ["Accomodation", "Acommodation", "Accommodation", "Accommadation"],
  optionsKn: ["Accomodation", "Acommodation", "Accommodation", "Accommadation"],
  answer: 2,
  why: "Accommodation is spelt with double c and double m.",
  whyKn: "Accommodation ಪದದಲ್ಲಿ ಎರಡು c ಮತ್ತು ಎರಡು m ಅಕ್ಷರಗಳಿವೆ."
}];
const papers = {
  "Paper 1 · General Knowledge": ["Indian History", "Geography", "Indian Polity", "Indian Economy", "General Science", "Karnataka GK", "Current Affairs"],
  "Paper 2 · Languages & Computer": ["General Kannada", "English", "Computer Knowledge"],
  "Kannada Qualifying Test": ["Kannada Grammar", "Kannada Literature", "Comprehension", "Translation"]
};
const nav = [{
  id: "dashboard",
  label: "Dashboard",
  icon: "⌂"
}, {
  id: "pyq",
  label: "Previous Papers",
  icon: "▤"
}, {
  id: "mock",
  label: "Full Mock Tests",
  icon: "◷"
}, {
  id: "practice",
  label: "Subject Practice",
  icon: "▦"
}, {
  id: "notes",
  label: "Study Notes",
  icon: "▧"
}, {
  id: "mistakes",
  label: "My Mistakes",
  icon: "◎"
}, {
  id: "performance",
  label: "Performance",
  icon: "↗"
}, {
  id: "admin",
  label: "Question Import",
  icon: "＋"
}];
const cls = (...a: (string | false | undefined)[]) => a.filter(Boolean).join(" ");
function Btn({
  children,
  onClick,
  kind = "blue",
  disabled = false
}: {
  children: ReactNode;
  onClick?: () => void;
  kind?: "blue" | "light" | "line";
  disabled?: boolean;
}) {
  const c = kind === "blue" ? "bg-[#2856A5] text-white hover:bg-[#204887]" : kind === "light" ? "bg-slate-100 text-slate-700 hover:bg-slate-200" : "border border-slate-200 bg-white text-slate-700 hover:border-blue-300";
  return <button disabled={disabled} onClick={onClick} className={cls("rounded-xl px-4 py-2.5 text-sm font-bold transition disabled:opacity-40", c)}>{children}</button>;
}
function Panel({
  children,
  className = ""
}: {
  children: ReactNode;
  className?: string;
}) {
  return <section className={cls("rounded-2xl border border-slate-200 bg-white shadow-sm", className)}>{children}</section>;
}
type BankSubject = { id: string; paper: string; slug: string; name: { en?: string; kn?: string }; sort_order: number; active: boolean };
type BankQuestion = {
  id: string;
  exam: string;
  paper: string;
  subject_id: string;
  question_text: { en?: string; kn?: string };
  options: Array<{ en?: string; kn?: string }>;
  source_type: string;
  source_year: number | null;
  source_exam: string | null;
  source_paper: string | null;
  status: string;
  created_at: string;
};
type AcademyProps = { userRole: "admin" | "student"; displayName?: string; onSignOut?: () => void | Promise<unknown>; supabaseClient: SupabaseClient };
export const KEAFDASDAAcademy = ({ userRole, displayName = "Student", onSignOut, supabaseClient }: AcademyProps) => {
  const visibleNav = userRole === "admin" ? nav : nav.filter(x => x.id !== "admin");
  const [page, setPage] = useState("dashboard");
  const [bankSubjects, setBankSubjects] = useState<BankSubject[]>([]);
  const [bankQuestions, setBankQuestions] = useState<BankQuestion[]>([]);
  const [bankLoading, setBankLoading] = useState(true);
  const [bankError, setBankError] = useState("");
  const [importBusy, setImportBusy] = useState(false);
  const loadBank = async () => {
    setBankLoading(true);
    setBankError("");
    const [subjectResult, questionResult] = await Promise.all([
      supabaseClient.from("subjects").select("id, paper, slug, name, sort_order, active").eq("active", true).order("sort_order", { ascending: true }),
      supabaseClient.from("questions").select("id, exam, paper, subject_id, question_text, options, source_type, source_year, source_exam, source_paper, status, created_at").order("created_at", { ascending: false }).limit(1000)
    ]);
    if (subjectResult.error || questionResult.error) {
      setBankError(subjectResult.error?.message || questionResult.error?.message || "Could not load the question bank.");
    } else {
      const subjects = (subjectResult.data || []) as BankSubject[];
      const questions = (questionResult.data || []) as BankQuestion[];
      setBankSubjects(subjects);
      setBankQuestions(questions);
      setPicked(current => current.length ? current : subjects.filter(s => s.paper === "paper1").slice(0, 4).map(s => s.slug));
    }
    setBankLoading(false);
  };
  useEffect(() => {
    void loadBank();
  }, [supabaseClient]);
  const paperCode = paper.startsWith("Paper 1") ? "paper1" : paper.startsWith("Paper 2") ? "paper2" : "kannada_qualifying";
  const subjectsForPaper = bankSubjects.filter(s => s.paper === paperCode);
  const selectedSubjects = subjectsForPaper.filter(s => picked.includes(s.slug));
  const selectedQuestionCount = bankQuestions.filter(q => q.paper === paperCode && picked.includes(bankSubjects.find(s => s.id === q.subject_id)?.slug || "")).length;
  const publishedQuestionCount = bankQuestions.filter(q => q.status === "published").length;
  const draftQuestionCount = bankQuestions.filter(q => q.status === "draft").length;
  const pyqQuestions = bankQuestions.filter(q => q.source_type === "official_pyq");
  const [paper, setPaper] = useState<keyof typeof papers>("Paper 1 · General Knowledge");
  const [lang, setLang] = useState("Bilingual");
  const [mode, setMode] = useState("Practice");
  const [count, setCount] = useState(25);
  const [picked, setPicked] = useState(["Indian History", "Geography", "Indian Polity", "Karnataka GK"]);
  const [running, setRunning] = useState(false);
  const [done, setDone] = useState(false);
  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [marked, setMarked] = useState<number[]>([]);
  const [time, setTime] = useState(90 * 60);
  const [showExplain, setShowExplain] = useState(false);
  const [resolved, setResolved] = useState<number[]>([]);
  const [note, setNote] = useState("");
  const [json, setJson] = useState('[\\n  {\\n    "exam": "FDA",\\n    "paper": "paper1",\\n    "subject_slug": "polity",\\n    "question_text": { "en": "Which Article guarantees the Right to Life and Personal Liberty?", "kn": "ಜೀವಿಸುವ ಹಕ್ಕು ಮತ್ತು ವೈಯಕ್ತಿಕ ಸ್ವಾತಂತ್ರ್ಯವನ್ನು ಯಾವ ವಿಧಿಯು ಖಾತರಿಪಡಿಸುತ್ತದೆ?" },\\n    "options": [\\n      { "en": "Article 14", "kn": "ವಿಧಿ 14" },\\n      { "en": "Article 19", "kn": "ವಿಧಿ 19" },\\n      { "en": "Article 21", "kn": "ವಿಧಿ 21" },\\n      { "en": "Article 32", "kn": "ವಿಧಿ 32" }\\n    ],\\n    "correct_option": 2,\\n    "difficulty": "moderate",\\n    "source_type": "mock",\\n    "source_year": null,\\n    "source_exam": "KEA",\\n    "source_paper": "FDA Paper 1",\\n    "source_reference": "",\\n    "explanation": { "en": "Article 21 protects life and personal liberty.", "kn": "ವಿಧಿ 21 ಜೀವ ಮತ್ತು ವೈಯಕ್ತಿಕ ಸ್ವಾತಂತ್ರ್ಯವನ್ನು ರಕ್ಷಿಸುತ್ತದೆ." },\\n    "status": "draft"\\n  }\\n]');
  const [imported, setImported] = useState(0);
  const question = qs[idx % qs.length];
  const n = Math.min(count, qs.length);
  const correct = Object.keys(answers).filter(k => answers[Number(k)] === qs[Number(k) % qs.length].answer).length;
  const wrong = Object.keys(answers).length - correct;
  const skipped = Math.max(0, n - Object.keys(answers).length);
  const score = correct - wrong * .25;
  const accuracy = Math.round(Math.max(0, score) / n * 100);
  useEffect(() => {
    if (!running || done || mode !== "Exam") return;
    const id = window.setInterval(() => setTime(t => {
      if (t <= 1) {
        window.clearInterval(id);
        setRunning(false);
        setDone(true);
        return 0;
      }
      return t - 1;
    }), 1000);
    return () => window.clearInterval(id);
  }, [running, done, mode]);
  const timer = String(Math.floor(time / 60)).padStart(2, "0") + ":" + String(time % 60).padStart(2, "0");
  const start = () => {
    setAnswers({});
    setMarked([]);
    setIdx(0);
    setDone(false);
    setShowExplain(false);
    setTime(mode === "Exam" ? Math.max(count, 15) * 54 : 90 * 60);
    setRunning(true);
    setPage("mock");
  };
  const toggle = (s: string) => setPicked(v => v.includes(s) ? v.filter(x => x !== s) : [...v, s]);
  const setup = () => <Panel className="p-5 md:p-6">
  <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><div><h3 className="text-lg font-extrabold text-slate-900">Configure your test</h3><p className="mt-1 text-sm text-slate-500">Select paper, language, questions and mode.</p></div><span className="rounded-full bg-blue-50 px-3 py-1.5 text-xs font-bold text-[#2856A5]">FDA priority · SDA foundation</span></div>
  <div className="grid gap-5 md:grid-cols-2">
   <div><label className="mb-2 block text-[11px] font-extrabold uppercase tracking-wider text-slate-500">01 · Select paper</label><div className="space-y-2">{Object.keys(papers).map(p => <button key={p} onClick={() => {
            setPaper(p as keyof typeof papers);
            const nextPaper = p.startsWith("Paper 1") ? "paper1" : p.startsWith("Paper 2") ? "paper2" : "kannada_qualifying";
            setPicked(bankSubjects.filter(s => s.paper === nextPaper).slice(0, 4).map(s => s.slug));
          }} className={cls("w-full rounded-xl border px-3 py-3 text-left text-sm font-bold", paper === p ? "border-[#2856A5] bg-blue-50 text-[#2856A5]" : "border-slate-200 text-slate-600")}>{paper === p ? "◉" : "○"}　{p}</button>)}</div></div>
   <div className="space-y-5">
    <div><label className="mb-2 block text-[11px] font-extrabold uppercase tracking-wider text-slate-500">02 · Language</label><div className="grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1">{["English", "ಕನ್ನಡ", "Bilingual"].map(x => <button key={x} onClick={() => setLang(x)} className={cls("rounded-lg px-2 py-2.5 text-xs font-bold", lang === x ? "bg-white text-[#2856A5] shadow-sm" : "text-slate-500")}>{x}</button>)}</div></div>
    <div><label className="mb-2 block text-[11px] font-extrabold uppercase tracking-wider text-slate-500">03 · Number of questions</label><div className="grid grid-cols-4 gap-2">{[10, 25, 50, 100].map(x => <button key={x} onClick={() => setCount(x)} className={cls("rounded-xl border py-3 text-sm font-extrabold", count === x ? "border-[#2856A5] bg-[#2856A5] text-white" : "border-slate-200 text-slate-600")}>{x}</button>)}</div></div>
    <div><label className="mb-2 block text-[11px] font-extrabold uppercase tracking-wider text-slate-500">04 · Test mode</label><div className="grid grid-cols-2 gap-2">{["Practice", "Exam"].map(x => <button key={x} onClick={() => setMode(x)} className={cls("rounded-xl border p-3 text-left", mode === x ? "border-[#2856A5] bg-blue-50 text-[#2856A5]" : "border-slate-200 text-slate-600")}><div className="text-sm font-bold">{x === "Exam" ? "◷ Exam Mode" : "✎ Practice Mode"}</div><div className="mt-1 text-[10px] opacity-70">{x === "Exam" ? "Timed · answers at end" : "Learn with explanations"}</div></button>)}</div></div>
   </div>
  </div>
  <div className="mt-5 border-t border-slate-100 pt-5"><div className="mb-3 flex justify-between"><label className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">05 · Select subjects</label><button onClick={() => setPicked(subjectsForPaper.map(s => s.slug))} className="text-xs font-bold text-[#2856A5]">Select all</button></div><div className="flex flex-wrap gap-2">{subjectsForPaper.map(s => { const label = lang === "ಕನ್ನಡ" ? (s.name.kn || s.slug) : lang === "Bilingual" ? (s.name.en || s.slug) + " · " + (s.name.kn || "") : (s.name.en || s.slug); return <button key={s.id} onClick={() => toggle(s.slug)} className={cls("rounded-lg border px-3 py-2 text-xs font-bold", picked.includes(s.slug) ? "border-[#2856A5] bg-[#2B59A5] text-white" : "border-slate-200 text-slate-600")}>{picked.includes(s.slug) ? "✓ " : "＋ "}{label}</button>; })}</div>
  <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 px-4 py-3 text-xs text-slate-600"><div className="flex flex-wrap gap-x-5 gap-y-2"><span><b className="text-slate-900">QUESTIONS</b> · {selectedQuestionCount} available</span><span><b className="text-slate-900">MARKING</b> · +1 / −0.25</span><span><b className="text-slate-900">SKIPPED</b> · 0</span></div><span className="text-slate-400">{bankLoading ? "Loading bank…" : "Live Supabase bank"}</span></div>
  {bankError && <p className="mt-3 rounded-lg bg-rose-50 p-3 text-xs text-rose-700">{bankError}</p>}
  <div className="mt-4 rounded-xl border border-amber-100 bg-amber-50 p-4 text-xs leading-5 text-amber-800">{selectedQuestionCount === 0 ? "No questions are available for these selected subjects yet. Admin can add bilingual questions from Question Import." : selectedQuestionCount + " questions are in the bank. The timed/practice engine will be connected in the next step."}</div>
  <div className="mt-4 flex justify-end"><Btn disabled>Practice engine · next step</Btn></div></div>
 </Panel>;
  const test = () => <div className="space-y-4">
  <div className="flex flex-wrap items-center justify-between gap-3"><div><div className="text-xs font-extrabold uppercase tracking-wider text-[#2856A5]">{mode} · {paper}</div><h2 className="mt-1 text-xl font-extrabold text-slate-900">General Knowledge Practice Set</h2></div><div className="rounded-xl bg-amber-50 px-4 py-2 text-sm font-extrabold text-amber-700">◷ {mode === "Exam" ? timer : "Untimed"}</div></div>
  <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_280px]">
   <Panel className="p-5 md:p-7"><div className="mb-5 flex items-center justify-between border-b border-slate-100 pb-4"><span className="text-xs font-extrabold text-slate-500">QUESTION {idx + 1} / {n}</span><button onClick={() => setMarked(v => v.includes(idx) ? v.filter(i => i !== idx) : [...v, idx])} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-500">{marked.includes(idx) ? "★ Marked" : "☆ Mark for review"}</button></div>
    <span className="rounded-full bg-blue-50 px-2.5 py-1 text-[11px] font-extrabold text-[#2856A5]">{question.subject}</span>
    {lang !== "ಕನ್ನಡ" && <h3 className="mt-4 text-lg font-extrabold leading-7 text-slate-900">{question.en}</h3>}
    {lang !== "English" && <p className="mt-2 text-base font-semibold leading-7 text-slate-700">{question.kn}</p>}
    <div className="mt-6 space-y-3">{question.options.map((o, i) => <button key={o} disabled={mode === "Practice" && showExplain} onClick={() => {
            setAnswers(a => ({
              ...a,
              [idx]: i
            }));
            if (mode === "Practice") setShowExplain(true);
          }} className={cls("flex w-full items-start gap-3 rounded-xl border p-4 text-left", answers[idx] === i ? "border-[#2856A5] bg-blue-50" : "border-slate-200 hover:border-blue-300", showExplain && i === question.answer && "border-emerald-300 bg-emerald-50", showExplain && answers[idx] === i && i !== question.answer && "border-rose-300 bg-rose-50")}><span className={cls("flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs font-extrabold", answers[idx] === i ? "border-[#2856A5] bg-[#2856A5] text-white" : "border-slate-300 text-slate-500")}>{String.fromCharCode(65 + i)}</span><span className="flex-1 text-sm font-semibold leading-6 text-slate-700">{lang !== "ಕನ್ನಡ" && o}{lang === "Bilingual" ? " / " : ""}{lang !== "English" && question.optionsKn[i]}</span></button>)}</div>
    {showExplain && mode === "Practice" && <div className="mt-5 rounded-xl border border-emerald-100 bg-emerald-50 p-4"><div className="text-xs font-extrabold uppercase tracking-wider text-emerald-800">Explanation</div>{lang !== "ಕನ್ನಡ" && <p className="mt-2 text-sm text-slate-700">{question.why}</p>}{lang !== "English" && <p className="mt-1 text-sm text-slate-700">{question.whyKn}</p>}</div>}
    <div className="mt-7 flex items-center justify-between border-t border-slate-100 pt-5"><Btn kind="line" disabled={idx === 0} onClick={() => {
            setIdx(v => Math.max(0, v - 1));
            setShowExplain(false);
          }}>← Previous</Btn><div className="flex gap-2"><Btn kind="light" onClick={() => {
              setIdx(v => Math.min(n - 1, v + 1));
              setShowExplain(false);
            }}>Next →</Btn><Btn onClick={() => {
              setRunning(false);
              setDone(true);
            }}>Submit test</Btn></div></div>
    <p className="mt-3 text-center text-[10px] text-slate-400">Demo includes 8 sample questions. Full PYQ content must be imported before live exam use.</p>
   </Panel>
   <Panel className="h-fit p-4"><div className="flex items-center justify-between"><h3 className="font-extrabold text-slate-900">Question palette</h3><span className="text-xs text-slate-400">{Object.keys(answers).length}/{n}</span></div><div className="mt-4 grid grid-cols-5 gap-2">{Array.from({
            length: n
          }, (_, i) => <button key={i} onClick={() => {
            setIdx(i);
            setShowExplain(false);
          }} className={cls("h-9 rounded-lg text-xs font-extrabold", i === idx ? "bg-[#2856A5] text-white ring-2 ring-blue-200" : answers[i] !== undefined ? "bg-emerald-100 text-emerald-800" : marked.includes(i) ? "bg-amber-100 text-amber-800" : "bg-slate-100 text-slate-600")}>{i + 1}</button>)}</div><div className="mt-5 space-y-2 border-t border-slate-100 pt-4 text-xs text-slate-500"><div>🟩 Answered</div><div>🟨 Marked for review</div><div>⬜ Not answered</div></div><div className="mt-5 rounded-xl bg-slate-50 p-3"><div className="text-xs text-slate-500">Progress</div><div className="mt-1 text-xl font-extrabold text-slate-900">{Object.keys(answers).length} <span className="text-xs text-slate-400">of {n}</span></div><div className="mt-2 h-1.5 rounded-full bg-slate-200"><div className="h-1.5 rounded-full bg-emerald-500" style={{
              width: Object.keys(answers).length / n * 100 + "%"
            }} /></div></div></Panel>
  </div>
 </div>;
  const results = () => <div className="space-y-5"><Panel className="overflow-hidden"><div className="bg-gradient-to-r from-[#173B76] to-[#2B59A5] p-7 text-white"><div className="text-xs font-extrabold uppercase tracking-widest text-blue-100">Test completed</div><h2 className="mt-2 text-2xl font-extrabold">Your practice report</h2><div className="mt-6 flex items-end gap-8"><div><div className="text-4xl font-black">{score.toFixed(2)}<span className="text-lg text-blue-100"> / {n}</span></div><div className="mt-1 text-xs text-blue-100">Score · +1 / −0.25</div></div><div><div className="text-2xl font-extrabold">{accuracy}%</div><div className="text-xs text-blue-100">Accuracy</div></div></div></div><div className="grid grid-cols-3 divide-x divide-slate-100"><div className="p-4 text-center"><div className="text-2xl font-extrabold text-emerald-600">{correct}</div><div className="text-xs text-slate-500">Correct</div></div><div className="p-4 text-center"><div className="text-2xl font-extrabold text-rose-600">{wrong}</div><div className="text-xs text-slate-500">Wrong</div></div><div className="p-4 text-center"><div className="text-2xl font-extrabold text-slate-600">{skipped}</div><div className="text-xs text-slate-500">Skipped</div></div></div></Panel><div className="grid gap-3 md:grid-cols-2"><Panel className="p-5"><h3 className="font-extrabold">Recommended next step</h3><p className="mt-2 text-sm leading-6 text-slate-500">Review incorrect answers, revise the concepts and retry in Practice Mode.</p><div className="mt-4 flex flex-wrap gap-2"><Btn onClick={() => {
            setDone(false);
            setRunning(true);
            setIdx(0);
          }}>Review answers</Btn><Btn kind="line" onClick={() => {
            setDone(false);
            setPage("mistakes");
          }}>Mistakes notebook</Btn></div></Panel><Panel className="p-5"><h3 className="font-extrabold">Your target: 180+ / 200</h3><p className="mt-2 text-sm leading-6 text-slate-500">This report is based only on the 8 sample questions in this interactive preview.</p><div className="mt-4 h-2 rounded-full bg-slate-100"><div className="h-2 rounded-full bg-[#2B59A5]" style={{
            width: accuracy + "%"
          }} /></div></Panel></div><Btn kind="light" onClick={() => {
      setDone(false);
      setPage("dashboard");
    }}>Back to dashboard</Btn></div>;
  const dash = () => <div className="space-y-6">
  <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#173B76] via-[#24509A] to-[#2B59A5] p-7 text-white"><div className="relative z-10 max-w-2xl"><span className="rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[10px] font-extrabold tracking-widest">KEA FDA + SDA · PREPARATION HUB</span><h2 className="mt-4 text-3xl font-black leading-tight">Your 180+ journey starts here.</h2><p className="mt-2 max-w-xl text-sm leading-6 text-blue-100">Previous papers, topic practice, mock tests and bilingual revision — in one focused workspace. FDA-level practice first, with SDA concepts for a strong foundation.</p><div className="mt-5 flex flex-wrap gap-2"><Btn onClick={() => setPage("mock")}>Start a mock test →</Btn><Btn kind="light" onClick={() => setPage("practice")}>Practice by subject</Btn></div></div><div className="absolute -right-16 -top-20 h-72 w-72 rounded-full border-[34px] border-white/5" /></div>
  <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{[{
        n: "8",
        t: "Demo questions",
        s: "Sample bank",
        ic: "▤"
      }, {
        n: "02",
        t: "Exam streams",
        s: "FDA + SDA",
        ic: "◎"
      }, {
        n: "03",
        t: "Practice modes",
        s: "PYQ · Mock · Topic",
        ic: "◷"
      }, {
        n: "180+",
        t: "Target score",
        s: "Out of 200",
        ic: "↗"
      }].map(x => <Panel key={x.t} className="p-4"><div className="flex justify-between text-xs font-bold text-slate-500"><span>{x.t}</span><span className="text-lg text-[#2856A5]">{x.ic}</span></div><div className="mt-2 text-2xl font-black text-slate-900">{x.n}</div><div className="mt-1 text-[11px] text-slate-400">{x.s}</div></Panel>)}</div>
  <div className="grid gap-5 xl:grid-cols-[1.35fr_.9fr]"><div className="space-y-5"><div><h3 className="mb-3 text-lg font-extrabold">Continue your preparation</h3><div className="grid gap-3 md:grid-cols-2">{[{
              t: "Indian Polity",
              d: "Constitution · Rights · Parliament",
              tag: "FDA priority"
            }, {
              t: "Karnataka General Knowledge",
              d: "History · Geography · Culture",
              tag: "High yield"
            }].map(x => <Panel key={x.t} className="p-4"><span className="rounded-full bg-blue-50 px-2.5 py-1 text-[10px] font-bold text-[#2856A5]">{x.tag}</span><h4 className="mt-3 font-extrabold text-slate-900">{x.t}</h4><p className="mt-1 text-xs text-slate-500">{x.d}</p><button onClick={() => setPage("practice")} className="mt-4 text-xs font-extrabold text-[#2856A5]">Start practice →</button></Panel>)}</div></div><div><h3 className="mb-3 text-lg font-extrabold">Quick access</h3><div className="grid gap-3 sm:grid-cols-3">{[{
              p: "pyq",
              t: "Previous papers",
              d: "Year-wise archive"
            }, {
              p: "notes",
              t: "Study notes",
              d: "Bilingual revision"
            }, {
              p: "mistakes",
              t: "Mistake notebook",
              d: "Revise weak areas"
            }].map(x => <button key={x.p} onClick={() => setPage(x.p)} className="rounded-2xl border border-slate-200 bg-white p-4 text-left transition hover:border-blue-300 hover:shadow-md"><div className="text-sm font-extrabold text-slate-900">{x.t}</div><div className="mt-1 text-xs text-slate-500">{x.d}</div></button>)}</div></div></div>
  <Panel className="p-5"><h3 className="text-lg font-extrabold">Today's study plan</h3><p className="mt-1 text-xs text-slate-500">A suggested 90-minute routine.</p><div className="mt-5 space-y-5">{[{
            t: "General Knowledge",
            d: "Polity and Karnataka GK",
            m: "30 min",
            v: "100%"
          }, {
            t: "Kannada & English",
            d: "Grammar and comprehension",
            m: "25 min",
            v: "0%"
          }, {
            t: "Computer Knowledge",
            d: "Basics and applications",
            m: "20 min",
            v: "0%"
          }, {
            t: "Quick revision",
            d: "Revisit incorrect answers",
            m: "15 min",
            v: "0%"
          }].map((x, i) => <div key={x.t} className="flex gap-3"><div className={cls("flex h-8 w-8 items-center justify-center rounded-full text-xs font-extrabold", i === 0 ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-500")}>{i === 0 ? "✓" : i + 1}</div><div className="flex-1"><div className="flex justify-between gap-2 text-sm font-bold text-slate-800"><span>{x.t}</span><span className="text-xs text-slate-400">{x.m}</span></div><p className="mt-1 text-xs text-slate-500">{x.d}</p><div className="mt-2 h-1.5 rounded-full bg-slate-100"><div className="h-1.5 rounded-full bg-emerald-500" style={{
                  width: x.v
                }} /></div></div></div>)}</div></Panel></div>
 </div>;
  const pyq = () => {
    const groups = Array.from(new Map(pyqQuestions.map(q => {
      const key = [q.source_exam || q.exam, q.source_paper || q.paper, q.source_year || "Year not set"].join(" · ");
      return [key, { key, count: pyqQuestions.filter(x => [x.source_exam || x.exam, x.source_paper || x.paper, x.source_year || "Year not set"].join(" · ") === key).length, status: q.status }] as const;
    })).values());
    return <div className="space-y-5"><div><h2 className="text-xl font-black">Previous Year Question Papers</h2><p className="mt-1 text-sm text-slate-500">Only source-tagged PYQ records from the Academy question bank appear here.</p></div>
      {bankLoading ? <Panel className="p-6 text-sm text-slate-500">Loading previous-year papers…</Panel> : bankError ? <Panel className="p-6 text-sm text-rose-700">{bankError}</Panel> : groups.length === 0 ? <Panel className="p-6"><h3 className="font-extrabold text-slate-900">No PYQ papers imported yet</h3><p className="mt-2 text-sm leading-6 text-slate-500">This page now reads from Supabase. Import verified previous-year questions with source_type set to official_pyq to populate it.</p></Panel> : <Panel className="overflow-hidden"><div className="grid grid-cols-[1fr_100px] bg-slate-50 px-5 py-3 text-[10px] font-extrabold uppercase text-slate-500"><span>Paper / source</span><span className="text-right">Questions</span></div>{groups.map(g => <div key={g.key} className="grid grid-cols-[1fr_100px] items-center gap-2 border-t border-slate-100 px-5 py-4"><div><div className="text-sm font-bold">{g.key}</div><div className="mt-1 text-xs text-slate-400">Imported source-tagged records · {g.status}</div></div><span className="text-right text-sm font-extrabold text-[#2856A5]">{g.count}</span></div>)}</Panel>}
    </div>;
  };
  const notes = () => <div className="space-y-5"><div><h2 className="text-xl font-black">Study Notes & Revision</h2><p className="mt-1 text-sm text-slate-500">{lang === "ಕನ್ನಡ" ? "ಪತ್ರಿಕೆ ಮತ್ತು ವಿಷಯದ ಪ್ರಕಾರ ಪುನರಾವರ್ತನೆ ಮಾಡಿ." : lang === "Bilingual" ? "Organise revision by paper and subject. · ಪತ್ರಿಕೆ ಮತ್ತು ವಿಷಯದ ಪ್ರಕಾರ ಪುನರಾವರ್ತನೆ ಮಾಡಿ." : "Organise revision by paper and subject."}</p></div><div className="grid gap-3 md:grid-cols-2">{[{
        t: "Indian Constitution",
        tk: "ಭಾರತದ ಸಂವಿಧಾನ",
        d: "Preamble · Fundamental Rights · DPSP · Duties",
        dk: "ಪ್ರಸ್ತಾವನೆ · ಮೂಲಭೂತ ಹಕ್ಕುಗಳು · ರಾಜ್ಯ ನಿರ್ದೇಶಕ ತತ್ವಗಳು · ಕರ್ತವ್ಯಗಳು",
        s: "Polity"
      }, {
        t: "Modern Indian History",
        tk: "ಆಧುನಿಕ ಭಾರತದ ಇತಿಹಾಸ",
        d: "Freedom struggle · Congress sessions · Reform movements",
        dk: "ಸ್ವಾತಂತ್ರ್ಯ ಹೋರಾಟ · ಕಾಂಗ್ರೆಸ್ ಅಧಿವೇಶನಗಳು · ಸುಧಾರಣಾ ಚಳವಳಿಗಳು",
        s: "History"
      }, {
        t: "Karnataka Geography",
        tk: "ಕರ್ನಾಟಕದ ಭೂಗೋಳ",
        d: "Rivers · Dams · National parks · Districts",
        dk: "ನದಿಗಳು · ಅಣೆಕಟ್ಟುಗಳು · ರಾಷ್ಟ್ರೀಯ ಉದ್ಯಾನಗಳು · ಜಿಲ್ಲೆಗಳು",
        s: "Karnataka GK"
      }, {
        t: "Computer Fundamentals",
        tk: "ಕಂಪ್ಯೂಟರ್ ಮೂಲಭೂತ ವಿಷಯಗಳು",
        d: "Hardware · Software · Internet · Office tools",
        dk: "ಹಾರ್ಡ್‌ವೇರ್ · ಸಾಫ್ಟ್‌ವೇರ್ · ಇಂಟರ್ನೆಟ್ · ಆಫೀಸ್ ಉಪಕರಣಗಳು",
        s: "Computer"
      }, {
        t: "General Kannada",
        tk: "ಸಾಮಾನ್ಯ ಕನ್ನಡ",
        d: "ವ್ಯಾಕರಣ · ಸಂಧಿ · ಸಮಾಸ · ಗಾದೆಗಳು",
        dk: "ವ್ಯಾಕರಣ · ಸಂಧಿ · ಸಮಾಸ · ಗಾದೆಗಳು",
        s: "Kannada"
      }, {
        t: "English Grammar",
        tk: "ಇಂಗ್ಲಿಷ್ ವ್ಯಾಕರಣ",
        d: "Parts of speech · Tenses · Articles · Vocabulary",
        dk: "ಪದವರ್ಗಗಳು · ಕಾಲಗಳು · ಆರ್ಟಿಕಲ್‌ಗಳು · ಶಬ್ದಸಂಪತ್ತು",
        s: "English"
      }].map(x => <Panel key={x.t} className="p-5"><span className="rounded-full bg-blue-50 px-2.5 py-1 text-[10px] font-bold text-[#2856A5]">{x.s}</span>{lang !== "ಕನ್ನಡ" && <h3 className="mt-3 font-extrabold">{x.t}</h3>}{lang !== "English" && <h3 className={cls("mt-3 font-extrabold", lang === "Bilingual" && "text-slate-700")}>{x.tk}</h3>}{lang !== "ಕನ್ನಡ" && <p className="mt-1 text-sm text-slate-500">{x.d}</p>}{lang !== "English" && <p className="mt-1 text-sm text-slate-500">{x.dk}</p>}<button onClick={() => setNote(lang === "ಕನ್ನಡ" ? x.tk + " ವಿಷಯದ ಪುನರಾವರ್ತನೆ ಟಿಪ್ಪಣಿಗಳು ಸಿದ್ಧವಾಗುತ್ತಿವೆ." : "Revision section for " + x.t + " is ready for note content.")} className="mt-4 text-xs font-extrabold text-[#2856A5]">{lang === "ಕನ್ನಡ" ? "ಪುನರಾವರ್ತನೆ ಟಿಪ್ಪಣಿಗಳನ್ನು ತೆರೆಯಿರಿ →" : lang === "Bilingual" ? "Open revision notes · ಪುನರಾವರ್ತನೆ ಟಿಪ್ಪಣಿಗಳು →" : "Open revision notes →"}</button></Panel>)}</div></div>;
  const mistakes = () => <div className="space-y-5"><div><h2 className="text-xl font-black">My Mistakes Notebook</h2><p className="mt-1 text-sm text-slate-500">Revisit difficult concepts until you can answer confidently.</p></div><Panel className="overflow-hidden"><div className="flex justify-between bg-slate-50 px-5 py-3"><b className="text-sm">Concepts to revise</b><span className="text-xs text-slate-500">{3 - resolved.length} pending</span></div>{[{
        id: 1,
        t: "Fundamental Rights",
        d: "Review Articles 14, 19, 21 and 32.",
        s: "Indian Polity"
      }, {
        id: 2,
        t: "Kannada literary awards",
        d: "Revise major authors, titles and awards.",
        s: "Karnataka GK"
      }, {
        id: 3,
        t: "Computer abbreviations",
        d: "Practise CPU, RAM, ROM and networking.",
        s: "Computer"
      }].map(x => <div key={x.id} className="flex gap-3 border-t border-slate-100 px-5 py-4"><input type="checkbox" checked={resolved.includes(x.id)} onChange={() => setResolved(v => v.includes(x.id) ? v.filter(i => i !== x.id) : [...v, x.id])} className="mt-1 accent-[#2856A5]" /><div><b className={cls("text-sm", resolved.includes(x.id) && "text-slate-400 line-through")}>{x.t}</b><p className="mt-1 text-xs text-slate-500">{x.d}</p><span className="mt-2 inline-block rounded bg-slate-100 px-2 py-1 text-[10px] text-slate-500">{x.s}</span></div></div>)}</Panel><p className="text-xs text-slate-400">Production rule: mistake items can be cleared after two consecutive correct answers.</p></div>;
  const performance = () => <div className="space-y-5"><div><h2 className="text-xl font-black">Performance Analytics</h2><p className="mt-1 text-sm text-slate-500">Your actual responses will populate these insights after test attempts.</p></div><div className="grid gap-3 sm:grid-cols-3">{[{
        n: "—",
        t: "Overall accuracy"
      }, {
        n: "0",
        t: "Tests completed"
      }, {
        n: "180+",
        t: "Target score"
      }].map(x => <Panel className="p-5" key={x.t}><div className="text-2xl font-black">{x.n}</div><div className="mt-1 text-sm font-bold">{x.t}</div><div className="mt-1 text-xs text-slate-400">Awaiting test data</div></Panel>)}</div><Panel className="p-5"><h3 className="font-extrabold">Topic accuracy heatmap</h3><div className="mt-5 space-y-4">{["Indian Polity", "Indian History", "Karnataka GK", "Geography", "Computer Knowledge", "English"].map(x => <div key={x} className="grid grid-cols-[140px_1fr_26px] items-center gap-3"><span className="text-xs font-semibold text-slate-600">{x}</span><div className="h-2 rounded-full bg-slate-100" /><span className="text-xs text-slate-400">—</span></div>)}</div></Panel></div>;
  const admin = () => <div className="space-y-5"><div><h2 className="text-xl font-black">Question Bank Import</h2><p className="mt-1 text-sm text-slate-500">Import bilingual questions into Supabase. Answer keys remain restricted to admins.</p></div>
    <div className="grid gap-3 sm:grid-cols-3"><Panel className="p-4"><div className="text-2xl font-black text-slate-900">{bankQuestions.length}</div><div className="mt-1 text-xs font-bold text-slate-500">Questions visible to admin</div></Panel><Panel className="p-4"><div className="text-2xl font-black text-emerald-700">{publishedQuestionCount}</div><div className="mt-1 text-xs font-bold text-slate-500">Published</div></Panel><Panel className="p-4"><div className="text-2xl font-black text-amber-700">{draftQuestionCount}</div><div className="mt-1 text-xs font-bold text-slate-500">Draft / pending review</div></Panel></div>
    <Panel className="p-5"><div className="mb-4"><h3 className="font-extrabold text-slate-900">Bilingual JSON import</h3><p className="mt-1 text-xs leading-5 text-slate-500">Each item carries its exam, paper, subject_slug, English/Kannada question, bilingual options, correct_option (zero-based), explanation and source details.</p></div>
      <label className="block text-xs font-bold text-slate-500">JSON QUESTION ARRAY<textarea rows={17} value={json} onChange={e => setJson(e.target.value)} spellCheck={false} className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-950 p-4 font-mono text-xs leading-6 text-emerald-100" /></label>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3"><span className="text-xs text-slate-400">Imports default to draft. Use status: "published" only after checking the question and answer.</span><Btn disabled={importBusy || bankLoading} onClick={async () => {
        setImportBusy(true);
        try {
          const payload = JSON.parse(json);
          if (!Array.isArray(payload) || payload.length === 0) throw new Error("Paste a non-empty JSON array.");
          const { data, error } = await supabaseClient.rpc("admin_import_questions", { p_payload: payload });
          if (error) throw error;
          const importedCount = Number((data as { imported?: number } | null)?.imported || 0);
          setImported(importedCount);
          setNote("Successfully saved " + importedCount + " bilingual questions to Supabase. New records are drafts unless marked published.");
          await loadBank();
        } catch (e) {
          setNote("Import failed: " + (e instanceof Error ? e.message : "Check the JSON structure and admin permissions."));
        } finally {
          setImportBusy(false);
        }
      }}>{importBusy ? "Saving to Supabase…" : "Import into Question Bank"}</Btn></div>
      {imported > 0 && <p className="mt-3 rounded-lg bg-emerald-50 p-3 text-sm font-bold text-emerald-800">Last successful batch: {imported} questions</p>}
    </Panel>
    <Panel className="overflow-hidden"><div className="flex items-center justify-between bg-slate-50 px-5 py-3"><b className="text-sm">Recently imported questions</b><button className="text-xs font-bold text-[#2856A5]" onClick={() => void loadBank()}>Refresh</button></div>{bankQuestions.length === 0 ? <div className="p-5 text-sm text-slate-500">The database currently has no question records. Add a verified bilingual batch using the importer above.</div> : bankQuestions.slice(0, 8).map(q => { const subject = bankSubjects.find(s => s.id === q.subject_id); return <div key={q.id} className="border-t border-slate-100 px-5 py-4"><div className="flex flex-wrap items-center justify-between gap-2"><span className="text-xs font-bold text-[#2856A5]">{subject?.name.en || subject?.slug || "Subject"} · {q.exam} · {q.paper}</span><span className={cls("rounded-full px-2.5 py-1 text-[10px] font-bold", q.status === "published" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700")}>{q.status}</span></div><p className="mt-2 text-sm font-semibold text-slate-800">{q.question_text.en}</p><p className="mt-1 text-sm text-slate-600">{q.question_text.kn}</p><p className="mt-2 text-[10px] text-slate-400">{q.source_type}{q.source_year ? " · " + q.source_year : ""}</p></div>; })}</Panel>
    <div className="rounded-xl border border-blue-100 bg-blue-50 p-4 text-xs leading-5 text-blue-800">Security: this import runs through an authenticated, admin-only database function. Students can read published question text and options, but the answer_keys table is not exposed to student accounts.</div>
  </div>;
  const body = () => {
    if (running && !done) return test();
    if (done) return results();
    switch (page) {
      case "pyq":
        return pyq();
      case "mock":
        return <div className="space-y-5"><div><h2 className="text-xl font-black">Mock Test Centre</h2><p className="mt-1 text-sm text-slate-500">Full-paper simulations with exam-style navigation.</p></div>{setup()}<div className="grid gap-3 md:grid-cols-3">{[{
              t: "Full Paper 1",
              d: "General Knowledge",
              m: "100 questions · 90 minutes"
            }, {
              t: "Full Paper 2",
              d: "Kannada · English · Computer",
              m: "100 questions · 90 minutes"
            }, {
              t: "Kannada Qualifying",
              d: "Language qualifying test",
              m: "150 marks · separate practice"
            }].map(x => <Panel className="p-4" key={x.t}><b className="text-sm">{x.t}</b><p className="mt-1 text-xs text-slate-500">{x.d}</p><p className="mt-3 text-[11px] font-bold text-slate-400">{x.m}</p></Panel>)}</div></div>;
      case "practice":
        return <div className="space-y-5"><div><h2 className="text-xl font-black">Subject-wise Practice</h2><p className="mt-1 text-sm text-slate-500">Choose a topic, question count and learning mode.</p></div>{setup()}</div>;
      case "notes":
        return notes();
      case "mistakes":
        return mistakes();
      case "performance":
        return performance();
      case "admin":
        return admin();
      default:
        return dash();
    }
  };
  const title = visibleNav.find(x => x.id === page)?.label || "Dashboard";
  return <div className="min-h-screen bg-[#F4F7FC] text-slate-800"><div className="mx-auto flex min-h-screen max-w-[1600px]"><aside className="hidden w-[248px] shrink-0 flex-col border-r border-slate-200 bg-white px-4 py-5 lg:flex"><div className="flex items-center gap-3 px-2"><div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#2856A5] text-lg font-black text-white">K</div><div><div className="text-sm font-black tracking-tight">KEA ACADEMY</div><div className="text-[10px] font-bold tracking-widest text-slate-400">FDA · SDA PREP</div></div></div><div className="mt-8 px-3 text-[10px] font-black uppercase tracking-widest text-slate-400">Learning menu</div><nav className="mt-3 space-y-1">{visibleNav.map(x => <button key={x.id} onClick={() => {
            setPage(x.id);
            setRunning(false);
            setDone(false);
            setNote("");
          }} className={cls("flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-bold", page === x.id ? "bg-blue-50 text-[#2856A5]" : "text-slate-500 hover:bg-slate-50")}><span className="w-6 text-center text-base">{x.icon}</span>{x.label}{x.id === "admin" && <span className="ml-auto text-[9px] text-slate-400">ADMIN</span>}</button>)}</nav><div className="mt-auto rounded-2xl bg-[#F3F6FC] p-4"><div className="text-xs font-extrabold">Your target</div><div className="mt-1 text-2xl font-black text-[#2856A5]">180+</div><p className="mt-1 text-[11px] leading-5 text-slate-500">Accuracy first. Revise mistakes and build speed.</p><div className="mt-3 h-1.5 rounded-full bg-slate-200"><div className="h-1.5 w-[12%] rounded-full bg-[#2B59A5]" /></div></div></aside><main className="min-w-0 flex-1"><header className="sticky top-0 z-20 flex items-center justify-between border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur md:px-7"><div className="flex items-center gap-3 lg:hidden"><div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#2856A5] font-black text-white">K</div><b className="text-sm">KEA ACADEMY</b></div><div className="hidden lg:block"><div className="text-sm font-extrabold">{title}</div><div className="text-[11px] text-slate-400">Personal FDA & SDA preparation workspace</div></div><div className="flex items-center gap-2"><span className="hidden rounded-full bg-emerald-50 px-3 py-1.5 text-[10px] font-bold text-emerald-700 sm:inline-flex">● Supabase connected</span><button onClick={() => setLang(lang === "Bilingual" ? "ಕನ್ನಡ" : lang === "ಕನ್ನಡ" ? "English" : "Bilingual")} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600">{lang === "Bilingual" ? "ಕನ್ನಡ / EN" : lang}</button><button type="button" onClick={onSignOut} title="Sign out" aria-label="Sign out" className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-100 text-xs font-black text-[#2856A5]">{displayName.slice(0, 1).toUpperCase()}</button></div></header><div className="border-b border-slate-200 bg-white px-3 py-2 lg:hidden"><div className="flex gap-1 overflow-x-auto">{visibleNav.slice(0, 7).map(x => <button key={x.id} onClick={() => {
              setPage(x.id);
              setRunning(false);
              setDone(false);
            }} className={cls("shrink-0 rounded-lg px-3 py-2 text-xs font-bold", page === x.id ? "bg-blue-50 text-[#2856A5]" : "text-slate-500")}>{x.label}</button>)}</div></div><div className="mx-auto max-w-[1280px] px-4 py-6 md:px-7 md:py-8">{!running && !done && <div className="mb-5 flex flex-wrap items-center justify-between gap-2"><div><div className="text-[11px] font-bold text-slate-400">YOUR STUDY WORKSPACE</div><h1 className="mt-1 text-2xl font-black tracking-tight">{page === "dashboard" ? `Good afternoon, ${displayName}` : title}</h1><p className="mt-1 text-sm text-slate-500">{page === "dashboard" ? "Let’s make today’s study session count." : "Build your confidence, one topic at a time."}</p></div>{page !== "dashboard" && <Btn kind="line" onClick={() => setPage("dashboard")}>⌂ Dashboard</Btn>}</div>}{note && <div className="mb-4 flex justify-between gap-3 rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 text-sm text-blue-800"><span>{note}</span><button onClick={() => setNote("")}>×</button></div>}{body()}<footer className="mt-10 border-t border-slate-200 pt-5 text-center text-[10px] leading-5 text-slate-400">KEA Academy · Question bank and bilingual subject data are connected to Supabase. Timed tests and saved attempts are the next integration step.</footer></div></main></div></div>;
};