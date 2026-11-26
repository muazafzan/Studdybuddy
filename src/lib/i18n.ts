import type { StudyLanguage, StudyMode } from "../types/study";

export interface UIStrings {
  navWorkspace: string;
  navSaved: string;
  navSamples: string;
  newSession: string;
  heroTitle: string;
  heroSubtitle: string;
  materialLabel: string;
  materialPlaceholder: string;
  uploadTitle: string;
  uploadHint: string;
  uploadButton: string;
  cameraButton: string;
  removeFile: string;
  modeLabel: string;
  quizFocusLabel: string;
  quizFocusOptions: {
    mixed: string;
    mcq: string;
    true_false: string;
    short_answer: string;
  };
  customBoxLabel: string;
  customBoxPlaceholder: string;
  eli15Label: string;
  eli15Hint: string;
  languageLabel: string;
  generateButton: string;
  generatingButton: string;
  retryingButton: string;
  emptyTitle: string;
  emptySubtitle: string;
  samplesHeading: string;
  useSample: string;
  loadingTitle: string;
  loadingSubtitle: string;
  retryingSubtitle: string;
  retryingFallbackSubtitle: string;
  copyMarkdown: string;
  copied: string;
  exportTxt: string;
  groundedBadge: string;
  eli15Tag: string;
  standardTag: string;
  savedTitle: string;
  savedEmpty: string;
  openSaved: string;
  deleteSaved: string;
  close: string;
  modes: Record<StudyMode, { label: string; shortDesc: string }>;
  quiz: {
    answered: string;
    score: string;
    reset: string;
    filterAll: string;
    filterMcq: string;
    filterTf: string;
    filterShort: string;
    correct: string;
    incorrect: string;
    trueLabel: string;
    falseLabel: string;
    yourAnswerPlaceholder: string;
    checkWithAI: string;
    checking: string;
    revealAnswer: string;
    hideAnswer: string;
    modelAnswer: string;
    markCorrect: string;
    markNeedsReview: string;
    explanation: string;
  };
  flashcards: {
    cardCounter: string;
    clickToFlip: string;
    frontLabel: string;
    backLabel: string;
    showHint: string;
    hideHint: string;
    prev: string;
    next: string;
    shuffle: string;
    deckView: string;
    gridView: string;
    mastered: string;
    needsReview: string;
    masteredCount: string;
  };
  summary: {
    overview: string;
    keyTakeaways: string;
    keyTerms: string;
  };
  steps: {
    goal: string;
    keyPoint: string;
  };
  plan: {
    completedCount: string;
  };
  organise: {
    definitions: string;
    gaps: string;
  };
  errors: {
    missingInput: string;
    customNeedsText: string;
    fileTooLarge: string;
    unsupportedFile: string;
    generic: string;
  };
}

export const UI_COPY: Record<StudyLanguage, UIStrings> = {
  en: {
    navWorkspace: "Workspace",
    navSaved: "Saved",
    navSamples: "Examples",
    newSession: "New Session",
    heroTitle: "Turn your notes into active study material",
    heroSubtitle:
      "Paste notes, upload a document or photo, or enter a topic. Everything stays grounded in the material you provide.",
    materialLabel: "Notes, topic, or question",
    materialPlaceholder:
      "Paste lecture notes, textbook excerpts, messy bullet points, or type a topic or question...",
    uploadTitle: "Upload file or photo of notes",
    uploadHint: "Images (JPG, PNG, WEBP), PDF, Word (.docx), or text files up to 10 MB",
    uploadButton: "Choose File",
    cameraButton: "Take Photo",
    removeFile: "Remove",
    modeLabel: "What would you like to create?",
    quizFocusLabel: "Question types",
    quizFocusOptions: {
      mixed: "Mixed (All 3)",
      mcq: "MCQ Only",
      true_false: "True / False",
      short_answer: "Short Answer",
    },
    customBoxLabel: "Additional instructions or other request",
    customBoxPlaceholder:
      "Optional — add any extra instructions or request (e.g. 'Focus on dates', 'Make 8 tricky questions', 'Turn into a comparison table')...",
    eli15Label: "Easier explaination",
    eli15Hint: "Very simple words and short sentences so it is easier to understand",
    languageLabel: "Language",
    generateButton: "Generate Study Aid",
    generatingButton: "Generating...",
    retryingButton: "Retrying ({attempt}/{max}) in {s}s...",
    emptyTitle: "Ready when your notes are",
    emptySubtitle:
      "Add your notes, upload a photo or file, or type a topic on the left, then pick a study format to begin.",
    samplesHeading: "Or try a sample subject",
    useSample: "Load sample",
    loadingTitle: "Preparing your study material",
    loadingSubtitle: "Reading strictly from what you provided...",
    retryingSubtitle: "Retrying ({attempt}/{max})... API is busy, trying again in {s}s.",
    retryingFallbackSubtitle:
      "Retrying ({attempt}/{max})... Switching to Gemini Flash Lite in {s}s.",
    copyMarkdown: "Copy Text",
    copied: "Copied",
    exportTxt: "Download .md",
    groundedBadge: "Grounded strictly in provided material",
    eli15Tag: "Easier explaination",
    standardTag: "Standard Level",
    savedTitle: "Saved Study Sessions",
    savedEmpty: "No saved study sessions yet. Generated materials are saved here automatically.",
    openSaved: "Open",
    deleteSaved: "Delete",
    close: "Close",
    modes: {
      summary: { label: "Summary", shortDesc: "Key takeaways & terms" },
      quiz: { label: "Quiz", shortDesc: "MCQ, True/False & Short" },
      flashcards: { label: "Flashcards", shortDesc: "Click-to-flip deck" },
      steps: { label: "Step-by-Step", shortDesc: "Clear guided breakdown" },
      plan: { label: "Study Plan", shortDesc: "Structured revision blocks" },
      organise: { label: "Organise Notes", shortDesc: "Tidy messy drafts" },
      custom: { label: "Open Request", shortDesc: "Ask anything else" },
    },
    quiz: {
      answered: "Answered",
      score: "Score",
      reset: "Reset Quiz",
      filterAll: "All",
      filterMcq: "MCQ",
      filterTf: "True / False",
      filterShort: "Short Answer",
      correct: "Correct",
      incorrect: "Incorrect",
      trueLabel: "True",
      falseLabel: "False",
      yourAnswerPlaceholder: "Type your answer here...",
      checkWithAI: "Check Answer",
      checking: "Checking...",
      revealAnswer: "Show Model Answer",
      hideAnswer: "Hide Model Answer",
      modelAnswer: "Model Answer",
      markCorrect: "Got it right",
      markNeedsReview: "Needs review",
      explanation: "Explanation",
    },
    flashcards: {
      cardCounter: "Card",
      clickToFlip: "Click card or press Space to flip",
      frontLabel: "Prompt",
      backLabel: "Answer",
      showHint: "Show hint",
      hideHint: "Hide hint",
      prev: "Previous",
      next: "Next",
      shuffle: "Shuffle",
      deckView: "Deck",
      gridView: "All Cards",
      mastered: "Mastered",
      needsReview: "Review",
      masteredCount: "mastered",
    },
    summary: {
      overview: "Overview",
      keyTakeaways: "Key Takeaways",
      keyTerms: "Key Terms & Definitions",
    },
    steps: {
      goal: "Learning Goal",
      keyPoint: "Key Takeaway",
    },
    plan: {
      completedCount: "blocks completed",
    },
    organise: {
      definitions: "Extracted Terms & Definitions",
      gaps: "Gaps or Unclear Items in Source",
    },
    errors: {
      missingInput: "Please paste notes, upload a file or photo, or type a topic/request first.",
      customNeedsText: "Please enter what you would like in the request box.",
      fileTooLarge: "File exceeds the 10 MB limit. Please choose a smaller file.",
      unsupportedFile:
        "Unsupported file format. Please upload an image, PDF, Word (.docx), or text file.",
      generic: "Could not generate study material right now. Please try again.",
    },
  },
  ms: {
    navWorkspace: "Ruang Belajar",
    navSaved: "Disimpan",
    navSamples: "Contoh",
    newSession: "Sesi Baharu",
    heroTitle: "Tukar nota anda kepada bahan ulang kaji aktif",
    heroSubtitle:
      "Tampal nota, muat naik fail atau gambar, atau taip topik. Semua jawapan berpandukan bahan yang anda berikan sahaja.",
    materialLabel: "Nota, topik, atau soalan",
    materialPlaceholder:
      "Tampal nota kuliah, petikan buku teks, isi penting tidak tersusun, atau taip topik atau soalan...",
    uploadTitle: "Muat naik fail atau gambar nota",
    uploadHint: "Gambar (JPG, PNG, WEBP), PDF, Word (.docx), atau fail teks sehingga 10 MB",
    uploadButton: "Pilih Fail",
    cameraButton: "Ambil Gambar",
    removeFile: "Buang",
    modeLabel: "Apa yang anda mahu hasilkan?",
    quizFocusLabel: "Jenis soalan",
    quizFocusOptions: {
      mixed: "Campuran (Semua 3)",
      mcq: "Aneka Pilihan (MCQ)",
      true_false: "Betul / Salah",
      short_answer: "Jawapan Pendek",
    },
    customBoxLabel: "Arahan tambahan atau permintaan lain",
    customBoxPlaceholder:
      "Pilihan — tambah arahan atau permintaan lain (cth. 'Fokus pada tarikh penting', 'Buat jadual perbandingan')...",
    eli15Label: "Penerangan lebih mudah",
    eli15Hint: "Perkataan yang sangat mudah dan ayat yang pendek supaya lebih senang difahami",
    languageLabel: "Bahasa",
    generateButton: "Hasilkan Bahan",
    generatingButton: "Sedang menjana...",
    retryingButton: "Cuba semula ({attempt}/{max}) dalam {s}s...",
    emptyTitle: "Sedia untuk membantu ulang kaji anda",
    emptySubtitle:
      "Masukkan nota, muat naik gambar atau fail, atau taip topik di sebelah kiri, kemudian pilih format ulang kaji.",
    samplesHeading: "Atau cuba contoh subjek",
    useSample: "Guna contoh",
    loadingTitle: "Menyediakan bahan ulang kaji anda",
    loadingSubtitle: "Membaca bahan yang anda berikan sahaja...",
    retryingSubtitle:
      "Cuba semula ({attempt}/{max})... API sibuk, cuba lagi dalam {s}s.",
    retryingFallbackSubtitle:
      "Cuba semula ({attempt}/{max})... Menukar ke Gemini Flash Lite dalam {s}s.",
    copyMarkdown: "Salin Teks",
    copied: "Disalin",
    exportTxt: "Muat turun .md",
    groundedBadge: "Berpandukan bahan yang diberikan sahaja",
    eli15Tag: "Penerangan Lebih Mudah",
    standardTag: "Tahap Standard",
    savedTitle: "Sesi Ulang Kaji Disimpan",
    savedEmpty: "Belum ada sesi disimpan. Bahan yang dijana akan disimpan di sini secara automatik.",
    openSaved: "Buka",
    deleteSaved: "Padam",
    close: "Tutup",
    modes: {
      summary: { label: "Ringkasan", shortDesc: "Isi penting & istilah" },
      quiz: { label: "Kuiz", shortDesc: "MCQ, Betul/Salah & Pendek" },
      flashcards: { label: "Kad Imbas", shortDesc: "Klik untuk pusing kad" },
      steps: { label: "Langkah demi Langkah", shortDesc: "Penerangan terperinci" },
      plan: { label: "Pelan Belajar", shortDesc: "Jadual ulang kaji" },
      organise: { label: "Susun Nota", shortDesc: "Kemaskan nota serabut" },
      custom: { label: "Permintaan Bebas", shortDesc: "Tanya apa sahaja" },
    },
    quiz: {
      answered: "Dijawab",
      score: "Markah",
      reset: "Set Semula Kuiz",
      filterAll: "Semua",
      filterMcq: "MCQ",
      filterTf: "Betul / Salah",
      filterShort: "Jawapan Pendek",
      correct: "Betul",
      incorrect: "Salah",
      trueLabel: "Betul",
      falseLabel: "Salah",
      yourAnswerPlaceholder: "Taip jawapan anda di sini...",
      checkWithAI: "Semak Jawapan",
      checking: "Menyemak...",
      revealAnswer: "Tunjuk Jawapan Contoh",
      hideAnswer: "Sembunyi Jawapan",
      modelAnswer: "Jawapan Contoh",
      markCorrect: "Betul",
      markNeedsReview: "Perlu ulang kaji",
      explanation: "Penjelasan",
    },
    flashcards: {
      cardCounter: "Kad",
      clickToFlip: "Klik kad atau tekan Space untuk pusing",
      frontLabel: "Soalan",
      backLabel: "Jawapan",
      showHint: "Tunjuk petunjuk",
      hideHint: "Sembunyi petunjuk",
      prev: "Sebelum",
      next: "Seterusnya",
      shuffle: "Rawak",
      deckView: "Dek",
      gridView: "Semua Kad",
      mastered: "Dikuasai",
      needsReview: "Ulang kaji",
      masteredCount: "dikuasai",
    },
    summary: {
      overview: "Gambaran Keseluruhan",
      keyTakeaways: "Isi Penting Utama",
      keyTerms: "Istilah & Definisi Penting",
    },
    steps: {
      goal: "Objektif Pembelajaran",
      keyPoint: "Intipati Utama",
    },
    plan: {
      completedCount: "blok selesai",
    },
    organise: {
      definitions: "Istilah & Definisi yang Diekstrak",
      gaps: "Maklumat Kurang Jelas dalam Sumber",
    },
    errors: {
      missingInput:
        "Sila tampal nota, muat naik fail atau gambar, atau taip topik/permintaan dahulu.",
      customNeedsText: "Sila tulis apa yang anda mahu dalam kotak permintaan.",
      fileTooLarge: "Fail melebihi had 10 MB. Sila pilih fail yang lebih kecil.",
      unsupportedFile:
        "Format fail tidak disokong. Sila muat naik gambar, PDF, Word (.docx), atau fail teks.",
      generic: "Tidak dapat menjana bahan ulang kaji sekarang. Sila cuba lagi.",
    },
  },
};
