import type { UIStrings } from "../lib/i18n";

interface HeaderProps {
  t: UIStrings;
  savedCount: number;
  onFocusWorkspace: () => void;
  onOpenSaved: () => void;
  onNewSession: () => void;
}

export function Header({
  t,
  savedCount,
  onFocusWorkspace,
  onOpenSaved,
  onNewSession,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-8 px-4 py-3.5 sm:px-6">
        <a
          href="#workspace"
          onClick={(e) => {
            e.preventDefault();
            onFocusWorkspace();
          }}
          className="font-display text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded"
        >
          StudyBuddy
        </a>

        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
        >
          <button
            type="button"
            onClick={onFocusWorkspace}
            className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t.navWorkspace}
          </button>
          <button
            type="button"
            onClick={onOpenSaved}
            className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums"
          >
            {t.navSaved} ({savedCount})
          </button>
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenSaved}
            className="md:hidden px-3 py-2 text-sm font-medium text-slate-700 hover:text-slate-900 whitespace-nowrap shrink-0 cursor-pointer tabular-nums"
          >
            {t.navSaved} ({savedCount})
          </button>
          <button
            type="button"
            onClick={onNewSession}
            className="min-h-[40px] px-4 py-2 text-sm font-medium text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            {t.newSession}
          </button>
        </div>
      </div>
    </header>
  );
}
