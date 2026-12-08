import "./globals.css";
import type { ReactNode } from "react";

const RELOAD_ON_STALE = `(function(){
  function retry(){ try{ var t=+sessionStorage.getItem("coach-reload")||0; if(Date.now()-t<15000) return; sessionStorage.setItem("coach-reload",String(Date.now())); }catch(e){} location.reload(); }
  window.addEventListener("error",function(e){ var el=e.target; if(el&&el!==window&&/\\/_next\\//.test(String(el.src||el.href||""))) retry(); },true);
  window.addEventListener("unhandledrejection",function(e){ var r=e.reason; if(r&&(r.name==="ChunkLoadError"||/Loading (CSS )?chunk/.test(String(r.message)))) retry(); });
})();`;

export const metadata = {
  title: "Coach — calisthenics & MMA progression",
  description: "Level up calisthenics skills, plan meals, and train with an AI coach.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        {/* If a cached page asks for code files that a newer deploy replaced, reload once to get the fresh page. */}
        <script dangerouslySetInnerHTML={{ __html: RELOAD_ON_STALE }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Oswald:wght@500;600;700&family=Barlow:wght@400;500;600;700&display=swap" rel="stylesheet" />
      </head>
      <body>{children}</body>
    </html>
  );
}
