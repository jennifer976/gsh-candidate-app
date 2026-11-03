/** Permanent delete stays off until the candidate ticks the confirmation box, and while the request is running. */
export function permanentDeleteButtonDisabled(
  confirmed: boolean,
  pending: boolean,
): boolean {
  return !confirmed || pending;
}

/** When the server refuses deletion because the confirmation was missing, show its message. */
export function messageForDeleteAccountError(
  error: unknown,
  fallback: string,
): string {
  if (!error || typeof error !== "object") return fallback;
  const body = error as { status?: unknown; code?: unknown; message?: unknown };
  if (
    body.status === 400 &&
    body.code === "DELETE_CONFIRM_REQUIRED" &&
    typeof body.message === "string" &&
    body.message.trim().length > 0
  ) {
    return body.message;
  }
  return fallback;
}
