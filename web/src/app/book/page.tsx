import { PageShell } from "@/components/SiteNav";
import { Eyebrow } from "@/components/Eyebrow";

export const metadata = { title: "Book a free consultation", robots: { index: false } };

// Brief §10 MVP: the booking form saves to the DB and emails the team. Needs the backend and team inbox first;
// until then this page must not collect contact details it cannot deliver.
export default function Page() {
  return (
    <PageShell current="news">
      <header className="vhead band"><div className="wrap"><Eyebrow trail="Consultation" /><h1>Book a free 30-minute consultation</h1><p>Talk to a counsellor by phone or video call.</p></div></header>
      <section className="band"><div className="wrap prose"><div className="empty">Online booking opens soon.</div></div></section>
    </PageShell>
  );
}
