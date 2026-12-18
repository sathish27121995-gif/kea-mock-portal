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
function splitLabeledStatements(value?: string): string[] {
  const text = (value || "").trim();
  if (!text) return [];

  // Format imported matching questions with a./b./c./d. and i./ii./iii./iv.
  // markers as separate lines instead of displaying the entire list as a paragraph.
  const dottedMarkerRegex = /(^|[\s—–,:;])((?:iv|iii|ii|i)|[a-d])\.\s*/gi;
  const dottedMatches: Array<{ index: number; marker: string }> = [];
  let dottedMatch: RegExpExecArray | null;
  while ((dottedMatch = dottedMarkerRegex.exec(text)) !== null) {
    dottedMatches.push({
      index: dottedMatch.index + dottedMatch[1].length,
      marker: dottedMatch[2]
    });
  }

  const alphabeticCount = dottedMatches.filter(item => /^[a-d]$/i.test(item.marker)).length;
  const romanCount = dottedMatches.filter(item => /^(?:i|ii|iii|iv)$/i.test(item.marker)).length;

  if (alphabeticCount >= 2 && romanCount >= 2) {
    const lines: string[] = [];
    const intro = text.slice(0, dottedMatches[0].index).trim();
    if (intro) lines.push(intro);

    dottedMatches.forEach((item, index) => {
      const end = index + 1 < dottedMatches.length ? dottedMatches[index + 1].index : text.length;
      let line = text.slice(item.index, end).trim();
      line = line.replace(/\s*[—–]\s*$/, "").trim();

      if (index === dottedMatches.length - 1) {
        const instructionMatch = /(?:\bChoose the correct answer(?:\s+from the options given below)?\s*:|(?:ಕೆಳಗಿನ\s+)?(?:ಆಯ್ಕೆಗಳಲ್ಲಿ\s+)?ಸರಿಯಾದ\s+ಉತ್ತರವನ್ನು\s+ಆರಿಸಿ\s*:)/i.exec(line);
        if (instructionMatch && instructionMatch.index > 0) {
          const listPart = line.slice(0, instructionMatch.index).replace(/\s*[—–]\s*$/, "").trim();
          const instruction = line.slice(instructionMatch.index).trim();
          if (listPart) lines.push(listPart);
          if (instruction) lines.push(instruction);
          return;
        }
      }
      if (line) lines.push(line);
    });
    return lines;
  }

  // Keep the existing parenthesized (a), (b), (c), (d) behaviour.
  const regex = /\([a-d]\)/gi;
  const matches: Array<{ index: number; marker: string }> = [];
  let match: RegExpExecArray | null;
  while ((match = regex.exec(text)) !== null) {
    matches.push({ index: match.index, marker: match[0] });
  }
  if (matches.length < 2) return [text];

  const lines: string[] = [];
  if (matches[0].index > 0) {
    const intro = text.slice(0, matches[0].index).trim();
    if (intro) lines.push(intro);
  }
  matches.forEach((item, index) => {
    const end = index + 1 < matches.length ? matches[index + 1].index : text.length;
    const line = text.slice(item.index, end).trim();
    if (line) lines.push(line);
  });
  return lines;
}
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
  return <section className={cls("rounded-2xl border border-[#DCE3EE] bg-white shadow-[0_1px_3px_rgba(15,23,42,0.06)]", className)}>{children}</section>;
}
type BankSubject = { id: string; paper: string; slug: string; name: { en?: string; kn?: string }; sort_order: number; active: boolean };
type BankTopic = { id: string; subject_id: string; slug: string; name: { en?: string; kn?: string }; sort_order: number; active: boolean };
type PreviousPaper = {
  id: string;
  title: { en?: string; kn?: string };
  description: { en?: string; kn?: string };
  exam: "FDA" | "SDA" | "BOTH";
  paper: "paper1" | "paper2" | "kannada_qualifying";
  file_url: string;
  material_type: string;
  created_at: string;
  signed_url?: string;
};
type PreviousPaperMeta = {
  exam: "FDA" | "SDA" | "BOTH";
  paper: "paper1" | "paper2";
  year: number;
  title: string;
  session: string;
};
const previousPaperCatalogue: Record<string, PreviousPaperMeta> = {
  "LearnWithAnil-Karnataka-Legislative-Council-Assistant-Junior-Assistant-2025-General-Knowledge-Question-Paper.pdf": {
    exam: "BOTH", paper: "paper1", year: 2025, session: "Karnataka Legislative Council Assistant / Junior Assistant",
    title: "Karnataka Legislative Council Assistant / Junior Assistant 2025 · Paper 1 (General Knowledge)"
  },
  "LearnWithAnil-Karnataka-Legislative-Council-Assistant-Junior-Assistant-2025-Kannada-English-Computer-Question-Paper.pdf": {
    exam: "BOTH", paper: "paper2", year: 2025, session: "Karnataka Legislative Council Assistant / Junior Assistant",
    title: "Karnataka Legislative Council Assistant / Junior Assistant 2025 · Paper 2 (Kannada, English & Computer)"
  },
  "LearnWithAnil-KEA-FDA-2026-General-Knowledge-Question-Paper.pdf": {
    exam: "FDA", paper: "paper1", year: 2026, session: "KEA FDA RPC · January 2026",
    title: "KEA FDA 2026 · Paper 1 (General Knowledge)"
  },
  "LearnWithAnil-KEA-FDA-2026-Kannada-English-Computer-Question-Paper.pdf": {
    exam: "FDA", paper: "paper2", year: 2026, session: "KEA FDA RPC · January 2026",
    title: "KEA FDA 2026 · Paper 2 (Kannada, English & Computer)"
  },
  "LearnWithAnil-KEA-FDA-Kalyana-Karnataka-December-2025-General-Knowledge-Question-Paper.pdf": {
    exam: "FDA", paper: "paper1", year: 2025, session: "Kalyana Karnataka · December 2025",
    title: "KEA FDA Kalyana Karnataka · December 2025 · Paper 1 (General Knowledge)"
  },
  "LearnWithAnil-KEA-FDA-Kalyana-Karnataka-December-2025-Kannada-English-Computer-Question-Paper.pdf": {
    exam: "FDA", paper: "paper2", year: 2025, session: "Kalyana Karnataka · December 2025",
    title: "KEA FDA Kalyana Karnataka · December 2025 · Paper 2 (Kannada, English & Computer)"
  },
  "LearnWithAnil-KEA-SDA-2026-General-Knowledge-Question-Paper.pdf": {
    exam: "SDA", paper: "paper1", year: 2026, session: "KEA SDA RPC · January 2026",
    title: "KEA SDA 2026 · Paper 1 (General Knowledge)"
  },
  "LearnWithAnil-KEA-SDA-2026-Kalyana-Karnataka-General-Knowledge-Question-Paper.pdf": {
    exam: "SDA", paper: "paper1", year: 2026, session: "Kalyana Karnataka · February 2026",
    title: "KEA SDA Kalyana Karnataka 2026 · Paper 1 (General Knowledge)"
  },
  "LearnWithAnil-KEA-SDA-2026-Kalyana-Karnataka-Kannada-English-Computer-Question-Paper.pdf": {
    exam: "SDA", paper: "paper2", year: 2026, session: "Kalyana Karnataka · February 2026",
    title: "KEA SDA Kalyana Karnataka 2026 · Paper 2 (Kannada, English & Computer)"
  },
  "LearnWithAnil-KEA-SDA-2026-Kannada-English-Computer-Question-Paper.pdf": {
    exam: "SDA", paper: "paper2", year: 2026, session: "KEA SDA RPC · January 2026",
    title: "KEA SDA 2026 · Paper 2 (Kannada, English & Computer)"
  },
  "LearnWithAnil-KEA-SDA-October-2026-General-Knowledge-Question-Paper.pdf": {
    exam: "SDA", paper: "paper1", year: 2026, session: "SDA · October 2026",
    title: "KEA SDA October 2026 · Paper 1 (General Knowledge)"
  },
  "LearnWithAnil-KEA-SDA-October-2026-Kannada-English-Computer-Question-Paper.pdf": {
    exam: "SDA", paper: "paper2", year: 2026, session: "SDA · October 2026",
    title: "KEA SDA October 2026 · Paper 2 (Kannada, English & Computer)"
  }
};
type PublishedMockTest = { id: string; title: { en?: string; kn?: string }; exam: string; paper: string; duration_minutes: number; total_questions: number; negative_mark: number; created_at?: string };
type MockSeriesProgress = { mock_test_id: string; answered_count: number; total_questions: number; status: string; progress_percent: number };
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
type MistakeItem = {
  question_id: string;
  question_text: { en?: string; kn?: string };
  options: Array<{ en?: string; kn?: string }>;
  exam: string;
  paper: string;
  difficulty: string;
  source_type: string;
  source_year: number | null;
  subject_en: string | null;
  subject_kn: string | null;
  topic_en: string | null;
  topic_kn: string | null;
  last_wrong_option: number;
  wrong_count: number;
  correct_streak: number;
};
type MistakeReviewFeedback = {
  is_correct: boolean;
  correct_option: number;
  answer_note: { en?: string; kn?: string };
  correct_streak: number;
  resolved: boolean;
};
type PerformanceProfile = { id: string; display_name: string; role: string };
type PerformanceAttempt = {
  id: string;
  user_id: string;
  paper: string;
  mode: string;
  started_at: string;
  submitted_at: string;
  total_questions: number;
  correct_count: number;
  wrong_count: number;
  skipped_count: number;
  score: number;
  status: string;
};
type PerformanceAnswer = {
  attempt_id: string;
  question_id: string;
  selected_option: number | null;
  is_correct: boolean | null;
};
type PerformanceQuestionMeta = { id: string; paper: string; subject_id: string; topic_id: string | null };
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
  const [darkMode, setDarkMode] = useState(() => {
    if (typeof window === "undefined") return false;
    return window.localStorage.getItem("kea-academy-theme") === "dark";
  });
  useEffect(() => {
    window.localStorage.setItem("kea-academy-theme", darkMode ? "dark" : "light");
  }, [darkMode]);
  const [bankSubjects, setBankSubjects] = useState<BankSubject[]>([]);
  const [bankTopics, setBankTopics] = useState<BankTopic[]>([]);
  const [bankQuestions, setBankQuestions] = useState<BankQuestion[]>([]);
  const [previousPapers, setPreviousPapers] = useState<PreviousPaper[]>([]);
  const [publishedPYQTests, setPublishedPYQTests] = useState<PublishedMockTest[]>([]);
  const [publishedMockSeriesTests, setPublishedMockSeriesTests] = useState<PublishedMockTest[]>([]);
  const [selectedMockSeriesId, setSelectedMockSeriesId] = useState("");
  const [mockSeriesPickerOpen, setMockSeriesPickerOpen] = useState(false);
  const [mockSeriesProgress, setMockSeriesProgress] = useState<Record<string, MockSeriesProgress>>({});
  const [mockSeriesProgressError, setMockSeriesProgressError] = useState("");
  const [mockSeriesImportFile, setMockSeriesImportFile] = useState<File | null>(null);
  const [mockSeriesImportBusy, setMockSeriesImportBusy] = useState(false);
  const [mockSeriesImportMessage, setMockSeriesImportMessage] = useState("");
  const [pyqImportFile, setPyqImportFile] = useState<File | null>(null);
  const [pyqImportBusy, setPyqImportBusy] = useState(false);
  const [pyqImportMessage, setPyqImportMessage] = useState("");
  const [previousPaperFiles, setPreviousPaperFiles] = useState<File[]>([]);
  const [previousPaperFilter, setPreviousPaperFilter] = useState<"ALL" | "FDA" | "SDA" | "BOTH">("ALL");
  const [previousPaperTypeFilter, setPreviousPaperTypeFilter] = useState<"ALL" | "paper1" | "paper2">("ALL");
  const [paperUploadBusy, setPaperUploadBusy] = useState(false);
  const [paperUploadMessage, setPaperUploadMessage] = useState("");
  const [publishedTestMode, setPublishedTestMode] = useState<"full" | "subject" | "vijaya">("full");
  const [publishedMockTests, setPublishedMockTests] = useState<PublishedMockTest[]>([]);
  const [selectedFullMockId, setSelectedFullMockId] = useState("");
  const [publishedSectionalTests, setPublishedSectionalTests] = useState<PublishedMockTest[]>([]);
  const [selectedSectionalTestId, setSelectedSectionalTestId] = useState("");
  const [bankLoading, setBankLoading] = useState(true);
  const [bankError, setBankError] = useState("");
  const [liveQuestionCount, setLiveQuestionCount] = useState(0);
  const [subjectProgress, setSubjectProgress] = useState<Record<string, number>>({});
  const [performanceLoading, setPerformanceLoading] = useState(false);
  const [performanceError, setPerformanceError] = useState("");
  const [performanceProfileError, setPerformanceProfileError] = useState("");
  const [performanceProfiles, setPerformanceProfiles] = useState<PerformanceProfile[]>([]);
  const [performanceProfilesLoaded, setPerformanceProfilesLoaded] = useState(false);
  const [selectedPerformanceUserId, setSelectedPerformanceUserId] = useState("");
  const [performanceRefreshKey, setPerformanceRefreshKey] = useState(0);
  const [mistakeRefreshKey, setMistakeRefreshKey] = useState(0);
  const [performanceAttempts, setPerformanceAttempts] = useState<PerformanceAttempt[]>([]);
  const [performanceAnswers, setPerformanceAnswers] = useState<PerformanceAnswer[]>([]);
  const [performanceQuestions, setPerformanceQuestions] = useState<PerformanceQuestionMeta[]>([]);
  const [heatmapPaper, setHeatmapPaper] = useState<"paper1" | "paper2">("paper1");
  const [heatmapSubjectId, setHeatmapSubjectId] = useState("all");
  const [heatmapTopicId, setHeatmapTopicId] = useState("all");
  const [importBusy, setImportBusy] = useState(false);
  const fetchAllBankQuestions = async () => {
    const rows: BankQuestion[] = [];
    const pageSize = 1000;
    for (let from = 0; from < 20000; from += pageSize) {
      const { data, error } = await supabaseClient
        .from("questions")
        .select("id, topic_id, exam, paper, subject_id, question_text, options, question_type, difficulty, source_type, source_year, source_exam, source_paper, status, created_at")
        .order("created_at", { ascending: false })
        .order("id", { ascending: true })
        .range(from, from + pageSize - 1);
      if (error) return { data: null as BankQuestion[] | null, error };
      const batch = (data || []) as BankQuestion[];
      rows.push(...batch);
      if (batch.length < pageSize) break;
    }
    return { data: rows, error: null };
  };
  const refreshPublishedQuestionCount = async () => {
    const { count, error } = await supabaseClient
      .from("questions")
      .select("id", { count: "exact", head: true })
      .eq("status", "published");
    if (!error && typeof count === "number") setLiveQuestionCount(count);
  };
  const loadBank = async () => {
    setBankLoading(true);
    setBankError("");
    const [subjectResult, topicResult, mockTestResult, papersResult, pyqTestResult, mockSeriesTestResult, sectionalTestResult, publishedCountResult] = await Promise.all([
      supabaseClient.from("subjects").select("id, paper, slug, name, sort_order, active").eq("active", true).order("sort_order", { ascending: true }),
      supabaseClient.from("topics").select("id, subject_id, slug, name, sort_order, active").eq("active", true).order("sort_order", { ascending: true }),
      supabaseClient.from("mock_tests").select("id, title, exam, paper, duration_minutes, total_questions, negative_mark, created_at").eq("published", true).eq("test_type", "full_mock").order("created_at", { ascending: true }),
      supabaseClient.from("study_materials").select("id, title, description, exam, paper, file_url, material_type, created_at").eq("published", true).eq("material_type", "pdf").order("created_at", { ascending: false }),
      supabaseClient.from("mock_tests").select("id, title, exam, paper, duration_minutes, total_questions, negative_mark").eq("published", true).eq("test_type", "pyq").order("created_at", { ascending: false }),
      supabaseClient.from("mock_tests").select("id, title, exam, paper, duration_minutes, total_questions, negative_mark, created_at").eq("published", true).eq("test_type", "mock_series").order("created_at", { ascending: true }),
      supabaseClient.from("mock_tests").select("id, title, exam, paper, duration_minutes, total_questions, negative_mark, created_at").eq("published", true).eq("test_type", "sectional").order("created_at", { ascending: true }),
      supabaseClient.from("questions").select("id", { count: "exact", head: true }).eq("status", "published")
    ]);
    const questionResult = await fetchAllBankQuestions();
    if (subjectResult.error || questionResult.error || mockTestResult.error || pyqTestResult.error || mockSeriesTestResult.error || sectionalTestResult.error || publishedCountResult.error) {
      setBankError(subjectResult.error?.message || questionResult.error?.message || mockTestResult.error?.message || pyqTestResult.error?.message || mockSeriesTestResult.error?.message || sectionalTestResult.error?.message || publishedCountResult.error?.message || "Could not load the question bank.");
    } else {
      const subjects = (subjectResult.data || []) as BankSubject[];
      const topics = (topicResult.data || []) as BankTopic[];
      const questions = (questionResult.data || []) as BankQuestion[];
      const mockTests = (mockTestResult.data || []) as PublishedMockTest[];
      const pyqTests = (pyqTestResult.data || []) as PublishedMockTest[];
      const mockSeriesTests = (mockSeriesTestResult.data || []) as PublishedMockTest[];
      const sectionalTests = (sectionalTestResult.data || []) as PublishedMockTest[];
      setBankSubjects(subjects);
      setBankTopics(topics);
      setBankQuestions(questions);
      setLiveQuestionCount(typeof publishedCountResult.count === "number" ? publishedCountResult.count : questions.filter(q => q.status === "published").length);
      const materials = (papersResult.data || []) as PreviousPaper[];
      const signedMaterials = await Promise.all(materials.map(async material => {
        if (!material.file_url) return material;
        const { data: signedData } = await supabaseClient.storage.from("previous-papers").createSignedUrl(material.file_url, 60 * 60);
        return { ...material, signed_url: signedData?.signedUrl };
      }));
      setPreviousPapers(signedMaterials);
      setPublishedPYQTests(pyqTests);
      setPublishedMockSeriesTests(mockSeriesTests);
      setSelectedMockSeriesId(current => current || mockSeriesTests[0]?.id || "");
      setPublishedMockTests(mockTests);
      setSelectedFullMockId(current => current || mockTests[0]?.id || "");
      setPublishedSectionalTests(sectionalTests);
      setSelectedSectionalTestId(current => sectionalTests.some(test => test.id === current) ? current : (sectionalTests[0]?.id || ""));
      // Load each student's latest attempt progress for every published mock and sectional test.
      const { data: authResult } = await supabaseClient.auth.getUser();
      if (authResult.user) {
        const { data: attempts, error: attemptsError } = await supabaseClient
          .from("test_attempts")
          .select("id, mock_test_id, total_questions, status, correct_count, wrong_count, skipped_count, started_at")
          .eq("user_id", authResult.user.id)
          .not("mock_test_id", "is", null)
          .order("started_at", { ascending: false });
        if (attemptsError) {
          setMockSeriesProgressError(attemptsError.message);
        } else {
          const latestByTest = new Map<string, any>();
          (attempts || []).forEach(attempt => {
            if (attempt.mock_test_id && !latestByTest.has(attempt.mock_test_id)) latestByTest.set(attempt.mock_test_id, attempt);
          });
          const latestAttempts = [...latestByTest.values()];
          const answeredByAttempt = new Map<string, number>();
          if (latestAttempts.length) {
            const { data: answerRows, error: answersError } = await supabaseClient
              .from("attempt_answers")
              .select("attempt_id")
              .in("attempt_id", latestAttempts.map(attempt => attempt.id))
              .not("selected_option", "is", null);
            if (answersError) setMockSeriesProgressError(answersError.message);
            else (answerRows || []).forEach(row => answeredByAttempt.set(row.attempt_id, (answeredByAttempt.get(row.attempt_id) || 0) + 1));
          }
          const nextProgress: Record<string, MockSeriesProgress> = {};
          latestAttempts.forEach(attempt => {
            const completed = attempt.status === "submitted" || attempt.status === "timed_out";
            const answered = completed
              ? Math.max(0, Number(attempt.correct_count || 0) + Number(attempt.wrong_count || 0))
              : answeredByAttempt.get(attempt.id) || 0;
            const total = Math.max(0, Number(attempt.total_questions || 0));
            nextProgress[attempt.mock_test_id] = {
              mock_test_id: attempt.mock_test_id,
              answered_count: Math.min(total, answered),
              total_questions: total,
              status: attempt.status || "in_progress",
              progress_percent: total ? Math.floor(Math.min(total, answered) * 100 / total) : 0
            };
          });
          setMockSeriesProgress(nextProgress);
          setMockSeriesProgressError("");
        }
      } else {
        setMockSeriesProgress({});
      }
      setPicked(current => current.length ? current : subjects.filter(s => s.paper === "paper1").map(s => s.slug));
    }
    setBankLoading(false);
  };
  const [paper, setPaper] = useState<keyof typeof papers>("Paper 1 · General Knowledge");
  const [lang, setLang] = useState("ಕನ್ನಡ");
  const [mode, setMode] = useState("Exam");
  const [count, setCount] = useState(25);
  const [picked, setPicked] = useState<string[]>([]);
  const [running, setRunning] = useState(false);
  const [done, setDone] = useState(false);
  const [idx, setIdx] = useState(0);
  const [activeQuestions, setActiveQuestions] = useState<BankQuestion[]>([]);
  const [attemptId, setAttemptId] = useState("");
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [marked, setMarked] = useState<string[]>([]);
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
  const [mistakeItems, setMistakeItems] = useState<MistakeItem[]>([]);
  const [mistakeLoading, setMistakeLoading] = useState(false);
  const [mistakeError, setMistakeError] = useState("");
  const [mistakeProfiles, setMistakeProfiles] = useState<PerformanceProfile[]>([]);
  const [mistakeProfilesLoaded, setMistakeProfilesLoaded] = useState(false);
  const [mistakeProfileError, setMistakeProfileError] = useState("");
  const [selectedMistakeUserId, setSelectedMistakeUserId] = useState("");
  const [mistakeSelections, setMistakeSelections] = useState<Record<string, number>>({});
  const [mistakeReviewingId, setMistakeReviewingId] = useState("");
  const [mistakeFeedback, setMistakeFeedback] = useState<Record<string, MistakeReviewFeedback>>({});
  const [mistakePaperFilter, setMistakePaperFilter] = useState<"all" | "paper1" | "paper2">("all");
  const [mistakeSubjectFilter, setMistakeSubjectFilter] = useState("");
  const [mistakeTopicFilter, setMistakeTopicFilter] = useState("");
  const [note, setNote] = useState("");
  const [json, setJson] = useState('[\n  {\n    "exam": "FDA",\n    "paper": "paper1",\n    "subject_slug": "polity",\n    "question_text": { "en": "Which Article guarantees the Right to Life and Personal Liberty?", "kn": "ಜೀವಿಸುವ ಹಕ್ಕು ಮತ್ತು ವೈಯಕ್ತಿಕ ಸ್ವಾತಂತ್ರ್ಯವನ್ನು ಯಾವ ವಿಧಿಯು ಖಾತರಿಪಡಿಸುತ್ತದೆ?" },\n    "options": [\n      { "en": "Article 14", "kn": "ವಿಧಿ 14" },\n      { "en": "Article 19", "kn": "ವಿಧಿ 19" },\n      { "en": "Article 21", "kn": "ವಿಧಿ 21" },\n      { "en": "Article 32", "kn": "ವಿಧಿ 32" }\n    ],\n    "correct_option": 2,\n    "difficulty": "moderate",\n    "source_type": "mock",\n    "source_year": null,\n    "source_exam": "KEA",\n    "source_paper": "FDA Paper 1",\n    "source_reference": "",\n    "explanation": { "en": "Article 21 protects life and personal liberty.", "kn": "ವಿಧಿ 21 ಜೀವ ಮತ್ತು ವೈಯಕ್ತಿಕ ಸ್ವಾತಂತ್ರ್ಯವನ್ನು ರಕ್ಷಿಸುತ್ತದೆ." },\n    "status": "draft"\n  }\n]');
  const [imported, setImported] = useState(0);
  useEffect(() => {
    void loadBank();
  }, [supabaseClient]);
  useEffect(() => {
    let refreshTimer: ReturnType<typeof setTimeout> | null = null;
    const channel = supabaseClient
      .channel("kea-live-question-count")
      .on("postgres_changes", { event: "*", schema: "public", table: "questions" }, () => {
        if (refreshTimer) clearTimeout(refreshTimer);
        refreshTimer = setTimeout(() => { void refreshPublishedQuestionCount(); }, 600);
      })
      .subscribe();
    return () => {
      if (refreshTimer) clearTimeout(refreshTimer);
      void supabaseClient.removeChannel(channel);
    };
  }, [supabaseClient]);

  const fetchAllMyMistakes = async (targetUserId: string) => {
    const collected: MistakeItem[] = [];
    const pageSize = 500;
    for (let offset = 0; ; offset += pageSize) {
      const { data, error } = await supabaseClient
        .rpc("get_my_mistakes", { p_user_id: targetUserId })
        .range(offset, offset + pageSize - 1);
      if (error) return { data: null, error };
      const rows = (data || []) as MistakeItem[];
      collected.push(...rows);
      if (rows.length < pageSize) break;
    }
    return { data: collected, error: null };
  };

  const loadMyMistakes = async (targetUserId?: string) => {
    setMistakeLoading(true);
    setMistakeError("");
    let target = targetUserId;
    if (userRole === "admin") {
      target = target || selectedMistakeUserId;
    } else {
      const { data: authData, error: authError } = await supabaseClient.auth.getUser();
      if (authError || !authData.user) {
        setMistakeError(authError?.message || "Please sign in again to view your mistakes.");
        setMistakeLoading(false);
        return;
      }
      target = authData.user.id;
    }
    if (!target) {
      setMistakeItems([]);
      setMistakeLoading(false);
      return;
    }
    const { data, error } = await fetchAllMyMistakes(target);
    if (error) {
      setMistakeError(error.message);
      setMistakeItems([]);
    } else {
      setMistakeItems(data || []);
      setMistakeFeedback({});
      setMistakeSelections({});
    }
    setMistakeLoading(false);
  };

  useEffect(() => {
    if (page !== "mistakes" || userRole !== "admin") return;
    let cancelled = false;
    const loadStudentProfiles = async () => {
      setMistakeProfilesLoaded(false);
      setMistakeProfileError("");
      const { data, error } = await supabaseClient
        .from("profiles")
        .select("id, display_name, role")
        .in("role", ["student", "admin"])
        .order("display_name", { ascending: true });
      if (cancelled) return;
      if (error) {
        setMistakeProfileError(error.message);
        setMistakeProfiles([]);
        setMistakeProfilesLoaded(true);
        setMistakeLoading(false);
        return;
      }
      const profiles = (data || []) as PerformanceProfile[];
      setMistakeProfiles(profiles);
      const { data: authData } = await supabaseClient.auth.getUser();
      const ownProfile = profiles.find(profile => profile.id === authData.user?.id);
      setSelectedMistakeUserId(current =>
        profiles.some(profile => profile.id === current) ? current : (ownProfile?.id || profiles.find(profile => profile.role === "student")?.id || profiles[0]?.id || "")
      );
      setMistakeProfilesLoaded(true);
    };
    void loadStudentProfiles();
    return () => { cancelled = true; };
  }, [page, userRole, supabaseClient]);

  useEffect(() => {
    if (page !== "mistakes") return;
    if (userRole === "admin" && (!mistakeProfilesLoaded || mistakeProfileError)) return;
    let cancelled = false;
    const load = async () => {
      setMistakeLoading(true);
      setMistakeError("");
      let targetUserId = selectedMistakeUserId;
      if (userRole !== "admin") {
        const { data: authData, error: authError } = await supabaseClient.auth.getUser();
        if (authError || !authData.user) {
          if (!cancelled) {
            setMistakeError(authError?.message || "Please sign in again to view your mistakes.");
            setMistakeLoading(false);
          }
          return;
        }
        targetUserId = authData.user.id;
      }
      if (!targetUserId) {
        if (!cancelled) {
          setMistakeItems([]);
          setMistakeLoading(false);
        }
        return;
      }
      const { data, error } = await fetchAllMyMistakes(targetUserId);
      if (cancelled) return;
      if (error) {
        setMistakeError(error.message);
        setMistakeItems([]);
      } else {
        setMistakeItems(data || []);
        setMistakeFeedback({});
        setMistakeSelections({});
      }
      setMistakeLoading(false);
    };
    void load();
    return () => { cancelled = true; };
  }, [page, userRole, selectedMistakeUserId, mistakeProfilesLoaded, mistakeProfileError, mistakeRefreshKey, supabaseClient]);

  useEffect(() => {
    if ((page !== "mock" && page !== "pyq") || running) return;
    let cancelled = false;
    const loadMockSeriesProgress = async () => {
      setMockSeriesProgressError("");
      const { data, error } = await supabaseClient.rpc("get_my_published_test_progress");
      if (cancelled) return;
      if (error) {
        setMockSeriesProgressError(error.message);
        return;
      }
      const progressMap: Record<string, MockSeriesProgress> = {};
      ((data || []) as MockSeriesProgress[]).forEach(row => {
        progressMap[row.mock_test_id] = row;
      });
      setMockSeriesProgress(progressMap);
    };
    void loadMockSeriesProgress();
    return () => { cancelled = true; };
  }, [page, running, done, supabaseClient]);

  useEffect(() => {
    if (page !== "performance" || userRole !== "admin") return;
    let cancelled = false;
    const loadPerformanceProfiles = async () => {
      setPerformanceProfilesLoaded(false);
      setPerformanceProfileError("");
      setPerformanceLoading(true);
      const { data, error } = await supabaseClient
        .from("profiles")
        .select("id, display_name, role")
        .in("role", ["student", "admin"])
        .order("display_name", { ascending: true });
      if (cancelled) return;
      if (error) {
        setPerformanceProfileError(error.message);
        setPerformanceProfiles([]);
        setPerformanceProfilesLoaded(true);
        setPerformanceLoading(false);
        return;
      }
      const profiles = (data || []) as PerformanceProfile[];
      setPerformanceProfiles(profiles);
      const { data: authData } = await supabaseClient.auth.getUser();
      const ownProfile = profiles.find(profile => profile.id === authData.user?.id);
      setSelectedPerformanceUserId(current =>
        profiles.some(profile => profile.id === current) ? current : (ownProfile?.id || profiles.find(profile => profile.role === "student")?.id || profiles[0]?.id || "")
      );
      setPerformanceProfilesLoaded(true);
      if (!profiles.length) setPerformanceLoading(false);
    };
    void loadPerformanceProfiles();
    return () => { cancelled = true; };
  }, [page, userRole, supabaseClient]);

  useEffect(() => {
    if (page !== "performance") return;
    if (userRole === "admin" && (!performanceProfilesLoaded || performanceProfileError)) return;
    let cancelled = false;
    const loadPerformance = async () => {
      setPerformanceLoading(true);
      setPerformanceError("");
      const { data: authData, error: authError } = await supabaseClient.auth.getUser();
      if (authError || !authData.user) {
        if (!cancelled) {
          setPerformanceError(authError?.message || "Please sign in again to view performance.");
          setPerformanceLoading(false);
        }
        return;
      }
      const targetUserId = userRole === "admin" ? selectedPerformanceUserId : authData.user.id;
      if (!targetUserId) {
        if (!cancelled) {
          setPerformanceAttempts([]);
          setPerformanceAnswers([]);
          setPerformanceQuestions([]);
          setPerformanceLoading(false);
        }
        return;
      }
      const attemptRows: PerformanceAttempt[] = [];
      const attemptPageSize = 500;
      for (let offset = 0; ; offset += attemptPageSize) {
        if (cancelled) return;
        const { data: attemptPage, error: attemptError } = await supabaseClient
          .from("test_attempts")
          .select("id, user_id, paper, mode, status, started_at, submitted_at, total_questions, correct_count, wrong_count, skipped_count, score")
          .eq("user_id", targetUserId)
          .in("status", ["submitted", "timed_out"])
          .order("submitted_at", { ascending: false })
          .order("id", { ascending: false })
          .range(offset, offset + attemptPageSize - 1);
        if (attemptError) {
          if (!cancelled) {
            setPerformanceError(attemptError.message);
            setPerformanceLoading(false);
          }
          return;
        }
        const pageRows = (attemptPage || []) as PerformanceAttempt[];
        attemptRows.push(...pageRows);
        if (pageRows.length < attemptPageSize) break;
      }
      if (!attemptRows.length) {
        if (!cancelled) {
          setPerformanceAttempts([]);
          setPerformanceAnswers([]);
          setPerformanceQuestions([]);
          setPerformanceLoading(false);
        }
        return;
      }

      // PostgREST responses are paged; collect every saved response for every completed attempt.
      const answerRows: PerformanceAnswer[] = [];
      const attemptBatchSize = 25;
      const answerPageSize = 1000;
      for (let batchStart = 0; batchStart < attemptRows.length; batchStart += attemptBatchSize) {
        if (cancelled) return;
        const attemptIds = attemptRows.slice(batchStart, batchStart + attemptBatchSize).map(item => item.id);
        for (let answerOffset = 0; ; answerOffset += answerPageSize) {
          const { data: answerPage, error: answerError } = await supabaseClient
            .from("attempt_answers")
            .select("attempt_id, question_id, selected_option, is_correct")
            .in("attempt_id", attemptIds)
            .order("attempt_id", { ascending: true })
            .order("question_id", { ascending: true })
            .range(answerOffset, answerOffset + answerPageSize - 1);
          if (answerError) {
            if (!cancelled) {
              setPerformanceError(answerError.message);
              setPerformanceLoading(false);
            }
            return;
          }
          const pageRows = (answerPage || []) as PerformanceAnswer[];
          answerRows.push(...pageRows);
          if (pageRows.length < answerPageSize) break;
        }
      }

      const questionIds = Array.from(new Set(answerRows.map(item => item.question_id)));
      const questionRows: PerformanceQuestionMeta[] = [];
      const questionBatchSize = 400;
      for (let offset = 0; offset < questionIds.length; offset += questionBatchSize) {
        if (cancelled) return;
        const { data: questionPage, error: questionError } = await supabaseClient
          .from("questions")
          .select("id, paper, subject_id, topic_id")
          .in("id", questionIds.slice(offset, offset + questionBatchSize));
        if (questionError) {
          if (!cancelled) {
            setPerformanceError(questionError.message);
            setPerformanceLoading(false);
          }
          return;
        }
        questionRows.push(...((questionPage || []) as PerformanceQuestionMeta[]));
      }
      if (!cancelled) {
        setPerformanceAttempts(attemptRows);
        setPerformanceAnswers(answerRows);
        setPerformanceQuestions(questionRows);
        setPerformanceLoading(false);
      }
    };
    void loadPerformance();
    return () => { cancelled = true; };
  }, [page, supabaseClient, userRole, selectedPerformanceUserId, performanceProfilesLoaded, performanceProfileError, performanceRefreshKey]);
  // Keep both admin accounts' reports synchronized when either account saves answers,
  // submits a test, or reviews a mistake. Report queries remain scoped to the selected account.
  useEffect(() => {
    let active = true;
    const channel = supabaseClient
      .channel("academy-progress-live-sync")
      .on("postgres_changes", { event: "*", schema: "public", table: "test_attempts" }, () => {
        if (!active) return;
        setPerformanceRefreshKey(value => value + 1);
        setMistakeRefreshKey(value => value + 1);
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "attempt_answers" }, () => {
        if (!active) return;
        setPerformanceRefreshKey(value => value + 1);
        setMistakeRefreshKey(value => value + 1);
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "mistake_review_progress" }, () => {
        if (!active) return;
        setMistakeRefreshKey(value => value + 1);
      })
      .subscribe();
    return () => {
      active = false;
      void supabaseClient.removeChannel(channel);
    };
  }, [supabaseClient]);

  const paperCode = paper.startsWith("Paper 1") ? "paper1" : "paper2";
  useEffect(() => {
    if (page !== "practice") return;
    let cancelled = false;
    const loadSubjectProgress = async () => {
      const { data: authData, error: authError } = await supabaseClient.auth.getUser();
      if (authError || !authData.user) {
        if (!cancelled) setSubjectProgress({});
        return;
      }
      const { data, error } = await supabaseClient
        .from("student_subject_progress")
        .select("subject_id, attempted_questions")
        .eq("user_id", authData.user.id)
        .eq("paper", paperCode);
      if (!cancelled) {
        if (error) {
          console.error("Could not load synchronized subject progress:", error.message);
          setSubjectProgress({});
        } else {
          const next: Record<string, number> = {};
          (data || []).forEach((row: { subject_id: string; attempted_questions: number }) => {
            next[row.subject_id] = Number(row.attempted_questions) || 0;
          });
          setSubjectProgress(next);
        }
      }
    };
    void loadSubjectProgress();
    return () => { cancelled = true; };
  }, [page, paperCode, supabaseClient, performanceRefreshKey]);
  const subjectsForPaper = bankSubjects.filter(s => s.paper === paperCode);
  const selectedQuestionRows = bankQuestions.filter(q => {
    const subject = bankSubjects.find(s => s.id === q.subject_id);
    return q.status === "published"
      && q.paper === paperCode
      && Boolean(subject && picked.includes(subject.slug))
      && q.question_type === "single_choice";
  });
  const selectedQuestionCount = selectedQuestionRows.length;
  const paperFullMockTests = publishedMockTests.filter(test => test.paper === paperCode).sort((a, b) => (a.created_at || "").localeCompare(b.created_at || "") || (a.title.en || "").localeCompare(b.title.en || ""));
  // Curated original practice sets are deliberately kept out of Subject Practice and mock cards.
  const isNewPracticeSet = (test: PublishedMockTest) => (test.title.en || test.title.kn || "").toLocaleLowerCase().includes("original kea-style mini practice set");
  const paperSectionalTests = publishedSectionalTests.filter(test => test.paper === paperCode && !isNewPracticeSet(test));
  const paperSectionalGroups = paperSectionalTests.reduce((groups, test) => {
    const fullTitle = test.title.en || test.title.kn || "Subject";
    const subjectName = (fullTitle.split("·").slice(1).join("·").trim() || fullTitle)
      .replace(/\s*\(\d+\s*(?:Questions?|ಪ್ರಶ್ನೆಗಳು?)\)\s*$/i, "")
      .trim();
    const existing = groups.find(group => group.subjectName.toLocaleLowerCase() === subjectName.toLocaleLowerCase());
    if (existing) existing.tests.push(test);
    else groups.push({ subjectName, tests: [test] });
    return groups;
  }, [] as { subjectName: string; tests: PublishedMockTest[] }[])
    .sort((a, b) => {
      const aOrder = bankSubjects.find(subject => subject.name.en.toLocaleLowerCase() === a.subjectName.toLocaleLowerCase())?.sort_order ?? 999;
      const bOrder = bankSubjects.find(subject => subject.name.en.toLocaleLowerCase() === b.subjectName.toLocaleLowerCase())?.sort_order ?? 999;
      return aOrder - bOrder || a.subjectName.localeCompare(b.subjectName);
    });
  const paperMockSeriesTests = publishedMockSeriesTests
    .filter(test => test.paper === paperCode)
    .sort((a, b) => {
      const number = (test: PublishedMockTest) => Number((test.title.en || "").match(/Mock\s+(\d+)/i)?.[1] || 0);
      return number(a) - number(b) || (a.created_at || "").localeCompare(b.created_at || "");
    });
  const selectedFullMock = paperFullMockTests.find(test => test.id === selectedFullMockId);
  const selectedSectionalTest = paperSectionalTests.find(test => test.id === selectedSectionalTestId);
  const selectedMockSeries = paperMockSeriesTests.find(test => test.id === selectedMockSeriesId);
  const getPublishedTestProgress = (test: PublishedMockTest) => {
    const saved = mockSeriesProgress[test.id];
    const totalQuestions = Math.max(0, Number(test.total_questions) || 0);
    const answeredCount = Math.min(totalQuestions, Math.max(0, Number(saved?.answered_count) || 0));
    const progressPercent = totalQuestions > 0 ? Math.floor(answeredCount * 100 / totalQuestions) : 0;
    const status = saved?.status || "not_started";
    const statusLabel = status === "in_progress" ? "In progress" : status === "submitted" ? "Submitted" : status === "timed_out" ? "Timed out" : "Not started";
    return { answeredCount, totalQuestions, progressPercent, status, statusLabel };
  };
  const getShortPublishedTestTitle = (test: PublishedMockTest, group: "full" | "subject" | "vijaya") => {
    const fullTitle = (test.title.en || test.title.kn) || "Test";
    const englishTitle = test.title.en || fullTitle;
    const paperLabel = test.paper === "paper2"
      ? "Paper-2 (Kannada, English & Computer)"
      : "Paper-1 (General Knowledge)";

    if (group === "vijaya") {
      const orderedIndex = paperMockSeriesTests.findIndex(item => item.id === test.id);
      return "Vijaya Mock " + (orderedIndex >= 0 ? orderedIndex + 1 : 1) + " · " + paperLabel;
    }

    if (group === "subject") {
      let subject = fullTitle.split("·").slice(1).join("·").trim() || fullTitle;
      subject = subject.replace(/\s*\(\d+\s*(?:Questions?|ಪ್ರಶ್ನೆಗಳು?)\)\s*$/i, "").trim();
      const shortSubjects: Record<string, string> = {
        "Constitution & Administration": "Constitution",
        "Economy & Rural Development": "Economy",
        "History & Culture": "History",
        "General Science": "Science",
        "General English": "English",
        "General Kannada": "Kannada",
        "Computer Knowledge": "Computer"
      };
      subject = shortSubjects[subject] || subject;
      const setNumber = (test.title.en || "").match(/Sectional(?:\s+Test)?\s*(\d+)/i)?.[1] || "";
      return subject + (setNumber ? " · Set " + setNumber : "") + " · " + paperLabel;
    }

    const mockIndex = paperFullMockTests.findIndex(item => item.id === test.id);
    return "Mock " + (mockIndex >= 0 ? mockIndex + 1 : 1) + " · " + paperLabel;
  };
  const publishedQuestionCount = liveQuestionCount;
  const draftQuestionCount = bankQuestions.filter(q => q.status === "draft").length;
  const uploadPreviousPapers = async () => {
    if (userRole !== "admin" || paperUploadBusy || previousPaperFiles.length === 0) return;
    setPaperUploadBusy(true);
    setPaperUploadMessage("");
    let uploaded = 0;
    const failures: string[] = [];
    for (const file of previousPaperFiles) {
      if (!file.name.toLowerCase().endsWith(".pdf") || (file.type && file.type !== "application/pdf")) {
        failures.push(file.name + ": only PDF files are accepted");
        continue;
      }
      const meta = previousPaperCatalogue[file.name];
      if (!meta) {
        failures.push(file.name + ": filename is not in the recognised 12-paper list");
        continue;
      }
      const safeName = file.name.replace(/[^A-Za-z0-9._-]/g, "-");
      const objectPath = meta.exam.toLowerCase() + "/" + meta.year + "/" + Date.now() + "-" + uploaded + "-" + safeName;
      const { error: storageError } = await supabaseClient.storage.from("previous-papers").upload(objectPath, file, {
        contentType: "application/pdf",
        upsert: false
      });
      if (storageError) {
        failures.push(file.name + ": " + storageError.message);
        continue;
      }
      const description = {
        en: meta.session + " · " + (meta.paper === "paper1" ? "Paper 1: General Knowledge" : "Paper 2: Kannada, English & Computer") + " · Question paper PDF"
      };
      const { error: rowError } = await supabaseClient.from("study_materials").insert({
        title: { en: meta.title },
        description,
        exam: meta.exam,
        paper: meta.paper,
        file_url: objectPath,
        material_type: "pdf",
        published: true
      });
      if (rowError) {
        await supabaseClient.storage.from("previous-papers").remove([objectPath]);
        failures.push(file.name + ": " + rowError.message);
        continue;
      }
      uploaded += 1;
    }
    setPaperUploadMessage(
      uploaded + " of " + previousPaperFiles.length + " PDFs added to Previous Papers." +
      (failures.length ? " Issues: " + failures.join(" · ") : "")
    );
    setPreviousPaperFiles([]);
    await loadBank();
    setPaperUploadBusy(false);
  };

  const importInteractivePYQBundle = async () => {
    if (userRole !== "admin" || pyqImportBusy || !pyqImportFile) return;
    setPyqImportBusy(true);
    setPyqImportMessage("");
    try {
      const bundle = JSON.parse(await pyqImportFile.text()) as {
        schema?: string;
        papers?: Array<Record<string, unknown>>;
      };
      if (bundle.schema !== "kea_interactive_pyq_bundle_v1" || !Array.isArray(bundle.papers) || bundle.papers.length === 0) {
        throw new Error("This is not a recognised KEA interactive PYQ bundle.");
      }
      const results: string[] = [];
      let added = 0;
      let alreadyPresent = 0;
      for (const paperPayload of bundle.papers) {
        const { data, error } = await supabaseClient.rpc("admin_import_pyq_paper", { p_payload: paperPayload });
        if (error) {
          results.push("Failed: " + String((paperPayload.title as { en?: string } | undefined)?.en || "Paper") + " — " + error.message);
          continue;
        }
        const result = data as { imported?: number; existing?: boolean; title?: string };
        if (result.existing) alreadyPresent += 1;
        else added += Number(result.imported || 0);
        results.push((result.existing ? "Already added" : "Imported " + Number(result.imported || 0) + " questions") + ": " + (result.title || "Paper"));
      }
      setPyqImportMessage(results.join(" · ") + " · New questions imported: " + added + "; existing papers skipped: " + alreadyPresent + ".");
      await loadBank();
    } catch (error) {
      setPyqImportMessage("Import failed: " + (error instanceof Error ? error.message : "Check the selected JSON bundle."));
    } finally {
      setPyqImportBusy(false);
    }
  };

  const importInteractiveMockSeriesBundle = async () => {
    if (userRole !== "admin" || mockSeriesImportBusy || !mockSeriesImportFile) return;
    setMockSeriesImportBusy(true);
    setMockSeriesImportMessage("");
    try {
      const bundle = JSON.parse(await mockSeriesImportFile.text()) as {
        schema?: string;
        papers?: Array<Record<string, unknown>>;
      };
      if (bundle.schema !== "vijaya_mock_series_bundle_v1" || !Array.isArray(bundle.papers) || bundle.papers.length === 0) {
        throw new Error("This is not a recognised Vijaya mock-series bundle.");
      }
      const results: string[] = [];
      let addedPapers = 0;
      let addedQuestions = 0;
      let alreadyPresent = 0;
      for (const paperPayload of bundle.papers) {
        const { data, error } = await supabaseClient.rpc("admin_import_mock_series_paper", { p_payload: paperPayload });
        const title = String((paperPayload.title as { en?: string } | undefined)?.en || "Vijaya paper");
        if (error) {
          results.push("Failed: " + title + " — " + error.message);
          continue;
        }
        const result = data as { imported?: number; existing?: boolean; title?: string };
        if (result.existing) alreadyPresent += 1;
        else {
          addedPapers += 1;
          addedQuestions += Number(result.imported || 0);
        }
        results.push((result.existing ? "Already added" : "Imported " + Number(result.imported || 0) + " questions") + ": " + (result.title || title));
      }
      setMockSeriesImportMessage(
        results.join(" · ") + " · New papers: " + addedPapers + "; new questions: " + addedQuestions + "; existing papers skipped: " + alreadyPresent + "."
      );
      await loadBank();
    } catch (error) {
      setMockSeriesImportMessage("Import failed: " + (error instanceof Error ? error.message : "Check the selected JSON bundle."));
    } finally {
      setMockSeriesImportBusy(false);
    }
  };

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

  const startSubjectPractice = async (subject: BankSubject) => {
    if (starting || bankLoading) return;
    const subjectQuestions = bankQuestions.filter(q =>
      q.status === "published" && q.paper === paperCode &&
      q.subject_id === subject.id && q.question_type === "single_choice"
    );
    if (subjectQuestions.length === 0) {
      setRuntimeError("No published questions are currently available for " + subject.name.en + ".");
      return;
    }
    setStarting(true);
    setRuntimeError("");
    setNote("");
    const chosen = shuffled(subjectQuestions).slice(0, Math.min(count, subjectQuestions.length));
    const languageValue = lang === "English" ? "en" : lang === "ಕನ್ನಡ" ? "kn" : "both";
    const { data, error } = await supabaseClient.rpc("start_academy_attempt", {
      p_exam: "BOTH", p_paper: paperCode, p_mode: "exam",
      p_language: languageValue, p_question_ids: chosen.map(q => q.id)
    });
    if (error || !data) {
      setRuntimeError(error?.message || "Could not start this subject test. Please refresh and try again.");
      setStarting(false);
      return;
    }
    setPaper(paperCode === "paper1" ? "Paper 1 · General Knowledge" : "Paper 2 · Languages & Computer");
    setMode("Exam");
    setCount(chosen.length);
    setAttemptId(String(data));
    setActiveTestLabel(subject.name.en + " · " + (paperCode === "paper1" ? "Paper 1" : "Paper 2"));
    setReviewFilter("all");
    setActiveQuestions(chosen);
    setAnswers({});
    setMarked([]);
    setReviewRows({});
    setAttemptResult(null);
    setIdx(0);
    setDone(false);
    setShowReview(false);
    setConfirmSubmit(false);
    setSubmitting(false);
    setTime(chosen.length * 72);
    setTimerEnabled(true);
    setRunning(true);
    setPage("mock");
    setStarting(false);
  };

  const startPublishedFullMock = async (testToStart?: PublishedMockTest) => {
    const test = testToStart || selectedFullMock;
    if (starting || bankLoading || !test) return;
    setStarting(true);
    setRuntimeError("");
    setNote("");
    const { data: linkRows, error: linkError } = await supabaseClient
      .from("mock_test_questions")
      .select("question_id, question_order")
      .eq("mock_test_id", test.id)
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
    if (chosen.length !== test.total_questions) {
      setRuntimeError("This full paper is incomplete in the question bank: found " + chosen.length + " of " + test.total_questions + " questions. Refresh and contact the admin if this continues.");
      setStarting(false);
      return;
    }
    const languageValue = lang === "English" ? "en" : lang === "ಕನ್ನಡ" ? "kn" : "both";
    const { data, error } = await supabaseClient.rpc("start_published_mock_test", {
      p_mock_test_id: test.id,
      p_language: languageValue
    });
    if (error || !data) {
      setRuntimeError(error?.message || "Could not start this full mock. Please refresh and try again.");
      setStarting(false);
      return;
    }
    setPaper(test.paper === "paper2" ? "Paper 2 · Languages & Computer" : "Paper 1 · General Knowledge");
    setMode("Exam");
    setCount(chosen.length);
    setActiveTestLabel(test.title.en || test.title.kn || (test.paper === "paper2" ? "Full Mock · Paper 2" : "Full Mock · Paper 1"));
    setAttemptId(String(data));
    setReviewFilter("all");
    setActiveQuestions(chosen);
    setAnswers({});
    setMarked([]);
    setReviewRows({});
    setAttemptResult(null);
    setIdx(0);
    setDone(false);
    setShowReview(false);
    setConfirmSubmit(false);
    setSubmitting(false);
    setTime(test.duration_minutes * 60);
    setTimerEnabled(true);
    setRunning(true);
    setPage("mock");
    setStarting(false);
  };

  const startPublishedPYQTest = async (test: PublishedMockTest) => {
    if (starting || bankLoading) return;
    setStarting(true);
    setRuntimeError("");
    setNote("");
    try {
      const { data: linkRows, error: linkError } = await supabaseClient
        .from("mock_test_questions")
        .select("question_id, question_order")
        .eq("mock_test_id", test.id)
        .order("question_order", { ascending: true });
      if (linkError) throw new Error("Could not load this paper's question order: " + linkError.message);
      const questionById = new Map(bankQuestions.map(item => [item.id, item]));
      const chosen = (linkRows || [])
        .map(row => questionById.get(row.question_id))
        .filter((item): item is BankQuestion => Boolean(item));
      if (chosen.length !== test.total_questions) {
        throw new Error("This paper is incomplete: found " + chosen.length + " of " + test.total_questions + " questions. Refresh the page and try again.");
      }
      const languageValue = lang === "English" ? "en" : lang === "ಕನ್ನಡ" ? "kn" : "both";
      const { data, error } = await supabaseClient.rpc("start_published_mock_test", {
        p_mock_test_id: test.id,
        p_language: languageValue
      });
      if (error || !data) throw new Error(error?.message || "Could not start this previous paper.");
      setPaper(test.paper === "paper2" ? "Paper 2 · Languages & Computer" : "Paper 1 · General Knowledge");
      setMode("Exam");
      setCount(chosen.length);
      setActiveTestLabel(test.title.en || test.title.kn || "Previous year paper");
      setAttemptId(String(data));
      setReviewFilter("all");
      setActiveQuestions(chosen);
      setAnswers({});
      setMarked([]);
      setReviewRows({});
      setAttemptResult(null);
      setIdx(0);
      setDone(false);
      setShowReview(false);
      setConfirmSubmit(false);
      setSubmitting(false);
      setTime(test.duration_minutes * 60);
      setTimerEnabled(true);
      setRunning(true);
      setPage("mock");
    } catch (error) {
      setRuntimeError(error instanceof Error ? error.message : "Could not start this previous paper.");
    } finally {
      setStarting(false);
    }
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
    const { data: finishedAttempt } = await supabaseClient
      .from("test_attempts")
      .select("mock_test_id, total_questions, status, correct_count, wrong_count")
      .eq("id", attemptId)
      .maybeSingle();
    if (finishedAttempt?.mock_test_id) {
      const answered = Math.max(0, Number(finishedAttempt.correct_count || 0) + Number(finishedAttempt.wrong_count || 0));
      const total = Math.max(0, Number(finishedAttempt.total_questions || 0));
      setMockSeriesProgress(current => ({
        ...current,
        [finishedAttempt.mock_test_id]: {
          mock_test_id: finishedAttempt.mock_test_id,
          answered_count: Math.min(total, answered),
          total_questions: total,
          status: finishedAttempt.status || "submitted",
          progress_percent: total ? Math.floor(Math.min(total, answered) * 100 / total) : 0
        }
      }));
    }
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
  };

  const submitMistakeReview = async (questionId: string) => {
    const selectedOption = mistakeSelections[questionId];
    if (selectedOption === undefined || mistakeReviewingId) return;
    setMistakeReviewingId(questionId);
    setMistakeError("");
    const { data, error } = await supabaseClient.rpc("review_my_mistake", {
      p_question_id: questionId,
      p_selected_option: selectedOption,
      p_user_id: userRole === "admin" ? selectedMistakeUserId : null
    });
    if (error || !data) {
      setMistakeError(error?.message || "Could not save this review. Please try again.");
      setMistakeReviewingId("");
      return;
    }
    const feedback = data as MistakeReviewFeedback;
    if (feedback.resolved) {
      setMistakeItems(items => items.filter(item => item.question_id !== questionId));
      setMistakeFeedback(current => {
        const next = { ...current };
        delete next[questionId];
        return next;
      });
      setMistakeSelections(current => {
        const next = { ...current };
        delete next[questionId];
        return next;
      });
      setNote("Correct! This mistake has been cleared from the pending notebook.");
    } else {
      setMistakeFeedback(current => ({ ...current, [questionId]: feedback }));
      setMistakeItems(items => items.map(item =>
        item.question_id === questionId
          ? { ...item, correct_streak: feedback.correct_streak }
          : item
      ));
    }
    setMistakeReviewingId("");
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
    <div>
      <h3 className="text-base font-extrabold text-slate-900 sm:text-lg">Configure your test</h3>
      <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">Select paper, language, questions and mode.</p>
    </div>
    <span className="rounded-full bg-blue-50 px-2.5 py-1 text-[10px] font-bold text-[#2856A5] sm:text-xs">FDA priority · SDA foundation</span>
  </div>

  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(260px,1.7fr)_minmax(140px,.9fr)_minmax(150px,1fr)_minmax(205px,1.2fr)] lg:items-end lg:gap-3">
    <div className="min-w-0">
      <label className="mb-1.5 block text-[10px] font-extrabold uppercase tracking-wider text-slate-500 sm:text-[11px]">01 · Select paper</label>
      <div className="grid gap-1.5">
        {Object.keys(papers).map(p => <button key={p} onClick={() => {
          setPaper(p as keyof typeof papers);
          const nextPaper = p.startsWith("Paper 1") ? "paper1" : "paper2";
          setPicked(bankSubjects.filter(s => s.paper === nextPaper).map(s => s.slug));
          setSelectedFullMockId(publishedMockTests.find(test => test.paper === nextPaper)?.id || "");
          setSelectedSectionalTestId(publishedSectionalTests.find(test => test.paper === nextPaper)?.id || "");
          setSelectedMockSeriesId(publishedMockSeriesTests.find(test => test.paper === nextPaper)?.id || "");
          setMockSeriesPickerOpen(publishedTestMode === "subject" && publishedSectionalTests.some(test => test.paper === nextPaper));
        }} style={{ border: "2px solid " + (paper === p ? "#2856A5" : "#94A3B8"), borderRadius: "10px", backgroundColor: paper === p ? "#EEF4FF" : "#FFFFFF", boxSizing: "border-box" }} className={cls("flex min-h-10 w-full items-center gap-2 rounded-lg border-2 border-solid px-3 py-2 text-left text-xs font-bold sm:text-sm", paper === p ? "border-[#2856A5] bg-[#EEF4FF] text-[#214D91] shadow-[inset_3px_0_0_#2856A5]" : "border-[#DCE3EE] bg-white text-slate-700 hover:border-blue-300")}>
          <span className={cls("text-sm", paper === p ? "text-[#2856A5]" : "text-slate-400")}>{paper === p ? "◉" : "○"}</span>{p}
        </button>)}
      </div>
    </div>

    <div className="min-w-0">
      <label className="mb-1.5 block text-[10px] font-extrabold uppercase tracking-wider text-slate-500 sm:text-[11px]">02 · Language</label>
      <div style={{ border: "2px solid #94A3B8", borderRadius: "10px", boxSizing: "border-box" }} className="grid grid-cols-2 gap-1 rounded-lg border-2 border-solid bg-[#F1F4F9] p-1">
        {["English", "ಕನ್ನಡ"].map(x => <button key={x} onClick={() => setLang(x)} style={{ border: "2px solid " + (lang === x ? "#2856A5" : "#CBD5E1"), borderRadius: "8px", backgroundColor: lang === x ? "#FFFFFF" : "#F1F4F9", boxSizing: "border-box" }} className={cls("min-h-9 rounded-md border-2 border-solid px-2 py-2 text-[11px] font-bold sm:text-xs", lang === x ? "bg-white text-[#214D91] shadow-sm ring-1 ring-[#DCE3EE]" : "text-slate-600 hover:text-slate-900")}>{x}</button>)}
      </div>
    </div>

    <div className="min-w-0">
      <label className="mb-1.5 block text-[10px] font-extrabold uppercase tracking-wider text-slate-500 sm:text-[11px]">03 · Questions</label>
      <div style={{ border: "2px solid #94A3B8", borderRadius: "10px", boxSizing: "border-box" }} className="grid grid-cols-4 gap-1 rounded-lg border-2 border-solid bg-[#F8FAFD] p-1">
        {[10, 25, 50, 100].map(x => <button key={x} onClick={() => setCount(x)} style={{ border: "2px solid " + (count === x ? "#2856A5" : "#CBD5E1"), borderRadius: "8px", backgroundColor: count === x ? "#2856A5" : "#FFFFFF", color: count === x ? "#FFFFFF" : "#334155", boxSizing: "border-box" }} className={cls("min-h-9 rounded-md border-2 border-solid px-1 py-2 text-[11px] font-extrabold sm:text-sm", count === x ? "bg-[#2856A5] text-white shadow-sm" : "text-slate-700 hover:bg-white hover:text-[#173B76]")}>{x}</button>)}
      </div>
    </div>

    <div className="min-w-0">
      <label className="mb-1.5 block text-[10px] font-extrabold uppercase tracking-wider text-slate-500 sm:text-[11px]">04 · Test mode</label>
      <div className="flex min-h-10 items-center justify-center rounded-lg border-2 border-[#2856A5] bg-[#EEF4FF] px-3 py-2 text-center text-[#214D91]">
        <div><div className="text-xs font-extrabold">◷ Exam mode</div><div className="mt-0.5 text-[9px] font-medium text-slate-500">Timed · answers at end</div></div>
      </div>
    </div>
  </div>

    {page === "mock" && <div className="mt-2 rounded-xl border border-[#D9E1ED] bg-white p-2">
      <div className="mb-1.5 text-[10px] font-extrabold uppercase tracking-wide text-slate-500">Choose test type</div>
      <div role="group" aria-label="Choose test type" className="grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 p-1">
        {([
          {id:"full",label:"Full Mock",count:paperFullMockTests.length},
          {id:"vijaya",label:"Vijaya Series",count:paperMockSeriesTests.length}
        ] as const).map(option => <button
          key={option.id}
          type="button"
          aria-pressed={publishedTestMode===option.id}
          onClick={() => setPublishedTestMode(option.id)}
          style={{border:"2px solid " + (publishedTestMode===option.id ? "#2856A5" : "#CBD5E1"),borderRadius:"9px",boxSizing:"border-box",backgroundColor:publishedTestMode===option.id ? "#2856A5" : "#FFFFFF",color:publishedTestMode===option.id ? "#FFFFFF" : "#334155"}}
          className="flex min-h-10 min-w-0 flex-col items-center justify-center gap-0 rounded-lg border-2 border-solid px-1.5 py-1 text-center text-[10px] font-extrabold leading-4 transition sm:flex-row sm:gap-1.5 sm:px-2.5 sm:text-xs"
        ><span className="truncate">{option.label}</span><span className={cls("text-[9px] font-bold sm:text-[10px]",publishedTestMode===option.id?"text-blue-100":"text-slate-500")}>{option.count}</span></button>)}
      </div>
    </div>}

    {page === "mock" && publishedTestMode === "full" && <>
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
    </>}

    {page === "mock" && publishedTestMode === "full" && <div className="mt-2 space-y-2.5">
      {publishedMockTests.length === 0
        ? <Panel className="p-4 text-sm text-slate-500">No published full mock tests are available yet.</Panel>
        : paperFullMockTests.map((test, index) => {
          const progress = getPublishedTestProgress(test);
          const paperLabel = test.paper === "paper1" ? "Paper-1 (General Knowledge)" : "Paper-2 (Kannada, English & Computer)";
          const subjectTests = publishedSectionalTests.filter(section => section.paper === test.paper && !isNewPracticeSet(section));
          const mockNumber = Number((test.title.en || test.title.kn || '').match(/Mock\s+(\d+)/i)?.[1] || index + 1);
          return <Panel key={test.id} className="overflow-hidden border-[#D9E1ED] p-3 sm:p-4">
            <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_190px] sm:items-center">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-[104px] w-[82px] shrink-0 flex-col items-center justify-center rounded-xl bg-gradient-to-b from-[#315AC1] to-[#203F9B] px-1 text-center text-white shadow-md">
                  <span className="text-[9px] font-extrabold leading-3">KEA FDA-SDA</span>
                  <span className="mt-1 text-[10px] font-black tracking-[0.18em]">MOCK</span>
                  <span className="text-4xl font-black leading-none">{mockNumber}</span>
                  <span className="mt-1 w-full truncate text-[9px] font-bold">{test.paper === "paper1" ? "Paper 1" : "Paper 2"}</span>
                  <span className="text-[8px]">KEA Academy</span>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-extrabold leading-6 text-slate-900">Mock {mockNumber} · {paperLabel}</h3>
                    <span className="rounded-full bg-[#E4EDFC] px-2.5 py-1 text-[10px] font-extrabold text-[#2856A5]">Available now</span>
                  </div>
                  <p className="mt-1 text-sm text-slate-600">{test.total_questions} questions · {test.duration_minutes} min</p>
                  <div className="mt-3">
                    <div className="mb-1.5 text-xs font-extrabold text-slate-600">Sectional tests</div>
                    <div className="flex flex-wrap gap-1.5">
                      {subjectTests.map(section => <button key={section.id} type="button" disabled={starting || bankLoading} onClick={() => void startPublishedPYQTest(section)} className="rounded-full bg-[#E7EDFC] px-3 py-1.5 text-xs font-semibold text-[#214D91] transition hover:bg-[#D6E2FA] disabled:opacity-50">{getShortPublishedTestTitle(section,"subject").split(" · ")[0]}</button>)}
                    </div>
                  </div>
                </div>
              </div>
              <div className="border-t border-dashed border-slate-300 pt-3 sm:border-l sm:border-t-0 sm:pl-4 sm:pt-0">
                <div className="text-[11px] font-extrabold tracking-wider text-slate-500">COMPLETION</div>
                <div className="mt-1 flex items-baseline gap-1.5"><span className="text-2xl font-black text-[#2856A5]">{progress.progressPercent}%</span><span className="text-xs text-slate-500">{progress.answeredCount}/{progress.totalQuestions} answered</span></div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100"><div className={cls("h-full rounded-full transition-all",progress.status === "submitted" || progress.status === "timed_out" ? "bg-emerald-500" : "bg-[#2B59A5]")} style={{width:progress.progressPercent+"%"}} /></div>
                <button type="button" disabled={starting || bankLoading} onClick={() => {setSelectedFullMockId(test.id);void startPublishedFullMock(test);}} className="mt-3 w-full rounded-full bg-[#214FC0] px-4 py-2 text-sm font-extrabold text-white hover:bg-[#1D459F] disabled:opacity-50">{starting ? "Preparing…" : "▶ Attempt"}</button>
              </div>
            </div>
          </Panel>;
        })}
    </div>}

    {page === "practice" && <div className="mt-2 space-y-2">
      {subjectsForPaper.length === 0
        ? <Panel className="p-3 text-sm text-slate-500">No subjects are configured for this paper yet.</Panel>
        : subjectsForPaper.map((subject, index) => {
          const subjectQuestionRows = bankQuestions.filter(q => q.status === "published" && q.paper === paperCode && q.subject_id === subject.id && q.question_type === "single_choice");
          const available = subjectQuestionRows.length;
          // Progress is question-level across every submitted attempt (subject practice, sectional, PYQ and full mocks).
          // Repeated questions count once, so retakes never inflate completion.
          const answered = Math.min(available, subjectProgress[subject.id] || 0);
          const percent = available > 0 ? Math.min(100, Math.floor(answered * 100 / available)) : 0;
          const selectedLength = Math.min(count, available);
          return <Panel key={subject.id} className="overflow-hidden border-[#D9E1ED] px-3 py-2.5 sm:px-3.5">
            <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2">
              <div className="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-lg bg-gradient-to-b from-[#315AC1] to-[#203F9B] text-center text-white shadow-sm">
                <span className="text-[8px] font-extrabold leading-none">SUB</span>
                <span className="text-xl font-black leading-5">{index + 1}</span>
                <span className="text-[7px] font-bold">{paperCode === "paper1" ? "P1" : "P2"}</span>
              </div>
              <div className="min-w-[150px] flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm font-extrabold leading-5 text-slate-900">{subject.name.en}</h3>
                  <span className="rounded-full bg-[#E4EDFC] px-2 py-0.5 text-[9px] font-extrabold text-[#2856A5]">{available > 0 ? "Available" : "Coming soon"}</span>
                </div>
                <p className="text-xs text-slate-500">{available} questions · {paperCode === "paper1" ? "Paper 1 · General Knowledge" : "Paper 2 · Kannada, English & Computer"}</p>
              </div>
              <div className="flex min-w-[78px] items-center gap-2 border-l border-slate-200 pl-3 sm:ml-1">
                <div className="text-base font-black leading-5 text-[#2856A5]">{percent}%</div>
                <div className="text-[10px] leading-4 text-slate-500">completed<br/>{answered} answered</div>
              </div>
              <div className="flex w-full items-center justify-between gap-2 border-t border-slate-100 pt-2 sm:ml-auto sm:w-auto sm:border-0 sm:pt-0">
                <span className="text-[11px] text-slate-500">{selectedLength} questions · {Math.ceil(selectedLength * 72 / 60)} min</span>
                <button type="button" disabled={starting || bankLoading || available === 0} onClick={() => void startSubjectPractice(subject)} className="shrink-0 rounded-full bg-[#214FC0] px-4 py-2 text-xs font-extrabold text-white hover:bg-[#1D459F] disabled:opacity-50">{starting ? "Preparing…" : "▶ Start test"}</button>
              </div>
            </div>
          </Panel>;
        })}
    </div>}

    {page === "mock" && publishedTestMode === "vijaya" && <div className="mt-2 space-y-2.5">
      {paperMockSeriesTests.length === 0
        ? <Panel className="p-4 text-sm text-slate-500">No Vijaya Series tests are published for {paperCode === "paper1" ? "Paper 1" : "Paper 2"} yet.</Panel>
        : paperMockSeriesTests.map((test, index) => {
          const progress = getPublishedTestProgress(test);
          const paperLabel = test.paper === "paper1" ? "Paper-1 (General Knowledge)" : "Paper-2 (Kannada, English & Computer)";
          const seriesNumber = index + 1;
          const subjectTests = paperSectionalTests;
          return <Panel key={test.id} className="overflow-hidden border-[#D9E1ED] p-3 sm:p-4">
            <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_190px] sm:items-center">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-[104px] w-[82px] shrink-0 flex-col items-center justify-center rounded-xl bg-gradient-to-b from-[#315AC1] to-[#203F9B] px-1 text-center text-white shadow-md">
                  <span className="text-[9px] font-extrabold leading-3">VIJAYA FDA-SDA</span>
                  <span className="mt-1 text-[10px] font-black tracking-[0.18em]">MOCK</span>
                  <span className="text-4xl font-black leading-none">{seriesNumber}</span>
                  <span className="mt-1 w-full truncate text-[9px] font-bold">{test.paper === "paper1" ? "Paper 1" : "Paper 2"}</span>
                  <span className="text-[8px]">Vijaya Series</span>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-extrabold leading-6 text-slate-900">Vijaya Mock {seriesNumber} · {paperLabel}</h3>
                    <span className="rounded-full bg-[#E4EDFC] px-2.5 py-1 text-[10px] font-extrabold text-[#2856A5]">Available now</span>
                  </div>
                  <p className="mt-1 text-sm text-slate-600">{test.total_questions} questions · {test.duration_minutes} min · +1 / −{test.negative_mark}</p>
                  <div className="mt-3">
                    <div className="mb-1.5 text-xs font-extrabold text-slate-600">Sectional tests</div>
                    {subjectTests.length === 0
                      ? <p className="text-xs text-slate-500">No sectional tests published for this paper yet.</p>
                      : <div className="flex flex-wrap gap-1.5">
                          {subjectTests.map(section => <button key={section.id} type="button" disabled={starting || bankLoading} onClick={() => {setSelectedSectionalTestId(section.id);void startPublishedPYQTest(section);}} className="rounded-full bg-[#E7EDFC] px-3 py-1.5 text-xs font-semibold text-[#214D91] transition hover:bg-[#D6E2FA] disabled:opacity-50">{getShortPublishedTestTitle(section,"subject").split(" · ")[0]}</button>)}
                        </div>}
                  </div>
                </div>
              </div>
              <div className="border-t border-dashed border-slate-300 pt-3 sm:border-l sm:border-t-0 sm:pl-4 sm:pt-0">
                <div className="text-[11px] font-extrabold tracking-wider text-slate-500">COMPLETION</div>
                <div className="mt-1 flex items-baseline gap-1.5"><span className="text-2xl font-black text-[#2856A5]">{progress.progressPercent}%</span><span className="text-xs text-slate-500">{progress.answeredCount}/{progress.totalQuestions} answered</span></div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100"><div className={cls("h-full rounded-full transition-all",progress.status === "submitted" || progress.status === "timed_out" ? "bg-emerald-500" : "bg-[#2B59A5]")} style={{width:progress.progressPercent+"%"}} /></div>
                <button type="button" disabled={starting || bankLoading} onClick={() => {setSelectedMockSeriesId(test.id);void startPublishedPYQTest(test);}} className="mt-3 w-full rounded-full bg-[#214FC0] px-4 py-2 text-sm font-extrabold text-white hover:bg-[#1D459F] disabled:opacity-50">{starting ? "Preparing…" : "▶ Attempt"}</button>
              </div>
            </div>
          </Panel>;
        })}
    </div>}

 </Panel>;
  const test = () => {
    if (!question) return <Panel className="p-4 text-sm text-slate-500">No question is loaded for this attempt.</Panel>;
    const selected = answers[question.id];
    const subject = bankSubjects.find(item => item.id === question.subject_id);
    const topic = question.topic_id ? bankTopics.find(item => item.id === question.topic_id) : undefined;
    const questionNumber = idx + 1;
    const title = paper.startsWith("Paper 1")
      ? "Paper-1 · General Knowledge"
      : "Paper-2 · Kannada, English & Computer";
    const subjectLabel = lang === "ಕನ್ನಡ"
      ? (subject?.name.kn || subject?.name.en || subject?.slug || "ಸಾಮಾನ್ಯ ಜ್ಞಾನ")
      : (subject?.name.en || subject?.name.kn || subject?.slug || "General Knowledge");
    const topicLabel = topic
      ? (lang === "ಕನ್ನಡ" ? (topic.name.kn || topic.name.en) : (topic.name.en || topic.name.kn))
      : "";

    // Several Paper 2 language questions are intentionally stored in their
    // original language in both fields. Detect those cases so the language
    // switch never silently appears broken.
    const selectedQuestionText = lang === "English"
      ? (question.question_text.en || "")
      : (question.question_text.kn || "");
    const kannadaCharCount = (selectedQuestionText.match(/[ಅ-ೞ]/g) || []).length;
    const latinCharCount = (selectedQuestionText.match(/[A-Za-z]/g) || []).length;
    const languageNotice = lang === "English" && kannadaCharCount > latinCharCount
      ? "English translation is not available for this question. It is shown in its original Kannada."
      : lang === "ಕನ್ನಡ" && latinCharCount > kannadaCharCount
        ? "ಈ ಪ್ರಶ್ನೆಗೆ ಕನ್ನಡ ಅನುವಾದ ಲಭ್ಯವಿಲ್ಲ. ಮೂಲ ಇಂಗ್ಲಿಷ್ ಪ್ರಶ್ನೆಯನ್ನು ತೋರಿಸಲಾಗಿದೆ."
        : "";

    const nextQuestion = () => {
      if (idx < n - 1) setIdx(current => current + 1);
    };
    const shareChallenge = async () => {
      const shareText = "I'm taking " + activeTestLabel + " on KEA Academy. Try this paper with me: " + window.location.href;
      try {
        if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
          await navigator.share({ title: "KEA Academy Challenge", text: shareText, url: window.location.href });
        } else if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(shareText);
          setNote("Challenge link copied. Share it with a friend.");
        } else {
          setNote(shareText);
        }
      } catch (error) {
        if (!(error instanceof Error && error.name === "AbortError")) {
          setRuntimeError("Could not share this challenge from the current browser.");
        }
      }
    };
    const sessionKicker = mode === "Exam"
      ? (activeTestLabel.toLowerCase().includes("mock") ? "MOCK TEST · TIMED" : "PREVIOUS PAPER · TIMED")
      : "SUBJECT PRACTICE";
    const answeredPercent = (answeredCount / Math.max(1, n)) * 100;
    const isMarkedForReview = marked.includes(question.id);
    const toggleMarkForReview = () => setMarked(current =>
      current.includes(question.id)
        ? current.filter(questionId => questionId !== question.id)
        : [...current, question.id]
    );

    return <div className="w-full bg-[#F3F5F9] lg:h-[calc(100dvh-8px)] lg:min-h-0 lg:overflow-hidden">
      <div className="mx-auto flex w-full max-w-[1700px] flex-col px-2 py-2 sm:px-3 lg:h-full lg:min-h-0 lg:overflow-hidden">
        <section className="mb-2 shrink-0 border-b border-[#D8E0EA] pb-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0 w-full flex-1 sm:w-auto">
              <div className="text-[9px] font-extrabold leading-3 tracking-[0.13em] text-[#475569]">{sessionKicker}</div>
              <h1 className="truncate text-sm font-black leading-5 tracking-tight text-[#101827] sm:text-base">{activeTestLabel || title}</h1>
            </div>
            <div className="flex w-full flex-wrap items-center justify-between gap-1.5 sm:w-auto sm:flex-nowrap">
              <div role="group" aria-label="Question language" className="inline-flex h-8 items-center rounded-lg border border-[#C7D1DF] bg-white p-0.5 shadow-sm">
                <button type="button" onClick={() => setLang("English")} aria-pressed={lang === "English"}
                  className={cls("h-7 rounded-md px-2 text-[10px] font-extrabold transition", lang === "English" ? "bg-[#214FC0] text-white" : "text-[#334155] hover:bg-slate-100")}>EN</button>
                <button type="button" onClick={() => setLang("ಕನ್ನಡ")} aria-pressed={lang === "ಕನ್ನಡ"}
                  className={cls("h-7 rounded-md px-2 text-[10px] font-extrabold transition", lang === "ಕನ್ನಡ" ? "bg-[#214FC0] text-white" : "text-[#334155] hover:bg-slate-100")}>ಕನ್ನಡ</button>
              </div>
              {mode === "Exam" && <button type="button" onClick={() => setTimerEnabled(value => !value)} aria-pressed={timerEnabled}
                className={cls("inline-flex h-8 items-center gap-1.5 rounded-full border px-2 text-[10px] font-extrabold", timerEnabled ? "border-[#168653] bg-[#E5F5EC] text-[#117648]" : "border-slate-300 bg-white text-slate-600")}>
                <span className={cls("relative h-4 w-7 rounded-full", timerEnabled ? "bg-[#168653]" : "bg-slate-300")}>
                  <span className={cls("absolute top-0.5 h-3 w-3 rounded-full bg-white shadow", timerEnabled ? "left-[14px]" : "left-0.5")} />
                </span>
                {timerEnabled ? "TIMER ON" : "TIMER OFF"}
              </button>}
              {mode === "Exam" && <div className="rounded-md bg-[#E8EEF8] px-2 py-1.5 font-mono text-xs font-extrabold text-[#15213A]">{timerEnabled ? timer : "PAUSED"}</div>}
              <button type="button" onClick={() => setConfirmSubmit(true)} disabled={submitting}
                className="h-8 rounded-md bg-[#214FC0] px-3 text-[11px] font-extrabold text-white hover:bg-[#1C45A7] disabled:opacity-50">
                {submitting ? "Submitting…" : "Submit"}
              </button>
            </div>
          </div>
          <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-[#E5ECF7]">
            <div className="h-full rounded-full bg-[#214FC0] transition-all" style={{ width: answeredPercent + "%" }} />
          </div>
        </section>

        <div className="grid grid-cols-1 items-start gap-2 lg:min-h-0 lg:flex-1 lg:grid-cols-[minmax(0,1fr)_270px] lg:items-stretch">
          <div className="min-w-0 lg:flex lg:min-h-0 lg:flex-col">
            <Panel className="flex min-w-0 flex-col rounded-lg border border-[#C7D1DF] bg-white p-3 shadow-sm lg:min-h-0 lg:flex-1 lg:overflow-hidden">
              <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                <span className="font-mono text-sm font-extrabold text-[#214FC0]">Q{questionNumber} / {n}</span>
                <span className="max-w-[180px] truncate rounded-full bg-[#E8EEFA] px-2 py-0.5 text-[10px] font-extrabold text-[#214D91]">{activeTestLabel}</span>
                <span className="max-w-[150px] truncate rounded-full bg-[#E2ECFC] px-2 py-0.5 text-[10px] font-bold text-[#214FC0]">{subjectLabel}</span>
                {topicLabel && <span className="max-w-[190px] truncate rounded-full bg-[#EDF1F7] px-2 py-0.5 text-[10px] font-bold text-[#475569]">{topicLabel}</span>}
                <div className="ml-auto flex shrink-0 items-center gap-1.5">
                  <button type="button" disabled={submitting} onClick={toggleMarkForReview} aria-pressed={isMarkedForReview}
                    className={cls(
                      "inline-flex h-7 items-center gap-1 rounded-md border px-2 text-[10px] font-extrabold transition",
                      isMarkedForReview
                        ? "border-amber-500 bg-amber-100 text-amber-900 hover:bg-amber-200"
                        : "border-[#D6A64A] bg-[#FFFBEB] text-[#8A5700] hover:bg-amber-100"
                    )}>
                    <span aria-hidden="true">{isMarkedForReview ? "✓" : "⚑"}</span>
                    {isMarkedForReview ? "Marked for review" : "Mark for review"}
                  </button>
                  <button type="button" onClick={() => void shareChallenge()}
                    className="h-7 shrink-0 rounded-md border border-[#B9E1CF] bg-white px-2 text-[10px] font-extrabold text-[#117648] hover:bg-[#F0FAF5]">
                    ◉ Challenge
                  </button>
                </div>
              </div>

              <div className="mt-2 min-h-0 flex-1 overflow-y-auto pr-1">
                {languageNotice && <div role="status" aria-live="polite" className="mb-2 rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[10px] font-semibold leading-4 text-amber-900">{languageNotice}</div>}
                <div className="mb-3 space-y-1" key={question.id + "-" + lang}>
                  {lang !== "ಕನ್ನಡ" && <div className="space-y-1 text-sm font-extrabold leading-6 text-[#111827] sm:text-base">
                    {splitLabeledStatements(question.question_text.en).map((line, lineIndex) => <p key={lineIndex}>{line}</p>)}
                  </div>}
                  {lang !== "English" && <div className="space-y-1 text-sm font-extrabold leading-6 text-[#111827] sm:text-base">
                    {splitLabeledStatements(question.question_text.kn).map((line, lineIndex) => <p key={lineIndex}>{line}</p>)}
                  </div>}
                </div>

                <div className="space-y-1.5">
                  {question.options.map((option, i) => {
                    const isSelected = selected === i;
                    return <button key={i} type="button" disabled={submitting}
                      onClick={() => void saveAnswer(question.id, i)}
                      style={{
                        border: isSelected ? "2px solid #214FC0" : "2px solid #AEBBCB",
                        borderRadius: "12px",
                        backgroundColor: isSelected ? "#E7EEFC" : "#FFFFFF"
                      }}
                      className={cls(
                        "flex min-h-[44px] w-full min-w-0 items-center gap-2.5 rounded-xl border-2 border-solid px-3 py-2 text-left transition sm:min-h-[48px]",
                        isSelected ? "border-[#214FC0] bg-[#E7EEFC]" : "border-[#AEBBCB] bg-white hover:border-[#2856A5] hover:bg-[#FAFBFE]"
                      )}>
                      <span className={cls(
                        "flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 text-[11px] font-extrabold",
                        isSelected ? "border-[#214FC0] bg-[#214FC0] text-white" : "border-[#64748B] bg-white text-[#1F2937]"
                      )}>{String.fromCharCode(65 + i)}</span>
                      <span className="min-w-0 flex-1 text-[13px] font-semibold leading-5 text-[#111827] sm:text-sm">
                        {lang !== "ಕನ್ನಡ" && option.en}
                        {lang === "Bilingual" && <span className="mx-1 text-[#64748B]">/</span>}
                        {lang !== "English" && <span>{option.kn}</span>}
                      </span>
                    </button>;
                  })}
                </div>
                <p className="mt-2 text-[10px] font-medium leading-4 text-[#475569]">Tap an option to choose it. Explanations are shown after you submit.</p>
              </div>

              {runtimeError && <p role="alert" className="mt-2 shrink-0 rounded-md border border-rose-200 bg-rose-50 p-2 text-[11px] text-rose-700">{runtimeError}</p>}
              {confirmSubmit && <div className="mt-2 shrink-0 rounded-md border border-[#D7A93B] bg-[#FFF4D8] p-2">
                <p className="text-xs leading-5 text-[#4A3A16]"><strong>Submit the test?</strong> You have answered {answeredCount} of {n}. {n - answeredCount} unanswered questions will count as skipped.</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <button type="button" disabled={submitting} onClick={() => void finish(false)} className="rounded-md bg-[#214FC0] px-3 py-1.5 text-xs font-extrabold text-white disabled:opacity-50">{submitting ? "Submitting…" : "Submit now"}</button>
                  <button type="button" disabled={submitting} onClick={() => setConfirmSubmit(false)} className="rounded-md border border-[#D7DFEA] bg-white px-3 py-1.5 text-xs font-bold text-slate-700 disabled:opacity-50">Keep working</button>
                </div>
              </div>}

              <div className="mt-2 flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-[#E5EAF1] pt-2">
                <button type="button" disabled={idx === 0 || submitting} onClick={() => setIdx(value => Math.max(0, value - 1))}
                  className="h-8 rounded-md border border-[#C7D1DF] bg-white px-3 text-[11px] font-extrabold text-[#172033] hover:bg-slate-50 disabled:opacity-40">
                  ← Previous
                </button>
                <span className="text-[10px] font-bold text-[#64748B]">{answeredCount} answered · {n - answeredCount} remaining</span>
                <button type="button" disabled={idx >= n - 1 || submitting} onClick={nextQuestion}
                  className="h-8 rounded-md bg-[#214FC0] px-3 text-[11px] font-extrabold text-white hover:bg-[#1C45A7] disabled:opacity-40">
                  Next →
                </button>
              </div>
            </Panel>
          </div>

          <div className="min-w-0 lg:min-h-0">
            <Panel className="flex flex-col rounded-lg border border-[#D0D8E4] bg-white p-2 shadow-sm lg:h-full lg:min-h-0 lg:overflow-hidden">
              <div className="mb-2 shrink-0 text-sm font-extrabold leading-5 text-[#101827]">Question palette</div>
              <div className="min-h-0 flex-1 overflow-y-auto">
                <div className="grid grid-cols-5 gap-x-1 gap-y-1.5">
                  {activeQuestions.map((q, i) => {
                    const isCurrent = i === idx;
                    const isAnswered = answers[q.id] !== undefined;
                    const isMarked = marked.includes(q.id);
                    const paletteStyle: React.CSSProperties = {
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      width: "40px",
                      height: "40px",
                      minWidth: "40px",
                      boxSizing: "border-box",
                      borderRadius: "50%",
                      border: isCurrent
                        ? "2px solid #111827"
                        : isMarked
                          ? "2px solid #D97706"
                          : isAnswered
                            ? "2px solid #214FC0"
                            : "2px solid #CBD5E1",
                      backgroundColor: isCurrent
                        ? (isMarked ? "#FFFBEB" : "#FFFFFF")
                        : isMarked
                          ? "#FFFBEB"
                          : isAnswered
                            ? "#214FC0"
                            : "#FFFFFF",
                      color: isCurrent
                        ? "#111827"
                        : isMarked
                          ? "#92400E"
                          : isAnswered
                            ? "#FFFFFF"
                            : "#475569",
                      fontSize: "12px",
                      fontWeight: 800,
                      lineHeight: 1,
                      boxShadow: isCurrent ? "0 0 0 3px #111827, 0 0 0 5px #FFFFFF" : "none",
                      cursor: "pointer",
                      flexShrink: 0
                    };
                    return <button key={q.id} type="button" onClick={() => setIdx(i)}
                      aria-label={"Go to question " + (i + 1)}
                      aria-current={isCurrent ? "step" : undefined}
                      style={paletteStyle}
                      className="mx-auto transition hover:brightness-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#214FC0]">
                      {i + 1}
                    </button>;
                  })}
                </div>
              </div>
              <div className="mt-2 shrink-0 border-t border-slate-100 pt-2">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[10px] font-semibold text-[#475569]">
                  <span className="inline-flex items-center"><i className="mr-1 inline-block h-2 w-2 rounded-full bg-[#214FC0]" />Answered</span>
                  <span className="inline-flex items-center"><i className="mr-1 inline-block h-2 w-2 rounded-full border border-[#D97706] bg-[#FFFBEB]" />Review</span>
                  <span className="inline-flex items-center"><i className="mr-1 inline-block h-2 w-2 rounded-full border border-[#CBD5E1] bg-white" />Unanswered</span>
                </div>
                <div className="mt-1.5 text-xs font-extrabold text-[#344054]">{answeredCount} / {n} answered</div>
              </div>
            </Panel>
          </div>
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
      const subjectLabels = [subject?.name.en, subject?.name.kn, subject?.slug]
        .filter((label): label is string => Boolean(label))
        .map(label => label.trim().toLocaleLowerCase());
      const showTopicBadge = Boolean(topic) && !subjectLabels.includes(topicName.trim().toLocaleLowerCase());
      return { q, i, row, selectedOption, correctOption, status, subject, topic, topicName, showTopicBadge };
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
    return <div className="space-y-3">
      <Panel className="overflow-hidden">
        <div className="bg-gradient-to-r from-[#173B76] to-[#2B59A5] px-4 py-3 text-white sm:px-5 sm:py-4">
          <div className="text-xs font-extrabold uppercase tracking-widest text-blue-100">Test completed · {attemptResult?.status === "timed_out" ? "Time expired" : mode}</div>
          <h2 className="mt-1 text-lg font-extrabold sm:text-xl">Your question-bank report</h2>
          <div className="mt-3 flex items-end gap-6">
            <div><div className="text-3xl font-black">{score.toFixed(2)}<span className="text-lg text-blue-100"> / {attemptResult?.total_marks ?? n}</span></div><div className="mt-1 text-xs text-blue-100">Score · +1 / −0.25</div></div>
            <div><div className="text-2xl font-extrabold">{accuracy.toFixed(1)}%</div><div className="text-xs text-blue-100">Accuracy</div></div>
          </div>
        </div>
        <div className="grid grid-cols-3 divide-x divide-slate-100">
          <div className="p-2.5 text-center"><div className="text-xl font-extrabold text-emerald-600">{correct}</div><div className="text-xs text-slate-500">Correct</div></div>
          <div className="p-2.5 text-center"><div className="text-xl font-extrabold text-rose-600">{wrong}</div><div className="text-xs text-slate-500">Wrong</div></div>
          <div className="p-2.5 text-center"><div className="text-xl font-extrabold text-slate-600">{skipped}</div><div className="text-xs text-slate-500">Skipped</div></div>
        </div>
      </Panel>

      <Panel className="overflow-hidden">
        <div className="px-4 pb-2 pt-3 sm:px-5">
          <h3 className="text-base font-extrabold text-slate-900">Topic-wise analysis</h3>
          <p className="mt-0.5 text-xs text-slate-500">Weakest topics first.</p>
        </div>
        <div className="overflow-x-auto">
          <div className="min-w-[680px]">
            <div className="grid grid-cols-[minmax(260px,1fr)_110px_100px_110px_minmax(180px,1fr)] items-center gap-2 border-b border-slate-200 px-4 py-2 text-[10px] font-mono font-bold uppercase tracking-[0.12em] text-slate-500 sm:px-5">
              <span>Topic</span><span className="text-center">Correct</span><span className="text-center">Wrong</span><span className="text-center">Skipped</span><span>Accuracy</span>
            </div>
            {topicRows.length === 0 ? <div className="px-6 py-8 text-sm text-slate-500">No topic-level response data is available for this attempt.</div> : topicRows.map(item => {
              const itemAccuracy = item.correct / Math.max(1, item.correct + item.wrong) * 100;
              return <div key={item.key} className="grid grid-cols-[minmax(260px,1fr)_110px_100px_110px_minmax(180px,1fr)] items-center gap-2 border-b border-slate-200 px-4 py-2.5 last:border-b-0 sm:px-5">
                <div className="min-w-0"><div className="text-sm font-bold text-slate-900">{item.name}</div><div className="text-[11px] text-slate-500">{item.subjectName}</div></div>
                <div className="text-center font-mono text-sm text-slate-900">{item.correct}/{item.total}</div>
                <div className="text-center font-mono text-sm text-slate-900">{item.wrong}</div>
                <div className="text-center font-mono text-sm text-slate-900">{item.skipped}</div>
                <div className="flex items-center gap-3"><div className="h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-[#EEF1F8]"><div className="h-full rounded-full bg-[#2856A5]" style={{ width: itemAccuracy + "%" }} /></div><span className="w-9 text-right font-mono text-xs text-slate-900">{itemAccuracy.toFixed(0)}%</span></div>
              </div>;
            })}
          </div>
        </div>
      </Panel>

      <Panel className="overflow-hidden">
        <div className="flex flex-col gap-2.5 px-4 pb-3 pt-3 sm:px-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div><h2 className="text-base font-black text-slate-900">Review answers</h2><p className="mt-0.5 text-xs text-slate-500">Your selected answer, the correct answer and explanation for each question.</p></div>
            <button type="button" onClick={() => setShowReview(value => !value)} className="text-sm font-bold text-[#2856A5]">{showReview ? "Hide answers" : "Show answers"}</button>
          </div>
          {showReview && <div className="flex flex-wrap gap-2">
            {([
              { id: "all", label: "All", count: reviewCounts.all },
              { id: "wrong", label: "Wrong", count: reviewCounts.wrong },
              { id: "skipped", label: "Skipped", count: reviewCounts.skipped },
              { id: "correct", label: "Correct", count: reviewCounts.correct }
            ] as const).map(filter => <button key={filter.id} type="button" onClick={() => setReviewFilter(filter.id)} className={cls("rounded-full border px-3 py-1.5 text-xs font-bold transition", reviewFilter === filter.id ? "border-[#214FC0] bg-[#E8EEFC] text-[#214FC0]" : "border-slate-200 bg-white text-slate-700 hover:border-blue-300")}>{filter.label} <span className="ml-1">{filter.count}</span></button>)}
          </div>}
        </div>
        {showReview && <div className="space-y-2 px-3 pb-3 sm:px-4">
          {filteredReviewItems.length === 0 ? <div className="rounded-xl bg-slate-50 p-6 text-center text-sm text-slate-500">There are no questions in this filter.</div> : filteredReviewItems.map(item => {
            const explanation = item.row?.answer_note || {};
            const isWrong = item.status === "wrong";
            const isSkipped = item.status === "skipped";
            return <article key={item.q.id} className="rounded-xl border border-[#DCE3EE] bg-white p-3 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-3.5">
              <div className="mb-2 flex flex-wrap items-center gap-1.5">
                <span className="mr-0.5 font-mono text-sm font-extrabold text-[#214FC0]">{String(item.i + 1).padStart(2, "0")}</span>
                <span className="rounded-full bg-[#E2ECFC] px-2 py-1 text-[10px] font-bold text-[#214FC0]">{activeTestLabel}</span>
                <span className="rounded-full bg-[#EDF1F7] px-2 py-1 text-[10px] font-bold text-[#59677F]">{item.subject?.name.en || item.subject?.slug || "Subject"}</span>
                {item.showTopicBadge && <span className="rounded-full bg-[#EDF1F7] px-2 py-1 text-[10px] font-bold text-[#59677F]">{item.topicName}</span>}
              </div>
              <div className={cls("mb-1.5 text-sm font-extrabold", isWrong ? "text-[#B93832]" : isSkipped ? "text-slate-600" : "text-emerald-700")}>{statusLabel(item.status)}</div>
              <div className="mb-2 space-y-1">
                {lang !== "ಕನ್ನಡ" && <div className="space-y-1 text-sm font-bold leading-6 text-[#101B33] sm:text-[15px]">{splitLabeledStatements(item.q.question_text.en).map((line, lineIndex) => <p key={lineIndex}>{line}</p>)}</div>}
                {lang !== "English" && <div className="space-y-1 text-sm font-bold leading-7 text-[#101B33] sm:text-[15px]">{splitLabeledStatements(item.q.question_text.kn).map((line, lineIndex) => <p key={lineIndex}>{line}</p>)}</div>}
              </div>
              <div className="grid grid-cols-1 gap-2">
                {item.q.options.map((option, optionIndex) => {
                  const isSelected = item.selectedOption === optionIndex;
                  const isCorrectOption = item.correctOption != null && item.correctOption === optionIndex;
                  const isWrongSelected = isSelected && isWrong;
                  return <div key={optionIndex} className={cls("flex min-h-[48px] w-full items-center gap-3 rounded-xl border-2 px-3 py-2.5", isWrongSelected ? "border-[#C83E38] bg-[#FBE7E5]" : isCorrectOption ? "border-[#198754] bg-[#DDF3E7]" : "border-[#AEBBCB] bg-white")}>
                    <span className={cls("flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 text-xs font-extrabold", isWrongSelected ? "border-[#C83E38] bg-[#C83E38] text-white" : isCorrectOption ? "border-[#198754] bg-[#198754] text-white" : "border-[#64748B] text-[#53637D]")}>{String.fromCharCode(65 + optionIndex)}</span>
                    <span className="min-w-0 flex-1 text-[13px] font-semibold leading-5 text-[#101B33]">
                      {lang !== "ಕನ್ನಡ" && option.en}
                      {lang === "Bilingual" && <span className="mx-1 text-slate-400">/</span>}
                      {lang !== "English" && <span className={cls(lang === "Bilingual" && "block mt-1")}>{option.kn}</span>}
                    </span>
                    {isWrongSelected && <span className="shrink-0 text-[9px] font-bold text-[#B93832]">{lang === "ಕನ್ನಡ" ? "ನಿಮ್ಮ ಉತ್ತರ" : "Your answer"}</span>}
                    {!isWrongSelected && isCorrectOption && <span className="shrink-0 text-[9px] font-bold text-emerald-700">{lang === "ಕನ್ನಡ" ? "ಸರಿಯಾದ ಉತ್ತರ" : "Correct answer"}</span>}
                  </div>;
                })}
              </div>
              <details className="mt-2 rounded-lg border-l-4 border-[#2856A5] bg-[#EAF0FB] px-3 py-2">
                <summary className="cursor-pointer select-none text-xs font-extrabold text-[#214FC0]">{lang === "ಕನ್ನಡ" ? "ವಿವರಣೆ ತೋರಿಸಿ" : "Show explanation"}</summary>
                <div className="mt-2 space-y-1.5">
                  {lang !== "ಕನ್ನಡ" && <p className="text-xs leading-5 text-slate-700">{explanation.en || "Explanation not added yet."}</p>}
                  {lang !== "English" && <p className="text-xs leading-6 text-slate-700">{explanation.kn || "ವಿವರಣೆ ಇನ್ನೂ ಸೇರಿಸಲಾಗಿಲ್ಲ."}</p>}
                  {lang === "ಕನ್ನಡ" && explanation.en && <details className="pt-1">
                    <summary className="cursor-pointer text-[11px] font-bold text-[#214FC0]">ಇಂಗ್ಲಿಷ್‌ನಲ್ಲಿ ಓದಿ</summary>
                    <p className="mt-1 text-xs leading-5 text-slate-700">{explanation.en}</p>
                  </details>}
                  {lang === "English" && explanation.kn && <details className="pt-1">
                    <summary className="cursor-pointer text-[11px] font-bold text-[#214FC0]">Read in Kannada</summary>
                    <p className="mt-1 text-xs leading-6 text-slate-700">{explanation.kn}</p>
                  </details>}
                </div>
              </details>
              {isSkipped && <p className="mt-1 text-[10px] text-slate-500">{lang === "ಕನ್ನಡ" ? "ಈ ಪ್ರಶ್ನೆಗೆ ಉತ್ತರ ಆಯ್ಕೆ ಮಾಡಲಾಗಿಲ್ಲ." : "You did not select an answer for this question."}</p>}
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
  const dash = () => <div className="space-y-2.5">
    <Panel className="relative overflow-hidden border-[#284E8A] bg-gradient-to-r from-[#173B76] via-[#24509A] to-[#2B59A5] p-3 text-white sm:p-4">
      <div className="relative z-10 grid items-center gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:gap-5">
        <div className="min-w-0 max-w-3xl">
          <span className="rounded-full border border-white/20 bg-white/10 px-2.5 py-0.5 text-[9px] font-extrabold tracking-widest">KEA FDA + SDA · PREPARATION HUB</span>
          <h2 className="mt-1.5 text-xl font-black leading-tight sm:text-2xl">Your 180+ journey starts here.</h2>
          <p className="mt-1 max-w-2xl text-xs leading-5 text-blue-100 sm:text-sm">Previous papers, topic practice, mock tests and bilingual revision — in one focused workspace. FDA-level practice first, with SDA concepts for a strong foundation.</p>
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            <Btn onClick={() => setPage("mock")}>Start a mock test →</Btn>
            <Btn kind="light" onClick={() => setPage("practice")}>Practice by subject</Btn>
          </div>
        </div>
        <div className="flex items-center gap-3 rounded-xl border border-white/15 bg-white/10 px-3 py-2.5 sm:min-w-[150px] sm:flex-col sm:items-center sm:justify-center sm:gap-1 sm:px-5 sm:py-4">
          <span className="text-xl leading-none text-blue-100">▤</span>
          <div className="sm:text-center">
            <div className="text-2xl font-black leading-none sm:text-3xl">{publishedQuestionCount}</div>
            <div className="mt-1 text-[10px] font-bold text-blue-100 sm:text-xs">Live questions</div>
            <div className="flex items-center gap-1.5 text-[9px] text-blue-200 sm:text-[10px]"><span>Published bank · live</span><button type="button" onClick={() => void refreshPublishedQuestionCount()} className="rounded border border-white/25 px-1.5 py-0.5 font-bold text-white hover:bg-white/10">↻ Refresh</button></div>
          </div>
        </div>
      </div>
      <div className="absolute -right-14 -top-20 h-56 w-56 rounded-full border-[28px] border-white/5" />
    </Panel>

    <section>
      <div className="mb-1.5 flex items-center justify-between">
        <h3 className="text-sm font-extrabold text-slate-900">Quick access</h3>
      </div>
      <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4 sm:gap-2">
        {[{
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
        }, {
          p: "performance",
          t: "My performance report",
          d: "Scores, accuracy & weak topics"
        }].map(x => <button key={x.p} onClick={() => setPage(x.p)} className="rounded-xl border border-[#DCE3EE] bg-white p-2.5 text-left transition hover:border-blue-300 hover:shadow-sm sm:p-3">
          <div className="text-xs font-extrabold text-slate-900 sm:text-sm">{x.t}</div>
          <div className="mt-0.5 text-[10px] text-slate-500 sm:text-xs">{x.d}</div>
        </button>)}
      </div>
    </section>
  </div>;

  const pyq = () => {
    const filteredPapers = previousPapers.filter(item =>
      (previousPaperFilter === "ALL" || item.exam === previousPaperFilter) &&
      (previousPaperTypeFilter === "ALL" || item.paper === previousPaperTypeFilter)
    );
    const examLabel = (value: string) => value === "FDA" ? "FDA" : value === "SDA" ? "SDA" : "FDA + SDA";
    const paperLabel = (value: string) => value === "paper1" ? "Paper 1 · General Knowledge" : value === "paper2" ? "Paper 2 · Kannada, English & Computer" : "Kannada qualifying";
    const groups = Array.from(new Map(pyqQuestions.map(q => {
      const key = [q.source_exam || q.exam, q.source_paper || q.paper, q.source_year || "Year not set"].join(" · ");
      return [key, { key, count: pyqQuestions.filter(x => [x.source_exam || x.exam, x.source_paper || x.paper, x.source_year || "Year not set"].join(" · ") === key).length, status: q.status }] as const;
    })).values());
    return <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div><h2 className="text-lg font-black text-slate-900 sm:text-xl">Previous Year Question Papers</h2><p className="mt-0.5 text-xs text-slate-500 sm:text-sm">Original paper PDFs grouped by exam, year, session and paper.</p></div>
        <span className="rounded-full bg-blue-50 px-3 py-1.5 text-[11px] font-bold text-[#2856A5]">{previousPapers.length} papers available</span>
      </div>

      {userRole === "admin" && <Panel className="border-dashed border-[#9FB5D8] bg-[#F8FAFD] p-3 sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div><h3 className="text-sm font-extrabold text-slate-900">Add previous-year PDFs</h3><p className="mt-0.5 text-[11px] text-slate-500">Select the 12 original PDF files together. Their exam and paper details are detected from the filenames.</p></div>
          <span className="rounded-full bg-white px-2.5 py-1 text-[10px] font-bold text-slate-500">Admin upload</span>
        </div>
        <label className="mt-3 flex min-h-12 cursor-pointer flex-wrap items-center justify-between gap-2 rounded-lg border border-[#DCE3EE] bg-white px-3 py-2">
          <span className="text-xs font-bold text-slate-700">Choose PDF files</span>
          <span className="rounded-md bg-[#EAF0FB] px-3 py-1.5 text-[11px] font-extrabold text-[#2856A5]">Browse files</span>
          <input type="file" accept="application/pdf,.pdf" multiple className="sr-only" onChange={event => setPreviousPaperFiles(Array.from(event.target.files || []))} />
        </label>
        {previousPaperFiles.length > 0 && <div className="mt-2 rounded-lg border border-[#E3E8F0] bg-white p-2.5">
          <div className="mb-1.5 flex items-center justify-between text-[11px] font-bold text-slate-700"><span>{previousPaperFiles.length} files selected</span><button type="button" onClick={() => setPreviousPaperFiles([])} className="text-[#2856A5]">Clear</button></div>
          <div className="max-h-24 space-y-1 overflow-y-auto">{previousPaperFiles.map(file => <div key={file.name} className="flex items-center justify-between gap-2 text-[10px] text-slate-500"><span className="min-w-0 truncate">{file.name}</span><span className="shrink-0">{(file.size / 1024 / 1024).toFixed(1)} MB</span></div>)}</div>
        </div>}
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
          <p className="text-[10px] text-slate-500">Private storage · only signed-in students and admins can read the papers.</p>
          <Btn disabled={paperUploadBusy || previousPaperFiles.length === 0} onClick={() => void uploadPreviousPapers()}>{paperUploadBusy ? "Uploading PDFs…" : "Upload selected papers →"}</Btn>
        </div>
        {paperUploadMessage && <p className="mt-2 rounded-lg bg-emerald-50 p-2.5 text-xs font-semibold text-emerald-800">{paperUploadMessage}</p>}
      </Panel>}

      {userRole === "admin" && <Panel className="border-[#DCE3EE] bg-white p-3 sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div><h3 className="text-sm font-extrabold text-slate-900">Import interactive question papers</h3><p className="mt-0.5 text-[11px] text-slate-500">Choose the prepared KEA PYQ JSON bundle. Each paper is added as a separate timed test.</p></div>
          <span className="rounded-full bg-[#EAF0FB] px-2.5 py-1 text-[10px] font-bold text-[#2856A5]">Admin only</span>
        </div>
        <label className="mt-3 flex min-h-11 cursor-pointer items-center justify-between gap-2 rounded-lg border border-[#DCE3EE] bg-[#F8FAFD] px-3 py-2">
          <span className="min-w-0 truncate text-xs font-bold text-slate-700">{pyqImportFile ? pyqImportFile.name : "Select KEA_Interactive_PYQ_2026_Bundle.json"}</span>
          <span className="shrink-0 rounded-md bg-[#EAF0FB] px-3 py-1.5 text-[11px] font-extrabold text-[#2856A5]">Browse JSON</span>
          <input type="file" accept=".json,application/json" className="sr-only" onChange={event => setPyqImportFile(event.target.files?.[0] || null)} />
        </label>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
          <p className="text-[10px] leading-4 text-slate-500">Includes six searchable 2026 papers. Already imported papers are detected and not duplicated.</p>
          <Btn disabled={pyqImportBusy || !pyqImportFile} onClick={() => void importInteractivePYQBundle()}>{pyqImportBusy ? "Importing papers…" : "Import interactive papers →"}</Btn>
        </div>
        {pyqImportMessage && <p className="mt-2 rounded-lg bg-emerald-50 p-2.5 text-[11px] font-semibold leading-5 text-emerald-800">{pyqImportMessage}</p>}
      </Panel>}

      {userRole === "admin" && <Panel className="border-[#DCE3EE] bg-white p-3 sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div><h3 className="text-sm font-extrabold text-slate-900">Import Vijaya Mock Series 1–10</h3><p className="mt-0.5 text-[11px] text-slate-500">Load the 19 uploaded mock papers as individual interactive tests.</p></div>
          <span className="rounded-full bg-[#EAF0FB] px-2.5 py-1 text-[10px] font-bold text-[#2856A5]">Admin only</span>
        </div>
        <label className="mt-3 flex min-h-11 cursor-pointer items-center justify-between gap-2 rounded-lg border border-[#DCE3EE] bg-[#F8FAFD] px-3 py-2">
          <span className="min-w-0 truncate text-xs font-bold text-slate-700">{mockSeriesImportFile ? mockSeriesImportFile.name : "Select Vijaya_FDA_SDA_Mock_Series_Interactive_Bundle_2026.json"}</span>
          <span className="shrink-0 rounded-md bg-[#EAF0FB] px-3 py-1.5 text-[11px] font-extrabold text-[#2856A5]">Browse JSON</span>
          <input type="file" accept=".json,application/json" className="sr-only" onChange={event => setMockSeriesImportFile(event.target.files?.[0] || null)} />
        </label>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
          <p className="text-[10px] leading-4 text-slate-500">19 papers · 1,900 questions · Duplicate Mock 1 Paper 2 removed.</p>
          <Btn disabled={mockSeriesImportBusy || !mockSeriesImportFile} onClick={() => void importInteractiveMockSeriesBundle()}>{mockSeriesImportBusy ? "Importing mock series…" : "Import Vijaya mocks →"}</Btn>
        </div>
        {mockSeriesImportMessage && <p className="mt-2 rounded-lg bg-emerald-50 p-2.5 text-[11px] font-semibold leading-5 text-emerald-800">{mockSeriesImportMessage}</p>}
      </Panel>}

      <Panel className="min-w-0 p-2.5 sm:p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {(["ALL", "FDA", "SDA", "BOTH"] as const).map(value => <button key={value} type="button" onClick={() => setPreviousPaperFilter(value)} className={cls("rounded-full border px-3 py-1.5 text-[11px] font-bold", previousPaperFilter === value ? "border-[#2856A5] bg-[#2856A5] text-white" : "border-[#DCE3EE] bg-white text-slate-600")}>{value === "ALL" ? "All exams" : value === "BOTH" ? "FDA + SDA" : value}</button>)}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {([{value:"ALL",label:"All papers"},{value:"paper1",label:"Paper 1"},{value:"paper2",label:"Paper 2"}] as const).map(option => <button key={option.value} type="button" onClick={() => setPreviousPaperTypeFilter(option.value)} className={cls("rounded-full border px-3 py-1.5 text-[11px] font-bold", previousPaperTypeFilter === option.value ? "border-[#2856A5] bg-[#EAF0FB] text-[#214FC0]" : "border-[#DCE3EE] bg-white text-slate-600")}>{option.label}</button>)}
          </div>
        </div>
      </Panel>

      {bankLoading ? <Panel className="p-5 text-sm text-slate-500">Loading interactive papers…</Panel> : <Panel className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50 px-4 py-3">
          <div><h3 className="text-sm font-extrabold text-slate-900">Solve previous-year papers</h3><p className="mt-0.5 text-[10px] text-slate-500">Timed exam · fixed question order · submit for score and explanations</p></div>
          <span className="rounded-full bg-white px-2.5 py-1 text-[10px] font-bold text-slate-500">{publishedPYQTests.length} interactive tests</span>
        </div>
        {publishedPYQTests.filter(test =>
          (previousPaperFilter === "ALL" || test.exam === previousPaperFilter) &&
          (previousPaperTypeFilter === "ALL" || test.paper === previousPaperTypeFilter)
        ).length === 0 ? <div className="p-4 text-xs text-slate-500">No interactive papers match these filters. An admin can import the prepared JSON bundle above.</div> :
        <div className="grid gap-2 p-3 sm:grid-cols-2">
          {publishedPYQTests.filter(test =>
            (previousPaperFilter === "ALL" || test.exam === previousPaperFilter) &&
            (previousPaperTypeFilter === "ALL" || test.paper === previousPaperTypeFilter)
          ).map(test => { const progress = getPublishedTestProgress(test); return <div key={test.id} className="flex min-w-0 flex-col justify-between gap-2 rounded-xl border border-[#DCE3EE] bg-white p-3">
            <div>
              <div className="mb-1.5 flex flex-wrap gap-1.5">
                <span className="rounded-full bg-[#E2ECFC] px-2 py-1 text-[10px] font-extrabold text-[#214FC0]">{test.exam}</span>
                <span className="rounded-full bg-[#EDF1F7] px-2 py-1 text-[10px] font-bold text-[#59677F]">{test.paper === "paper1" ? "Paper 1 · General Knowledge" : "Paper 2 · Kannada, English & Computer"}</span>
              </div>
              <h4 className="text-sm font-extrabold leading-5 text-slate-900">{test.title.en || test.title.kn || "Previous year paper"}</h4>
              <p className="mt-1 text-[10px] text-slate-500">{test.total_questions} questions · {test.duration_minutes} minutes · +1 / −{test.negative_mark}</p>
              <div className="mt-2 flex items-center justify-between text-[10px] font-bold text-slate-600"><span>{progress.statusLabel}</span><span className="text-[#2856A5]">{progress.progressPercent}% · {progress.answeredCount}/{progress.totalQuestions}</span></div>
              <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-[#2856A5]" style={{width:progress.progressPercent + "%"}} /></div>
            </div>
            <button type="button" disabled={starting} onClick={() => void startPublishedPYQTest(test)} className="mt-1 rounded-lg bg-[#2856A5] px-3 py-2 text-xs font-extrabold text-white hover:bg-[#204887] disabled:opacity-50">{starting ? "Starting…" : "Solve this paper →"}</button>
          </div>; })}
        </div>}
      </Panel>}

      {bankLoading ? <Panel className="p-5 text-sm text-slate-500">Loading paper library…</Panel> : <div className="grid gap-2.5 md:grid-cols-2">
        {filteredPapers.map(item => <Panel key={item.id} className="flex min-w-0 flex-col gap-2.5 border-[#DCE3EE] p-3 sm:p-3.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded-full bg-[#E2ECFC] px-2.5 py-1 text-[10px] font-extrabold text-[#214FC0]">{examLabel(item.exam)}</span>
            <span className="rounded-full bg-[#EDF1F7] px-2.5 py-1 text-[10px] font-bold text-[#59677F]">{paperLabel(item.paper)}</span>
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="text-sm font-extrabold leading-5 text-slate-900">{item.title.en || item.title.kn || "Previous year question paper"}</h3>
            <p className="mt-1 text-[11px] leading-4 text-slate-500">{item.description.en || "Previous-year question paper PDF"}</p>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2">
            <span className="text-[10px] text-slate-400">PDF · {new Date(item.created_at).toLocaleDateString("en-IN")}</span>
            {item.signed_url
              ? <a href={item.signed_url} target="_blank" rel="noreferrer" className="rounded-lg bg-[#2856A5] px-3 py-1.5 text-[11px] font-extrabold text-white hover:bg-[#204887]">Open paper ↗</a>
              : <span className="text-[10px] font-semibold text-rose-600">Link unavailable · refresh</span>}
          </div>
        </Panel>)}
        {filteredPapers.length === 0 && <Panel className="col-span-full p-5">
          <h3 className="text-sm font-extrabold text-slate-900">No PDFs uploaded yet</h3>
          <p className="mt-1 text-xs leading-5 text-slate-500">{userRole === "admin" ? "Use the upload panel above to add the 12 papers. Once uploaded, they will appear here for students." : "The admin has not uploaded the previous-year paper PDFs yet."}</p>
        </Panel>}
      </div>}

      {groups.length > 0 && <Panel className="overflow-hidden">
        <div className="border-b border-slate-100 bg-slate-50 px-4 py-2.5"><h3 className="text-xs font-extrabold text-slate-800">Interactive PYQ question bank</h3><p className="mt-0.5 text-[10px] text-slate-500">Structured questions imported separately from paper PDFs.</p></div>
        {groups.map(g => <div key={g.key} className="grid grid-cols-[minmax(0,1fr)_70px] items-center gap-2 border-t border-slate-100 px-4 py-2.5 first:border-t-0"><div className="text-xs font-bold text-slate-700">{g.key}</div><span className="text-right text-xs font-extrabold text-[#2856A5]">{g.count} Qs</span></div>)}
      </Panel>}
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
  const mistakes = () => {
    const cleanText = (text?: string) => (text || "")
      .replace(/\r\n?/g, " ")
      .replace(/\n+/g, " ")
      .replace(/[ \t]+/g, " ")
      .trim();
    const localized = (value?: { en?: string; kn?: string }) => {
      if (!value) return "";
      if (lang === "English") return cleanText(value.en || value.kn);
      if (lang === "ಕನ್ನಡ") return cleanText(value.kn || value.en);
      return [cleanText(value.en), cleanText(value.kn)].filter(Boolean).join("  |  ");
    };
    const localizedQuestionLines = (value?: { en?: string; kn?: string }) => {
      if (!value) return [];
      if (lang === "English") return splitLabeledStatements(cleanText(value.en || value.kn));
      if (lang === "ಕನ್ನಡ") return splitLabeledStatements(cleanText(value.kn || value.en));
      const englishLines = splitLabeledStatements(cleanText(value.en));
      const kannadaLines = splitLabeledStatements(cleanText(value.kn));
      const lineCount = Math.max(englishLines.length, kannadaLines.length);
      if (lineCount <= 1) return [[cleanText(value.en), cleanText(value.kn)].filter(Boolean).join("  |  ")];
      return Array.from({ length: lineCount }, (_, index) =>
        [englishLines[index], kannadaLines[index]].filter(Boolean).join("  |  ")
      );
    };
    const paperFilteredMistakes = mistakeItems.filter(item =>
      mistakePaperFilter === "all" || item.paper === mistakePaperFilter
    );
    const subjectFilterMap = new Map<string, string>();
    paperFilteredMistakes.forEach(item => {
      const subjectKey = (item.subject_en || item.subject_kn || "").trim();
      const subjectLabel = (lang === "ಕನ್ನಡ"
        ? item.subject_kn || item.subject_en
        : item.subject_en || item.subject_kn || "").trim();
      if (subjectKey && subjectLabel) subjectFilterMap.set(subjectKey, subjectLabel);
    });
    const mistakeSubjectOptions = Array.from(subjectFilterMap.entries())
      .map(([value, label]) => ({ value, label }))
      .sort((a, b) => a.label.localeCompare(b.label));
    const activeMistakeSubjectFilter = mistakeSubjectOptions.some(option => option.value === mistakeSubjectFilter)
      ? mistakeSubjectFilter
      : "";
    const subjectFilteredMistakes = paperFilteredMistakes.filter(item =>
      !activeMistakeSubjectFilter || (item.subject_en || item.subject_kn || "").trim() === activeMistakeSubjectFilter
    );
    const topicFilterMap = new Map<string, string>();
    subjectFilteredMistakes.forEach(item => {
      if (!item.topic_en && !item.topic_kn) return;
      const subjectEn = (item.subject_en || item.subject_kn || "").trim();
      const subjectKn = (item.subject_kn || item.subject_en || "").trim();
      const topicEn = (item.topic_en || item.topic_kn || "").trim();
      const topicKn = (item.topic_kn || item.topic_en || "").trim();
      const key = subjectEn + "::" + topicEn;
      topicFilterMap.set(key, lang === "ಕನ್ನಡ" ? subjectKn + " · " + topicKn : subjectEn + " · " + topicEn);
    });
    const mistakeTopicOptions = Array.from(topicFilterMap.entries())
      .map(([value, label]) => ({ value, label }))
      .sort((a, b) => a.label.localeCompare(b.label));
    const activeMistakeTopicFilter = mistakeTopicOptions.some(option => option.value === mistakeTopicFilter)
      ? mistakeTopicFilter
      : "";
    const filteredMistakeItems = subjectFilteredMistakes.filter(item => {
      if (!activeMistakeTopicFilter) return true;
      const subjectEn = (item.subject_en || item.subject_kn || "").trim();
      const topicEn = (item.topic_en || item.topic_kn || "").trim();
      return subjectEn + "::" + topicEn === activeMistakeTopicFilter;
    });
    const pendingCount = filteredMistakeItems.length;
    const selectedMistakeProfile = mistakeProfiles.find(profile => profile.id === selectedMistakeUserId);
    return <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <h2 className="text-lg font-black text-slate-900 sm:text-xl">My Mistakes Notebook</h2>
          <p className="mt-0.5 text-xs text-slate-600 sm:text-sm">{userRole === "admin" ? "Review a student's saved incorrect answers and learning progress." : "Revisit saved wrong answers. Two consecutive correct reviews clear a mistake; a new wrong answer adds it back."}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {userRole === "admin" && <label className="text-[10px] font-extrabold text-slate-500">ACCOUNT REPORT
            <select value={selectedMistakeUserId} onChange={event => { setSelectedMistakeUserId(event.target.value); setMistakePaperFilter("all"); setMistakeSubjectFilter(""); setMistakeTopicFilter(""); }} disabled={!mistakeProfiles.length || mistakeLoading} style={{border:"2px solid #64748B",borderRadius:"10px",boxSizing:"border-box"}} className="mt-1 block min-w-[175px] rounded-lg border-2 border-solid border-[#64748B] bg-white px-3 py-2 text-xs font-bold text-slate-700 disabled:opacity-60">
              {mistakeProfiles.length === 0 ? <option value="">No accounts available</option> : mistakeProfiles.map(profile => <option key={profile.id} value={profile.id}>{profile.display_name || "Student"}{profile.role === "admin" ? " (Admin)" : ""}</option>)}
            </select>
          </label>}
          <span className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-extrabold text-rose-700">{pendingCount} pending</span>
          <button type="button" onClick={() => void loadMyMistakes()} disabled={mistakeLoading || (userRole === "admin" && !selectedMistakeUserId)} className="rounded-lg border border-[#DCE3EE] bg-white px-3 py-2 text-xs font-bold text-[#2856A5] disabled:opacity-50">{mistakeLoading ? "Refreshing…" : "↻ Refresh"}</button>
        </div>
      </div>
      {userRole === "admin" && selectedMistakeProfile && <div className="text-xs font-semibold text-slate-500">Showing mistake report for <span className="text-slate-800">{selectedMistakeProfile.display_name}</span></div>}
      <Panel className="flex flex-wrap items-end justify-between gap-3 p-3">
        <div>
          <div className="mb-1.5 text-[10px] font-extrabold tracking-wide text-slate-500">{lang === "ಕನ್ನಡ" ? "ಪೇಪರ್ ಪ್ರಕಾರ ಫಿಲ್ಟರ್" : "FILTER BY PAPER"}</div>
          <div className="inline-flex flex-wrap rounded-lg border border-[#DCE3EE] bg-slate-50 p-1">
            {([
              { value: "all", label: lang === "ಕನ್ನಡ" ? "ಎಲ್ಲಾ ಪೇಪರ್‌ಗಳು" : "All Papers" },
              { value: "paper1", label: "Paper 1" },
              { value: "paper2", label: "Paper 2" }
            ] as const).map(option => <button
              key={option.value}
              type="button"
              aria-pressed={mistakePaperFilter === option.value}
              onClick={() => { setMistakePaperFilter(option.value); setMistakeSubjectFilter(""); setMistakeTopicFilter(""); }}
              className={cls("rounded-md px-3 py-2 text-xs font-extrabold transition", mistakePaperFilter === option.value ? "bg-[#2856A5] text-white shadow-sm" : "text-slate-600 hover:bg-white")}
            >{option.label}</button>)}
          </div>
        </div>
        <label className="min-w-[190px] flex-1 sm:max-w-[290px]">
          <span className="mb-1.5 block text-[10px] font-extrabold tracking-wide text-slate-500">{lang === "ಕನ್ನಡ" ? "ವಿಷಯದ ಪ್ರಕಾರ ಫಿಲ್ಟರ್" : "FILTER BY SUBJECT"}</span>
          <select
            value={activeMistakeSubjectFilter}
            onChange={event => { setMistakeSubjectFilter(event.target.value); setMistakeTopicFilter(""); }}
            disabled={mistakeSubjectOptions.length === 0}
            style={{border:"2px solid #64748B",borderRadius:"10px",boxSizing:"border-box"}} className="block w-full rounded-lg border-2 border-solid border-[#64748B] bg-white px-3 py-2.5 text-xs font-bold text-slate-700 disabled:opacity-50"
          >
            <option value="">{lang === "ಕನ್ನಡ" ? "ಎಲ್ಲಾ ವಿಷಯಗಳು" : "All Subjects"}</option>
            {mistakeSubjectOptions.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
        </label>
        <label className="min-w-[190px] flex-1 sm:max-w-[330px]">
          <span className="mb-1.5 block text-[10px] font-extrabold tracking-wide text-slate-500">{lang === "ಕನ್ನಡ" ? "ಟಾಪಿಕ್ ಪ್ರಕಾರ ಫಿಲ್ಟರ್" : "FILTER BY TOPIC"}</span>
          <select value={activeMistakeTopicFilter} onChange={event => setMistakeTopicFilter(event.target.value)} disabled={mistakeTopicOptions.length === 0}
            style={{border:"2px solid #64748B",borderRadius:"10px",boxSizing:"border-box"}}
            className="block w-full rounded-lg border-2 border-solid border-[#64748B] bg-white px-3 py-2.5 text-xs font-bold text-slate-700 disabled:opacity-50">
            <option value="">{lang === "ಕನ್ನಡ" ? "ಎಲ್ಲಾ ಟಾಪಿಕ್‌ಗಳು" : "All Topics"}</option>
            {mistakeTopicOptions.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
        </label>
        <div className="pb-1 text-[11px] font-semibold text-slate-500">{lang === "ಕನ್ನಡ" ? "ತೋರಿಸಲಾಗುತ್ತಿದೆ" : "Showing"} <span className="font-extrabold text-slate-800">{pendingCount}</span> / {mistakeItems.length}</div>
      </Panel>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        <Panel className="p-2.5"><div className="text-lg font-black text-[#173B76]">{pendingCount}</div><div className="text-[10px] font-bold text-slate-600">To revise</div></Panel>
        <Panel className="p-2.5"><div className="text-lg font-black text-[#173B76]">{filteredMistakeItems.reduce((sum, item) => sum + item.wrong_count, 0)}</div><div className="text-[10px] font-bold text-slate-600">Wrong attempts</div></Panel>
        <Panel className="p-2.5"><div className="text-lg font-black text-[#173B76]">2</div><div className="text-[10px] font-bold text-slate-600">Correct in a row to clear</div></Panel>
      </div>
      {(mistakeProfileError || mistakeError) && <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">{mistakeProfileError || mistakeError}</div>}
      {mistakeLoading ? <Panel className="p-5 text-center text-sm text-slate-600">Loading saved mistakes…</Panel>
        : userRole === "admin" && mistakeProfiles.length === 0 ? <Panel className="p-5 text-center text-sm text-slate-600">No student accounts are available.</Panel>
        : pendingCount === 0 ? <Panel className="p-6 text-center">
          <div className="text-2xl text-emerald-600">{mistakeItems.length === 0 ? "✓" : "⌕"}</div>
          <h3 className="mt-1 text-base font-extrabold text-slate-900">{mistakeItems.length === 0 ? "No pending mistakes" : "No mistakes match these filters"}</h3>
          <p className="mt-1 text-sm text-slate-600">{mistakeItems.length === 0
            ? (userRole === "admin" ? "This student's notebook is clear." : "New incorrect answers from practice and completed tests will appear here automatically.")
            : "Choose another paper or select All Subjects to see more saved mistakes."}</p>
          {mistakeItems.length > 0 && <button type="button" onClick={() => { setMistakePaperFilter("all"); setMistakeSubjectFilter(""); setMistakeTopicFilter(""); }} className="mt-3 text-xs font-extrabold text-[#2856A5]">Clear filters →</button>}
        </Panel>
        : <div className="space-y-2">
          {filteredMistakeItems.map((item, itemIndex) => {
            const feedback = mistakeFeedback[item.question_id];
            const selectedOption = mistakeSelections[item.question_id];
            const subjectName = lang === "ಕನ್ನಡ" ? (item.subject_kn || item.subject_en || "ವಿಷಯ") : (item.subject_en || item.subject_kn || "Subject");
            const topicName = lang === "ಕನ್ನಡ" ? item.topic_kn : item.topic_en;
            const paperName = item.paper === "paper2" ? (lang === "ಕನ್ನಡ" ? "ಪೇಪರ್ 2 · ಭಾಷೆಗಳು ಮತ್ತು ಕಂಪ್ಯೂಟರ್" : "Paper 2 · Languages & Computer") : (lang === "ಕನ್ನಡ" ? "ಪೇಪರ್ 1 · ಸಾಮಾನ್ಯ ಜ್ಞಾನ" : "Paper 1 · General Knowledge");
            const options = item.options || [];
            const correctOptionText = feedback && options[feedback.correct_option] ? localized(options[feedback.correct_option]) : "";
            const explanation = feedback ? localized(feedback.answer_note) : "";
            return <Panel key={item.question_id} className="overflow-hidden border-slate-300">
              <div className="flex flex-wrap items-center justify-between gap-1.5 border-b border-slate-300 bg-slate-100 px-3 py-1.5">
                <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                  <span className="rounded-md bg-blue-100 px-2 py-0.5 text-[10px] font-extrabold text-[#1E427C]">{subjectName}</span>
                  {topicName && <span className="text-[11px] font-semibold text-slate-700">{topicName}</span>}
                  <span className="text-[10px] font-semibold text-slate-600">{paperName}</span>
                </div>
                <div className="flex shrink-0 items-center gap-1.5 text-[11px] font-bold text-slate-700">
                  <span>{item.wrong_count} wrong</span>
                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-extrabold text-amber-900">Needs review</span>
                </div>
              </div>
              <div className="p-3">
                <div className="text-[10px] font-extrabold uppercase tracking-wide text-slate-600">Question {itemIndex + 1}</div>
                <div className="mt-1 space-y-1 text-sm font-bold leading-6 text-slate-950">
                  {localizedQuestionLines(item.question_text).map((line, lineIndex) => <p key={lineIndex} className="break-words">{line}</p>)}
                </div>
                <div className="mt-2 grid grid-cols-1 gap-1.5">
                  {options.map((option, optionIndex) => {
                    const isSelected = selectedOption === optionIndex;
                    const isCorrect = feedback?.correct_option === optionIndex;
                    const isWrongSelection = Boolean(feedback && !feedback.is_correct && isSelected);
                    const optionBorder = feedback && isCorrect
                      ? "#10B981"
                      : isWrongSelection
                        ? "#F87171"
                        : isSelected
                          ? "#2856A5"
                          : "#94A3B8";
                    const optionBackground = feedback && isCorrect
                      ? "#ECFDF5"
                      : isWrongSelection
                        ? "#FFF1F2"
                        : isSelected
                          ? "#EEF4FF"
                          : "#FFFFFF";
                    const optionText = feedback && isCorrect
                      ? "#065F46"
                      : isWrongSelection
                        ? "#9F1239"
                        : "#111827";
                    const letterBorder = feedback && isCorrect
                      ? "#059669"
                      : isWrongSelection
                        ? "#E11D48"
                        : isSelected
                          ? "#2856A5"
                          : "#64748B";
                    return <button
                      key={optionIndex}
                      type="button"
                      disabled={Boolean(feedback) || Boolean(mistakeReviewingId)}
                      onClick={() => setMistakeSelections(current => ({ ...current, [item.question_id]: optionIndex }))}
                      style={{
                        border: "2px solid " + optionBorder,
                        borderRadius: "10px",
                        backgroundColor: optionBackground,
                        color: optionText,
                        boxSizing: "border-box"
                      }}
                      className="flex min-h-[44px] w-full min-w-0 items-center gap-2.5 rounded-lg border-2 border-solid px-3 py-1.5 text-left text-sm font-medium leading-5 transition hover:brightness-[0.99] disabled:cursor-default"
                    >
                      <span
                        style={{
                          border: "2px solid " + letterBorder,
                          borderRadius: "50%",
                          backgroundColor: "#FFFFFF",
                          color: letterBorder,
                          boxSizing: "border-box"
                        }}
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 border-solid text-xs font-extrabold"
                      >{String.fromCharCode(65 + optionIndex)}</span>
                      <span className="min-w-0 flex-1 whitespace-normal break-words text-sm font-semibold leading-5 text-slate-950">{localized(option)}</span>
                    </button>;
                  })}
                </div>
                {feedback && <div className={cls("mt-3 rounded-lg border p-3", feedback.is_correct ? "border-emerald-200 bg-emerald-50" : "border-rose-200 bg-rose-50")}>
                  <div className={cls("text-sm font-extrabold", feedback.is_correct ? "text-emerald-800" : "text-rose-800")}>
                    {feedback.is_correct
                      ? (feedback.resolved ? "Correct twice in a row — mistake cleared!" : "Correct — " + feedback.correct_streak + "/2 in a row. One more correct review to clear this mistake.")
                      : "Incorrect — your correct streak has reset. Try again."}
                  </div>
                  {!feedback.is_correct && <div className="mt-1 text-sm text-slate-800"><b>Correct answer:</b> {String.fromCharCode(65 + feedback.correct_option)}. {correctOptionText}</div>}
                  {explanation && <div className="mt-1 whitespace-normal break-words text-sm leading-6 text-slate-700">{explanation}</div>}
                  {!feedback.resolved && <button type="button" onClick={() => {
                    setMistakeFeedback(current => {
                      const next = { ...current };
                      delete next[item.question_id];
                      return next;
                    });
                    setMistakeSelections(current => {
                      const next = { ...current };
                      delete next[item.question_id];
                      return next;
                    });
                  }} className="mt-2 text-xs font-extrabold text-[#2856A5]">Try this question again →</button>}
                </div>}
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                  <div className="text-[11px] font-medium text-slate-700">{item.source_type}{item.source_year ? " · " + item.source_year : ""} · Earlier wrong choice: {String.fromCharCode(65 + item.last_wrong_option)}</div>
                  <button
                    type="button"
                    disabled={selectedOption === undefined || Boolean(feedback) || mistakeReviewingId === item.question_id}
                    onClick={() => void submitMistakeReview(item.question_id)}
                    className="rounded-lg bg-[#244E8D] px-3 py-2 text-xs font-extrabold text-white hover:bg-[#1B3F75] disabled:cursor-not-allowed disabled:opacity-40"
                  >{mistakeReviewingId === item.question_id ? "Checking…" : "Check answer →"}</button>
                </div>
              </div>
            </Panel>;
          })}
        </div>}
      <p className="text-[11px] text-slate-500">A mistake clears after two consecutive correct reviews. Any wrong review resets the streak; a later wrong answer in a new test adds it back.</p>
    </div>;
  };
    const performance = () => {
    const exportPerformanceCsv = () => {
      const escapeCsv = (value: unknown) => {
        const text = value === null || value === undefined ? "" : String(value);
        return '"' + text.replace(/"/g, '""') + '"';
      };
      const rows: unknown[][] = [
        ["SECTION", "DATE", "TEST / PAPER", "MODE", "STATUS", "SCORE", "TOTAL QUESTIONS", "CORRECT", "WRONG", "SKIPPED", "ACCURACY", "QUESTION ID", "PAPER", "SUBJECT", "TOPIC", "SELECTED OPTION", "CORRECTNESS"]
      ];
      const metaById = new Map(performanceQuestions.map(question => [question.id, question]));
      const attemptById = new Map(performanceAttempts.map(attempt => [attempt.id, attempt]));
      performanceAttempts.forEach(attempt => {
        const accuracy = Number(attempt.total_questions) > 0 ? (Number(attempt.correct_count) / Number(attempt.total_questions) * 100).toFixed(1) + "%" : "";
        rows.push(["ATTEMPT", attempt.submitted_at || attempt.started_at, attempt.paper === "paper1" ? "Paper 1 · General Knowledge" : "Paper 2 · Languages & Computer", attempt.mode, attempt.status, attempt.score, attempt.total_questions, attempt.correct_count, attempt.wrong_count, attempt.skipped_count, accuracy, "", "", "", "", "", ""]);
      });
      performanceAnswers.forEach(answer => {
        const attempt = attemptById.get(answer.attempt_id);
        const meta = metaById.get(answer.question_id);
        const subject = bankSubjects.find(item => item.id === meta?.subject_id);
        const topic = bankTopics.find(item => item.id === meta?.topic_id);
        rows.push(["RESPONSE", attempt?.submitted_at || attempt?.started_at || "", attempt?.paper === "paper1" ? "Paper 1 · General Knowledge" : "Paper 2 · Languages & Computer", attempt?.mode || "", attempt?.status || "", attempt?.score ?? "", attempt?.total_questions ?? "", attempt?.correct_count ?? "", attempt?.wrong_count ?? "", attempt?.skipped_count ?? "", "", answer.question_id, meta?.paper || "", subject?.name.en || subject?.slug || "", topic?.name.en || topic?.slug || "", answer.selected_option === null ? "Skipped" : answer.selected_option, answer.selected_option === null ? "Skipped" : answer.is_correct === true ? "Correct" : answer.is_correct === false ? "Wrong" : "Not available"]);
      });
      const csv = "\uFEFF" + rows.map(row => row.map(escapeCsv).join(",")).join("\r\n");
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      const date = new Date().toISOString().slice(0, 10);
      link.href = url;
      link.download = "KEA_Performance_Report_" + date + ".csv";
      link.style.display = "none";
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 60000);
    };
    const answeredRows = performanceAnswers.filter(answer => answer.selected_option !== null);
    const totalCorrect = answeredRows.filter(answer => answer.is_correct === true).length;
    const totalWrong = answeredRows.filter(answer => answer.is_correct === false).length;
    const totalSkipped = performanceAnswers.filter(answer => answer.selected_option === null).length;
    const overallAccuracy = answeredRows.length ? totalCorrect / answeredRows.length * 100 : 0;
    const percentageForAttempt = (attempt: PerformanceAttempt) => Number(attempt.total_questions) > 0
      ? Number(attempt.score || 0) / Number(attempt.total_questions) * 100
      : 0;
    const averageScore = performanceAttempts.length
      ? performanceAttempts.reduce((sum, attempt) => sum + percentageForAttempt(attempt), 0) / performanceAttempts.length
      : 0;
    const bestAttempt = [...performanceAttempts].sort((a, b) => percentageForAttempt(b) - percentageForAttempt(a))[0];
    const questionMeta = new Map(performanceQuestions.map(question => [question.id, question]));
    const heatmapSubjectOptions = bankSubjects.filter(subject => subject.active && subject.paper === heatmapPaper).sort((a,b) => a.sort_order-b.sort_order);
    const heatmapTopicOptions = bankTopics.filter(topic => topic.active && (heatmapSubjectId === "all" || topic.subject_id === heatmapSubjectId)).sort((a,b) => a.sort_order-b.sort_order);
    const heatmapAnswers = performanceAnswers.filter(answer => {
      const meta = questionMeta.get(answer.question_id);
      return meta?.paper === heatmapPaper
        && (heatmapSubjectId === "all" || meta.subject_id === heatmapSubjectId)
        && (heatmapTopicId === "all" || meta.topic_id === heatmapTopicId);
    });
    const heatmapAnsweredRows = heatmapAnswers.filter(answer => answer.selected_option !== null);
    const heatmapCorrect = heatmapAnsweredRows.filter(answer => answer.is_correct === true).length;
    const heatmapWrong = heatmapAnsweredRows.filter(answer => answer.is_correct === false).length;
    const heatmapSkipped = heatmapAnswers.filter(answer => answer.selected_option === null).length;
    const groupMap = new Map<string, { key: string; name: string; subjectName: string; total: number; correct: number; wrong: number; skipped: number }>();
    heatmapAnswers.forEach(answer => {
      const meta = questionMeta.get(answer.question_id);
      const subject = bankSubjects.find(item => item.id === meta?.subject_id);
      const topic = bankTopics.find(item => item.id === meta?.topic_id);
      const key = topic ? "topic:" + topic.id : "subject:" + (subject?.id || meta?.subject_id || "unknown");
      const group = groupMap.get(key) || {
        key,
        name: lang === "ಕನ್ನಡ"
          ? (topic?.name.kn || subject?.name.kn || subject?.name.en || "ಇತರೆ")
          : (topic?.name.en || topic?.name.kn || subject?.name.en || subject?.slug || "Other"),
        subjectName: lang === "ಕನ್ನಡ" ? (subject?.name.kn || subject?.name.en || "ವಿಷಯ") : (subject?.name.en || "Subject"),
        total: 0,
        correct: 0,
        wrong: 0,
        skipped: 0
      };
      group.total += 1;
      if (answer.selected_option === null) group.skipped += 1;
      else if (answer.is_correct === true) group.correct += 1;
      else if (answer.is_correct === false) group.wrong += 1;
      groupMap.set(key, group);
    });
    const topicRows = Array.from(groupMap.values()).sort((a, b) => {
      const aAccuracy = a.correct / Math.max(1, a.correct + a.wrong);
      const bAccuracy = b.correct / Math.max(1, b.correct + b.wrong);
      return aAccuracy - bAccuracy || b.wrong - a.wrong || b.skipped - a.skipped;
    });
    const fmtDate = (value: string) => new Date(value).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
    return <div className="space-y-2.5">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div><h2 className="text-base font-black text-slate-900 sm:text-lg">Performance Analytics</h2><p className="mt-0.5 text-[11px] text-slate-500 sm:text-xs">{userRole === "admin" ? "View a student's saved test results, accuracy and weak topics." : "Calculated from submitted and timed-out tests and saved responses."}</p></div>
        <div className="flex flex-wrap items-center gap-1.5">
          <button type="button" onClick={exportPerformanceCsv} disabled={performanceLoading || performanceAttempts.length === 0} className="rounded-lg border border-[#DCE3EE] bg-white px-2.5 py-1.5 text-[11px] font-extrabold text-[#2856A5] shadow-sm hover:border-blue-300 disabled:cursor-not-allowed disabled:opacity-50">↓ Download CSV</button>
          {userRole === "admin" && <label className="block text-[10px] font-bold text-slate-500">ACCOUNT REPORT
            <select value={selectedPerformanceUserId} onChange={event => setSelectedPerformanceUserId(event.target.value)} disabled={!performanceProfiles.length || performanceLoading} style={{border:"2px solid #64748B",borderRadius:"10px",boxSizing:"border-box"}} className="mt-0.5 block min-w-[170px] rounded-lg border-2 border-solid border-[#64748B] bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-700 disabled:opacity-60">
              {performanceProfiles.length === 0 ? <option value="">No accounts available</option> : performanceProfiles.map(profile => <option key={profile.id} value={profile.id}>{profile.display_name || "Student"}{profile.role === "admin" ? " (Admin)" : ""}</option>)}
            </select>
          </label>}
          <button type="button" onClick={() => setPage("mock")} className="rounded-lg border border-[#DCE3EE] bg-white px-2.5 py-1.5 text-[11px] font-bold text-[#2856A5] hover:border-blue-300">Take a test →</button>
        </div>
      </div>
      {(performanceProfileError || performanceError) && <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">{performanceProfileError || performanceError}</div>}
      {performanceLoading ? <Panel className="p-5 text-sm text-slate-500">Loading your saved performance…</Panel> : <>
        <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4 sm:gap-2">
          {[
            { value: performanceAttempts.length ? overallAccuracy.toFixed(1) + "%" : "—", label: "Overall accuracy", detail: performanceAttempts.length ? totalCorrect + " correct · " + totalWrong + " wrong" : "No submitted tests yet" },
            { value: String(performanceAttempts.length), label: "Tests completed", detail: "Submitted and timed-out attempts" },
            { value: performanceAttempts.length ? averageScore.toFixed(1) + "%" : "—", label: "Average test score", detail: "Normalized across completed tests" },
            { value: bestAttempt ? percentageForAttempt(bestAttempt).toFixed(1) + "%" : "180+", label: bestAttempt ? "Best test score" : "Target score", detail: bestAttempt ? Number(bestAttempt.score).toFixed(2) + " / " + bestAttempt.total_questions + " · " + fmtDate(bestAttempt.submitted_at) : "Goal out of 200" }
          ].map((item, index) => <Panel key={item.label} className="min-w-0 p-2 sm:p-3">
            <div className="break-words text-base font-black leading-tight text-[#173B76] sm:text-xl">{item.value}</div>
            <div className="mt-0.5 text-[9px] font-bold leading-tight text-slate-800 sm:text-xs">{item.label}</div>
            <div className="mt-0.5 break-words text-[8px] leading-tight text-slate-500 sm:text-[10px]">{item.detail}</div>
          </Panel>)}
        </div>

        <div className="grid grid-cols-1 items-stretch gap-2 lg:grid-cols-2">
          <Panel className="flex h-full flex-col p-2 sm:p-2.5 lg:min-h-[390px]">
            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <div><h3 className="text-sm font-extrabold leading-5 text-slate-900">{heatmapAnswers.some(answer => Boolean(questionMeta.get(answer.question_id)?.topic_id)) ? "Subject / topic accuracy" : "Subject accuracy"}</h3><p className="text-xs text-slate-600">Weakest areas first · skipped shown separately.</p></div>
              <div className="flex flex-wrap items-center gap-1.5">
                <div className="inline-flex rounded-lg border border-[#DCE3EE] bg-slate-50 p-0.5">
                  <button type="button" onClick={() => { setHeatmapPaper("paper1"); setHeatmapSubjectId("all"); setHeatmapTopicId("all"); }} aria-pressed={heatmapPaper === "paper1"} className={cls("rounded-md px-2.5 py-0.5 text-[11px] font-extrabold transition", heatmapPaper === "paper1" ? "bg-[#2856A5] text-white shadow-sm" : "text-slate-600 hover:bg-white")}>Paper 1</button>
                  <button type="button" onClick={() => { setHeatmapPaper("paper2"); setHeatmapSubjectId("all"); setHeatmapTopicId("all"); }} aria-pressed={heatmapPaper === "paper2"} className={cls("rounded-md px-2.5 py-0.5 text-[11px] font-extrabold transition", heatmapPaper === "paper2" ? "bg-[#2856A5] text-white shadow-sm" : "text-slate-600 hover:bg-white")}>Paper 2</button>
                </div>
                <select aria-label="Filter performance by subject" value={heatmapSubjectId} onChange={event => { setHeatmapSubjectId(event.target.value); setHeatmapTopicId("all"); }} className="max-w-[180px] rounded-lg border border-[#DCE3EE] bg-white px-2 py-1 text-[11px] font-bold text-slate-700">
                  <option value="all">All subjects</option>
                  {heatmapSubjectOptions.map(subject => <option key={subject.id} value={subject.id}>{lang === "ಕನ್ನಡ" ? (subject.name.kn || subject.name.en || subject.slug) : (subject.name.en || subject.name.kn || subject.slug)}</option>)}
                </select>
                <select aria-label="Filter performance by topic" value={heatmapTopicId} onChange={event => setHeatmapTopicId(event.target.value)} disabled={heatmapSubjectId === "all" || heatmapTopicOptions.length === 0} className="max-w-[180px] rounded-lg border border-[#DCE3EE] bg-white px-2 py-1 text-[11px] font-bold text-slate-700 disabled:bg-slate-50 disabled:text-slate-400">
                  <option value="all">All topics</option>
                  {heatmapTopicOptions.filter(topic => heatmapSubjectId !== "all" ? topic.subject_id === heatmapSubjectId : false).map(topic => <option key={topic.id} value={topic.id}>{lang === "ಕನ್ನಡ" ? (topic.name.kn || topic.name.en || topic.slug) : (topic.name.en || topic.name.kn || topic.slug)}</option>)}
                </select>
                <span className="rounded-full bg-blue-50 px-2.5 py-1 text-[11px] font-bold text-[#2856A5]">{topicRows.length} {heatmapAnswers.some(answer => Boolean(questionMeta.get(answer.question_id)?.topic_id)) ? "areas" : "subjects"}</span>
              </div>
            </div>
            {topicRows.length === 0 ? <div className="mt-2 rounded-lg border border-dashed border-[#DCE3EE] bg-slate-50 p-3 text-center text-[11px] text-slate-500">{heatmapPaper === "paper1" ? "No Paper 1 performance yet. Results will appear after you submit a Paper 1 test." : "No Paper 2 performance yet. Results will appear after you submit a Paper 2 test."}</div> : <div className="mt-1 min-h-[180px] flex-1 space-y-1 overflow-y-auto pr-1 lg:min-h-0">
              {topicRows.map(item => {
                const attempted = item.correct + item.wrong;
                const itemAccuracy = attempted ? item.correct / attempted * 100 : 0;
                return <div key={item.key} className="rounded-md border border-[#E3E8F0] px-2 py-1">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0"><div className="truncate text-sm font-bold leading-5 text-slate-800">{item.name}</div>{item.key.startsWith("topic:") && <div className="truncate text-xs leading-4 text-slate-600">{item.subjectName}</div>}</div>
                    <div className="shrink-0 text-right"><div className="text-sm font-extrabold leading-5 text-slate-900">{itemAccuracy.toFixed(0)}%</div><div className="text-xs leading-4 text-slate-600">{item.correct}C · {item.wrong}W · {item.skipped}S</div></div>
                  </div>
                  <div className="mt-1 h-1 overflow-hidden rounded-full bg-[#EEF1F7]"><div className="h-full rounded-full bg-[#2856A5]" style={{ width: itemAccuracy + "%" }} /></div>
                </div>;
              })}
            </div>}
            <div className="mt-auto flex flex-wrap gap-x-2 gap-y-1 border-t border-slate-100 pt-1 text-[10px] font-semibold text-slate-700">
              <span>{heatmapAnsweredRows.length} attempted</span><span>{heatmapCorrect} correct</span><span>{heatmapWrong} wrong</span><span>{heatmapSkipped} skipped</span>
            </div>
          </Panel>

          <Panel className="flex h-full flex-col overflow-hidden lg:min-h-[390px]">
            <div className="shrink-0 border-b border-[#E6EAF1] px-2.5 py-2"><h3 className="text-[13px] font-extrabold text-slate-900">Recent test history</h3><p className="text-[10px] text-slate-500">Latest submitted sessions</p></div>
            {performanceAttempts.length === 0 ? <div className="p-3 text-[11px] text-slate-500">No completed tests yet. Your results will appear here after submission.</div> : <div className="min-h-[180px] flex-1 divide-y divide-slate-100 overflow-y-auto lg:min-h-0">
              {performanceAttempts.slice(0, 6).map(attempt => <div key={attempt.id} className="px-2.5 py-2">
                <div className="flex items-center justify-between gap-2"><div className="text-[13px] font-bold leading-5 text-slate-800">{attempt.paper === "paper1" ? "Paper 1 · General Knowledge" : "Paper 2 · Languages & Computer"}</div><div className="shrink-0 text-right"><div className="text-xs font-extrabold text-[#2856A5]">{percentageForAttempt(attempt).toFixed(1)}%</div><div className="text-[9px] font-semibold text-slate-500">{Number(attempt.score).toFixed(2)} / {attempt.total_questions}</div></div></div>
                <div className="mt-0.5 flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[10px] text-slate-600"><span>{fmtDate(attempt.submitted_at)} · {attempt.mode === "exam" ? "Exam mode" : "Practice mode"} · {attempt.status === "timed_out" ? "Timed out" : "Submitted"}</span><span>{attempt.correct_count}C · {attempt.wrong_count}W · {attempt.skipped_count}S</span></div>
              </div>)}
            </div>}
          </Panel>
        </div>
      </>}
    </div>;
  };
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
  return <div className={cls("kea-theme-root min-h-screen overflow-x-hidden text-slate-800", darkMode && "kea-theme-dark", running ? "bg-[#F3F5F9]" : "bg-[#F4F7FC]")}><style>{"\n.kea-theme-dark { color-scheme: dark; background:#0B1220 !important; color:#E5E7EB !important; }\n.kea-theme-dark .bg-white { background-color:#111827 !important; }\n.kea-theme-dark [class~=\"bg-white/95\"] { background-color:rgba(17,24,39,.96) !important; }\n.kea-theme-dark .bg-slate-50 { background-color:#172033 !important; }\n.kea-theme-dark .bg-slate-100 { background-color:#1E293B !important; }\n.kea-theme-dark [class~=\"bg-[#F4F7FC]\"], .kea-theme-dark [class~=\"bg-[#F3F5F9]\"] { background-color:#0B1220 !important; }\n.kea-theme-dark [class~=\"bg-[#F3F6FC]\"], .kea-theme-dark [class~=\"bg-[#F8FAFD]\"] { background-color:#172033 !important; }\n.kea-theme-dark [class~=\"bg-[#EEF4FF]\"], .kea-theme-dark [class~=\"bg-[#E2ECFC]\"], .kea-theme-dark [class~=\"bg-blue-50\"] { background-color:#1B3153 !important; }\n.kea-theme-dark [class~=\"bg-[#EDF1F7]\"], .kea-theme-dark [class~=\"bg-[#E8EEF8]\"], .kea-theme-dark [class~=\"bg-[#E3ECFC]\"] { background-color:#243248 !important; }\n.kea-theme-dark [class~=\"bg-[#EAF0FB]\"] { background-color:#1A2B47 !important; }\n.kea-theme-dark .border-slate-100, .kea-theme-dark .border-slate-200,\n.kea-theme-dark [class~=\"border-[#DCE3EE]\"], .kea-theme-dark [class~=\"border-[#D9E1ED]\"],\n.kea-theme-dark [class~=\"border-[#E3E8F0]\"], .kea-theme-dark [class~=\"border-[#E6EAF1]\"],\n.kea-theme-dark [class~=\"border-[#CBD5E1]\"] { border-color:#334155 !important; }\n.kea-theme-dark .divide-slate-100 > :not([hidden]) ~ :not([hidden]) { border-color:#334155 !important; }\n.kea-theme-dark .text-slate-900, .kea-theme-dark .text-slate-800,\n.kea-theme-dark [class~=\"text-[#101B33]\"], .kea-theme-dark [class~=\"text-[#111827]\"],\n.kea-theme-dark [class~=\"text-[#1F2937]\"], .kea-theme-dark [class~=\"text-[#15213A]\"] { color:#F3F4F6 !important; }\n.kea-theme-dark .text-slate-700, .kea-theme-dark .text-slate-600,\n.kea-theme-dark [class~=\"text-[#334155]\"], .kea-theme-dark [class~=\"text-[#53637D]\"],\n.kea-theme-dark [class~=\"text-[#59677F]\"] { color:#CBD5E1 !important; }\n.kea-theme-dark .text-slate-500, .kea-theme-dark .text-slate-400 { color:#94A3B8 !important; }\n.kea-theme-dark .hover\\:bg-slate-50:hover, .kea-theme-dark .hover\\:bg-slate-100:hover { background-color:#243248 !important; }\n.kea-theme-dark .hover\\:border-blue-300:hover, .kea-theme-dark .hover\\:border-blue-400:hover { border-color:#5B8FE3 !important; }\n.kea-theme-dark select, .kea-theme-dark input, .kea-theme-dark textarea { background-color:#111827 !important; color:#F3F4F6 !important; border-color:#475569 !important; }\n.kea-theme-dark option { background:#111827; color:#F3F4F6; }\n.kea-theme-dark .shadow-sm, .kea-theme-dark .shadow-md { box-shadow:0 1px 3px rgba(0,0,0,.28) !important; }\n.kea-theme-dark [class~=\"bg-rose-50\"] { background-color:#3B2028 !important; }\n.kea-theme-dark [class~=\"bg-emerald-50\"] { background-color:#16352D !important; }\n.kea-theme-dark [class~=\"bg-amber-50\"] { background-color:#3A2D16 !important; }\n.kea-theme-dark [class~=\"bg-amber-100\"] { background-color:#4A391B !important; }\n.kea-theme-dark [class~=\"text-rose-700\"] { color:#FDA4AF !important; }\n.kea-theme-dark [class~=\"text-emerald-700\"] { color:#6EE7B7 !important; }\n.kea-theme-dark [class~=\"text-amber-800\"] { color:#FCD34D !important; }\n.kea-theme-dark [class~=\"border-rose-200\"] { border-color:#7F3444 !important; }\n.kea-theme-dark [class~=\"border-emerald-200\"] { border-color:#28624E !important; }\n.kea-theme-dark [class~=\"border-amber-100\"], .kea-theme-dark [class~=\"border-amber-200\"] { border-color:#80612B !important; }\n.kea-theme-dark .bg-gradient-to-r { filter:saturate(.9) brightness(.82); }\n.kea-theme-dark .text-white { color:#FFFFFF !important; }\n"}</style><div className={cls("mx-auto flex min-h-screen w-full max-w-[1920px]", running && "max-w-none")}>
  {!running && <aside className="hidden h-screen w-[224px] shrink-0 flex-col overflow-y-auto border-r border-slate-200 bg-white px-3 py-4 lg:sticky lg:top-0 lg:flex"><div className="flex items-center gap-3 px-2"><div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#2856A5] text-lg font-black text-white">K</div><div><div className="text-sm font-black tracking-tight">KEA ACADEMY</div><div className="text-[10px] font-bold tracking-widest text-slate-400">FDA · SDA PREP</div></div></div><div className="mt-4 px-3 text-[10px] font-black uppercase tracking-widest text-slate-400">Learning menu</div><nav className="mt-1.5 space-y-0">{visibleNav.map(x => <button key={x.id} onClick={() => {
            setPage(x.id);
            setRunning(false);
            setDone(false);
            setNote("");
          }} className={cls("flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[13px] font-extrabold leading-5", page === x.id ? "bg-blue-50 text-[#2856A5]" : "text-slate-600 hover:bg-slate-50")}><span className="w-5 shrink-0 text-center text-[15px] font-bold">{x.icon}</span><span className={cls("whitespace-nowrap", x.id === "admin" && "text-xs")}>{x.label}</span>{x.id === "admin" && <span className="ml-auto shrink-0 text-[8px] font-extrabold tracking-wide text-slate-400">ADMIN</span>}</button>)}</nav><div className="mt-auto rounded-xl border border-[#DCE3EE] bg-[#F3F6FC] p-3"><div className="text-xs font-extrabold">Your target</div><div className="mt-1 text-2xl font-black text-[#2856A5]">180+</div><p className="mt-1 text-[11px] leading-5 text-slate-500">Accuracy first. Revise mistakes and build speed.</p><div className="mt-3 h-1.5 rounded-full bg-slate-200"><div className="h-1.5 w-[12%] rounded-full bg-[#2B59A5]" /></div></div></aside>}
  <main className="min-w-0 flex-1">{!running && <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-slate-200 bg-white/95 px-3 py-2 backdrop-blur md:px-5"><div className="flex min-w-0 items-center gap-2 lg:hidden"><div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#2856A5] font-black text-white">K</div><b className="hidden text-sm min-[360px]:block">KEA ACADEMY</b></div><div className="hidden lg:block"><div className="text-sm font-extrabold">{title}</div><div className="text-[11px] text-slate-400">Personal FDA & SDA preparation workspace</div></div><div className="flex items-center gap-2"><span className="hidden rounded-full bg-emerald-50 px-3 py-1.5 text-[10px] font-bold text-emerald-700 sm:inline-flex">● Supabase connected</span><div className="inline-flex items-center gap-1 rounded-full border border-[#D9E1ED] bg-white p-1">
  {([{ value: "English", label: "EN" }, { value: "ಕನ್ನಡ", label: "ಕನ್ನಡ" }] as const).map(option => <button key={option.value} type="button" onClick={() => setLang(option.value)} className={cls("rounded-full px-3 py-2 text-[11px] font-extrabold transition", lang === option.value ? "bg-[#214FC0] text-white" : "text-slate-500 hover:bg-slate-100")}>{option.label}</button>)}
</div><button type="button" onClick={() => setDarkMode(value => !value)} aria-label={darkMode ? "Switch to light mode" : "Switch to dark mode"} aria-pressed={darkMode} className={cls("inline-flex h-9 items-center gap-1.5 rounded-full border px-2.5 text-[10px] font-extrabold transition sm:px-3 sm:text-[11px]", darkMode ? "border-amber-300 bg-slate-800 text-amber-200" : "border-[#D9E1ED] bg-white text-slate-700 hover:bg-slate-50")}><span aria-hidden="true" className="text-sm">{darkMode ? "☀" : "☾"}</span><span className="hidden sm:inline">{darkMode ? "Light" : "Dark"}</span></button><button type="button" onClick={onSignOut} title="Sign out" aria-label="Sign out" className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-100 text-xs font-black text-[#2856A5]">{displayName.slice(0, 1).toUpperCase()}</button></div></header>}
  {!running && <nav aria-label="Mobile navigation" className="border-b border-slate-200 bg-white px-2 py-1 lg:hidden"><div className="flex gap-1 overflow-x-auto">{visibleNav.map(x => <button key={x.id} onClick={() => {
              setPage(x.id);
              setRunning(false);
              setDone(false);
            }} className={cls("shrink-0 rounded-lg px-2.5 py-1.5 text-[11px] font-bold", page === x.id ? "bg-blue-50 text-[#2856A5]" : "text-slate-500")}>{x.label}</button>)}</div></nav>}
  <div className={cls("mx-auto w-full", running ? "min-h-[calc(100dvh-8px)] max-w-[1700px] px-2 py-1 lg:h-[calc(100dvh-8px)] lg:min-h-0 lg:overflow-hidden" : "max-w-[1500px] px-3 py-3 md:px-5 md:py-4")}>{!running && !done && page === "dashboard" && <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><div><div className="text-[11px] font-bold text-slate-400">YOUR STUDY WORKSPACE</div><h1 className="mt-0.5 text-xl font-black tracking-tight sm:text-2xl">Good afternoon, {displayName}</h1><p className="mt-0.5 text-xs text-slate-500 sm:text-sm">Let’s make today’s study session count.</p></div></div>}{note && <div className="mb-4 flex justify-between gap-3 rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 text-sm text-blue-800"><span>{note}</span><button onClick={() => setNote("")}>×</button></div>}{body()}{!running && <footer className="mt-5 border-t border-slate-200 pt-3 text-center text-[10px] leading-5 text-slate-400">KEA Academy · Published bilingual questions, saved attempts and secure exam review are connected to Supabase.</footer>}</div></main></div></div>;
};