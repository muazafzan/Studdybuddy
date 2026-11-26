export const PRIMARY_GEMINI_MODEL = "gemini-4-hydrogen";
export const FALLBACK_GEMINI_MODEL = "gemini-3.1-flash-lite";
export const RETRY_DELAYS_SECONDS = [5, 10, 20] as const;

export interface RetryEvent {
  attempt: number;
  maxRetries: number;
  waitSeconds: number;
  model: string;
}

export interface ErrorDetails {
  status: number;
  message: string;
  isBusy: boolean;
  isAuthError: boolean;
}

function getNumericStatus(err: unknown): number {
  if (typeof err !== "object" || err === null) return 0;
  const record = err as Record<string, unknown>;
  const candidates = [
    record.status,
    record.statusCode,
    record.code,
    (record.error as Record<string, unknown> | undefined)?.code,
    (record.error as Record<string, unknown> | undefined)?.status,
    (record.response as Record<string, unknown> | undefined)?.status,
    (record.cause as Record<string, unknown> | undefined)?.status,
  ];
  for (const val of candidates) {
    if (typeof val === "number" && val >= 100 && val < 600) {
      return val;
    }
    if (typeof val === "string" && /^\d{3}$/.test(val)) {
      return Number(val);
    }
  }
  return 0;
}

function getCombinedErrorText(err: unknown): string {
  if (typeof err === "string") return err.toLowerCase();
  if (err instanceof Error) {
    const parts = [err.message];
    const record = err as unknown as Record<string, unknown>;
    if (record.error) {
      try {
        parts.push(JSON.stringify(record.error));
      } catch {
        // ignore serialization error
      }
    }
    if (record.cause) {
      parts.push(String(record.cause));
    }
    return parts.join(" ").toLowerCase();
  }
  try {
    return JSON.stringify(err).toLowerCase();
  } catch {
    return String(err).toLowerCase();
  }
}

export function extractErrorDetails(err: unknown): ErrorDetails {
  if (err instanceof Error && err.message === "MISSING_API_KEY") {
    return {
      status: 500,
      message:
        "Gemini API key is not configured yet. Please check Settings > Secrets to set GEMINI_API_KEY.",
      isBusy: false,
      isAuthError: true,
    };
  }

  const status = getNumericStatus(err);
  const text = getCombinedErrorText(err);

  const isAuthError =
    status === 401 ||
    status === 403 ||
    text.includes("permission_denied") ||
    text.includes("api_key_invalid") ||
    text.includes("api key not valid");

  if (isAuthError) {
    return {
      status: 403,
      message:
        "The Gemini API key appears invalid or lacks permission. Please verify GEMINI_API_KEY in Settings > Secrets.",
      isBusy: false,
      isAuthError: true,
    };
  }

  const isBusy =
    status === 429 ||
    status === 503 ||
    text.includes("429") ||
    text.includes("503") ||
    text.includes("resource_exhausted") ||
    text.includes("unavailable") ||
    text.includes("overloaded") ||
    text.includes("busy") ||
    text.includes("high demand") ||
    text.includes("rate limit") ||
    text.includes("quota") ||
    text.includes("too many requests") ||
    text.includes("try again later");

  if (isBusy) {
    return {
      status: status === 503 ? 503 : 429,
      message:
        "Gemini is currently busy or rate-limited after automatic retries. Please try again in a moment.",
      isBusy: true,
      isAuthError: false,
    };
  }

  return {
    status: status >= 400 && status < 600 ? status : 500,
    message: "StudyBuddy couldn't process that request right now. Please try again.",
    isBusy: false,
    isAuthError: false,
  };
}

export function abortableSleep(ms: number, signal?: AbortSignal): Promise<void> {
  if (ms <= 0) return Promise.resolve();
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException("Aborted", "AbortError"));
      return;
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    function onAbort() {
      clearTimeout(timer);
      reject(new DOMException("Aborted", "AbortError"));
    }
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

export interface RetryLoopOptions<T> {
  execute: (model: string) => Promise<T>;
  onRetry?: (event: RetryEvent) => void;
  sleep?: (ms: number, signal?: AbortSignal) => Promise<void>;
  signal?: AbortSignal;
  delaysSeconds?: readonly number[];
  primaryModel?: string;
  fallbackModel?: string;
}

export async function callGeminiWithRetry<T>({
  execute,
  onRetry,
  sleep = abortableSleep,
  signal,
  delaysSeconds = RETRY_DELAYS_SECONDS,
  primaryModel = PRIMARY_GEMINI_MODEL,
  fallbackModel = FALLBACK_GEMINI_MODEL,
}: RetryLoopOptions<T>): Promise<{ data: T; model: string }> {
  const maxRetries = delaysSeconds.length;

  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    if (signal?.aborted) {
      throw new DOMException("Aborted", "AbortError");
    }

    // Use primary model for initial call and first retries; switch to fallback Flash model on final retry
    const currentModel = attempt === maxRetries ? fallbackModel : primaryModel;

    try {
      const data = await execute(currentModel);
      return { data, model: currentModel };
    } catch (err: unknown) {
      if (err instanceof DOMException && err.name === "AbortError") {
        throw err;
      }

      const details = extractErrorDetails(err);
      const hasMoreRetries = attempt < maxRetries;

      if (!details.isBusy || !hasMoreRetries) {
        throw err;
      }

      const nextAttempt = attempt + 1;
      const waitSeconds = delaysSeconds[attempt];
      const nextModel = nextAttempt === maxRetries ? fallbackModel : primaryModel;

      onRetry?.({
        attempt: nextAttempt,
        maxRetries,
        waitSeconds,
        model: nextModel,
      });

      await sleep(waitSeconds * 1000, signal);
    }
  }

  throw new Error("Exhausted Gemini retries.");
}
