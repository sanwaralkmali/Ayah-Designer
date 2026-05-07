// Bulk-ZIP manifest shape — embedded inside every exported ZIP as
// `manifest.json`. See ARCHITECTURE.md §5.3.
//
// The manifest is the contract between teacher (uploads CSV) and the tool:
// every input row resolves to either a successful PNG (with filename) or a
// documented failure (with row index + name + error). No row is silently
// dropped.

export type BulkArtifactType = 'verse' | 'cert';

export type BulkManifestRowOK = {
  ok:       true;
  rowIndex: number;
  name:     string;        // original Arabic / Unicode name from CSV
  filename: string;        // slugified Latin-safe filename inside the ZIP (PNG)
  /** Optional PDF filename when the run requested PDF output (Phase E). */
  filenamePdf?: string;
  /**
   * Surface partial-failure info on an otherwise-OK row — populated when one
   * requested format succeeded and the other failed (e.g. PNG ok, PDF failed).
   * Teachers reading manifest.json can spot "lamar got a PNG but no PDF" without
   * scrolling the run logs.
   */
  partialError?: string;
  citation?: {
    surah:   number;
    ayahFrom: number;
    ayahTo:   number;
  };
};

export type BulkManifestRowError = {
  ok:       false;
  rowIndex: number;
  name:     string;
  error:    string;
};

export type BulkManifestRow = BulkManifestRowOK | BulkManifestRowError;

export type BulkManifest = {
  $schema:        'quran-tools-bulk-manifest@1';
  generatedAt:    string;          // ISO-8601
  artifactType:   BulkArtifactType;
  appVersion:     string;
  rowCount:       number;
  successCount:   number;
  failureCount:   number;
  rows:           BulkManifestRow[];
};

export function buildManifest(
  rows: BulkManifestRow[],
  artifactType: BulkArtifactType,
  appVersion: string,
): BulkManifest {
  const successCount = rows.filter((r) => r.ok).length;
  const failureCount = rows.length - successCount;
  return {
    $schema:      'quran-tools-bulk-manifest@1',
    generatedAt:  new Date().toISOString(),
    artifactType,
    appVersion,
    rowCount:     rows.length,
    successCount,
    failureCount,
    rows,
  };
}
