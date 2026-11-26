import { useRef, useState } from "react";
import {
  BookOpen,
  CalendarDays,
  Camera,
  FileText,
  HelpCircle,
  Layers,
  ListOrdered,
  MessageSquare,
  Paperclip,
  Trash2,
  Upload,
} from "lucide-react";
import type { UIStrings } from "../lib/i18n";
import type {
  QuizFocus,
  RetryStatus,
  StudyLanguage,
  StudyMode,
  UploadedAttachment,
} from "../types/study";

interface InputPanelProps {
  t: UIStrings;
  notesText: string;
  onNotesChange: (value: string) => void;
  attachments: UploadedAttachment[];
  onAddAttachments: (files: FileList | null) => void;
  onRemoveAttachment: (id: string) => void;
  mode: StudyMode;
  onModeChange: (mode: StudyMode) => void;
  quizFocus: QuizFocus;
  onQuizFocusChange: (focus: QuizFocus) => void;
  eli15: boolean;
  onEli15Change: (value: boolean) => void;
  language: StudyLanguage;
  onLanguageChange: (lang: StudyLanguage) => void;
  isLoading: boolean;
  retryStatus: RetryStatus | null;
  validationError: string | null;
  onGenerate: () => void;
  textareaRef: React.RefObject<HTMLTextAreaElement | null>;
}

const MODE_ORDER: StudyMode[] = [
  "summary",
  "quiz",
  "flashcards",
  "steps",
  "plan",
  "organise",
];

function getModeIcon(mode: StudyMode) {
  switch (mode) {
    case "summary":
      return BookOpen;
    case "quiz":
      return HelpCircle;
    case "flashcards":
      return Layers;
    case "steps":
      return ListOrdered;
    case "plan":
      return CalendarDays;
    case "organise":
      return FileText;
    case "custom":
      return MessageSquare;
  }
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function InputPanel({
  t,
  notesText,
  onNotesChange,
  attachments,
  onAddAttachments,
  onRemoveAttachment,
  mode,
  onModeChange,
  quizFocus,
  onQuizFocusChange,
  eli15,
  onEli15Change,
  language,
  onLanguageChange,
  isLoading,
  retryStatus,
  validationError,
  onGenerate,
  textareaRef,
}: InputPanelProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  return (
    <section
      aria-label="Study material input"
      className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-6"
    >
      {/* Language & ELI15 Workspace Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-slate-200">
        <div className="flex items-center gap-3">
          <span className="text-xs font-medium text-slate-500 whitespace-nowrap">
            {t.languageLabel}
          </span>
          <div
            role="group"
            aria-label={t.languageLabel}
            className="inline-flex items-center p-1 bg-slate-100 rounded-lg"
          >
            <button
              type="button"
              onClick={() => onLanguageChange("en")}
              className={`min-h-[32px] px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                language === "en"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => onLanguageChange("ms")}
              className={`min-h-[32px] px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                language === "ms"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Bahasa Malaysia
            </button>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-right hidden sm:block">
            <div className="text-xs font-semibold text-slate-800 whitespace-nowrap">
              {t.eli15Label}
            </div>
          </div>
          <span className="text-xs font-semibold text-slate-800 sm:hidden">
            {t.eli15Label}
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={eli15}
            aria-label={t.eli15Label}
            onClick={() => onEli15Change(!eli15)}
            className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 ${
              eli15 ? "bg-blue-700" : "bg-slate-200"
            }`}
          >
            <span
              className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform duration-150 ${
                eli15 ? "translate-x-5" : "translate-x-0.5"
              }`}
            />
          </button>
        </div>
      </div>

      {eli15 && (
        <p className="text-xs text-blue-800 bg-blue-50 border border-blue-200 rounded-lg px-3.5 py-2.5">
          {t.eli15Hint}
        </p>
      )}

      {/* Notes / Topic / Question */}
      <div className="space-y-2">
        <label
          htmlFor="study-notes-input"
          className="block text-sm font-semibold text-slate-900"
        >
          {t.materialLabel}
        </label>
        <textarea
          ref={textareaRef}
          id="study-notes-input"
          rows={6}
          value={notesText}
          onChange={(e) => onNotesChange(e.target.value)}
          placeholder={t.materialPlaceholder}
          className="w-full rounded-lg border border-slate-200 bg-slate-50/50 px-3.5 py-3 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15 resize-y min-h-[140px]"
        />
      </div>

      {/* File & Photo Upload */}
      <div className="space-y-3">
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            onAddAttachments(e.dataTransfer.files);
          }}
          className={`rounded-lg border border-dashed p-4 transition-colors ${
            isDragging
              ? "border-blue-600 bg-blue-50/60"
              : "border-slate-300 bg-slate-50/60 hover:border-slate-400"
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="text-sm font-medium text-slate-900 flex items-center gap-2">
                <Paperclip className="h-4 w-4 text-slate-500 shrink-0" />
                <span>{t.uploadTitle}</span>
              </div>
              <p className="text-xs text-slate-500">{t.uploadHint}</p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept="image/*,.pdf,.docx,.txt,.md,.csv"
                onChange={(e) => {
                  onAddAttachments(e.target.files);
                  e.target.value = "";
                }}
                className="sr-only"
              />
              <input
                ref={cameraInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={(e) => {
                  onAddAttachments(e.target.files);
                  e.target.value = "";
                }}
                className="sr-only"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>{t.uploadButton}</span>
              </button>
              <button
                type="button"
                onClick={() => cameraInputRef.current?.click()}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer sm:hidden"
              >
                <Camera className="h-3.5 w-3.5" />
                <span>{t.cameraButton}</span>
              </button>
            </div>
          </div>
        </div>

        {attachments.length > 0 && (
          <ul className="space-y-2">
            {attachments.map((file) => (
              <li
                key={file.id}
                className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-3 py-2"
              >
                <div className="flex items-center gap-3 min-w-0">
                  {file.previewUrl ? (
                    <img
                      src={file.previewUrl}
                      alt={file.name}
                      className="h-9 w-9 rounded object-cover border border-slate-200 shrink-0"
                    />
                  ) : (
                    <div className="h-9 w-9 rounded bg-slate-100 flex items-center justify-center shrink-0">
                      <FileText className="h-4 w-4 text-slate-600" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-slate-900 truncate">
                      {file.name}
                    </div>
                    <div className="text-xs text-slate-500 font-mono tabular-nums">
                      {formatBytes(file.size)}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onRemoveAttachment(file.id)}
                  aria-label={`${t.removeFile} ${file.name}`}
                  className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Mode Selection */}
      <div className="space-y-2.5">
        <span className="block text-sm font-semibold text-slate-900">
          {t.modeLabel}
        </span>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3 gap-2">
          {MODE_ORDER.map((m) => {
            const Icon = getModeIcon(m);
            const active = mode === m;
            return (
              <button
                key={m}
                type="button"
                onClick={() => onModeChange(m)}
                aria-pressed={active}
                className={`flex flex-col items-start gap-1 rounded-lg border p-3 text-left transition-colors cursor-pointer min-h-[68px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                  active
                    ? "border-blue-700 bg-blue-50/70 text-blue-950"
                    : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                }`}
              >
                <div className="flex items-center gap-1.5 w-full">
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      active ? "text-blue-700" : "text-slate-500"
                    }`}
                  />
                  <span className="text-xs font-semibold truncate">
                    {t.modes[m].label}
                  </span>
                </div>
                <span className="text-[11px] leading-snug text-slate-500 line-clamp-1">
                  {t.modes[m].shortDesc}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Quiz Type Selector */}
      {mode === "quiz" && (
        <div className="space-y-2">
          <span className="block text-xs font-semibold text-slate-700">
            {t.quizFocusLabel}
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-lg">
            {(["mixed", "mcq", "true_false", "short_answer"] as QuizFocus[]).map(
              (focus) => (
                <button
                  key={focus}
                  type="button"
                  onClick={() => onQuizFocusChange(focus)}
                  className={`min-h-[34px] px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap truncate cursor-pointer ${
                    quizFocus === focus
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {t.quizFocusOptions[focus]}
                </button>
              )
            )}
          </div>
        </div>
      )}

      {validationError && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
        >
          {validationError}
        </div>
      )}

      <button
        type="button"
        disabled={isLoading}
        onClick={onGenerate}
        className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60 disabled:cursor-not-allowed transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
      >
        {isLoading ? (
          <>
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
            <span className="tabular-nums">
              {retryStatus !== null
                ? t.retryingButton
                    .replace("{attempt}", String(retryStatus.attempt))
                    .replace("{max}", String(retryStatus.maxRetries))
                    .replace("{s}", String(retryStatus.secondsLeft))
                : t.generatingButton}
            </span>
          </>
        ) : (
          <span>{t.generateButton}</span>
        )}
      </button>
    </section>
  );
}
