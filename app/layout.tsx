import type { Metadata, Viewport } from "next";
import { Figtree, Instrument_Serif } from "next/font/google";
import { Toaster } from "sonner";
import { FunnelHost } from "@/components/funnel/funnel-host";
import { CompareTray } from "@/components/site/compare-tray";
import { SiteFooter } from "@/components/site/footer";
import { SiteHeader } from "@/components/site/header";
import { getUser } from "@/lib/auth";
import "./globals.css";

const figtree = Figtree({ variable: "--font-figtree", subsets: ["latin"], display: "swap" });
const instrument = Instrument_Serif({ variable: "--font-instrument", subsets: ["latin"], weight: "400", style: ["normal", "italic"], display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: { default: "Every Space — Every home, fully seen", template: "%s · Every Space" },
  description:
    "Rent, buy or lease homes, offices and coworking in Bangalore with 120+ verified data points, 360° tours of every room, neighbourhood simulation, flatmate matching and zero brokers.",
  openGraph: { title: "Every Space — Every home, fully seen", description: "Verified homes and workspaces in Bangalore with 360° tours and zero brokers.", type: "website" },
};

export const viewport: Viewport = { themeColor: "#0e0e10", width: "device-width", initialScale: 1 };

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const user = await getUser();
  return (
    <html lang="en-IN" className={`${figtree.variable} ${instrument.variable} h-full`}>
      <body className="flex min-h-full flex-col bg-white">
        <SiteHeader user={user ? { id: user.id, name: user.full_name, avatar: user.avatar_url, roles: user.roles } : null} />
        <div className="flex flex-1 flex-col">{children}</div>
        <SiteFooter />
        <CompareTray />
        <FunnelHost userId={user?.id ?? null} />
        <Toaster position="top-center" toastOptions={{ style: { borderRadius: 12, fontFamily: "var(--font-figtree)" } }} />
      </body>
    </html>
  );
}
