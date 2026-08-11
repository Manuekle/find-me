import type { Metadata } from "next";
import "./globals.css";
import { Nav } from "@/components/Nav";
import { Footer } from "@/components/Footer";

export const metadata: Metadata = {
  title: "Encuentra — Reencuentro familiar en emergencias",
  description:
    "Plataforma tecnológica de apoyo comunitario para localizar personas, reportar personas encontradas y reunir familias durante emergencias en Colombia. Plataforma independiente, no reemplaza los mecanismos oficiales.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body className="min-h-screen flex flex-col">
        <Nav />
        <main className="flex-1 container-max py-8">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
