import Link from 'next/link'
import { LogIn, ShieldAlert } from 'lucide-react'
import { t } from "@/lib/i18n";

/**
 * Rendered by the admin layout when the visitor is not an admin
 * (v0.16 A1). No detail about WHO is admin leaks — just the two states:
 * not signed in, or signed in without access.
 */
export function AdminDenied({ signedIn, username }: { signedIn: boolean; username?: string }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 text-foreground">
      <div className="w-full max-w-md rounded-xl border bg-card p-8 text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-muted">
          {signedIn ? <ShieldAlert size={22} className="text-muted-foreground" /> : <LogIn size={22} className="text-muted-foreground" />}
        </div>
        <h1 className="text-lg font-semibold">
          {signedIn ? t("admin-denied.no_administrator_access") : t("admin-denied.sign_in_required")}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {signedIn ? (
            <>
              {t("admin-denied.signed_in_no_rights", { username: username ?? "" })}
            </>
          ) : (
            'The admin console needs a signed-in administrator account.'
          )}
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          {t("admin-denied.granted_via_env", { env: "CANVIX_ADMIN_USERS" })}
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex items-center justify-center rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:opacity-90"
        >
          {t("admin-denied.back_to_canvix")}
        </Link>
      </div>
    </div>
  )
}
