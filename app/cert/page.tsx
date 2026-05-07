// /cert — Server Component shell. Renders <CertDesigner />, which is
// a Client Component holding all the cert-store + URL-sync wiring.
//
// Unlike /verse, the cert needs no server-fetched data: every string lives
// in data/cert-copy.ts. So this page can be a one-liner that delegates
// the entire surface to the Client Component.

import CertDesigner from './_components/CertDesigner';

export default function CertPage() {
  return <CertDesigner />;
}
