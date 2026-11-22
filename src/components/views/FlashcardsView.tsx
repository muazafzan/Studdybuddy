import { useState } from "react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Grid,
  HelpCircle,
  Layers,
  RotateCw,
  Shuffle,
} from "lucide-react";
import type { UIStrings } from "../../lib/i18n";
import type { FlashcardItem, FlashcardsData } from "../../types/study";

interface FlashcardsViewProps {
  data: FlashcardsData;
  t: UIStrings;
}

export function FlashcardsView({ data, t }: FlashcardsViewProps) {
  const [cards, setCards] = useState<FlashcardItem[]>(data.cards);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [viewMode, setViewMode] = useState<"deck" | "grid">("deck");
  const [gridFlipped, setGridFlipped] = useState<Record<string, boolean>>({});
  const [masteredIds, setMasteredIds] = useState<Record<string, boolean>>({});

  const currentCard = cards[currentIndex] ?? cards[0];
  const masteredCount = Object.values(masteredIds).filter(Boolean).length;

  function goTo(nextIdx: number) {
    setFlipped(false);
    setShowHint(false);
    setCurrentIndex((nextIdx + cards.length) % cards.length);
  }

  function handleShuffle() {
    const copy = [...cards];
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    setCards(copy);
    setCurrentIndex(0);
    setFlipped(false);
    setShowHint(false);
  }

  function toggleMastered(id: string) {
    setMasteredIds((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  if (!currentCard) return null;

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5">
        <div className="flex items-center gap-3 text-xs font-medium text-slate-700 font-mono tabular-nums">
          <span>
            {t.flashcards.cardCounter} {currentIndex + 1} / {cards.length}
          </span>
          <span aria-hidden="true" className="text-slate-300">
            ·
          </span>
          <span>
            {masteredCount} / {cards.length} {t.flashcards.masteredCount}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleShuffle}
            className="min-h-[34px] inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-md cursor-pointer"
          >
            <Shuffle className="h-3.5 w-3.5" />
            <span>{t.flashcards.shuffle}</span>
          </button>

          <div className="inline-flex items-center p-0.5 bg-slate-200/70 rounded-md">
            <button
              type="button"
              onClick={() => setViewMode("deck")}
              className={`min-h-[30px] inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded cursor-pointer ${
                viewMode === "deck"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              <span>{t.flashcards.deckView}</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              className={`min-h-[30px] inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded cursor-pointer ${
                viewMode === "grid"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Grid className="h-3.5 w-3.5" />
              <span>{t.flashcards.gridView}</span>
            </button>
          </div>
        </div>
      </div>

      {viewMode === "deck" ? (
        <div className="space-y-4">
          {/* Interactive 3D Flip Card */}
          <div className="perspective-1000">
            <div
              role="button"
              tabIndex={0}
              aria-pressed={flipped}
              aria-label={`${currentCard.front}. ${t.flashcards.clickToFlip}`}
              onClick={() => setFlipped((f) => !f)}
              onKeyDown={(e) => {
                if (e.key === " " || e.key === "Enter") {
                  e.preventDefault();
                  setFlipped((f) => !f);
                } else if (e.key === "ArrowRight") {
                  e.preventDefault();
                  goTo(currentIndex + 1);
                } else if (e.key === "ArrowLeft") {
                  e.preventDefault();
                  goTo(currentIndex - 1);
                }
              }}
              className={`flashcard-inner relative w-full min-h-[270px] sm:min-h-[300px] cursor-pointer preserve-3d transition-transform duration-300 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded-xl ${
                flipped ? "rotate-y-180" : ""
              }`}
            >
              {/* Front Face */}
              <div className="backface-hidden absolute inset-0 rounded-xl border border-slate-200 bg-white p-6 sm:p-8 flex flex-col justify-between">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span className="font-semibold text-slate-700">
                    {t.flashcards.frontLabel}
                  </span>
                  <span className="inline-flex items-center gap-1 text-slate-400">
                    <RotateCw className="h-3.5 w-3.5" />
                    <span>{t.flashcards.clickToFlip}</span>
                  </span>
                </div>

                <div className="my-auto py-4 text-center">
                  <p className="font-display text-xl sm:text-2xl font-semibold text-slate-900 leading-snug text-balance">
                    {currentCard.front}
                  </p>
                  {showHint && currentCard.hint && (
                    <p className="mt-4 text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2 inline-block">
                      {currentCard.hint}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span className="font-mono tabular-nums">
                    {currentIndex + 1} / {cards.length}
                  </span>
                  {masteredIds[currentCard.id] && (
                    <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                      <Check className="h-3.5 w-3.5" />
                      <span>{t.flashcards.mastered}</span>
                    </span>
                  )}
                </div>
              </div>

              {/* Back Face */}
              <div className="backface-hidden rotate-y-180 absolute inset-0 rounded-xl border border-blue-200 bg-blue-50/40 p-6 sm:p-8 flex flex-col justify-between">
                <div className="flex items-center justify-between text-xs text-blue-800">
                  <span className="font-semibold">{t.flashcards.backLabel}</span>
                  <span className="inline-flex items-center gap-1 text-blue-700/70">
                    <RotateCw className="h-3.5 w-3.5" />
                    <span>{t.flashcards.clickToFlip}</span>
                  </span>
                </div>

                <div className="my-auto py-4 text-center">
                  <p className="text-base sm:text-lg font-medium text-slate-900 leading-relaxed max-w-xl mx-auto">
                    {currentCard.back}
                  </p>
                </div>

                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span className="font-mono tabular-nums">
                    {currentIndex + 1} / {cards.length}
                  </span>
                  {masteredIds[currentCard.id] && (
                    <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                      <Check className="h-3.5 w-3.5" />
                      <span>{t.flashcards.mastered}</span>
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Deck Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => goTo(currentIndex - 1)}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
                <span>{t.flashcards.prev}</span>
              </button>
              <button
                type="button"
                onClick={() => goTo(currentIndex + 1)}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg cursor-pointer"
              >
                <span>{t.flashcards.next}</span>
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            <div className="flex items-center gap-2">
              {currentCard.hint && (
                <button
                  type="button"
                  onClick={() => setShowHint((h) => !h)}
                  className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg cursor-pointer"
                >
                  <HelpCircle className="h-3.5 w-3.5" />
                  <span>
                    {showHint ? t.flashcards.hideHint : t.flashcards.showHint}
                  </span>
                </button>
              )}
              <button
                type="button"
                onClick={() => toggleMastered(currentCard.id)}
                className={`min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                  masteredIds[currentCard.id]
                    ? "border-emerald-600 bg-emerald-600 text-white"
                    : "border-slate-200 bg-white text-slate-800 hover:bg-slate-50"
                }`}
              >
                <Check className="h-3.5 w-3.5" />
                <span>
                  {masteredIds[currentCard.id]
                    ? t.flashcards.mastered
                    : t.flashcards.needsReview}
                </span>
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {cards.map((card, idx) => {
            const isCardFlipped = Boolean(gridFlipped[card.id]);
            return (
              <button
                key={card.id}
                type="button"
                onClick={() =>
                  setGridFlipped((prev) => ({
                    ...prev,
                    [card.id]: !prev[card.id],
                  }))
                }
                aria-pressed={isCardFlipped}
                className={`text-left rounded-xl border p-4 min-h-[160px] flex flex-col justify-between transition-colors cursor-pointer ${
                  isCardFlipped
                    ? "border-blue-300 bg-blue-50/40"
                    : "border-slate-200 bg-white hover:border-slate-300"
                }`}
              >
                <div className="flex items-center justify-between w-full text-xs text-slate-500">
                  <span className="font-mono tabular-nums">#{idx + 1}</span>
                  <span>
                    {isCardFlipped
                      ? t.flashcards.backLabel
                      : t.flashcards.frontLabel}
                  </span>
                </div>
                <p className="my-3 text-sm font-medium text-slate-900 leading-relaxed">
                  {isCardFlipped ? card.back : card.front}
                </p>
                <div className="text-[11px] text-slate-400">
                  {t.flashcards.clickToFlip}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
