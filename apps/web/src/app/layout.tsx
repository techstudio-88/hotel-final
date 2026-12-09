import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CodeWax — Hotel Operations",
  description: "A modern hotel management workspace powered by CodeWax.",
  applicationName: "CodeWax"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
