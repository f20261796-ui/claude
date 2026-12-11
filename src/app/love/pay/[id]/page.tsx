import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import LovePay from "@/components/love/LovePay";
import { getOrder, getLatestGiftPayment } from "@/lib/starlit/data";
import { L } from "@/lib/starlit/config";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Payment", robots: { index: false } };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const o = await getOrder(id);
  if (!o) notFound();
  if (o.status === "pending" || o.status === "approved") redirect(L(`/status/${id}`));
  const last = o.status === "rejected" ? await getLatestGiftPayment(id) : null;
  return <LovePay orderId={o.id} refCode={o.ref_code} to={o.data.to} rejectedNote={o.status === "rejected" ? (last?.admin_note ?? "") : undefined} />;
}
