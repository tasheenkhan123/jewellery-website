/**
 * The text shown when a form is rate limited. `wait` comes from the URL
 * (?error=rate&wait=12), so anyone can type anything there: only a whole number
 * from 1 to 60 is shown, anything else becomes "a few minutes".
 * Kept apart from rate-limit.ts so the pages don't import the database code.
 */
export function tooManyAttemptsMessage(wait: string | undefined): string {
  const minutes = Number(wait);
  const when =
    Number.isInteger(minutes) && minutes >= 1 && minutes <= 60
      ? `${minutes} minute${minutes === 1 ? "" : "s"}`
      : "a few minutes";
  return `Too many attempts. Please try again in ${when}.`;
}
