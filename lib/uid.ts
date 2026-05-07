// Tiny session-unique-id generator. Used by lib/uploads/custom-bg-registry
// and lib/saved-designs/store. We don't need cryptographic uniqueness — just
// "unlikely to collide within a single browser session" — so the fallback
// path uses Date.now + Math.random.
//
// Why this exists: `crypto.randomUUID()` is gated behind a secure context.
// Localhost IS secure, but a developer testing the dev server from their
// phone over the LAN (`http://192.168.x.x:3000`) is NOT in a secure
// context, and `randomUUID` throws "is not a function" there. The fallback
// keeps file uploads + saved designs working in that scenario.

'use client';

/**
 * Generate a session-unique id. Uses crypto.randomUUID when available, else
 * a timestamp+random fallback. Both are 30+ chars and have effectively zero
 * collision probability within a session of any reasonable size.
 */
export function generateUid(): string {
  if (
    typeof globalThis !== 'undefined'
    && typeof globalThis.crypto !== 'undefined'
    && typeof globalThis.crypto.randomUUID === 'function'
  ) {
    try {
      return globalThis.crypto.randomUUID();
    } catch {
      // Some browsers expose randomUUID but throw outside secure contexts —
      // fall through to the timestamp path below.
    }
  }
  // Non-secure-context fallback. Date.now() gives ms-resolution uniqueness,
  // Math.random adds 9 base-36 chars of entropy.
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 11)}`;
}
