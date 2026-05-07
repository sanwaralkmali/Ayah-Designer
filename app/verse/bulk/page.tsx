// /verse/bulk — Server Component shell. The bulk surface lives entirely in
// the Client Component; this page just delegates. The corpus enrichment
// happens via the /api/verse-batch route handler at run time, not in this
// Server Component (because each bulk row's verseText comes from the
// uploaded CSV's surah/from/to, not from URL searchParams).

import VerseBulkClient from './_components/VerseBulkClient';

export default function VerseBulkPage() {
  return <VerseBulkClient />;
}
