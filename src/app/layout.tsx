import type { Metadata, Viewport } from "next";
import "@fontsource-variable/fraunces/index.css";
import "@fontsource-variable/fraunces/wght-italic.css";
import "@fontsource-variable/archivo/wdth.css";
import "@fontsource-variable/geist/index.css";
import "@fontsource/cormorant-garamond/latin-600-italic.css";
import "./globals.css";
import { LinkErrorRedirect } from "@/components/link-error-redirect";
import { Toaster } from "@/components/ui/sonner";

export const metadata: Metadata = {
  title: { default: "Sacolinha", template: "%s · Sacolinha" },
  description: "Vitrine online, vendas e acerto de sacolas para quem revende: roupas, cosméticos, semijoias e o que mais você vender.",
};

export const viewport: Viewport = { themeColor: "#7C3AED" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR">
      <body className="min-h-screen font-sans antialiased">
        <LinkErrorRedirect />
        {children}
        <Toaster position="top-center" richColors />
      </body>
    </html>
  );
}
