import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { getPremiumMember, getShellData } from "@modules/premium/lib/overview";
import { PremiumShell } from "@modules/premium/components/PremiumShell";
import "./premium.css";

// /premium has two audiences:
//  - Premium members (and Super Admins, who run it) get the app: the shell and
//    every page under it.
//  - Everyone else gets ONE page, the waitlist form at /premium itself. It is
//    shared by direct link only (no menu on the site links to it). Every other
//    premium route calls notFound() for them on its own.
// The membership check runs on the server, before anything member-only renders.
export async function generateMetadata(): Promise<Metadata> {
  const robots = { index: false, follow: false, nocache: true };
  // Non-members: nothing here. The waitlist page sets its own title, and a
  // member-only route 404s with the site's ordinary not-found head.
  if (!(await getPremiumMember())) return { robots };
  return {
    title: "Premium",
    robots,
    // The installable Premium app: its own manifest, scoped to /premium, so
    // the app on the home screen opens Premium only, never the full site.
    manifest: "/premium/manifest.webmanifest",
    appleWebApp: { capable: true, title: "XYZ Premium", statusBarStyle: "black-translucent" },
    icons: { apple: "/premium/app-apple.png" },
  };
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#00140e" },
    { media: "(prefers-color-scheme: dark)", color: "#050403" },
  ],
};

// The reference design's typeface, scoped to this area (premium.css reads
// --font-pm). Upright is preloaded; the italic is used by one headline only, so
// it loads without blocking first paint.
const inter = Inter({ subsets: ["latin"], variable: "--font-pm", display: "swap" });
const interItalic = Inter({ subsets: ["latin"], style: "italic", variable: "--font-pm-italic", display: "swap", preload: false });

export default async function PremiumLayout({ children }: { children: React.ReactNode }) {
  const fonts = `${inter.variable} ${interItalic.variable}`;
  const me = await getPremiumMember();
  if (!me) return <div className={fonts}>{children}</div>;
  const shell = await getShellData(me.id, me.isSuperAdmin, me.membership);
  return (
    <div className={fonts}>
      <PremiumShell data={shell}>{children}</PremiumShell>
    </div>
  );
}
