import "./globals.css";

export const metadata = {
  title: "SandiLokal — Penerjemah Bahasa Nusantara",
  description:
    "Terjemahkan bahasa daerah Indonesia, jelajahi katalog bahasa dan Kamus Nusantara, serta pahami nuansa komunikasi lokal.",
  applicationName: "SandiLokal",
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#16324F",
};

export default function RootLayout({ children }) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
