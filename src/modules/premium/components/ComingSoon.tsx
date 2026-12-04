import Link from "next/link";
import { ArrowLeft, Check } from "lucide-react";
import type { PremiumSection } from "../lib/sections";
import { Icon3D } from "./Icon3D";

// Shown for a premium section until its own premium version ships. Each one is
// being built separately for members, so nothing here links out to the site.
export function ComingSoon({ section }: { section: PremiumSection }) {
  return (
    <section className="pm-soon" aria-labelledby="pm-soon-title">
      <div className="pm-soon-card pm-enter">
        <div className="pm-soon-orb" aria-hidden />
        <Icon3D kind={section.icon} tone={section.tone} anim="float" className="pm-soon-icon" />
        <span className="pm-soon-pill">Coming soon to Premium</span>
        <h2 id="pm-soon-title">{section.title}</h2>
        <p>{section.blurb}</p>
        <ul>
          {section.planned.map((f) => (
            <li key={f}><Check strokeWidth={3} /> {f}</li>
          ))}
        </ul>
        <Link href="/premium" className="pm-btn pm-btn-primary pm-soon-back"><ArrowLeft className="h-5 w-5" strokeWidth={2.2} /> Back to Overview</Link>
      </div>
    </section>
  );
}
