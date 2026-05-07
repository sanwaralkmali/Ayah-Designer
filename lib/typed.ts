/**
 * Exhaustiveness helper for discriminated unions.
 *
 * See ARCHITECTURE.md §2.1.1 [A1 locked]. Every switch over a discriminator
 * (e.g. `props.artifact`, the verse/cert split, future artifact types) should
 * terminate in `default: return assertNever(x)` so a future variant trips the
 * type checker rather than falling through silently.
 *
 * The runtime throw is defense in depth — TypeScript should reject the call
 * site at compile time. If we're throwing here at runtime, the type system
 * has been bypassed (often by an `as` cast or a JSON-shaped payload).
 *
 * @example
 *   switch (artifact.kind) {
 *     case 'cert':  return renderCert(artifact);
 *     case 'verse': return renderVerse(artifact);
 *     default:      return assertNever(artifact);
 *   }
 */
export function assertNever(x: never): never {
  throw new Error(`Unhandled discriminator: ${JSON.stringify(x)}`);
}
