import type { StudyResult } from "../types/study";

export function resultToMarkdown(result: StudyResult): string {
  const lines: string[] = [`# ${result.title}`, ""];

  switch (result.mode) {
    case "summary":
      lines.push("## Overview", result.overview, "");
      if (result.keyTakeaways.length > 0) {
        lines.push("## Key Takeaways");
        result.keyTakeaways.forEach((item, idx) => {
          lines.push(`${idx + 1}. ${item}`);
        });
        lines.push("");
      }
      if (result.keyTerms.length > 0) {
        lines.push("## Key Terms");
        result.keyTerms.forEach((kt) => {
          lines.push(`- **${kt.term}**: ${kt.definition}`);
        });
        lines.push("");
      }
      break;

    case "quiz":
      if (result.instructions) {
        lines.push(result.instructions, "");
      }
      result.questions.forEach((q, idx) => {
        lines.push(`### Q${idx + 1}. ${q.question}`);
        if (q.options.length > 0) {
          q.options.forEach((opt) => lines.push(`- ${opt}`));
        }
        lines.push(`**Answer:** ${q.correctAnswer}`);
        if (q.explanation) {
          lines.push(`**Explanation:** ${q.explanation}`);
        }
        lines.push("");
      });
      break;

    case "flashcards":
      result.cards.forEach((c, idx) => {
        lines.push(`### Card ${idx + 1}`);
        lines.push(`**Front:** ${c.front}`);
        lines.push(`**Back:** ${c.back}`);
        if (c.hint) lines.push(`**Hint:** ${c.hint}`);
        lines.push("");
      });
      break;

    case "steps":
      if (result.goal) {
        lines.push(`**Goal:** ${result.goal}`, "");
      }
      result.steps.forEach((s) => {
        lines.push(`## Step ${s.stepNumber}: ${s.heading}`);
        lines.push(s.explanation);
        if (s.keyPoint) lines.push(`> Key takeaway: ${s.keyPoint}`);
        lines.push("");
      });
      break;

    case "plan":
      if (result.overview) lines.push(result.overview, "");
      result.blocks.forEach((b) => {
        lines.push(`## ${b.phase} (${b.duration}) — ${b.focus}`);
        b.tasks.forEach((t) => lines.push(`- [ ] ${t}`));
        lines.push("");
      });
      break;

    case "organise":
      result.sections.forEach((s, idx) => {
        lines.push(`## ${idx + 1}. ${s.heading}`);
        if (s.summary) lines.push(s.summary);
        s.bullets.forEach((b) => lines.push(`- ${b}`));
        lines.push("");
      });
      if (result.definitions.length > 0) {
        lines.push("## Definitions");
        result.definitions.forEach((d) => lines.push(`- **${d.term}**: ${d.definition}`));
        lines.push("");
      }
      if (result.unclearOrMissing.length > 0) {
        lines.push("## Unclear or Missing in Source");
        result.unclearOrMissing.forEach((u) => lines.push(`- ${u}`));
        lines.push("");
      }
      break;

    case "custom":
      if (result.answer) lines.push(result.answer, "");
      result.sections.forEach((s) => {
        lines.push(`## ${s.heading}`);
        if (s.content) lines.push(s.content);
        s.bullets.forEach((b) => lines.push(`- ${b}`));
        lines.push("");
      });
      break;
  }

  if (result.sourceNote) {
    lines.push("---", `*${result.sourceNote}*`);
  }

  return lines.join("\n");
}
