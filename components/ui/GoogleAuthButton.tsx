import Link from "next/link";

interface GoogleAuthButtonProps {
  /** Internal path to redirect to after a successful Google sign-in. */
  redirectTo?: string;
  /** Optional label override ("Continuar con Google" by default). */
  label?: string;
  disabled?: boolean;
}

function GoogleGlyph() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4 shrink-0">
      <path
        fill="#EA4335"
        d="M12 10.2v3.9h5.5c-.24 1.26-.96 2.33-2.04 3.05l3.29 2.55c1.92-1.77 3.02-4.38 3.02-7.48 0-.72-.06-1.41-.18-2.02H12Z"
      />
      <path
        fill="#34A853"
        d="M12 21.75c2.74 0 5.03-.9 6.71-2.45l-3.29-2.55c-.9.61-2.06.98-3.42.98-2.64 0-4.88-1.78-5.68-4.18H3.02v2.63A10.14 10.14 0 0 0 12 21.75Z"
      />
      <path
        fill="#4A90E2"
        d="M6.32 13.55A6.1 6.1 0 0 1 6 12c0-.54.11-1.06.32-1.55V7.82H3.02A10.14 10.14 0 0 0 1.88 12c0 1.61.39 3.13 1.14 4.18l3.3-2.63Z"
      />
      <path
        fill="#FBBC05"
        d="M12 6.27c1.49 0 2.82.51 3.87 1.52l2.9-2.9C17.02 3.33 14.74 2.25 12 2.25c-3.9 0-7.26 2.24-8.98 5.57l3.3 2.63C7.12 8.05 9.36 6.27 12 6.27Z"
      />
    </svg>
  );
}

/**
 * Starts the Google OAuth 2.0 flow. Works for both sign-in and sign-up: the
 * backend links an existing verified email or creates a passwordless account.
 */
export default function GoogleAuthButton({
  redirectTo = "/market",
  label = "Continuar con Google",
  disabled = false,
}: GoogleAuthButtonProps) {
  const href = `/api/auth/google?redirect=${encodeURIComponent(redirectTo)}`;

  if (disabled) {
    return (
      <span className="flex w-full cursor-not-allowed items-center justify-center gap-2.5 rounded-xl border border-border bg-card p-3 text-sm font-semibold text-foreground opacity-50">
        <GoogleGlyph />
        {label}
      </span>
    );
  }

  return (
    <Link
      href={href}
      prefetch={false}
      className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-border bg-card p-3 text-sm font-semibold text-foreground transition-colors hover:border-primary/50 hover:bg-muted/40"
    >
      <GoogleGlyph />
      {label}
    </Link>
  );
}
