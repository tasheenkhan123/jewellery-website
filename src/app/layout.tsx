import type { Metadata } from "next";
import { Italiana, Hanken_Grotesk, EB_Garamond } from "next/font/google";
import { CartProvider } from "@/lib/cart";
import { Nav } from "@/components/Nav";
import { Footer } from "@/components/Footer";
import { CaseDrawer } from "@/components/CaseDrawer";
import { Effects } from "@/components/Effects";
import { getBuyerSession } from "@/lib/buyer-guard";
import "./globals.css";

const italiana = Italiana({ weight: "400", subsets: ["latin"], variable: "--font-wordmark" });
const hanken = Hanken_Grotesk({ weight: ["400", "500"], subsets: ["latin"], variable: "--font-hanken" });
const garamond = EB_Garamond({
  weight: ["400", "500"],
  style: ["normal", "italic"],
  subsets: ["latin"],
  variable: "--font-display",
});

export const metadata: Metadata = {
  title: "VESPER — Fine Jewelry",
  description:
    "A fine jewelry maison. Ten numbered pieces, kept the way jewelry should be kept — in the dark, on velvet, waiting for an occasion.",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const buyerSession = await getBuyerSession();

  return (
    <html lang="en" className={`${italiana.variable} ${hanken.variable} ${garamond.variable}`}>
      <body>
        <Effects />
        <CartProvider>
          <Nav signedIn={!!buyerSession} />
          {children}
          <Footer />
          <CaseDrawer />
        </CartProvider>
      </body>
    </html>
  );
}
