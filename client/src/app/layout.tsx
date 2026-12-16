import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { SidebarProviderDemo } from "@/components/ui/SidebarProvider";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-plus-jakarta-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "PetShop",
  description: "Tienda online para el cuidado de tu mascota",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className={plusJakartaSans.variable}>
      <body className="min-h-screen bg-background text-ink font-sans antialiased">
        <SidebarProviderDemo>{children}</SidebarProviderDemo>
      </body>
    </html>
  );
}
