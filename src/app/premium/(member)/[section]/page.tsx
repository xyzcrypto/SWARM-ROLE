import { notFound } from "next/navigation";
import { getPremiumMember } from "@modules/premium/lib/overview";
import { sectionBySlug } from "@modules/premium/lib/sections";
import { ComingSoon } from "@modules/premium/components/ComingSoon";

export const dynamic = "force-dynamic";

// One route for every premium section that has not shipped yet. An unknown
// slug is a 404 like any other; a known one shows its "Coming soon" screen.
export default async function PremiumSectionPage({ params }: { params: Promise<{ section: string }> }) {
  if (!(await getPremiumMember())) notFound();
  const section = sectionBySlug((await params).section);
  if (!section) notFound();
  return <ComingSoon section={section} />;
}
