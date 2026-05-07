// Latin-safe filename slug for bulk-export ZIPs.
// See ARCHITECTURE.md §5.3: original Arabic name is preserved in
// manifest.json's `name` field; only the FILENAME goes through this slug
// (because the cross-platform reality of zip-extracted Arabic filenames is
// inconsistent — some OSes mojibake them).
//
// Strategy: keep Unicode letters + numbers (any script), replace whitespace
// with underscore, strip everything else, cap at 60 chars. If the entire
// input was non-letter/non-number (e.g., emoji-only), fall back to "untitled".

export function slugify(name: string): string {
  return (
    name
      .trim()
      .replace(/\s+/g, '_')
      .replace(/[^\p{L}\p{N}_-]/gu, '')
      .slice(0, 60)
      || 'untitled'
  );
}
