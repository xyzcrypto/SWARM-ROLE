import { notFound } from "next/navigation";
import { getPremiumMember } from "@modules/premium/lib/overview";

// Members-only pages (Settings and every section). This layout sits OUTSIDE
// their loading boundary, so a non-member gets a real 404 status before
// anything streams. Each page still checks on its own as well.
export default async function MemberOnlyLayout({ children }: { children: React.ReactNode }) {
  if (!(await getPremiumMember())) notFound();
  return children;
}
