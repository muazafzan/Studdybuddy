import { useState } from "react";
import { CheckSquare, Square } from "lucide-react";
import type { UIStrings } from "../../lib/i18n";
import type {
  CustomData,
  OrganisedNotesData,
  StepsData,
  StudyPlanData,
  SummaryData,
} from "../../types/study";

export function SummaryView({
  data,
  t,
}: {
  data: SummaryData;
  t: UIStrings;
}) {
  return (
    <div className="space-y-7">
      <div className="space-y-2">
        <h3 className="text-sm font-semibold text-slate-900">
          {t.summary.overview}
        </h3>
        <p className="text-sm sm:text-[15px] text-slate-700 leading-relaxed">
          {data.overview}
        </p>
      </div>

      {data.keyTakeaways.length > 0 && (
        <div className="pt-6 border-t border-slate-200 space-y-3">
          <h3 className="text-sm font-semibold text-slate-900">
            {t.summary.keyTakeaways}
          </h3>
          <ul className="space-y-2.5">
            {data.keyTakeaways.map((point, idx) => (
              <li
                key={idx}
                className="flex items-start gap-3 text-sm text-slate-700 leading-relaxed"
              >
                <span className="font-mono text-xs text-slate-400 tabular-nums pt-0.5 shrink-0">
                  {String(idx + 1).padStart(2, "0")}.
                </span>
                <span>{point}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {data.keyTerms.length > 0 && (
        <div className="pt-6 border-t border-slate-200 space-y-3">
          <h3 className="text-sm font-semibold text-slate-900">
            {t.summary.keyTerms}
          </h3>
          <dl className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
            {data.keyTerms.map((item, idx) => (
              <div
                key={idx}
                className="p-4 sm:grid sm:grid-cols-3 sm:gap-4 space-y-1 sm:space-y-0"
              >
                <dt className="text-sm font-semibold text-slate-900">
                  {item.term}
                </dt>
                <dd className="text-sm text-slate-600 leading-relaxed sm:col-span-2">
                  {item.definition}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      )}
    </div>
  );
}

export function StepsView({ data, t }: { data: StepsData; t: UIStrings }) {
  return (
    <div className="space-y-6">
      {data.goal && (
        <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
          <div className="text-xs font-semibold text-slate-600">
            {t.steps.goal}
          </div>
          <p className="mt-1 text-sm text-slate-900 leading-relaxed">
            {data.goal}
          </p>
        </div>
      )}

      <ol className="space-y-4">
        {data.steps.map((step, idx) => (
          <li
            key={idx}
            className="rounded-xl border border-slate-200 bg-white p-5 space-y-2.5"
          >
            <div className="flex items-baseline gap-2.5">
              <span className="font-mono text-xs font-semibold text-blue-700 tabular-nums shrink-0">
                {String(step.stepNumber || idx + 1).padStart(2, "0")}.
              </span>
              <h3 className="text-base font-semibold text-slate-900">
                {step.heading}
              </h3>
            </div>
            <p className="text-sm text-slate-700 leading-relaxed">
              {step.explanation}
            </p>
            {step.keyPoint && (
              <div className="pt-2 border-t border-slate-100 text-xs text-slate-600">
                <span className="font-semibold text-slate-800">
                  {t.steps.keyPoint}:{" "}
                </span>
                {step.keyPoint}
              </div>
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}

export function PlanView({
  data,
  t,
}: {
  data: StudyPlanData;
  t: UIStrings;
}) {
  const [completedBlocks, setCompletedBlocks] = useState<Record<string, boolean>>({});
  const completedCount = Object.values(completedBlocks).filter(Boolean).length;

  function toggleBlock(id: string) {
    setCompletedBlocks((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {data.overview && (
          <p className="text-sm text-slate-700 leading-relaxed max-w-2xl">
            {data.overview}
          </p>
        )}
        <div className="text-xs font-mono tabular-nums text-slate-600 bg-slate-100 px-3 py-1.5 rounded-md shrink-0">
          {completedCount} / {data.blocks.length} {t.plan.completedCount}
        </div>
      </div>

      <div className="space-y-3.5">
        {data.blocks.map((block) => {
          const done = Boolean(completedBlocks[block.id]);
          return (
            <div
              key={block.id}
              className={`rounded-xl border p-5 transition-colors ${
                done
                  ? "border-emerald-200 bg-emerald-50/40"
                  : "border-slate-200 bg-white"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <button
                  type="button"
                  onClick={() => toggleBlock(block.id)}
                  className="flex items-start gap-3 text-left cursor-pointer group"
                >
                  {done ? (
                    <CheckSquare className="h-5 w-5 text-emerald-700 shrink-0 mt-0.5" />
                  ) : (
                    <Square className="h-5 w-5 text-slate-400 group-hover:text-slate-600 shrink-0 mt-0.5" />
                  )}
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="font-semibold text-slate-800">
                        {block.phase}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {block.duration}
                      </span>
                    </div>
                    <h3
                      className={`mt-1 text-base font-semibold ${
                        done ? "line-through text-slate-500" : "text-slate-900"
                      }`}
                    >
                      {block.focus}
                    </h3>
                  </div>
                </button>
              </div>

              {block.tasks.length > 0 && (
                <ul className="mt-3 pl-8 space-y-1.5 list-disc text-sm text-slate-700">
                  {block.tasks.map((task, idx) => (
                    <li key={idx} className="leading-relaxed">
                      {task}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function OrganiseView({
  data,
  t,
}: {
  data: OrganisedNotesData;
  t: UIStrings;
}) {
  return (
    <div className="space-y-7">
      <div className="space-y-6">
        {data.sections.map((section, idx) => (
          <div
            key={idx}
            className={idx > 0 ? "pt-6 border-t border-slate-200 space-y-2.5" : "space-y-2.5"}
          >
            <h3 className="text-base font-semibold text-slate-900">
              {String(idx + 1).padStart(2, "0")}. {section.heading}
            </h3>
            {section.summary && (
              <p className="text-sm text-slate-600 leading-relaxed">
                {section.summary}
              </p>
            )}
            {section.bullets.length > 0 && (
              <ul className="space-y-1.5 pl-5 list-disc text-sm text-slate-800">
                {section.bullets.map((b, bIdx) => (
                  <li key={bIdx} className="leading-relaxed">
                    {b}
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </div>

      {data.definitions.length > 0 && (
        <div className="pt-6 border-t border-slate-200 space-y-3">
          <h3 className="text-sm font-semibold text-slate-900">
            {t.organise.definitions}
          </h3>
          <dl className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
            {data.definitions.map((item, idx) => (
              <div
                key={idx}
                className="p-4 sm:grid sm:grid-cols-3 sm:gap-4 space-y-1 sm:space-y-0"
              >
                <dt className="text-sm font-semibold text-slate-900">
                  {item.term}
                </dt>
                <dd className="text-sm text-slate-600 leading-relaxed sm:col-span-2">
                  {item.definition}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      )}

      {data.unclearOrMissing.length > 0 && (
        <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-4 space-y-2">
          <h3 className="text-xs font-semibold text-amber-900">
            {t.organise.gaps}
          </h3>
          <ul className="space-y-1 pl-4 list-disc text-xs text-amber-900">
            {data.unclearOrMissing.map((item, idx) => (
              <li key={idx} className="leading-relaxed">
                {item}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export function CustomView({ data }: { data: CustomData }) {
  return (
    <div className="space-y-6">
      {data.answer && (
        <p className="text-sm sm:text-[15px] text-slate-800 leading-relaxed">
          {data.answer}
        </p>
      )}

      {data.sections.length > 0 && (
        <div className="space-y-6 pt-2">
          {data.sections.map((section, idx) => (
            <div
              key={idx}
              className="pt-5 border-t border-slate-200 space-y-2.5"
            >
              <h3 className="text-base font-semibold text-slate-900">
                {section.heading}
              </h3>
              {section.content && (
                <p className="text-sm text-slate-700 leading-relaxed">
                  {section.content}
                </p>
              )}
              {section.bullets.length > 0 && (
                <ul className="space-y-1.5 pl-5 list-disc text-sm text-slate-800">
                  {section.bullets.map((b, bIdx) => (
                    <li key={bIdx} className="leading-relaxed">
                      {b}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
