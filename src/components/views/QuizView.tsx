import { useMemo, useState } from "react";
import { Check, Eye, EyeOff, RotateCcw, X } from "lucide-react";
import type { UIStrings } from "../../lib/i18n";
import type { QuizData, QuizQuestion, StudyLanguage } from "../../types/study";

interface QuizViewProps {
  data: QuizData;
  language: StudyLanguage;
  t: UIStrings;
}

type QuestionFilter = "all" | "mcq" | "true_false" | "short_answer";

interface ShortAnswerState {
  draft: string;
  revealed: boolean;
  aiChecking: boolean;
  aiFeedback?: string;
  selfResult?: "correct" | "incorrect";
}

function normalizeAnswer(val: string): string {
  return val.trim().toLowerCase();
}

export function QuizView({ data, language, t }: QuizViewProps) {
  const [filter, setFilter] = useState<QuestionFilter>("all");
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, string>>({});
  const [shortState, setShortState] = useState<Record<string, ShortAnswerState>>({});

  const availableTypes = useMemo(() => {
    const set = new Set(data.questions.map((q) => q.type));
    return set;
  }, [data.questions]);

  const visibleQuestions = useMemo(() => {
    if (filter === "all") return data.questions;
    return data.questions.filter((q) => q.type === filter);
  }, [data.questions, filter]);

  const stats = useMemo(() => {
    let answered = 0;
    let correct = 0;
    for (const q of data.questions) {
      if (q.type === "short_answer") {
        const st = shortState[q.id];
        if (st?.selfResult) {
          answered += 1;
          if (st.selfResult === "correct") correct += 1;
        }
      } else {
        const picked = selectedAnswers[q.id];
        if (picked !== undefined) {
          answered += 1;
          if (normalizeAnswer(picked) === normalizeAnswer(q.correctAnswer)) {
            correct += 1;
          }
        }
      }
    }
    return { answered, correct, total: data.questions.length };
  }, [data.questions, selectedAnswers, shortState]);

  function handleReset() {
    setSelectedAnswers({});
    setShortState({});
  }

  function handleSelectOption(q: QuizQuestion, option: string) {
    setSelectedAnswers((prev) => ({ ...prev, [q.id]: option }));
  }

  function updateShort(qId: string, patch: Partial<ShortAnswerState>) {
    setShortState((prev) => {
      const existing: ShortAnswerState = prev[qId] ?? {
        draft: "",
        revealed: false,
        aiChecking: false,
      };
      return { ...prev, [qId]: { ...existing, ...patch } };
    });
  }

  async function handleAICheckShort(q: QuizQuestion) {
    const st = shortState[q.id];
    if (!st?.draft.trim()) return;

    updateShort(q.id, { aiChecking: true, aiFeedback: undefined });
    try {
      const res = await fetch("/api/check-answer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: q.question,
          modelAnswer: q.correctAnswer,
          userAnswer: st.draft,
          language,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        updateShort(q.id, {
          aiChecking: false,
          revealed: true,
          aiFeedback: json.error || t.errors.generic,
        });
        return;
      }
      updateShort(q.id, {
        aiChecking: false,
        revealed: true,
        aiFeedback: json.feedback,
        selfResult: json.isCorrect ? "correct" : "incorrect",
      });
    } catch {
      updateShort(q.id, {
        aiChecking: false,
        revealed: true,
        aiFeedback: t.errors.generic,
      });
    }
  }

  return (
    <div className="space-y-6">
      {data.instructions && (
        <p className="text-sm text-slate-600 leading-relaxed">{data.instructions}</p>
      )}

      {/* Score & Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
        <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-slate-700 font-mono tabular-nums">
          <span>
            {t.quiz.answered}: {stats.answered} / {stats.total}
          </span>
          <span aria-hidden="true" className="text-slate-300">
            ·
          </span>
          <span>
            {t.quiz.score}: {stats.correct} / {stats.answered || stats.total}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {availableTypes.size > 1 && (
            <div className="inline-flex items-center p-0.5 bg-slate-200/70 rounded-md">
              {(
                [
                  { id: "all", label: t.quiz.filterAll, show: true },
                  { id: "mcq", label: t.quiz.filterMcq, show: availableTypes.has("mcq") },
                  {
                    id: "true_false",
                    label: t.quiz.filterTf,
                    show: availableTypes.has("true_false"),
                  },
                  {
                    id: "short_answer",
                    label: t.quiz.filterShort,
                    show: availableTypes.has("short_answer"),
                  },
                ] as { id: QuestionFilter; label: string; show: boolean }[]
              )
                .filter((item) => item.show)
                .map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setFilter(item.id)}
                    className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                      filter === item.id
                        ? "bg-white text-slate-900 shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
            </div>
          )}

          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:text-slate-900 bg-white border border-slate-200 rounded-md hover:bg-slate-100 transition-colors whitespace-nowrap cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>{t.quiz.reset}</span>
          </button>
        </div>
      </div>

      {/* Questions List */}
      <ol className="space-y-5">
        {visibleQuestions.map((q, idx) => {
          const picked = selectedAnswers[q.id];
          const isAnswered = picked !== undefined;
          const isCorrect =
            isAnswered && normalizeAnswer(picked) === normalizeAnswer(q.correctAnswer);
          const st = shortState[q.id] ?? {
            draft: "",
            revealed: false,
            aiChecking: false,
          };

          const typeLabel =
            q.type === "mcq"
              ? t.quiz.filterMcq
              : q.type === "true_false"
              ? t.quiz.filterTf
              : t.quiz.filterShort;

          return (
            <li
              key={q.id}
              className="rounded-xl border border-slate-200 bg-white p-5 space-y-4"
            >
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <span className="font-mono tabular-nums font-medium text-slate-700">
                    Q{idx + 1}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{typeLabel}</span>
                </div>
                <h3 className="text-base font-semibold text-slate-900 leading-snug">
                  {q.question}
                </h3>
              </div>

              {q.type !== "short_answer" ? (
                <div
                  className={
                    q.type === "true_false"
                      ? "grid grid-cols-2 gap-2.5"
                      : "space-y-2"
                  }
                >
                  {q.options.map((opt) => {
                    const isSelected = picked === opt;
                    const isRightOption =
                      normalizeAnswer(opt) === normalizeAnswer(q.correctAnswer);

                    let optionStyle =
                      "border-slate-200 bg-white text-slate-800 hover:border-slate-300 hover:bg-slate-50";

                    if (isAnswered) {
                      if (isRightOption) {
                        optionStyle =
                          "border-emerald-600 bg-emerald-50 text-emerald-950 font-medium";
                      } else if (isSelected && !isRightOption) {
                        optionStyle =
                          "border-red-500 bg-red-50 text-red-950";
                      } else {
                        optionStyle =
                          "border-slate-200 bg-slate-50/60 text-slate-500";
                      }
                    }

                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => handleSelectOption(q, opt)}
                        className={`w-full min-h-[44px] flex items-center justify-between gap-3 rounded-lg border px-4 py-2.5 text-left text-sm transition-colors cursor-pointer ${optionStyle}`}
                      >
                        <span className="leading-snug">{opt}</span>
                        {isAnswered && isRightOption && (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 shrink-0">
                            <Check className="h-4 w-4" />
                            <span>{t.quiz.correct}</span>
                          </span>
                        )}
                        {isAnswered && isSelected && !isRightOption && (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-700 shrink-0">
                            <X className="h-4 w-4" />
                            <span>{t.quiz.incorrect}</span>
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="space-y-3">
                  <textarea
                    rows={2}
                    value={st.draft}
                    onChange={(e) => updateShort(q.id, { draft: e.target.value })}
                    placeholder={t.quiz.yourAnswerPlaceholder}
                    className="w-full rounded-lg border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
                  />

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={!st.draft.trim() || st.aiChecking}
                      onClick={() => handleAICheckShort(q)}
                      className="min-h-[38px] px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-blue-700 text-white hover:bg-blue-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
                    >
                      {st.aiChecking ? t.quiz.checking : t.quiz.checkWithAI}
                    </button>

                    <button
                      type="button"
                      onClick={() => updateShort(q.id, { revealed: !st.revealed })}
                      className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                    >
                      {st.revealed ? (
                        <>
                          <EyeOff className="h-3.5 w-3.5" />
                          <span>{t.quiz.hideAnswer}</span>
                        </>
                      ) : (
                        <>
                          <Eye className="h-3.5 w-3.5" />
                          <span>{t.quiz.revealAnswer}</span>
                        </>
                      )}
                    </button>
                  </div>

                  {st.aiFeedback && (
                    <div
                      className={`rounded-lg border px-3.5 py-2.5 text-xs leading-relaxed ${
                        st.selfResult === "correct"
                          ? "border-emerald-200 bg-emerald-50 text-emerald-950"
                          : "border-amber-200 bg-amber-50 text-amber-950"
                      }`}
                    >
                      <div className="font-semibold mb-0.5 inline-flex items-center gap-1.5">
                        {st.selfResult === "correct" ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-emerald-700" />
                            <span>{t.quiz.correct}</span>
                          </>
                        ) : (
                          <>
                            <X className="h-3.5 w-3.5 text-amber-700" />
                            <span>{t.quiz.markNeedsReview}</span>
                          </>
                        )}
                      </div>
                      <p>{st.aiFeedback}</p>
                    </div>
                  )}

                  {st.revealed && (
                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 space-y-2.5">
                      <div>
                        <div className="text-xs font-semibold text-slate-700">
                          {t.quiz.modelAnswer}
                        </div>
                        <p className="mt-1 text-sm text-slate-900 leading-relaxed">
                          {q.correctAnswer}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => updateShort(q.id, { selfResult: "correct" })}
                          className={`min-h-[34px] inline-flex items-center gap-1 px-3 py-1 rounded-md text-xs font-medium border cursor-pointer transition-colors ${
                            st.selfResult === "correct"
                              ? "border-emerald-600 bg-emerald-600 text-white"
                              : "border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
                          }`}
                        >
                          <Check className="h-3.5 w-3.5" />
                          <span>{t.quiz.markCorrect}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => updateShort(q.id, { selfResult: "incorrect" })}
                          className={`min-h-[34px] inline-flex items-center gap-1 px-3 py-1 rounded-md text-xs font-medium border cursor-pointer transition-colors ${
                            st.selfResult === "incorrect"
                              ? "border-red-600 bg-red-600 text-white"
                              : "border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
                          }`}
                        >
                          <X className="h-3.5 w-3.5" />
                          <span>{t.quiz.markNeedsReview}</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {((q.type !== "short_answer" && isAnswered) ||
                (q.type === "short_answer" && st.revealed)) &&
                q.explanation && (
                  <div className="pt-3 border-t border-slate-100 text-xs text-slate-600 leading-relaxed">
                    <span className="font-semibold text-slate-800">
                      {t.quiz.explanation}:{" "}
                    </span>
                    {q.explanation}
                    {q.type !== "short_answer" && !isCorrect && (
                      <span className="block mt-1 font-medium text-slate-800">
                        {t.quiz.modelAnswer}: {q.correctAnswer}
                      </span>
                    )}
                  </div>
                )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
