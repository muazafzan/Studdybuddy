import { useEffect, useRef, useState } from "react";
import { Header } from "./components/Header";
import { InputPanel } from "./components/InputPanel";
import { SavedDrawer } from "./components/SavedDrawer";
import { StudyStage } from "./components/StudyStage";
import { UI_COPY } from "./lib/i18n";
import type {
  QuizFocus,
  RetryStatus,
  SavedSession,
  StudyLanguage,
  StudyMode,
  StudyResult,
  UploadedAttachment,
} from "./types/study";

const STORAGE_KEY = "studybuddy_saved_sessions_v1";
const MAX_FILE_BYTES = 10 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
  "application/pdf",
  "text/plain",
  "text/markdown",
  "text/csv",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]);

function inferMimeType(file: File): string {
  if (file.type) return file.type;
  const lower = file.name.toLowerCase();
  if (lower.endsWith(".md")) return "text/markdown";
  if (lower.endsWith(".csv")) return "text/csv";
  if (lower.endsWith(".txt")) return "text/plain";
  if (lower.endsWith(".pdf")) return "application/pdf";
  if (lower.endsWith(".docx"))
    return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
  if (lower.endsWith(".webp")) return "image/webp";
  return "";
}

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      const commaIdx = result.indexOf(",");
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error("Failed to read file."));
    reader.readAsDataURL(file);
  });
}

export default function App() {
  const [language, setLanguage] = useState<StudyLanguage>("en");
  const [eli15, setEli15] = useState(false);
  const [mode, setMode] = useState<StudyMode>("summary");
  const [quizFocus, setQuizFocus] = useState<QuizFocus>("mixed");
  const [notesText, setNotesText] = useState("");
  const [attachments, setAttachments] = useState<UploadedAttachment[]>([]);

  const [isLoading, setIsLoading] = useState(false);
  const [retryStatus, setRetryStatus] = useState<RetryStatus | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);
  const [result, setResult] = useState<StudyResult | null>(null);
  const [resultMeta, setResultMeta] = useState<{
    language: StudyLanguage;
    eli15: boolean;
  }>({ language: "en", eli15: false });

  const [savedSessions, setSavedSessions] = useState<SavedSession[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? (JSON.parse(raw) as SavedSession[]) : [];
    } catch {
      return [];
    }
  });
  const [savedOpen, setSavedOpen] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const inFlightRef = useRef(false);
  const retryIntervalRef = useRef<number | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const t = UI_COPY[language];

  function clearCountdown() {
    if (retryIntervalRef.current !== null) {
      window.clearInterval(retryIntervalRef.current);
      retryIntervalRef.current = null;
    }
    setRetryStatus(null);
  }

  useEffect(() => {
    return () => {
      clearCountdown();
      abortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(savedSessions.slice(0, 20)));
    } catch {
      // Ignore storage quota issues
    }
  }, [savedSessions]);

  async function handleAddAttachments(files: FileList | null) {
    if (!files || files.length === 0) return;
    setValidationError(null);

    const next: UploadedAttachment[] = [];
    for (const file of Array.from(files).slice(0, 5 - attachments.length)) {
      if (file.size > MAX_FILE_BYTES) {
        setValidationError(t.errors.fileTooLarge);
        continue;
      }
      const mimeType = inferMimeType(file);
      if (!ALLOWED_MIME_TYPES.has(mimeType)) {
        setValidationError(t.errors.unsupportedFile);
        continue;
      }
      try {
        const base64Data = await readFileAsBase64(file);
        const previewUrl = mimeType.startsWith("image/")
          ? URL.createObjectURL(file)
          : undefined;
        next.push({
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          name: file.name,
          mimeType,
          size: file.size,
          base64Data,
          previewUrl,
        });
      } catch {
        setValidationError(t.errors.generic);
      }
    }

    if (next.length > 0) {
      setAttachments((prev) => [...prev, ...next].slice(0, 5));
    }
  }

  function handleRemoveAttachment(id: string) {
    setAttachments((prev) => {
      const target = prev.find((f) => f.id === id);
      if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((f) => f.id !== id);
    });
  }

  function handleNewSession() {
    clearCountdown();
    abortRef.current?.abort();
    inFlightRef.current = false;
    setIsLoading(false);
    attachments.forEach((att) => {
      if (att.previewUrl) URL.revokeObjectURL(att.previewUrl);
    });
    setNotesText("");
    setAttachments([]);
    setResult(null);
    setApiError(null);
    setValidationError(null);
    textareaRef.current?.focus();
  }

  function startRetryCountdown(event: {
    attempt: number;
    maxRetries: number;
    waitSeconds: number;
    model: string;
  }) {
    clearCountdown();
    setRetryStatus({
      attempt: event.attempt,
      maxRetries: event.maxRetries,
      secondsLeft: event.waitSeconds,
      switchingModel: event.model !== "gemini-4-hydrogen",
    });
    retryIntervalRef.current = window.setInterval(() => {
      setRetryStatus((prev) =>
        prev
          ? {
              ...prev,
              secondsLeft: prev.secondsLeft > 1 ? prev.secondsLeft - 1 : 0,
            }
          : null
      );
    }, 1000);
  }

  function applyStudyResult(generated: StudyResult) {
    clearCountdown();
    setResult(generated);
    setResultMeta({ language, eli15 });

    const session: SavedSession = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      createdAt: new Date().toISOString(),
      mode,
      language,
      eli15,
      promptSnippet:
        notesText.trim().slice(0, 140) ||
        attachments.map((a) => a.name).join(", "),
      result: generated,
    };
    setSavedSessions((prev) => [session, ...prev].slice(0, 20));
  }

  async function handleGenerate() {
    if (inFlightRef.current) return;

    setValidationError(null);
    setApiError(null);
    clearCountdown();

    const hasMaterial = notesText.trim().length > 0 || attachments.length > 0;

    if (!hasMaterial) {
      setValidationError(t.errors.missingInput);
      return;
    }

    inFlightRef.current = true;
    setIsLoading(true);
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await fetch("/api/study", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "text/event-stream",
        },
        signal: controller.signal,
        body: JSON.stringify({
          mode,
          quizFocus,
          language,
          eli15,
          notesText,
          attachments: attachments.map((a) => ({
            name: a.name,
            mimeType: a.mimeType,
            base64Data: a.base64Data,
          })),
        }),
      });

      const contentType = res.headers.get("content-type") ?? "";
      if (contentType.includes("text/event-stream") && res.body) {
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        let receivedTerminalEvent = false;

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });

          let boundary = buffer.indexOf("\n\n");
          while (boundary !== -1) {
            const rawChunk = buffer.slice(0, boundary);
            buffer = buffer.slice(boundary + 2);
            boundary = buffer.indexOf("\n\n");

            const dataLine = rawChunk
              .split("\n")
              .find((line) => line.startsWith("data: "));
            if (!dataLine) continue;

            const event = JSON.parse(dataLine.slice(6)) as {
              type: string;
              attempt?: number;
              maxRetries?: number;
              waitSeconds?: number;
              model?: string;
              result?: StudyResult;
              error?: string;
            };

            if (event.type === "retry") {
              startRetryCountdown({
                attempt: event.attempt ?? 1,
                maxRetries: event.maxRetries ?? 3,
                waitSeconds: event.waitSeconds ?? 5,
                model: event.model ?? "gemini-4-hydrogen",
              });
            } else if (event.type === "result" && event.result) {
              receivedTerminalEvent = true;
              applyStudyResult(event.result);
            } else if (event.type === "error") {
              receivedTerminalEvent = true;
              clearCountdown();
              setApiError(event.error || t.errors.generic);
            }
          }
        }

        if (!receivedTerminalEvent) {
          clearCountdown();
          setApiError(t.errors.generic);
        }
        return;
      }

      const json = await res.json();
      if (!res.ok || !json.result) {
        setApiError(json.error || t.errors.generic);
        return;
      }
      applyStudyResult(json.result as StudyResult);
    } catch (err: unknown) {
      if (err instanceof DOMException && err.name === "AbortError") {
        return;
      }
      clearCountdown();
      setApiError(t.errors.generic);
    } finally {
      clearCountdown();
      inFlightRef.current = false;
      setIsLoading(false);
    }
  }

  function handleOpenSavedSession(session: SavedSession) {
    setResult(session.result);
    setResultMeta({ language: session.language, eli15: session.eli15 });
    setApiError(null);
  }

  function handleDeleteSavedSession(id: string) {
    setSavedSessions((prev) => prev.filter((s) => s.id !== id));
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F8FA] text-slate-900">
      <Header
        t={t}
        savedCount={savedSessions.length}
        onFocusWorkspace={() => {
          document.getElementById("workspace")?.scrollIntoView({ behavior: "smooth" });
          textareaRef.current?.focus();
        }}
        onOpenSaved={() => setSavedOpen(true)}
        onNewSession={handleNewSession}
      />

      <main id="workspace" className="flex-1 mx-auto w-full max-w-[1280px] px-4 py-7 sm:px-6 sm:py-9">
        <div className="mb-7 max-w-2xl space-y-2">
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 text-balance">
            {t.heroTitle}
          </h1>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            {t.heroSubtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5">
            <InputPanel
              t={t}
              notesText={notesText}
              onNotesChange={setNotesText}
              attachments={attachments}
              onAddAttachments={handleAddAttachments}
              onRemoveAttachment={handleRemoveAttachment}
              mode={mode}
              onModeChange={setMode}
              quizFocus={quizFocus}
              onQuizFocusChange={setQuizFocus}
              eli15={eli15}
              onEli15Change={setEli15}
              language={language}
              onLanguageChange={setLanguage}
              isLoading={isLoading}
              retryStatus={retryStatus}
              validationError={validationError}
              onGenerate={handleGenerate}
              textareaRef={textareaRef}
            />
          </div>

          <div className="lg:col-span-7">
            <StudyStage
              t={t}
              language={result ? resultMeta.language : language}
              eli15={result ? resultMeta.eli15 : eli15}
              isLoading={isLoading}
              retryStatus={retryStatus}
              error={apiError}
              result={result}
            />
          </div>
        </div>
      </main>

      <SavedDrawer
        open={savedOpen}
        t={t}
        sessions={savedSessions}
        onClose={() => setSavedOpen(false)}
        onSelectSession={handleOpenSavedSession}
        onDeleteSession={handleDeleteSavedSession}
      />
    </div>
  );
}
