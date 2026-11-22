import "dotenv/config";
import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import mammoth from "mammoth";
import { GoogleGenAI, Type } from "@google/genai";
import type { GenerateContentResponse, Part } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = "gemini-4-hydrogen";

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

async function callGeminiWithRetry(
  fn: () => Promise<GenerateContentResponse>,
  retries = 2
): Promise<GenerateContentResponse> {
  let attempt = 0;
  let lastError: unknown;
  while (attempt <= retries) {
    try {
      return await fn();
    } catch (err: unknown) {
      lastError = err;
      const status =
        typeof err === "object" && err !== null && "status" in err
          ? Number((err as { status?: number }).status)
          : 0;
      const isTransient = status === 429 || status === 503 || status === 500;
      if (!isTransient || attempt === retries) {
        throw err;
      }
      const delayMs = 600 * Math.pow(2, attempt);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
      attempt += 1;
    }
  }
  throw lastError;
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
  const langLabel =
    language === "ms"
      ? "Bahasa Malaysia (clear, natural Malaysian academic/student Malay)"
      : "English";

  const simplicityRule = eli15
    ? "EASIER EXPLANATION MODE IS ON: Explain everything in very simple words and short, clear sentences so it is much easier to understand. Use everyday analogies where helpful and avoid dense jargon—if a technical term is in the material, immediately explain what it means in plain words."
    : "STANDARD LEVEL: Use clear, well-structured academic language suited for a student studying this subject.";

  const groundingRule = hasSourceMaterial
    ? "STRICT SOURCE GROUNDING: You MUST ONLY use facts, concepts, numbers, dates, and definitions present in the student's provided notes, files, or photos. Do NOT invent facts, pull in unverified outside trivia, or fill gaps with guesses. If a detail is missing or illegible in the uploaded material, state that clearly in `sourceNote` (and in `unclearOrMissing` for organised notes) instead of making it up."
    : "TOPIC / QUESTION GROUNDING: The student entered a topic or question without attaching source notes. Give an accurate, foundational explanation strictly adhering to established facts—do NOT invent fake statistics, fabricated quotes, or made-up citations. Note clearly in `sourceNote` that no notes/files were attached.";

  return [
    "You are StudyBuddy, a patient, accurate AI study assistant for students of all levels and subjects.",
    `OUTPUT LANGUAGE: Write ALL fields (titles, headings, questions, options, answers, explanations, hints, tasks, and sourceNote) in ${langLabel}.`,
    simplicityRule,
    groundingRule,
    "Return valid JSON matching the requested schema.",
  ].join("\n\n");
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
        "Create a clear, structured study summary with an overview, key takeaways, and key terms/definitions extracted strictly from the material.";
      break;
    case "quiz":
      if (quizFocus === "mcq") {
        taskPrompt =
          "Create an interactive quiz with 6 multiple-choice (mcq) questions. Each MCQ must have 4 options and `correctAnswer` must match one of the options verbatim.";
      } else if (quizFocus === "true_false") {
        taskPrompt = `Create an interactive quiz with 6 true/false (true_false) questions. Each must have options ${tfValues} and \`correctAnswer\` matching one verbatim.`;
      } else if (quizFocus === "short_answer") {
        taskPrompt =
          "Create an interactive quiz with 5 short-answer (short_answer) questions (with empty options array `[]`) and concise model answers grounded in the material.";
      } else {
        taskPrompt = `Create a balanced interactive quiz of 6 to 8 questions covering all three types: multiple-choice ('mcq' with 4 options), true/false ('true_false' with options ${tfValues}), and short answer ('short_answer' with empty options array []). Ensure every \`correctAnswer\` for mcq and true_false matches one of its \`options\` verbatim.`;
      }
      break;
    case "flashcards":
      taskPrompt =
        "Create 6 to 10 high-yield flashcards. Each card should test one clear concept, term, formula, or cause-effect relationship from the material, with a concise answer and a helpful hint.";
      break;
    case "steps":
      taskPrompt =
        "Break down the provided material or question into a logical, numbered step-by-step explanation so a student can follow each concept or solution stage from start to finish.";
      break;
    case "plan":
      taskPrompt =
        "Build a practical, actionable study plan divided into focused study blocks/sessions covering everything in the provided material, with concrete active-recall tasks and realistic durations.";
      break;
    case "organise":
      taskPrompt =
        "Organise and clean up the messy notes into structured sections with clear headings, concise summaries, clean bullet points, and extracted definitions. Flag any incomplete or ambiguous fragments in `unclearOrMissing` rather than inventing missing content.";
      break;
    case "custom":
    default:
      taskPrompt =
        "Fulfill the student's open request below using clear, well-organised sections and bullet points while strictly respecting the grounding rules.";
      break;
  }

  if (customRequest.trim()) {
    taskPrompt += `\n\nSTUDENT'S SPECIFIC REQUEST / EXTRA INSTRUCTIONS:\n${customRequest.trim()}`;
  }

  return taskPrompt;
}

function mapGeminiError(err: unknown): { status: number; message: string } {
  if (err instanceof Error && err.message === "MISSING_API_KEY") {
    return {
      status: 500,
      message:
        "Gemini API key is not configured yet. Please check Settings > Secrets to set GEMINI_API_KEY.",
    };
  }
  const status =
    typeof err === "object" && err !== null && "status" in err
      ? Number((err as { status?: number }).status)
      : 500;
  const rawMsg =
    err instanceof Error ? err.message : "Unexpected server error while calling Gemini.";

  if (status === 403 || rawMsg.includes("PERMISSION_DENIED") || rawMsg.includes("API_KEY_INVALID")) {
    return {
      status: 403,
      message:
        "The Gemini API key appears invalid or lacks permission. Please verify GEMINI_API_KEY in Settings > Secrets.",
    };
  }
  if (status === 429 || rawMsg.includes("RESOURCE_EXHAUSTED")) {
    return {
      status: 429,
      message: "Rate limit reached. Please wait a few seconds and try again.",
    };
  }
  return {
    status: status >= 400 && status < 600 ? status : 500,
    message: "StudyBuddy couldn't process that request right now. Please try again.",
  };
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
      const response = await callGeminiWithRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: { parts },
          config: {
            systemInstruction: buildSystemInstruction(language, eli15, hasSubstantialNotes),
            responseMimeType: "application/json",
            responseSchema: getResponseSchema(mode),
          },
        })
      );

      const rawText = (response.text ?? "").trim();
      if (!rawText) {
        res.status(502).json({ error: "Gemini returned an empty response. Please try again." });
        return;
      }

      const parsed = JSON.parse(rawText);
      res.json({ result: { mode, ...parsed } });
    } catch (err: unknown) {
      const mapped = mapGeminiError(err);
      res.status(mapped.status).json({ error: mapped.message });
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
      const response = await callGeminiWithRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: `Question: ${question}\nReference Answer (from provided material): ${modelAnswer}\nStudent's Answer: ${userAnswer}\n\nEvaluate whether the student's answer captures the core meaning of the reference answer without inventing outside facts.`,
          config: {
            systemInstruction: `You are grading a student's short-answer quiz response strictly against the provided Reference Answer. Do not introduce facts outside the reference answer. ${langInstruction}`,
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                isCorrect: { type: Type.BOOLEAN },
                feedback: { type: Type.STRING },
              },
              required: ["isCorrect", "feedback"],
            },
          },
        })
      );

      const parsed = JSON.parse((response.text ?? "{}").trim());
      res.json({
        isCorrect: Boolean(parsed.isCorrect),
        feedback: typeof parsed.feedback === "string" ? parsed.feedback : "",
      });
    } catch (err: unknown) {
      const mapped = mapGeminiError(err);
      res.status(mapped.status).json({ error: mapped.message });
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
