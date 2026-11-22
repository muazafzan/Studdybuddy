import { Trash2, X } from "lucide-react";
import type { UIStrings } from "../lib/i18n";
import type { SavedSession } from "../types/study";

interface SavedDrawerProps {
  open: boolean;
  t: UIStrings;
  sessions: SavedSession[];
  onClose: () => void;
  onSelectSession: (session: SavedSession) => void;
  onDeleteSession: (id: string) => void;
}

export function SavedDrawer({
  open,
  t,
  sessions,
  onClose,
  onSelectSession,
  onDeleteSession,
}: SavedDrawerProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/35 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label={t.savedTitle}
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white h-full border-l border-slate-200 flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
          <h2 className="text-base font-semibold text-slate-900">
            {t.savedTitle}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-3">
          {sessions.length === 0 ? (
            <p className="text-sm text-slate-500 leading-relaxed py-8 text-center">
              {t.savedEmpty}
            </p>
          ) : (
            sessions.map((s) => (
              <div
                key={s.id}
                className="rounded-lg border border-slate-200 p-4 space-y-2.5 hover:border-slate-300 transition-colors"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-slate-900 truncate">
                      {s.result.title}
                    </h3>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                      <span>{t.modes[s.mode].label}</span>
                      <span aria-hidden="true">·</span>
                      <span>{s.language === "ms" ? "Bahasa Malaysia" : "English"}</span>
                      {s.eli15 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{t.eli15Tag}</span>
                        </>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteSession(s.id)}
                    aria-label={`${t.deleteSaved} ${s.result.title}`}
                    className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer shrink-0"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                {s.promptSnippet && (
                  <p className="text-xs text-slate-500 line-clamp-2">
                    {s.promptSnippet}
                  </p>
                )}

                <div className="flex items-center justify-between pt-1">
                  <span className="text-[11px] font-mono tabular-nums text-slate-400">
                    {new Date(s.createdAt).toLocaleDateString()}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectSession(s);
                      onClose();
                    }}
                    className="min-h-[34px] px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-50 rounded-md cursor-pointer"
                  >
                    {t.openSaved}
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
