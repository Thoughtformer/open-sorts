import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "OpenSorts — Have an idea? Let’s sort it out.",
  description:
    "Discover open-source software, collect starting points, and shape your next idea in a friendly creation workspace.",
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
