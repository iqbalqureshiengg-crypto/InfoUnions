import "server-only";

/**
 * Handles a failed database read.
 *
 * While the site is being built (e.g. on Hostinger), pages are pre-rendered once.
 * If the database can't be reached at that moment we don't want the whole build
 * to fail: we log a warning and let the page render empty. The page refreshes
 * itself from the database within a few minutes once the site is running.
 *
 * At runtime the error is thrown as before, so a visitor never sees a page that
 * silently pretends there is no content (Next.js keeps serving the last good copy).
 */
export function readFailed(scope: string, error: { message: string }): void {
  if (process.env.NEXT_PHASE === "phase-production-build") {
    console.warn(`[${scope}] database not reachable during build, rendering empty: ${error.message}`);
    return;
  }
  throw new Error(error.message);
}
