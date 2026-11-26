export type StudyMode =
  | "summary"
  | "quiz"
  | "flashcards"
  | "steps"
  | "plan"
  | "organise"
  | "custom";

export type StudyLanguage = "en" | "ms";

export type QuizFocus = "mixed" | "mcq" | "true_false" | "short_answer";

export interface UploadedAttachment {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  base64Data: string;
  previewUrl?: string;
}

export interface KeyTerm {
  term: string;
  definition: string;
}

export interface SummaryData {
  mode: "summary";
  title: string;
  overview: string;
  keyTakeaways: string[];
  keyTerms: KeyTerm[];
  sourceNote: string;
}

export interface QuizQuestion {
  id: string;
  type: "mcq" | "true_false" | "short_answer";
  question: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
}

export interface QuizData {
  mode: "quiz";
  title: string;
  instructions: string;
  questions: QuizQuestion[];
  sourceNote: string;
}

export interface FlashcardItem {
  id: string;
  front: string;
  back: string;
  hint: string;
}

export interface FlashcardsData {
  mode: "flashcards";
  title: string;
  cards: FlashcardItem[];
  sourceNote: string;
}

export interface StepItem {
  stepNumber: number;
  heading: string;
  explanation: string;
  keyPoint: string;
}

export interface StepsData {
  mode: "steps";
  title: string;
  goal: string;
  steps: StepItem[];
  sourceNote: string;
}

export interface StudyPlanBlock {
  id: string;
  phase: string;
  duration: string;
  focus: string;
  tasks: string[];
}

export interface StudyPlanData {
  mode: "plan";
  title: string;
  overview: string;
  blocks: StudyPlanBlock[];
  sourceNote: string;
}

export interface OrganisedSection {
  heading: string;
  summary: string;
  bullets: string[];
}

export interface OrganisedNotesData {
  mode: "organise";
  title: string;
  sections: OrganisedSection[];
  definitions: KeyTerm[];
  unclearOrMissing: string[];
  sourceNote: string;
}

export interface CustomSection {
  heading: string;
  content: string;
  bullets: string[];
}

export interface CustomData {
  mode: "custom";
  title: string;
  answer: string;
  sections: CustomSection[];
  sourceNote: string;
}

export type StudyResult =
  | SummaryData
  | QuizData
  | FlashcardsData
  | StepsData
  | StudyPlanData
  | OrganisedNotesData
  | CustomData;

export interface SavedSession {
  id: string;
  createdAt: string;
  mode: StudyMode;
  language: StudyLanguage;
  eli15: boolean;
  promptSnippet: string;
  result: StudyResult;
}

export interface RetryStatus {
  attempt: number;
  maxRetries: number;
  secondsLeft: number;
  switchingModel: boolean;
}

