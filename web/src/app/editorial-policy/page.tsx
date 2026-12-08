import { PageShell } from "@/components/SiteNav";
import { Eyebrow } from "@/components/Eyebrow";

export const metadata = { title: "Editorial policy", description: "How InterPass sources, checks and corrects its stories." };

export default function Page() {
  return (
    <PageShell current="news">
      <header className="vhead band"><div className="wrap"><Eyebrow trail="About InterPass" /><h1>Editorial policy</h1><p>How we find, check and correct the news we publish.</p></div></header>
      <section className="band"><div className="wrap prose">
        <ul className="todo">
          <li>Every story links to its source and is fact-checked against official sources before publishing.</li>
          <li>We write summaries in our own words and never copy articles.</li>
          <li>Every story shows its publish date and last-checked date; stories over two months old carry a warning.</li>
          <li>Sponsored content is clearly labelled “Advertisement” and kept separate from news.</li>
          <li>If we make a mistake, we fix it and log the correction at the end of the story.</li>
          <li>Images that aren’t real photos are marked as illustrations; every real photo is credited.</li>
          <li>Services such as consultations are kept separate from news.</li>
        </ul>
        <h2>Who runs InterPass</h2>
        {/* TODO(brief §13.1): operator statement still to be chosen; required before launch. */}
        <p className="note">Operator details, contact and error-reporting channels will be published here before launch.</p>
      </div></section>
    </PageShell>
  );
}
