import "./globals.css";
import type { ReactNode } from "react";

export const metadata = {
  title: "Coach — calisthenics & MMA progression",
  description: "Level up calisthenics skills, plan meals, and train with an AI coach.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
