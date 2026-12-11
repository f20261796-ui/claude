import type { Metadata } from "next";
import GiftWizard from "@/components/love/GiftWizard";
export const metadata: Metadata = { title: "Make your sky", robots: { index: false } };
export default function Page() {
  return <GiftWizard />;
}
