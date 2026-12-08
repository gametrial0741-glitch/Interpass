import { PageShell } from "@/components/SiteNav";
import { Eyebrow } from "@/components/Eyebrow";

export const metadata = { title: "Install InterPass on your phone" };

export default function Page() {
  return (
    <PageShell current="news">
      <header className="vhead band"><div className="wrap"><Eyebrow trail="App" /><h1>Install InterPass on your phone</h1><p>Opens full screen like an app. No App Store needed.</p></div></header>
      <section className="band"><div className="wrap prose">
        <h2>iPhone / iPad (Safari)</h2>
        <ol className="todo"><li>Tap the Share button at the bottom of Safari</li><li>Choose “Add to Home Screen”</li><li>Tap “Add”</li></ol>
        <h2>Android (Chrome)</h2>
        <ol className="todo"><li>Tap the ⋮ menu at the top right</li><li>Choose “Install app” or “Add to Home screen”</li></ol>
        <p className="note">Offline reading arrives with the full PWA in phase 2.</p>
      </div></section>
    </PageShell>
  );
}
