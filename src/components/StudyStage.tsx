import { useState } from "react";
import { AlertCircle, Check, Copy, Download, ShieldCheck } from "lucide-react";
import { resultToMarkdown } from "../lib/exportMarkdown";
import type { UIStrings } from "../lib/i18n";
import type { RetryStatus, StudyLanguage, StudyResult } from "../types/study";
import { FlashcardsView } from "./views/FlashcardsView";
import { QuizView } from "./views/QuizView";
import {
  CustomView,
  OrganiseView,
  PlanView,
  StepsView,
  SummaryView,
} from "./views/TextModesView";

interface StudyStageProps {
  t: UIStrings;
  language: StudyLanguage;
  eli15: boolean;
  isLoading: boolean;
  retryStatus: RetryStatus | null;
  error: string | null;
  result: StudyResult | null;
}

export function StudyStage({
  t,
  language,
  eli15,
  isLoading,
  retryStatus,
  error,
  result,
}: StudyStageProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(resultToMarkdown(result));
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures on restricted environments
    }
  }

  function handleDownload() {
    if (!result) return;
    const md = resultToMarkdown(result);
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const slug = result.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 48);
    a.href = url;
    a.download = `${slug || "studybuddy-notes"}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  if (isLoading) {
    return (
      <section
        aria-live="polite"
        className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 min-h-[420px] flex flex-col justify-center"
      >
        <div className="max-w-md space-y-5">
          <div className="space-y-1.5">
            <h2 className="font-display text-lg font-semibold text-slate-900">
              {t.loadingTitle}
            </h2>
            <p className="text-sm text-slate-600 tabular-nums">
              {retryStatus !== null
                ? (retryStatus.switchingModel
                    ? t.retryingFallbackSubtitle
                    : t.retryingSubtitle
                  )
                    .replace("{attempt}", String(retryStatus.attempt))
                    .replace("{max}", String(retryStatus.maxRetries))
                    .replace("{s}", String(retryStatus.secondsLeft))
                : t.loadingSubtitle}
            </p>
          </div>
          <div className="space-y-3 animate-pulse">
            <div className="h-4 w-3/4 rounded bg-slate-200" />
            <div className="h-4 w-full rounded bg-slate-100" />
            <div className="h-4 w-5/6 rounded bg-slate-100" />
            <div className="h-24 w-full rounded-lg bg-slate-100 mt-4" />
          </div>
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section
        role="alert"
        className="bg-white border border-red-200 rounded-xl p-6 sm:p-8 space-y-3"
      >
        <div className="flex items-start gap-3">
          <AlertCircle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-slate-900">
              {t.errors.generic}
            </h2>
            <p className="text-sm text-red-700 leading-relaxed">{error}</p>
          </div>
        </div>
      </section>
    );
  }

  if (!result) {
    return (
      <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 min-h-[360px] flex flex-col justify-center">
        <div className="space-y-2.5 max-w-lg">
          <h2 className="font-display text-xl font-semibold text-slate-900 text-balance">
            {t.emptyTitle}
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            {t.emptySubtitle}
          </p>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-label={result.title}
      className="bg-white border border-slate-200 rounded-xl p-5 sm:p-7 space-y-6"
    >
      {/* Result Header */}
      <div className="pb-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span className="font-medium text-slate-700">
              {t.modes[result.mode].label}
            </span>
            <span aria-hidden="true">·</span>
            <span>{language === "ms" ? "Bahasa Malaysia" : "English"}</span>
            <span aria-hidden="true">·</span>
            <span>{eli15 ? t.eli15Tag : t.standardTag}</span>
          </div>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 text-balance leading-snug">
            {result.title}
          </h2>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleCopy}
            className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600" />
                <span>{t.copied}</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span>{t.copyMarkdown}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleDownload}
            className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            <span>{t.exportTxt}</span>
          </button>
        </div>
      </div>

      {/* Interactive Mode Content */}
      <div>
        {result.mode === "summary" && <SummaryView data={result} t={t} />}
        {result.mode === "quiz" && (
          <QuizView
            key={result.title + result.questions.length}
            data={result}
            language={language}
            t={t}
          />
        )}
        {result.mode === "flashcards" && (
          <FlashcardsView
            key={result.title + result.cards.length}
            data={result}
            t={t}
          />
        )}
        {result.mode === "steps" && <StepsView data={result} t={t} />}
        {result.mode === "plan" && (
          <PlanView key={result.title} data={result} t={t} />
        )}
        {result.mode === "organise" && <OrganiseView data={result} t={t} />}
        {result.mode === "custom" && <CustomView data={result} />}
      </div>

      {/* Grounding Attribution Footer */}
      <div className="pt-5 border-t border-slate-200 flex items-start gap-2.5 text-xs text-slate-500 leading-relaxed">
        <ShieldCheck className="h-4 w-4 text-slate-500 shrink-0 mt-0.5" />
        <div>
          <span className="font-medium text-slate-700">{t.groundedBadge}. </span>
          {result.sourceNote && <span>{result.sourceNote}</span>}
        </div>
      </div>
    </section>
  );
}
