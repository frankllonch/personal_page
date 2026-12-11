import type { Metadata } from "next";
import "./globals.css";
import Loader from "@/components/loader";
import TopBar from "@/components/top-bar";
import Face from "@/components/face";

export const metadata: Metadata = {
  title: "Frank Llonch — Mathematical Engineer",
  description:
    "Mathematical engineer from Barcelona building data systems, AI tools and the occasional pointless app.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* The white tshirt, put back on before the first paint so a returning visitor sees no flash of black. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{if(localStorage.getItem("tshirt")==="white")document.documentElement.dataset.theme="light"}catch(e){}`,
          }}
        />
        {/* The first sprite gates the intro animation, so fetch it with the document. */}
        <link rel="preload" as="image" href="/loader/car-00.webp" type="image/webp" />
        {/* The overlay is removed by its own script; without JS it must not trap the page. */}
        <noscript>
          <style>{`#intro-loader{display:none!important}`}</style>
        </noscript>
      </head>
      <body>
        <Loader />
        <TopBar />
        {children}
        {/* The cursor, on every page. */}
        <Face />
      </body>
    </html>
  );
}
