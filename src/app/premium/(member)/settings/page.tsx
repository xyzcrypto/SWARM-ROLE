import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { maskEmail, publicImageUrl } from "@/lib/utils";
import { PREMIUM_JOIN_URL } from "@/lib/site";
import { getPremiumMember } from "@modules/premium/lib/overview";
import { PremiumSettings } from "@modules/premium/components/PremiumSettings";

export const dynamic = "force-dynamic";

export default async function PremiumSettingsPage() {
  const me = await getPremiumMember();
  if (!me) notFound();
  const u = await prisma.user
    .findUnique({ where: { id: me.id }, select: { name: true, username: true, email: true, image: true } })
    .catch(() => null);
  return (
    <PremiumSettings
      supportUrl={PREMIUM_JOIN_URL}
      user={{
        name: u?.name?.trim() || me.email.split("@")[0],
        username: u?.username ?? null,
        email: maskEmail(u?.email ?? me.email),
        image: publicImageUrl(u?.image, me.id),
        membership: me.membership,
      }}
    />
  );
}
