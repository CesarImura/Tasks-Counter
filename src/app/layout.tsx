import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Tasks Counter",
  description: "Design team activity log and reporting",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="min-h-screen">{children}</body>
    </html>
  );
}
