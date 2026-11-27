import "leaflet/dist/leaflet.css";
import "./globals.css";

export const metadata = {
  title: "RouteCraft · วางแผนทริปให้เป็นเรื่องง่าย",
  description: "วางแผนเส้นทางท่องเที่ยวหลายจุด พร้อมแผนที่และเวลาประมาณการ",
};

export default function RootLayout({ children }) {
  return (
    <html lang="th" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
