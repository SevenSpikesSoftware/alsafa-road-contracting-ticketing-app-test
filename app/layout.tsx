import "./globals.css";
import { Archivo } from "next/font/google";
import ClientLayout from "./(component)/ClientLayout";
import { config } from "@fortawesome/fontawesome-svg-core";
import "@fortawesome/fontawesome-svg-core/styles.css";
import { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";

config.autoAddCss = false;
// Archivo: a grotesque drawn from early signage. The width axis gives page
// titles their slightly wider cut.
const archivo = Archivo({
  subsets: ["latin"],
  axes: ["wdth"],
  variable: "--font-archivo",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Seven Spikes IT Ticketing",
  description:
    "Report IT and site problems and follow them to done. Seven Spikes Group of Companies.",
};

interface RootLayoutProps {
  children: React.ReactNode;
}

export default function RootLayout({ children }: RootLayoutProps) {
  return (
    <html lang="en" className={archivo.variable}>
      <body className="font-sans">
        <ClientLayout>{children}</ClientLayout>
        {process.env.NODE_ENV === "production" && (
          <>
            <SpeedInsights />
            <Analytics />
          </>
        )}
      </body>
    </html>
  );
}
