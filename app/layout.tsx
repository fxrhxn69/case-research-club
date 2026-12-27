import type { Metadata } from "next";
import { Montserrat } from "next/font/google";
import Link from "next/link";
import { Header } from "@/components/header";
import { getUser } from "@/lib/session";
import { Pattern } from "@/components/pattern";
import "@fontsource/metropolis/600.css";
import "./globals.css";

const montserrat = Montserrat({ subsets: ["latin"], variable: "--font-montserrat" });

export const metadata: Metadata = {
  title: { default: "CRC | Case Research Club", template: "%s | Case Research Club" },
  description: "BUP's student community for case analysis, research and real-world problem solving.",
  // Preview build with sample content. Remove before launch.
  robots: { index: false, follow: false },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await getUser();
  return (
    <html lang="en" className={montserrat.variable}>
      <body>
        <a href="#main" className="skip">Skip to content</a>
        <Header user={user && { admin: user.role === "admin" }} />
        <main id="main">{children}</main>
        <footer className="footer">
          <Pattern className="stripe" curve={false} />
          <div className="wrap footer-row">
            <div>
              <img src="/brand/crc-logo-white.svg" alt="Case Research Club" width={211} height={48} />
              <p>Bangladesh University of Professionals</p>
            </div>
            <nav aria-label="Footer">
              <Link href="/contact">Contact</Link>
              <Link href="/partners">Partner with us</Link>
              <Link href="/achievements">Achievements</Link>
              <Link href="/policies">Privacy and content</Link>
            </nav>
          </div>
        </footer>
      </body>
    </html>
  );
}
