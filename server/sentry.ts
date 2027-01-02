import * as Sentry from "@sentry/node";

const SENSITIVE_HEADER_KEYS = new Set([
  "authorization",
  "cookie",
  "set-cookie",
  "x-api-key",
  "x-sentry-auth",
  "proxy-authorization",
]);

function scrubText(v: string): string {
  return v
    .replace(/\bsk-(?:live|test|proj|or-v1)?-?[A-Za-z0-9_-]{16,}/g, "[REDACTED_KEY]")
    .replace(/\b(?:ghp|gho|ghs|ghu|github_pat)_[A-Za-z0-9_]{16,}/g, "[REDACTED_GH]")
    .replace(/\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}(?:\.[A-Za-z0-9_-]+)?/g, "[REDACTED_JWT]")
    .replace(/([Bb]earer\s+)[A-Za-z0-9._~+/=-]{8,}/g, "$1[REDACTED]")
    .replace(/(https?:\/\/[^/\s:@"'<>]+:)[^/\s@"'<>]+@/g, "$1[REDACTED]@");
}

const dsn = process.env.SENTRY_DSN?.trim();
if (dsn) {
  Sentry.init({
    dsn,
    environment: process.env.SENTRY_ENVIRONMENT ?? process.env.NODE_ENV ?? "production",
    release: process.env.SOURCE_COMMIT ?? process.env.SENTRY_RELEASE ?? undefined,
    tracesSampleRate: 0,
    beforeSend(event) {
      if (event.user) {
        delete event.user.email;
        delete event.user.ip_address;
        delete event.user.username;
      }
      if (event.request) {
        delete event.request.data;
        delete event.request.cookies;
        delete event.request.query_string;
        delete event.request.env;
        if (event.request.headers) {
          const clean: Record<string, string> = {};
          for (const [k, v] of Object.entries(event.request.headers)) {
            if (!SENSITIVE_HEADER_KEYS.has(k.toLowerCase())) {
              clean[k] = typeof v === "string" ? scrubText(v) : String(v);
            }
          }
          event.request.headers = clean;
        }
        if (typeof event.request.url === "string") {
          try {
            const u = new URL(event.request.url);
            event.request.url = `${u.origin}${u.pathname}`;
          } catch {
            event.request.url = scrubText(event.request.url);
          }
        }
      }
      if (typeof event.message === "string") event.message = scrubText(event.message);
      if (event.exception?.values) {
        for (const ex of event.exception.values) {
          if (typeof ex.value === "string") ex.value = scrubText(ex.value);
        }
      }
      return event;
    },
  });
}

export function captureServerError(err: unknown): void {
  if (!dsn) return;
  try {
    Sentry.captureException(err);
  } catch {
    // never break request handling
  }
}
