import type { Metadata, Viewport } from "next";
import "./globals.css";
import { SiteHeader } from "@/components/site-header";
import { PronunciationTool } from "@/components/pronunciation-tool";
import { PwaProvider } from "@/components/pwa-provider";
import { SyncProvider } from "@/components/sync-provider";
import { LocaleProvider } from "@/i18n/provider";

export const metadata: Metadata = {
  applicationName: "learndutch",
  title: "learndutch",
  description: "Personal Dutch learning app",
  appleWebApp: {
    capable: true,
    title: "learndutch",
    statusBarStyle: "default",
  },
  formatDetection: {
    telephone: false,
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#000000" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var u=localStorage.getItem("learndutch.activeUser")||"anonymous";var t=localStorage.getItem("learndutch."+u+".theme");if(t===null)t=localStorage.getItem("learndutch.theme");if(t==="dark"||t==="light")document.documentElement.dataset.theme=t;else if(t==="system")delete document.documentElement.dataset.theme;}catch(e){}})();`,
          }}
        />
      </head>
      <body>
        <LocaleProvider>
          <PwaProvider>
            <SiteHeader />
            <SyncProvider>
              <main className="page">{children}</main>
            </SyncProvider>
            <PronunciationTool />
          </PwaProvider>
        </LocaleProvider>
      </body>
    </html>
  );
}
