import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "@/contexts/AuthContext";
import { Toaster } from "react-hot-toast";
import Navbar from "@/components/Navbar";

export const metadata: Metadata = {
  title: "FindIt – Campus Lost & Found | Daystar University",
  description:
    "Report lost items or post found items on Daystar University campus. Real-time feed, photo uploads, and Security Office verification.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>
          <Navbar />
          <main>{children}</main>
          <Toaster
            position="top-center"
            toastOptions={{
              className: "toast-custom",
              style: {
                background: "#1e1e2a",
                color: "#f0f0f5",
                border: "1px solid #2a2a3a",
              },
            }}
          />
        </AuthProvider>
      </body>
    </html>
  );
}
