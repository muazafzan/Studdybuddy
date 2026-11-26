import "dotenv/config";
import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import mammoth from "mammoth";
import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";
import type { Part } from "@google/genai";
import {
  callGeminiWithRetry,
  extractErrorDetails,
  PRIMARY_GEMINI_MODEL,
} from "./server-retry.ts";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

const ALLOWED_MODES = new Set([
  "summary",
  "quiz",
  "flashcards",
  "steps",
  "plan",
  "organise",
  "custom",
]);

const ALLOWED_LANGUAGES = new Set(["en", "ms"]);
const ALLOWED_QUIZ_FOCUS = new Set(["mixed", "mcq", "true_false", "short_answer"]);

const ALLOWED_INLINE_MIMES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
  "application/pdf",
]);

const ALLOWED_TEXT_MIMES = new Set([
  "text/plain",
  "text/markdown",
  "text/csv",
]);

const DOCX_MIME =
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

const MAX_ATTACHMENTS = 5;
const MAX_FILE_BYTES = 10 * 1024 * 1024;
const MAX_TEXT_CHARS = 60000;

interface IncomingAttachment {
  name: string;
  mimeType: string;
  base64Data: string;
}

function getGenAIClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("MISSING_API_KEY");
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

function getResponseSchema(mode: string) {
  switch (mode) {
    case "summary":
      return {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING, description: "Clear title for the study summary." },
          overview: {
            type: Type.STRING,
            description: "Concise overview strictly grounded in the provided material.",
          },
          keyTakeaways: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: "Main points and takeaways from the material.",
          },
          keyTerms: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                term: { type: Type.STRING },
                definition: { type: Type.STRING },
              },
              required: ["term", "definition"],
            },
            description: "Important terms and definitions present in the material.",
          },
          sourceNote: {
            type: Type.STRING,
            description: "Short note on grounding or any missing details not in the material.",
          },
        },
        required: ["title", "overview", "keyTakeaways", "keyTerms", "sourceNote"],
      };

    case "quiz":
      return {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          instructions: { type: Type.STRING },
          questions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                type: {
                  type: Type.STRING,
                  enum: ["mcq", "true_false", "short_answer"],
                },
                question: { type: Type.STRING },
                options: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description:
                    "For mcq: 4 distinct options. For true_false: exact 2 options ['True', 'False'] (or ['Betul', 'Salah'] in Bahasa Malaysia). For short_answer: empty array [].",
                },
                correctAnswer: {
                  type: Type.STRING,
                  description:
                    "For mcq: must match one string in options verbatim. For true_false: must match one of the two options verbatim. For short_answer: concise accurate answer from the material.",
                },
                explanation: {
                  type: Type.STRING,
                  description: "Why the answer is correct, citing only the provided material.",
                },
              },
              required: ["id", "type", "question", "options", "correctAnswer", "explanation"],
            },
          },
          sourceNote: { type: Type.STRING },
        },
        required: ["title", "instructions", "questions", "sourceNote"],
      };

    case "flashcards":
      return {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          cards: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                front: { type: Type.STRING, description: "Question, term, or prompt." },
                back: { type: Type.STRING, description: "Clear answer from the material." },
                hint: { type: Type.STRING, description: "Short memory hint without giving away the whole answer." },
              },
              required: ["id", "front", "back", "hint"],
            },
          },
          sourceNote: { type: Type.STRING },
        },
        required: ["title", "cards", "sourceNote"],
      };

    case "steps":
      return {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          goal: { type: Type.STRING },
          steps: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                stepNumber: { type: Type.INTEGER },
                heading: { type: Type.STRING },
                explanation: { type: Type.STRING },
                keyPoint: { type: Type.STRING },
              },
              required: ["stepNumber", "heading", "explanation", "keyPoint"],
            },
          },
          sourceNote: { type: Type.STRING },
        },
        required: ["title", "goal", "steps", "sourceNote"],
      };

    case "plan":
      return {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          overview: { type: Type.STRING },
          blocks: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                phase: { type: Type.STRING, description: "e.g. Session 1 or Day 1" },
                duration: { type: Type.STRING, description: "e.g. 25 mins" },
                focus: { type: Type.STRING },
                tasks: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
              },
              required: ["id", "phase", "duration", "focus", "tasks"],
            },
          },
          sourceNote: { type: Type.STRING },
        },
        required: ["title", "overview", "blocks", "sourceNote"],
      };

    case "organise":
      return {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          sections: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                heading: { type: Type.STRING },
                summary: { type: Type.STRING },
                bullets: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
              },
              required: ["heading", "summary", "bullets"],
            },
          },
          definitions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                term: { type: Type.STRING },
                definition: { type: Type.STRING },
              },
              required: ["term", "definition"],
            },
          },
          unclearOrMissing: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: "List any incomplete fragments or unclear abbreviations in the original notes rather than guessing.",
          },
          sourceNote: { type: Type.STRING },
        },
        required: ["title", "sections", "definitions", "unclearOrMissing", "sourceNote"],
      };

    case "custom":
    default:
      return {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          answer: { type: Type.STRING, description: "Direct response to the student's open request." },
          sections: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                heading: { type: Type.STRING },
                content: { type: Type.STRING },
                bullets: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
              },
              required: ["heading", "content", "bullets"],
            },
          },
          sourceNote: { type: Type.STRING },
        },
        required: ["title", "answer", "sections", "sourceNote"],
      };
  }
}

function buildSystemInstruction(
  language: string,
  eli15: boolean,
  hasSourceMaterial: boolean
): string {
  const langLabel = language === "ms" ? "Bahasa Malaysia" : "English";

  const simplicityRule = eli15
    ? "Explain everything in very simple words and short sentences so it is easy to understand."
    : "Use clear, well-structured language suited for students.";

  const groundingRule = hasSourceMaterial
    ? "Use ONLY the provided material. Do NOT invent facts. Note any gaps in sourceNote."
    : "Answer accurately without inventing facts, quotes, or citations. Note in sourceNote that no source notes were attached.";

  return [
    `You are StudyBuddy. Write all fields in ${langLabel}.`,
    simplicityRule,
    groundingRule,
    "Return valid JSON matching the schema.",
  ].join(" ");
}

function buildModePrompt(
  mode: string,
  quizFocus: string,
  language: string,
  customRequest: string
): string {
  const tfValues = language === "ms" ? "['Betul', 'Salah']" : "['True', 'False']";
  let taskPrompt = "";

  switch (mode) {
    case "summary":
      taskPrompt =
        "Summarise the material with an overview, key takeaways, and key terms/definitions.";
      break;
    case "quiz":
      if (quizFocus === "mcq") {
        taskPrompt =
          "Create 6 MCQ questions (4 options each; correctAnswer matches one option verbatim).";
      } else if (quizFocus === "true_false") {
        taskPrompt = `Create 6 true/false questions (options ${tfValues}; correctAnswer matches one verbatim).`;
      } else if (quizFocus === "short_answer") {
        taskPrompt =
          "Create 5 short-answer questions (options: []) with concise model answers.";
      } else {
        taskPrompt = `Create 6 to 8 mixed questions: mcq (4 options), true_false (options ${tfValues}), and short_answer (options: []).`;
      }
      break;
    case "flashcards":
      taskPrompt =
        "Create 6 to 10 flashcards (front prompt, concise back answer, short hint).";
      break;
    case "steps":
      taskPrompt =
        "Explain the material or problem in clear numbered steps with a key takeaway per step.";
      break;
    case "plan":
      taskPrompt =
        "Create a structured study plan with focused blocks, durations, and concrete tasks.";
      break;
    case "organise":
      taskPrompt =
        "Organise these notes into clean sections with short bullets, extracted terms, and any unclear parts in unclearOrMissing.";
      break;
    case "custom":
    default:
      taskPrompt =
        "Answer the request with clear sections and bullet points.";
      break;
  }

  if (customRequest.trim()) {
    taskPrompt += `\nRequest: ${customRequest.trim()}`;
  }

  return taskPrompt;
}

async function startServer() {
  const app = express();

  app.use((_req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    next();
  });

  app.use(express.json({ limit: "25mb" }));

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
  });

  app.post("/api/study", async (req, res) => {
    try {
      const body = req.body ?? {};
      const mode = typeof body.mode === "string" ? body.mode : "summary";
      const language = typeof body.language === "string" ? body.language : "en";
      const eli15 = Boolean(body.eli15);
      const quizFocus =
        typeof body.quizFocus === "string" && ALLOWED_QUIZ_FOCUS.has(body.quizFocus)
          ? body.quizFocus
          : "mixed";
      const notesText = typeof body.notesText === "string" ? body.notesText.slice(0, MAX_TEXT_CHARS) : "";
      const customRequest =
        typeof body.customRequest === "string" ? body.customRequest.slice(0, 4000) : "";
      const attachments: IncomingAttachment[] = Array.isArray(body.attachments)
        ? body.attachments.slice(0, MAX_ATTACHMENTS)
        : [];

      if (!ALLOWED_MODES.has(mode)) {
        res.status(400).json({ error: "Invalid study mode requested." });
        return;
      }
      if (!ALLOWED_LANGUAGES.has(language)) {
        res.status(400).json({ error: "Invalid language requested." });
        return;
      }

      if (!notesText.trim() && attachments.length === 0 && !customRequest.trim()) {
        res.status(400).json({
          error: "Please provide notes, a file or photo, or a topic/request.",
        });
        return;
      }

      const parts: Part[] = [];
      const extractedTextBlocks: string[] = [];

      for (const att of attachments) {
        if (
          !att ||
          typeof att.mimeType !== "string" ||
          typeof att.base64Data !== "string" ||
          typeof att.name !== "string"
        ) {
          res.status(400).json({ error: "Invalid attachment payload." });
          return;
        }

        const safeName = att.name.slice(0, 120);
        const estimatedBytes = Math.ceil((att.base64Data.length * 3) / 4);
        if (estimatedBytes > MAX_FILE_BYTES) {
          res.status(400).json({ error: `File "${safeName}" exceeds the 10 MB size limit.` });
          return;
        }

        if (ALLOWED_INLINE_MIMES.has(att.mimeType)) {
          parts.push({
            inlineData: {
              mimeType: att.mimeType,
              data: att.base64Data,
            },
          });
        } else if (ALLOWED_TEXT_MIMES.has(att.mimeType)) {
          const decoded = Buffer.from(att.base64Data, "base64").toString("utf-8");
          extractedTextBlocks.push(`--- Uploaded Text File (${safeName}) ---\n${decoded.slice(0, 30000)}`);
        } else if (att.mimeType === DOCX_MIME || safeName.toLowerCase().endsWith(".docx")) {
          const buffer = Buffer.from(att.base64Data, "base64");
          const result = await mammoth.extractRawText({ buffer });
          extractedTextBlocks.push(
            `--- Uploaded Word Document (${safeName}) ---\n${result.value.slice(0, 30000)}`
          );
        } else {
          res.status(400).json({ error: `Unsupported file type for "${safeName}".` });
          return;
        }
      }

      const hasSubstantialNotes =
        attachments.length > 0 || notesText.trim().length > 100 || notesText.trim().includes("\n");

      const promptSegments: string[] = [
        buildModePrompt(mode, quizFocus, language, customRequest),
      ];

      if (notesText.trim()) {
        promptSegments.push(`--- STUDENT PROVIDED NOTES / TOPIC ---\n${notesText.trim()}`);
      }
      if (extractedTextBlocks.length > 0) {
        promptSegments.push(extractedTextBlocks.join("\n\n"));
      }

      parts.push({ text: promptSegments.join("\n\n") });

      const ai = getGenAIClient();
      const wantsStream = Boolean(req.headers.accept?.includes("text/event-stream"));
      const abortController = new AbortController();
      res.on("close", () => {
        if (!res.writableEnded) {
          abortController.abort();
        }
      });

      if (wantsStream) {
        res.setHeader("Content-Type", "text/event-stream");
        res.setHeader("Cache-Control", "no-cache, no-transform");
        res.setHeader("Connection", "keep-alive");
        res.flushHeaders();
      }

      const sendEvent = (payload: Record<string, unknown>) => {
        if (wantsStream && !res.writableEnded) {
          res.write(`data: ${JSON.stringify(payload)}\n\n`);
        }
      };

      try {
        const { data: response, model: modelUsed } = await callGeminiWithRetry({
          signal: abortController.signal,
          onRetry: (retryEvent) => {
            sendEvent({ type: "retry", ...retryEvent });
          },
          execute: (model) =>
            ai.models.generateContent({
              model,
              contents: { parts },
              config: {
                systemInstruction: buildSystemInstruction(language, eli15, hasSubstantialNotes),
                responseMimeType: "application/json",
                responseSchema: getResponseSchema(mode),
                ...(model === PRIMARY_GEMINI_MODEL &&
                (mode === "organise" || mode === "summary")
                  ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
                  : {}),
              },
            }),
        });

        const rawText = (response.text ?? "").trim();
        if (!rawText) {
          const msg = "Gemini returned an empty response. Please try again.";
          if (wantsStream) {
            sendEvent({ type: "error", error: msg });
            res.end();
          } else {
            res.status(502).json({ error: msg });
          }
          return;
        }

        const parsed = JSON.parse(rawText);
        if (wantsStream) {
          sendEvent({ type: "result", result: { mode, ...parsed }, model: modelUsed });
          res.end();
        } else {
          res.json({ result: { mode, ...parsed }, model: modelUsed });
        }
      } catch (err: unknown) {
        if (err instanceof DOMException && err.name === "AbortError") {
          if (!res.writableEnded) res.end();
          return;
        }
        const details = extractErrorDetails(err);
        if (wantsStream) {
          sendEvent({ type: "error", error: details.message });
          res.end();
        } else {
          res.status(details.status).json({ error: details.message });
        }
      }
    } catch (err: unknown) {
      const details = extractErrorDetails(err);
      if (!res.headersSent) {
        res.status(details.status).json({ error: details.message });
      } else if (!res.writableEnded) {
        res.write(`data: ${JSON.stringify({ type: "error", error: details.message })}\n\n`);
        res.end();
      }
    }
  });

  app.post("/api/check-answer", async (req, res) => {
    try {
      const body = req.body ?? {};
      const question = typeof body.question === "string" ? body.question.slice(0, 2000) : "";
      const modelAnswer =
        typeof body.modelAnswer === "string" ? body.modelAnswer.slice(0, 2000) : "";
      const userAnswer = typeof body.userAnswer === "string" ? body.userAnswer.slice(0, 2000) : "";
      const language = body.language === "ms" ? "ms" : "en";

      if (!question.trim() || !modelAnswer.trim() || !userAnswer.trim()) {
        res.status(400).json({ error: "Question, model answer, and student answer are required." });
        return;
      }

      const langInstruction =
        language === "ms"
          ? "Write your feedback in clear Bahasa Malaysia."
          : "Write your feedback in clear English.";

      const ai = getGenAIClient();
      const { data: response } = await callGeminiWithRetry({
        execute: (model) =>
          ai.models.generateContent({
            model,
            contents: `Question: ${question}\nReference Answer (from provided material): ${modelAnswer}\nStudent's Answer: ${userAnswer}\n\nEvaluate whether the student's answer captures the core meaning of the reference answer without inventing outside facts.`,
            config: {
              systemInstruction: `Grade strictly against the Reference Answer. ${langInstruction}`,
              responseMimeType: "application/json",
              responseSchema: {
                type: Type.OBJECT,
                properties: {
                  isCorrect: { type: Type.BOOLEAN },
                  feedback: { type: Type.STRING },
                },
                required: ["isCorrect", "feedback"],
              },
              ...(model === PRIMARY_GEMINI_MODEL
                ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
                : {}),
            },
          }),
      });

      const parsed = JSON.parse((response.text ?? "{}").trim());
      res.json({
        isCorrect: Boolean(parsed.isCorrect),
        feedback: typeof parsed.feedback === "string" ? parsed.feedback : "",
      });
    } catch (err: unknown) {
      const details = extractErrorDetails(err);
      res.status(details.status).json({ error: details.message });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get("*", (_req, res) => {
        res.sendFile(path.join(distDir, "index.html"));
      });
    }
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`StudyBuddy server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start StudyBuddy server:", err);
  process.exit(1);
});
