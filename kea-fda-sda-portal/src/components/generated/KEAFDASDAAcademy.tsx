import { useEffect, useState, type ReactNode } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
const papers = {
  "Paper 1 · General Knowledge": ["Indian History", "Geography", "Indian Polity", "Indian Economy", "General Science", "Karnataka GK", "Current Affairs"],
  "Paper 2 · Languages & Computer": ["General Kannada", "English", "Computer Knowledge"]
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
type BankTopic = { id: string; subject_id: string; slug: string; name: { en?: string; kn?: string }; sort_order: number; active: boolean };
type PublishedMockTest = { id: string; title: { en?: string; kn?: string }; exam: string; paper: string; duration_minutes: number; total_questions: number; negative_mark: number };
type BankQuestion = {
  id: string;
  topic_id: string | null;
  exam: string;
  paper: string;
  subject_id: string;
  question_text: { en?: string; kn?: string };
  options: Array<{ en?: string; kn?: string }>;
  question_type: string;
  difficulty: string;
  source_type: string;
  source_year: number | null;
  source_exam: string | null;
  source_paper: string | null;
  status: string;
  created_at: string;
};
type AttemptFeedback = {
  correct_option: number;
  is_correct: boolean;
  explanation: { en?: string; kn?: string };
};
type AttemptReviewRow = {
  question_id: string;
  selected_option: number | null;
  correct_option: number;
  answer_note: { en?: string; kn?: string };
};
type AttemptResult = {
  attempt_id: string;
  score: number;
  total_marks: number;
  correct_count: number;
  wrong_count: number;
  skipped_count: number;
  accuracy: number;
  status: string;
};
type AcademyProps = { userRole: "admin" | "student"; displayName?: string; onSignOut?: () => void | Promise<unknown>; supabaseClient: SupabaseClient };
export const KEAFDASDAAcademy = ({ userRole, displayName = "Student", onSignOut, supabaseClient }: AcademyProps) => {
  const visibleNav = userRole === "admin" ? nav : nav.filter(x => x.id !== "admin");
  const [page, setPage] = useState("dashboard");
  const [bankSubjects, setBankSubjects] = useState<BankSubject[]>([]);
  const [bankTopics, setBankTopics] = useState<BankTopic[]>([]);
  const [bankQuestions, setBankQuestions] = useState<BankQuestion[]>([]);
  const [publishedMockTests, setPublishedMockTests] = useState<PublishedMockTest[]>([]);
  const [selectedFullMockId, setSelectedFullMockId] = useState("");
  const [bankLoading, setBankLoading] = useState(true);
  const [bankError, setBankError] = useState("");
  const [importBusy, setImportBusy] = useState(false);
  const loadBank = async () => {
    setBankLoading(true);
    setBankError("");
    const [subjectResult, topicResult, questionResult, mockTestResult] = await Promise.all([
      supabaseClient.from("subjects").select("id, paper, slug, name, sort_order, active").eq("active", true).order("sort_order", { ascending: true }),
      supabaseClient.from("topics").select("id, subject_id, slug, name, sort_order, active").eq("active", true).order("sort_order", { ascending: true }),
      supabaseClient.from("questions").select("id, topic_id, exam, paper, subject_id, question_text, options, question_type, difficulty, source_type, source_year, source_exam, source_paper, status, created_at").order("created_at", { ascending: false }).limit(1000),
      supabaseClient.from("mock_tests").select("id, title, exam, paper, duration_minutes, total_questions, negative_mark").eq("published", true).eq("test_type", "full_mock").eq("paper", "paper1").order("created_at", { ascending: false })
    ]);
    if (subjectResult.error || questionResult.error || mockTestResult.error) {
      setBankError(subjectResult.error?.message || questionResult.error?.message || mockTestResult.error?.message || "Could not load the question bank.");
    } else {
      const subjects = (subjectResult.data || []) as BankSubject[];
      const topics = (topicResult.data || []) as BankTopic[];
      const questions = (questionResult.data || []) as BankQuestion[];
      const mockTests = (mockTestResult.data || []) as PublishedMockTest[];
      setBankSubjects(subjects);
      setBankTopics(topics);
      setBankQuestions(questions);
      setPublishedMockTests(mockTests);
      setSelectedFullMockId(current => current || mockTests[0]?.id || "");
      setPicked(current => current.length ? current : subjects.filter(s => s.paper === "paper1").map(s => s.slug));
    }
    setBankLoading(false);
  };
  const [paper, setPaper] = useState<keyof typeof papers>("Paper 1 · General Knowledge");
  const [lang, setLang] = useState("ಕನ್ನಡ");
  const [mode, setMode] = useState("Practice");
  const [count, setCount] = useState(25);
  const [picked, setPicked] = useState<string[]>([]);
  const [running, setRunning] = useState(false);
  const [done, setDone] = useState(false);
  const [idx, setIdx] = useState(0);
  const [activeQuestions, setActiveQuestions] = useState<BankQuestion[]>([]);
  const [attemptId, setAttemptId] = useState("");
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [marked, setMarked] = useState<string[]>([]);
  const [feedback, setFeedback] = useState<Record<string, AttemptFeedback>>({});
  const [reviewRows, setReviewRows] = useState<Record<string, AttemptReviewRow>>({});
  const [attemptResult, setAttemptResult] = useState<AttemptResult | null>(null);
  const [time, setTime] = useState(0);
  const [timerEnabled, setTimerEnabled] = useState(true);
  const [showReview, setShowReview] = useState(false);
  const [reviewFilter, setReviewFilter] = useState<"all" | "wrong" | "skipped" | "correct">("all");
  const [activeTestLabel, setActiveTestLabel] = useState("KEA FDA-SDA Mock");
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const [starting, setStarting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [runtimeError, setRuntimeError] = useState("");
  const [resolved, setResolved] = useState<number[]>([]);
  const [note, setNote] = useState("");
  const [json, setJson] = useState('[\n  {\n    "exam": "FDA",\n    "paper": "paper1",\n    "subject_slug": "polity",\n    "question_text": { "en": "Which Article guarantees the Right to Life and Personal Liberty?", "kn": "ಜೀವಿಸುವ ಹಕ್ಕು ಮತ್ತು ವೈಯಕ್ತಿಕ ಸ್ವಾತಂತ್ರ್ಯವನ್ನು ಯಾವ ವಿಧಿಯು ಖಾತರಿಪಡಿಸುತ್ತದೆ?" },\n    "options": [\n      { "en": "Article 14", "kn": "ವಿಧಿ 14" },\n      { "en": "Article 19", "kn": "ವಿಧಿ 19" },\n      { "en": "Article 21", "kn": "ವಿಧಿ 21" },\n      { "en": "Article 32", "kn": "ವಿಧಿ 32" }\n    ],\n    "correct_option": 2,\n    "difficulty": "moderate",\n    "source_type": "mock",\n    "source_year": null,\n    "source_exam": "KEA",\n    "source_paper": "FDA Paper 1",\n    "source_reference": "",\n    "explanation": { "en": "Article 21 protects life and personal liberty.", "kn": "ವಿಧಿ 21 ಜೀವ ಮತ್ತು ವೈಯಕ್ತಿಕ ಸ್ವಾತಂತ್ರ್ಯವನ್ನು ರಕ್ಷಿಸುತ್ತದೆ." },\n    "status": "draft"\n  }\n]');
  const [imported, setImported] = useState(0);
  useEffect(() => {
    void loadBank();
  }, [supabaseClient]);
  const paperCode = paper.startsWith("Paper 1") ? "paper1" : "paper2";
  const subjectsForPaper = bankSubjects.filter(s => s.paper === paperCode);
  const selectedQuestionRows = bankQuestions.filter(q => {
    const subject = bankSubjects.find(s => s.id === q.subject_id);
    return q.status === "published"
      && q.paper === paperCode
      && Boolean(subject && picked.includes(subject.slug))
      && q.question_type === "single_choice";
  });
  const selectedQuestionCount = selectedQuestionRows.length;
  const selectedFullMock = publishedMockTests.find(test => test.id === selectedFullMockId);
  const publishedQuestionCount = bankQuestions.filter(q => q.status === "published").length;
  const draftQuestionCount = bankQuestions.filter(q => q.status === "draft").length;
  const pyqQuestions = bankQuestions.filter(q => q.status === "published" && q.source_type === "official_pyq");
  const question = activeQuestions[idx];
  const n = activeQuestions.length;
  const answeredCount = Object.keys(answers).length;
  const correct = attemptResult?.correct_count ?? 0;
  const wrong = attemptResult?.wrong_count ?? 0;
  const skipped = attemptResult?.skipped_count ?? Math.max(0, n - answeredCount);
  const score = attemptResult?.score ?? 0;
  const accuracy = attemptResult?.accuracy ?? 0;
  const timer = String(Math.floor(time / 60)).padStart(2, "0") + ":" + String(time % 60).padStart(2, "0");

  const shuffled = <T,>(items: T[]): T[] => {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };

  const start = async () => {
    if (starting || bankLoading || selectedQuestionCount < 1) return;
    setStarting(true);
    setRuntimeError("");
    setNote("");
    const chosen = shuffled(selectedQuestionRows).slice(0, Math.min(count, selectedQuestionRows.length));
    const languageValue = lang === "English" ? "en" : lang === "ಕನ್ನಡ" ? "kn" : "both";
    const { data, error } = await supabaseClient.rpc("start_academy_attempt", {
      p_exam: "BOTH",
      p_paper: paperCode,
      p_mode: mode === "Exam" ? "exam" : "practice",
      p_language: languageValue,
      p_question_ids: chosen.map(q => q.id)
    });
    if (error || !data) {
      setRuntimeError(error?.message || "Could not start this attempt. Please refresh and try again.");
      setStarting(false);
      return;
    }
    setAttemptId(String(data));
    setActiveTestLabel((mode === "Exam" ? "KEA FDA-SDA Mock" : "Subject Practice") + " · " + (paper.startsWith("Paper 1") ? "Paper-1 (General Knowledge)" : "Paper-2 (Kannada · English · Computer)"));
    setReviewFilter("all");
    setActiveQuestions(chosen);
    setAnswers({});
    setMarked([]);
    setFeedback({});
    setReviewRows({});
    setAttemptResult(null);
    setIdx(0);
    setDone(false);
    setShowReview(false);
    setConfirmSubmit(false);
    setSubmitting(false);
    setTime(mode === "Exam" ? chosen.length * 72 : 0);
    setTimerEnabled(true);
    setRunning(true);
    setPage("mock");
    setStarting(false);
  };

  const startPublishedFullMock = async () => {
    if (starting || bankLoading || !selectedFullMock) return;
    setStarting(true);
    setRuntimeError("");
    setNote("");
    const { data: linkRows, error: linkError } = await supabaseClient
      .from("mock_test_questions")
      .select("question_id, question_order")
      .eq("mock_test_id", selectedFullMock.id)
      .order("question_order", { ascending: true });
    if (linkError) {
      setRuntimeError("Could not load the full-paper question order: " + linkError.message);
      setStarting(false);
      return;
    }
    const questionById = new Map(bankQuestions.map(item => [item.id, item]));
    const chosen = (linkRows || [])
      .map(row => questionById.get(row.question_id))
      .filter((item): item is BankQuestion => Boolean(item));
    if (chosen.length !== selectedFullMock.total_questions) {
      setRuntimeError("This full paper is incomplete in the question bank: found " + chosen.length + " of " + selectedFullMock.total_questions + " questions. Refresh and contact the admin if this continues.");
      setStarting(false);
      return;
    }
    const languageValue = lang === "English" ? "en" : lang === "ಕನ್ನಡ" ? "kn" : "both";
    const { data, error } = await supabaseClient.rpc("start_academy_attempt", {
      p_exam: selectedFullMock.exam,
      p_paper: selectedFullMock.paper,
      p_mode: "exam",
      p_language: languageValue,
      p_question_ids: chosen.map(item => item.id)
    });
    if (error || !data) {
      setRuntimeError(error?.message || "Could not start this full mock. Please refresh and try again.");
      setStarting(false);
      return;
    }
    setPaper("Paper 1 · General Knowledge");
    setMode("Exam");
    setCount(chosen.length);
    setActiveTestLabel(selectedFullMock.title.en || selectedFullMock.title.kn || "Full Mock Test");
    setAttemptId(String(data));
    setActiveTestLabel((mode === "Exam" ? "KEA FDA-SDA Mock" : "Subject Practice") + " · " + (paper.startsWith("Paper 1") ? "Paper-1 (General Knowledge)" : "Paper-2 (Kannada · English · Computer)"));
    setReviewFilter("all");
    setActiveQuestions(chosen);
    setAnswers({});
    setMarked([]);
    setFeedback({});
    setReviewRows({});
    setAttemptResult(null);
    setIdx(0);
    setDone(false);
    setShowReview(false);
    setConfirmSubmit(false);
    setSubmitting(false);
    setTime(selectedFullMock.duration_minutes * 60);
    setTimerEnabled(true);
    setRunning(true);
    setPage("mock");
    setStarting(false);
  };

  const finish = async (timedOut = false) => {
    if (!attemptId || submitting || done) return;
    setSubmitting(true);
    setRuntimeError("");
    const { data, error } = await supabaseClient.rpc("finish_academy_attempt", {
      p_attempt_id: attemptId,
      p_timed_out: timedOut
    });
    if (error || !data) {
      setRuntimeError(error?.message || "Could not submit your attempt. Please try again.");
      setSubmitting(false);
      return;
    }
    setAttemptResult(data as AttemptResult);
    setConfirmSubmit(false);
    const { data: reviewData, error: reviewError } = await supabaseClient.rpc("get_academy_attempt_review", {
      p_attempt_id: attemptId
    });
    if (reviewError) {
      setRuntimeError("Your score was saved, but answer review could not be loaded: " + reviewError.message);
    } else {
      const reviewMap: Record<string, AttemptReviewRow> = {};
      (reviewData || []).forEach((row: AttemptReviewRow) => {
        reviewMap[row.question_id] = row;
      });
      setReviewRows(reviewMap);
    }
    setRunning(false);
    setDone(true);
    setSubmitting(false);
    setShowReview(true);
    setReviewFilter("all");
  };

  const saveAnswer = async (questionId: string, optionIndex: number) => {
    if (!attemptId || submitting || done) return;
    if (mode === "Practice" && feedback[questionId]) return;
    const { data, error } = await supabaseClient.rpc("save_academy_answer", {
      p_attempt_id: attemptId,
      p_question_id: questionId,
      p_selected_option: optionIndex
    });
    if (error || !data?.saved) {
      setRuntimeError(error?.message || "Your answer was not saved. Please try again.");
      return;
    }
    setRuntimeError("");
    setAnswers(current => ({ ...current, [questionId]: optionIndex }));
    if (mode === "Practice" && data.feedback) {
      setFeedback(current => ({ ...current, [questionId]: data.feedback as AttemptFeedback }));
    }
  };

  useEffect(() => {
    if (!running || done || mode !== "Exam" || !timerEnabled) return;
    const id = window.setInterval(() => {
      setTime(secondsLeft => {
        if (secondsLeft <= 1) {
          window.clearInterval(id);
          void finish(true);
          return 0;
        }
        return secondsLeft - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, done, mode, attemptId, timerEnabled]);

  const toggle = (s: string) => setPicked(v => v.includes(s) ? v.filter(x => x !== s) : [...v, s]);
  const setup = () => <Panel className="p-3 sm:p-4 lg:p-5">
  <div className="mb-3 flex flex-wrap items-center justify-between gap-2.5">
    <div><h3 className="text-base font-extrabold text-slate-900 sm:text-lg">Configure your test</h3><p className="mt-0.5 text-xs text-slate-500 sm:text-sm">Select paper, language, questions and mode.</p></div>
    <span className="rounded-full bg-blue-50 px-2.5 py-1 text-[10px] font-bold text-[#2856A5] sm:text-xs">FDA priority · SDA foundation</span>
  </div>
  <div className="grid gap-3 md:grid-cols-[0.92fr_1.08fr] md:gap-4">
    <div className="min-w-0">
      <label className="mb-1.5 block text-[10px] font-extrabold uppercase tracking-wider text-slate-500 sm:text-[11px]">01 · Select paper</label>
      <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 md:grid-cols-1">
        {Object.keys(papers).map(p => <button key={p} onClick={() => {
          setPaper(p as keyof typeof papers);
          const nextPaper = p.startsWith("Paper 1") ? "paper1" : "paper2";
          setPicked(bankSubjects.filter(s => s.paper === nextPaper).map(s => s.slug));
        }} className={cls("min-h-10 rounded-lg border px-3 py-2 text-left text-xs font-bold sm:text-sm", paper === p ? "border-[#2856A5] bg-blue-50 text-[#2856A5]" : "border-slate-200 text-slate-600 hover:border-blue-200")}>{paper === p ? "◉" : "○"}　{p}</button>)}
      </div>
    </div>
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-2.5">
      <div className="min-w-0">
        <label className="mb-1.5 block text-[10px] font-extrabold uppercase tracking-wider text-slate-500 sm:text-[11px]">02 · Language</label>
        <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1">
          {["English", "ಕನ್ನಡ"].map(x => <button key={x} onClick={() => setLang(x)} className={cls("rounded-md px-2 py-2 text-[11px] font-bold sm:text-xs", lang === x ? "bg-white text-[#2856A5] shadow-sm" : "text-slate-500")}>{x}</button>)}
        </div>
      </div>
      <div className="min-w-0">
        <label className="mb-1.5 block text-[10px] font-extrabold uppercase tracking-wider text-slate-500 sm:text-[11px]">03 · Questions</label>
        <div className="grid grid-cols-4 gap-1">
          {[10, 25, 50, 100].map(x => <button key={x} onClick={() => setCount(x)} className={cls("rounded-lg border py-2 text-xs font-extrabold sm:text-sm", count === x ? "border-[#2856A5] bg-[#2856A5] text-white" : "border-slate-200 text-slate-600")}>{x}</button>)}
        </div>
      </div>
      <div className="min-w-0">
        <label className="mb-1.5 block text-[10px] font-extrabold uppercase tracking-wider text-slate-500 sm:text-[11px]">04 · Test mode</label>
        <div className="grid grid-cols-2 gap-1">
          {["Practice", "Exam"].map(x => <button key={x} onClick={() => setMode(x)} className={cls("rounded-lg border px-2 py-2 text-center", mode === x ? "border-[#2856A5] bg-blue-50 text-[#2856A5]" : "border-slate-200 text-slate-600")}><div className="text-[11px] font-bold sm:text-xs">{x === "Exam" ? "◷ Exam" : "✎ Practice"}</div><div className="mt-0.5 hidden text-[9px] opacity-70 sm:block">{x === "Exam" ? "Timed · answers at end" : "Learn with explanations"}</div></button>)}
        </div>
      </div>
    </div>
  </div>
  <div className="mt-3 border-t border-slate-100 pt-3">
    <div className="mb-2 flex items-center justify-between"><label className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 sm:text-[11px]">05 · Select subjects</label><button onClick={() => setPicked(subjectsForPaper.map(s => s.slug))} className="text-[11px] font-bold text-[#2856A5]">Select all</button></div>
    <div className="flex flex-wrap gap-1.5">
      {subjectsForPaper.map(s => { const label = lang === "ಕನ್ನಡ" ? (s.name.kn || s.slug) : lang === "Bilingual" ? (s.name.en || s.slug) + " · " + (s.name.kn || "") : (s.name.en || s.slug); return <button key={s.id} onClick={() => toggle(s.slug)} className={cls("rounded-md border px-2.5 py-1.5 text-[10px] font-bold leading-4 sm:text-[11px]", picked.includes(s.slug) ? "border-[#2856A5] bg-[#2B59A5] text-white" : "border-slate-200 bg-white text-slate-600")}>{picked.includes(s.slug) ? "✓ " : "＋ "}{label}</button>; })}
    </div>
    {page === "mock" && <div className="mt-3 rounded-lg border border-[#D9E1ED] bg-[#F8FAFD] p-3">
      <div className="grid gap-2 sm:grid-cols-[minmax(180px,1fr)_minmax(0,2fr)] sm:items-end">
        <div><div className="text-xs font-extrabold text-slate-900">Published full-paper tests</div><label className="mt-0.5 block text-[10px] text-slate-500" htmlFor="published-full-mock">Choose a complete paper</label></div>
        {publishedMockTests.length === 0
          ? <p className="text-xs text-slate-500">No published full-paper tests are available yet.</p>
          : <select id="published-full-mock" value={selectedFullMockId} onChange={event => setSelectedFullMockId(event.target.value)} className="min-w-0 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 sm:text-sm">
            {publishedMockTests.map(test => <option key={test.id} value={test.id}>{lang === "ಕನ್ನಡ" ? (test.title.kn || test.title.en || "Full Mock") : (test.title.en || test.title.kn || "Full Mock")}</option>)}
          </select>}
      </div>
      {selectedFullMock && <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-2">
        <div className="text-[10px] leading-4 text-slate-600 sm:text-xs">{selectedFullMock.total_questions} questions · {selectedFullMock.duration_minutes} minutes · +1 / −{selectedFullMock.negative_mark} · Fixed exam order</div>
        <Btn disabled={starting || bankLoading} onClick={() => void startPublishedFullMock()}>{starting ? "Preparing…" : "Start Full Mock →"}</Btn>
      </div>}
    </div>}
    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2 text-[10px] text-slate-600 sm:text-xs">
      <div className="flex flex-wrap gap-x-3 gap-y-1"><span><b className="text-slate-900">QUESTIONS</b> · {selectedQuestionCount} available</span><span><b className="text-slate-900">MARKING</b> · +1 / −0.25</span><span><b className="text-slate-900">SKIPPED</b> · 0</span></div>
      <span className="text-slate-400">{bankLoading ? "Loading…" : "Supabase live"}</span>
    </div>
    {bankError && <p className="mt-2 rounded-lg bg-rose-50 p-2.5 text-xs text-rose-700">{bankError}</p>}
    <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
      <p className="min-w-0 flex-1 text-[10px] leading-4 text-amber-800 sm:text-xs">{selectedQuestionCount === 0 ? "No published questions found for these subjects." : selectedQuestionCount + " published questions ready · this test can use up to " + Math.min(count, selectedQuestionCount) + "."}</p>
      <Btn disabled={starting || bankLoading || selectedQuestionCount === 0} onClick={start}>{starting ? "Preparing…" : mode === "Exam" ? "Start timed exam →" : "Start practice →"}</Btn>
    </div>
    {runtimeError && <p role="alert" className="mt-2 rounded-lg bg-rose-50 p-2.5 text-xs text-rose-700">{runtimeError}</p>}
  </div>
 </Panel>;
  const test = () => {
    if (!question) return <Panel className="p-6 text-sm text-slate-500">No question is loaded for this attempt.</Panel>;
    const selected = answers[question.id];
    const answerFeedback = feedback[question.id];
    const subject = bankSubjects.find(s => s.id === question.subject_id);
    const questionNumber = idx + 1;
    const title = paper.startsWith("Paper 1")
      ? "Paper-1 (General Knowledge)"
      : "Paper-2 (Kannada · English · Computer)";
    const nextQuestion = () => {
      if (idx < n - 1) setIdx(current => current + 1);
    };
    const toggleReview = () => setMarked(items => items.includes(question.id)
      ? items.filter(id => id !== question.id)
      : [...items, question.id]);

    return <div className="min-h-0 space-y-3 rounded-2xl bg-[#F3F5F9] p-2 pb-5 sm:min-h-[80vh] sm:space-y-5 sm:p-5 sm:pb-8">
      <section className="space-y-2.5 px-1 pt-1 sm:space-y-4">
        <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500 sm:text-[12px] sm:tracking-[0.18em]">
          {mode === "Exam" ? "MOCK TEST · TIMED" : "SUBJECT PRACTICE"}
        </div>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <h1 className="text-[19px] font-extrabold leading-[1.25] tracking-tight text-[#101B33] sm:text-3xl">
              KEA FDA-SDA · {mode === "Exam" ? "Mock Test" : "Practice"} · {title}
            </h1>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {mode === "Exam" && <button
            type="button"
            onClick={() => setTimerEnabled(value => !value)}
            aria-pressed={timerEnabled}
            className={cls(
              "inline-flex min-h-[38px] items-center gap-2 rounded-full border-2 px-3 py-1.5 text-[11px] font-extrabold tracking-wide transition sm:min-h-[48px] sm:gap-3 sm:px-4 sm:py-2 sm:text-sm",
              timerEnabled
                ? "border-emerald-600 bg-emerald-50 text-emerald-700"
                : "border-slate-300 bg-white text-slate-500"
            )}
          >
            <span className={cls("relative inline-flex h-6 w-10 items-center rounded-full transition sm:h-7 sm:w-12", timerEnabled ? "bg-emerald-700" : "bg-slate-300")}>
              <span className={cls("h-4 w-4 rounded-full bg-white shadow transition-transform sm:h-5 sm:w-5", timerEnabled ? "translate-x-5 sm:translate-x-6" : "translate-x-1")} />
            </span>
            ⏱ TIMER {timerEnabled ? "ON" : "PAUSED"}
          </button>}
          {mode === "Exam" && <span className="rounded-lg bg-[#E8EEF8] px-3 py-2 font-mono text-[16px] font-bold tracking-wide text-[#15213A] sm:rounded-xl sm:px-4 sm:py-3 sm:text-[20px] sm:tracking-wider">
            {timerEnabled ? timer : "PAUSED"}
          </span>}
          <button type="button" onClick={() => setConfirmSubmit(true)} disabled={submitting}
            className="rounded-lg px-3 py-2 text-[13px] font-extrabold text-[#214FC0] hover:bg-blue-50 disabled:opacity-50 sm:rounded-xl sm:px-4 sm:py-3 sm:text-[15px]">
            {submitting ? "Submitting…" : "Submit"}
          </button>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-[#E5ECF7] sm:h-2.5">
          <div className="h-full rounded-full bg-[#2352C8] transition-all" style={{ width: ((questionNumber / Math.max(1, n)) * 100) + "%" }} />
        </div>
        <div className="flex justify-between text-[10px] font-semibold text-slate-500 sm:text-[11px]">
          <span>{answeredCount} answered</span>
          <span>{n - answeredCount} remaining</span>
        </div>
      </section>

      <div className="grid grid-cols-1 items-start gap-3 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-5">
        <div className="min-w-0 space-y-3">
          <Panel className="rounded-[14px] border border-[#D9E1ED] bg-white p-3 shadow-none sm:rounded-[18px] sm:border-2 sm:p-5 lg:p-6">
            <div className="mb-3 text-[16px] font-extrabold text-[#214FC0] sm:mb-4 sm:text-[18px]">
              Question {questionNumber} of {n}
            </div>
            <div className="mb-3 inline-flex max-w-full rounded-full bg-[#E2ECFC] px-3 py-1.5 text-[11px] font-bold leading-4 text-[#214FC0] sm:mb-4 sm:px-4 sm:py-2 sm:text-[13px] sm:leading-5">
              KEA FDA-SDA · {mode === "Exam" ? "Mock Test" : "Subject Practice"} · {title}
            </div>
            <div className="mb-4 flex flex-wrap gap-1.5 sm:mb-5 sm:gap-2">
              <span className="rounded-full bg-[#EDF1F7] px-2.5 py-1.5 text-[10px] font-bold text-[#59677F] sm:px-3.5 sm:py-2 sm:text-[12px]">
                {subject?.name.en || subject?.slug || "General Knowledge"}
              </span>
              <span className="rounded-full bg-[#EDF1F7] px-2.5 py-1.5 text-[10px] font-bold text-[#59677F] sm:px-3.5 sm:py-2 sm:text-[12px]">
                {question.difficulty === "difficult" ? "Difficult" : question.difficulty === "tricky" ? "Tricky" : question.difficulty === "easy" ? "Easy" : "Moderate"}
              </span>
              <span className="rounded-full bg-[#EDF1F7] px-2.5 py-1.5 text-[10px] font-bold text-[#59677F] sm:px-3.5 sm:py-2 sm:text-[12px]">
                Q{questionNumber}
              </span>
            </div>

            <div className="mb-4 min-h-0 space-y-2 sm:mb-5 sm:space-y-2.5">
              {lang !== "ಕನ್ನಡ" && <h2 className="text-[15px] font-semibold leading-[1.5] text-[#101B33] sm:text-[16px] sm:leading-[1.6]">{question.question_text.en}</h2>}
              {lang !== "English" && <p className="text-[15px] font-semibold leading-[1.55] text-[#101B33] sm:text-[16px] sm:leading-[1.6]">{question.question_text.kn}</p>}
            </div>

            <div className="space-y-2 sm:space-y-2.5">
              {question.options.map((option, i) => {
                const isSelected = selected === i;
                const isCorrect = Boolean(answerFeedback && i === answerFeedback.correct_option);
                const isWrongChoice = Boolean(answerFeedback && isSelected && !answerFeedback.is_correct);
                return <button key={i}
                  disabled={(mode === "Practice" && Boolean(answerFeedback)) || submitting}
                  onClick={() => void saveAnswer(question.id, i)}
                  className={cls(
                    "flex min-h-[46px] w-full items-center gap-3 rounded-xl border border-[#D9E1ED] px-3 py-2 text-left transition sm:min-h-[52px] sm:gap-3.5 sm:rounded-[13px] sm:px-4 sm:py-2.5",
                    isSelected ? "border-[#214FC0] bg-[#E3ECFC]" : "bg-white hover:border-blue-300",
                    isCorrect && "border-emerald-500 bg-emerald-50",
                    isWrongChoice && "border-rose-400 bg-rose-50"
                  )}>
                  <span className={cls(
                    "flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 text-[11px] font-extrabold sm:h-8 sm:w-8 sm:text-[12px]",
                    isSelected ? "border-[#214FC0] bg-[#214FC0] text-white" : "border-[#64748B] bg-white text-[#53637D]"
                  )}>{String.fromCharCode(65 + i)}</span>
                  <span className="flex-1 text-[14px] font-medium leading-[1.4] text-[#101B33] sm:text-[15px] sm:leading-[1.5]">
                    {lang !== "ಕನ್ನಡ" && option.en}
                    {lang === "Bilingual" && <span className="mx-1 text-slate-400">/</span>}
                    {lang !== "English" && <span className={cls(lang === "Bilingual" && "block mt-1")}>{option.kn}</span>}
                  </span>
                  {answerFeedback && isCorrect && <span className="shrink-0 text-[10px] font-bold text-emerald-700">Correct answer</span>}
                </button>;
              })}
            </div>

            {mode === "Practice" && answerFeedback && <div className={cls("mt-4 rounded-xl border p-3 sm:mt-5 sm:p-4", answerFeedback.is_correct ? "border-emerald-200 bg-emerald-50" : "border-rose-200 bg-rose-50")}>
              <div className="text-[12px] font-extrabold uppercase tracking-wider">{answerFeedback.is_correct ? "Correct answer" : "Review this answer"}</div>
              {lang !== "ಕನ್ನಡ" && <p className="mt-2 text-[13px] leading-5 text-slate-700">{answerFeedback.explanation.en || "Explanation not added yet."}</p>}
              {lang !== "English" && <p className="mt-1 text-[13px] leading-5 text-slate-700">{answerFeedback.explanation.kn || "ವಿವರಣೆ ಇನ್ನೂ ಸೇರಿಸಲಾಗಿಲ್ಲ."}</p>}
            </div>}
          </Panel>

          {runtimeError && <p role="alert" className="rounded-lg bg-rose-50 p-3 text-xs text-rose-700">{runtimeError}</p>}

          {confirmSubmit && <div className="rounded-xl border border-[#D7A93B] bg-[#FFF4D8] p-4">
            <p className="text-[13px] leading-5 text-[#4A3A16]">
              <strong>Submit the test?</strong> You have answered {answeredCount} of {n}. {n - answeredCount} unanswered questions will count as skipped.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" disabled={submitting} onClick={() => void finish(false)} className="rounded-lg bg-[#214FC0] px-4 py-2.5 text-[13px] font-extrabold text-white disabled:opacity-50">
                {submitting ? "Submitting…" : "Submit now"}
              </button>
              <button type="button" disabled={submitting} onClick={() => setConfirmSubmit(false)} className="rounded-lg border border-[#D7DFEA] bg-white px-4 py-2.5 text-[13px] font-bold text-slate-700 disabled:opacity-50">
                Keep working
              </button>
            </div>
          </div>}

          <div className="grid grid-cols-2 gap-2 px-0.5 sm:flex sm:flex-wrap sm:items-center sm:gap-3">
            <button type="button" disabled={idx === 0 || submitting} onClick={() => setIdx(value => Math.max(0, value - 1))}
              className="col-span-2 min-h-[42px] rounded-lg border border-[#D9E1ED] bg-white px-3 py-2 text-[12px] font-bold text-slate-600 disabled:opacity-40 sm:col-span-1 sm:min-h-[48px] sm:rounded-xl sm:px-4 sm:text-[13px]">
              Previous question
            </button>
            <div className="contents sm:flex sm:flex-1 sm:flex-wrap sm:items-center sm:justify-end sm:gap-3">
              <button type="button" disabled={submitting} onClick={toggleReview}
                className={cls("min-h-[42px] rounded-lg border px-2 py-2 text-[11px] font-bold sm:min-h-[48px] sm:rounded-xl sm:px-4 sm:text-[13px]", marked.includes(question.id) ? "border-amber-500 bg-amber-50 text-amber-800" : "border-[#D9E1ED] bg-white text-[#101B33]")}>
                {marked.includes(question.id) ? "Marked for review ✓" : "Mark for review"}
              </button>
              <button type="button" disabled={idx >= n - 1 || submitting} onClick={nextQuestion}
                className="min-h-[42px] rounded-lg bg-[#214FC0] px-2 py-2 text-[11px] font-extrabold text-white disabled:opacity-40 sm:min-h-[48px] sm:rounded-xl sm:px-4 sm:text-[13px]">
                Save & next
              </button>
            </div>
          </div>
        </div>

        <div className="min-w-0 lg:sticky lg:top-24">
          <Panel className="rounded-[14px] border border-[#D9E1ED] bg-white p-3 shadow-none sm:rounded-[18px] sm:border-2 sm:p-4">
            <div className="mb-3 text-[15px] font-extrabold text-[#101B33] sm:text-[17px]">Question palette</div>
            <div className="grid grid-cols-5 gap-2 sm:gap-2.5">
              {activeQuestions.map((q, i) => {
                const isCurrent = i === idx;
                const isAnswered = answers[q.id] !== undefined;
                const isMarked = marked.includes(q.id);
                return <button key={q.id} type="button" onClick={() => setIdx(i)}
                  aria-label={"Go to question " + (i + 1)}
                  className={cls(
                    "aspect-square w-full max-w-[42px] justify-self-center rounded-full border-2 text-[12px] font-bold transition sm:max-w-[48px] sm:text-[13px]",
                    isCurrent ? "border-[#101B33] bg-[#214FC0] text-white ring-2 ring-[#214FC0] ring-offset-2"
                      : isMarked ? "border-amber-500 bg-amber-50 text-amber-800"
                      : isAnswered ? "border-[#214FC0] bg-[#214FC0] text-white"
                      : "border-[#D9E1ED] bg-white text-[#59677F]"
                  )}>
                  {i + 1}
                </button>;
              })}
            </div>
            <div className="mt-4 flex flex-wrap gap-x-3 gap-y-2 border-t border-slate-100 pt-3 text-[10px] font-semibold text-slate-500 sm:text-[11px]">
              <span><i className="mr-2 inline-block h-3 w-3 rounded-full bg-[#214FC0]" />Answered</span>
              <span><i className="mr-2 inline-block h-3 w-3 rounded-full border-2 border-amber-500 bg-amber-50" />For review</span>
              <span><i className="mr-2 inline-block h-3 w-3 rounded-full border-2 border-[#D9E1ED] bg-white" />Not answered</span>
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-bold text-slate-600">{answeredCount} / {n} answered</div>
              <button type="button" onClick={() => setConfirmSubmit(true)} disabled={submitting}
                className="rounded-lg bg-[#214FC0] px-3 py-2 text-[11px] font-extrabold text-white disabled:opacity-50">
                Submit test
              </button>
            </div>
          </Panel>
        </div>
      </div>
    </div>;
  };

  const results = () => {
    const reviewItems = activeQuestions.map((q, i) => {
      const row = reviewRows[q.id];
      const selectedOption = row?.selected_option ?? null;
      const correctOption = row?.correct_option ?? null;
      const status = selectedOption == null ? "skipped" : selectedOption === correctOption ? "correct" : "wrong";
      const subject = bankSubjects.find(s => s.id === q.subject_id);
      const topic = q.topic_id ? bankTopics.find(t => t.id === q.topic_id) : undefined;
      const topicName = topic?.name.en || topic?.name.kn || subject?.name.en || subject?.slug || "Uncategorised";
      return { q, i, row, selectedOption, correctOption, status, subject, topic, topicName };
    });
    const reviewCounts = {
      all: reviewItems.length,
      wrong: reviewItems.filter(item => item.status === "wrong").length,
      skipped: reviewItems.filter(item => item.status === "skipped").length,
      correct: reviewItems.filter(item => item.status === "correct").length
    };
    const filteredReviewItems = reviewFilter === "all"
      ? reviewItems
      : reviewItems.filter(item => item.status === reviewFilter);
    const topicMap = new Map<string, {
      key: string;
      name: string;
      subjectName: string;
      total: number;
      correct: number;
      wrong: number;
      skipped: number;
    }>();
    reviewItems.forEach(item => {
      const key = item.topic
        ? "topic:" + item.topic.id
        : "subject:" + (item.subject?.id || item.q.subject_id);
      const group = topicMap.get(key) || {
        key,
        name: item.topicName,
        subjectName: item.subject?.name.en || item.subject?.slug || "Subject",
        total: 0,
        correct: 0,
        wrong: 0,
        skipped: 0
      };
      group.total += 1;
      if (item.status === "correct") group.correct += 1;
      else if (item.status === "wrong") group.wrong += 1;
      else group.skipped += 1;
      topicMap.set(key, group);
    });
    const topicRows = Array.from(topicMap.values()).sort((a, b) => {
      const aAccuracy = a.correct / Math.max(1, a.correct + a.wrong);
      const bAccuracy = b.correct / Math.max(1, b.correct + b.wrong);
      return aAccuracy - bAccuracy || b.wrong - a.wrong || b.skipped - a.skipped;
    });
    const statusLabel = (status: "wrong" | "skipped" | "correct") => {
      if (status === "wrong") return lang === "ಕನ್ನಡ" ? "ತಪ್ಪು" : "Wrong";
      if (status === "skipped") return lang === "ಕನ್ನಡ" ? "ಉತ್ತರಿಸಿಲ್ಲ" : "Skipped";
      return lang === "ಕನ್ನಡ" ? "ಸರಿಯಾದ ಉತ್ತರ" : "Correct";
    };
    return <div className="space-y-5">
      <Panel className="overflow-hidden">
        <div className="bg-gradient-to-r from-[#173B76] to-[#2B59A5] p-7 text-white">
          <div className="text-xs font-extrabold uppercase tracking-widest text-blue-100">Test completed · {attemptResult?.status === "timed_out" ? "Time expired" : mode}</div>
          <h2 className="mt-2 text-2xl font-extrabold">Your question-bank report</h2>
          <div className="mt-6 flex items-end gap-8">
            <div><div className="text-4xl font-black">{score.toFixed(2)}<span className="text-lg text-blue-100"> / {attemptResult?.total_marks ?? n}</span></div><div className="mt-1 text-xs text-blue-100">Score · +1 / −0.25</div></div>
            <div><div className="text-2xl font-extrabold">{accuracy.toFixed(1)}%</div><div className="text-xs text-blue-100">Accuracy</div></div>
          </div>
        </div>
        <div className="grid grid-cols-3 divide-x divide-slate-100">
          <div className="p-4 text-center"><div className="text-2xl font-extrabold text-emerald-600">{correct}</div><div className="text-xs text-slate-500">Correct</div></div>
          <div className="p-4 text-center"><div className="text-2xl font-extrabold text-rose-600">{wrong}</div><div className="text-xs text-slate-500">Wrong</div></div>
          <div className="p-4 text-center"><div className="text-2xl font-extrabold text-slate-600">{skipped}</div><div className="text-xs text-slate-500">Skipped</div></div>
        </div>
      </Panel>

      <Panel className="overflow-hidden">
        <div className="px-5 pb-3 pt-5 sm:px-6">
          <h3 className="text-lg font-extrabold text-slate-900">Topic-wise analysis</h3>
          <p className="mt-1 text-sm text-slate-500">Weakest topics first.</p>
        </div>
        <div className="overflow-x-auto">
          <div className="min-w-[680px]">
            <div className="grid grid-cols-[minmax(260px,1fr)_110px_100px_110px_minmax(180px,1fr)] items-center gap-3 border-b border-slate-200 px-5 py-3 text-[11px] font-mono font-bold uppercase tracking-[0.12em] text-slate-500 sm:px-6">
              <span>Topic</span><span className="text-center">Correct</span><span className="text-center">Wrong</span><span className="text-center">Skipped</span><span>Accuracy</span>
            </div>
            {topicRows.length === 0 ? <div className="px-6 py-8 text-sm text-slate-500">No topic-level response data is available for this attempt.</div> : topicRows.map(item => {
              const itemAccuracy = item.correct / Math.max(1, item.correct + item.wrong) * 100;
              return <div key={item.key} className="grid grid-cols-[minmax(260px,1fr)_110px_100px_110px_minmax(180px,1fr)] items-center gap-3 border-b border-slate-200 px-5 py-4 last:border-b-0 sm:px-6">
                <div className="min-w-0"><div className="font-bold text-slate-900">{item.name}</div><div className="mt-1 text-sm text-slate-500">{item.subjectName}</div></div>
                <div className="text-center font-mono text-lg text-slate-900">{item.correct}/{item.total}</div>
                <div className="text-center font-mono text-lg text-slate-900">{item.wrong}</div>
                <div className="text-center font-mono text-lg text-slate-900">{item.skipped}</div>
                <div className="flex items-center gap-3"><div className="h-2.5 min-w-0 flex-1 overflow-hidden rounded-full bg-[#EEF1F8]"><div className="h-full rounded-full bg-[#2856A5]" style={{ width: itemAccuracy + "%" }} /></div><span className="w-10 text-right font-mono text-sm text-slate-900">{itemAccuracy.toFixed(0)}%</span></div>
              </div>;
            })}
          </div>
        </div>
      </Panel>

      <Panel className="overflow-hidden">
        <div className="flex flex-col gap-4 px-5 pb-4 pt-5 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-black text-slate-900">Review answers</h2>
            <button type="button" onClick={() => setShowReview(value => !value)} className="text-sm font-bold text-[#2856A5]">{showReview ? "Hide answers" : "Show answers"}</button>
          </div>
          {showReview && <div className="flex flex-wrap gap-2">
            {([
              { id: "all", label: "All", count: reviewCounts.all },
              { id: "wrong", label: "Wrong", count: reviewCounts.wrong },
              { id: "skipped", label: "Skipped", count: reviewCounts.skipped },
              { id: "correct", label: "Correct", count: reviewCounts.correct }
            ] as const).map(filter => <button key={filter.id} type="button" onClick={() => setReviewFilter(filter.id)} className={cls("rounded-full border px-4 py-2 text-sm font-bold transition", reviewFilter === filter.id ? "border-[#214FC0] bg-[#E8EEFC] text-[#214FC0]" : "border-slate-200 bg-white text-slate-700 hover:border-blue-300")}>{filter.label} <span className="ml-1">{filter.count}</span></button>)}
          </div>}
        </div>
        {showReview && <div className="space-y-4 px-4 pb-5 sm:px-6 sm:pb-6">
          {filteredReviewItems.length === 0 ? <div className="rounded-xl bg-slate-50 p-6 text-center text-sm text-slate-500">There are no questions in this filter.</div> : filteredReviewItems.map(item => {
            const explanation = item.row?.answer_note || {};
            const isWrong = item.status === "wrong";
            const isSkipped = item.status === "skipped";
            return <article key={item.q.id} className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
              <div className="mb-4 flex flex-wrap items-center gap-2">
                <span className="mr-1 font-mono text-base font-extrabold text-[#214FC0]">{String(item.i + 1).padStart(2, "0")}</span>
                <span className="rounded-full bg-[#E2ECFC] px-3 py-1.5 text-[11px] font-bold text-[#214FC0]">{activeTestLabel}</span>
                <span className="rounded-full bg-[#EDF1F7] px-3 py-1.5 text-[11px] font-bold text-[#59677F]">{item.subject?.name.en || item.subject?.slug || "Subject"}</span>
                <span className="rounded-full bg-[#EDF1F7] px-3 py-1.5 text-[11px] font-bold text-[#59677F]">{item.topicName}</span>
              </div>
              <div className={cls("mb-4 text-lg font-extrabold", isWrong ? "text-[#B93832]" : isSkipped ? "text-slate-600" : "text-emerald-700")}>{statusLabel(item.status)}</div>
              <div className="mb-5 space-y-2">
                {lang !== "ಕನ್ನಡ" && <h3 className="text-base font-bold leading-7 text-[#101B33] sm:text-lg">{item.q.question_text.en}</h3>}
                {lang !== "English" && <p className="text-base font-bold leading-8 text-[#101B33] sm:text-lg">{item.q.question_text.kn}</p>}
              </div>
              <div className="space-y-2.5">
                {item.q.options.map((option, optionIndex) => {
                  const isSelected = item.selectedOption === optionIndex;
                  const isCorrectOption = item.correctOption != null && item.correctOption === optionIndex;
                  const isWrongSelected = isSelected && isWrong;
                  return <div key={optionIndex} className={cls("flex min-h-[58px] items-center gap-3 rounded-xl border-2 px-3 py-3 sm:px-4", isWrongSelected ? "border-[#C83E38] bg-[#FBE7E5]" : isCorrectOption ? "border-[#198754] bg-[#DDF3E7]" : "border-[#D9E1ED] bg-white")}>
                    <span className={cls("flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 text-xs font-extrabold", isWrongSelected ? "border-[#C83E38] bg-[#C83E38] text-white" : isCorrectOption ? "border-[#198754] bg-[#198754] text-white" : "border-[#64748B] text-[#53637D]")}>{String.fromCharCode(65 + optionIndex)}</span>
                    <span className="min-w-0 flex-1 text-[15px] font-medium leading-6 text-[#101B33]">
                      {lang !== "ಕನ್ನಡ" && option.en}
                      {lang === "Bilingual" && <span className="mx-1 text-slate-400">/</span>}
                      {lang !== "English" && <span className={cls(lang === "Bilingual" && "block mt-1")}>{option.kn}</span>}
                    </span>
                    {isWrongSelected && <span className="shrink-0 text-xs font-semibold text-[#B93832]">{lang === "ಕನ್ನಡ" ? "ನಿಮ್ಮ ಉತ್ತರ" : "Your answer"}</span>}
                    {!isWrongSelected && isCorrectOption && <span className="shrink-0 text-xs font-semibold text-emerald-700">{lang === "ಕನ್ನಡ" ? "ಸರಿಯಾದ ಉತ್ತರ" : "Correct answer"}</span>}
                  </div>;
                })}
              </div>
              <div className="mt-5 rounded-xl border-l-4 border-[#2856A5] bg-[#EAF0FB] p-4 sm:p-5">
                <div className="font-extrabold text-[#214FC0]">{lang === "ಕನ್ನಡ" ? "ವಿವರಣೆ" : "Explanation"}</div>
                {lang !== "ಕನ್ನಡ" && <p className="mt-2 text-sm leading-7 text-slate-700">{explanation.en || "Explanation not added yet."}</p>}
                {lang !== "English" && <p className="mt-2 text-sm leading-8 text-slate-700">{explanation.kn || "ವಿವರಣೆ ಇನ್ನೂ ಸೇರಿಸಲಾಗಿಲ್ಲ."}</p>}
                {lang === "ಕನ್ನಡ" && explanation.en && <details className="mt-3">
                  <summary className="cursor-pointer text-sm font-bold text-[#214FC0]">ಇಂಗ್ಲಿಷ್‌ನಲ್ಲಿ ಓದಿ</summary>
                  <p className="mt-2 text-sm leading-6 text-slate-700">{explanation.en}</p>
                </details>}
                {lang === "English" && explanation.kn && <details className="mt-3">
                  <summary className="cursor-pointer text-sm font-bold text-[#214FC0]">Read in Kannada</summary>
                  <p className="mt-2 text-sm leading-7 text-slate-700">{explanation.kn}</p>
                </details>}
              </div>
              {isSkipped && <p className="mt-3 text-xs text-slate-500">{lang === "ಕನ್ನಡ" ? "ಈ ಪ್ರಶ್ನೆಗೆ ಉತ್ತರ ಆಯ್ಕೆ ಮಾಡಲಾಗಿಲ್ಲ." : "You did not select an answer for this question."}</p>}
            </article>;
          })}
        </div>}
      </Panel>
      <div className="flex flex-wrap gap-2">
        <Btn onClick={() => { setDone(false); setRunning(false); setPage("practice"); }}>Back to practice setup</Btn>
        <Btn kind="light" onClick={() => { setDone(false); setRunning(false); setPage("dashboard"); }}>Back to dashboard</Btn>
      </div>
    </div>;
  };
  const dash = () => <div className="space-y-6">
  <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#173B76] via-[#24509A] to-[#2B59A5] p-7 text-white"><div className="relative z-10 max-w-2xl"><span className="rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[10px] font-extrabold tracking-widest">KEA FDA + SDA · PREPARATION HUB</span><h2 className="mt-4 text-3xl font-black leading-tight">Your 180+ journey starts here.</h2><p className="mt-2 max-w-xl text-sm leading-6 text-blue-100">Previous papers, topic practice, mock tests and bilingual revision — in one focused workspace. FDA-level practice first, with SDA concepts for a strong foundation.</p><div className="mt-5 flex flex-wrap gap-2"><Btn onClick={() => setPage("mock")}>Start a mock test →</Btn><Btn kind="light" onClick={() => setPage("practice")}>Practice by subject</Btn></div></div><div className="absolute -right-16 -top-20 h-72 w-72 rounded-full border-[34px] border-white/5" /></div>
  <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{[{
        n: String(publishedQuestionCount),
        t: "Live questions",
        s: "Published bank",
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
        return setup();
      case "practice":
        return setup();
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
  return <div className="min-h-screen overflow-x-hidden bg-[#F4F7FC] text-slate-800"><div className="mx-auto flex min-h-screen w-full max-w-[1920px]"><aside className="hidden h-screen w-[224px] shrink-0 flex-col overflow-y-auto border-r border-slate-200 bg-white px-3 py-4 lg:sticky lg:top-0 lg:flex"><div className="flex items-center gap-3 px-2"><div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#2856A5] text-lg font-black text-white">K</div><div><div className="text-sm font-black tracking-tight">KEA ACADEMY</div><div className="text-[10px] font-bold tracking-widest text-slate-400">FDA · SDA PREP</div></div></div><div className="mt-8 px-3 text-[10px] font-black uppercase tracking-widest text-slate-400">Learning menu</div><nav className="mt-3 space-y-1">{visibleNav.map(x => <button key={x.id} onClick={() => {
            setPage(x.id);
            setRunning(false);
            setDone(false);
            setNote("");
          }} className={cls("flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-bold", page === x.id ? "bg-blue-50 text-[#2856A5]" : "text-slate-500 hover:bg-slate-50")}><span className="w-6 text-center text-base">{x.icon}</span>{x.label}{x.id === "admin" && <span className="ml-auto text-[9px] text-slate-400">ADMIN</span>}</button>)}</nav><div className="mt-auto rounded-2xl bg-[#F3F6FC] p-4"><div className="text-xs font-extrabold">Your target</div><div className="mt-1 text-2xl font-black text-[#2856A5]">180+</div><p className="mt-1 text-[11px] leading-5 text-slate-500">Accuracy first. Revise mistakes and build speed.</p><div className="mt-3 h-1.5 rounded-full bg-slate-200"><div className="h-1.5 w-[12%] rounded-full bg-[#2B59A5]" /></div></div></aside><main className="min-w-0 flex-1"><header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-slate-200 bg-white/95 px-3 py-2 backdrop-blur md:px-5"><div className="flex items-center gap-3 lg:hidden"><div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#2856A5] font-black text-white">K</div><b className="text-sm">KEA ACADEMY</b></div><div className="hidden lg:block"><div className="text-sm font-extrabold">{title}</div><div className="text-[11px] text-slate-400">Personal FDA & SDA preparation workspace</div></div><div className="flex items-center gap-2"><span className="hidden rounded-full bg-emerald-50 px-3 py-1.5 text-[10px] font-bold text-emerald-700 sm:inline-flex">● Supabase connected</span><div className="inline-flex items-center gap-1 rounded-full border border-[#D9E1ED] bg-white p-1">
  {([{ value: "English", label: "EN" }, { value: "ಕನ್ನಡ", label: "ಕನ್ನಡ" }] as const).map(option => <button key={option.value} type="button" onClick={() => setLang(option.value)} className={cls("rounded-full px-3 py-2 text-[11px] font-extrabold transition", lang === option.value ? "bg-[#214FC0] text-white" : "text-slate-500 hover:bg-slate-100")}>{option.label}</button>)}
</div><button type="button" onClick={onSignOut} title="Sign out" aria-label="Sign out" className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-100 text-xs font-black text-[#2856A5]">{displayName.slice(0, 1).toUpperCase()}</button></div></header><div className="border-b border-slate-200 bg-white px-2 py-1 lg:hidden"><div className="flex gap-1 overflow-x-auto">{visibleNav.slice(0, 7).map(x => <button key={x.id} onClick={() => {
              setPage(x.id);
              setRunning(false);
              setDone(false);
            }} className={cls("shrink-0 rounded-lg px-2.5 py-1.5 text-[11px] font-bold", page === x.id ? "bg-blue-50 text-[#2856A5]" : "text-slate-500")}>{x.label}</button>)}</div></div><div className="mx-auto w-full max-w-[1500px] px-3 py-3 md:px-5 md:py-4">{!running && !done && <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><div><div className="text-[11px] font-bold text-slate-400">YOUR STUDY WORKSPACE</div><h1 className="mt-0.5 text-xl font-black tracking-tight sm:text-2xl">{page === "dashboard" ? `Good afternoon, ${displayName}` : title}</h1><p className="mt-0.5 text-xs text-slate-500 sm:text-sm">{page === "dashboard" ? "Let’s make today’s study session count." : "Build your confidence, one topic at a time."}</p></div>{page !== "dashboard" && <Btn kind="line" onClick={() => setPage("dashboard")}>⌂ Dashboard</Btn>}</div>}{note && <div className="mb-4 flex justify-between gap-3 rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 text-sm text-blue-800"><span>{note}</span><button onClick={() => setNote("")}>×</button></div>}{body()}<footer className="mt-5 border-t border-slate-200 pt-3 text-center text-[10px] leading-5 text-slate-400">KEA Academy · Published bilingual questions, saved attempts and secure exam review are connected to Supabase.</footer></div></main></div></div>;
};