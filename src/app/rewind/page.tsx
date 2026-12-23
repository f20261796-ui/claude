import type { Metadata, Viewport } from "next";
import Rewind from "@/components/rewind/Rewind";

export const metadata: Metadata = {
  title: { absolute: "Rewind" },
  description: "Make today's photo look like you found it in a drawer. Vintage filters, film lenses and textures, right in your browser.",
  manifest: "/rewind/manifest.webmanifest",
  icons: { icon: "/rewind/icon.png", apple: "/rewind/icon.png" },
  appleWebApp: { capable: true, title: "Rewind", statusBarStyle: "black-translucent" },
  openGraph: { title: "Rewind", description: "Vintage filters, film lenses and textures, right in your browser." },
};
export const viewport: Viewport = { themeColor: "#0c0a09", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function Page() {
  return <Rewind />;
}
