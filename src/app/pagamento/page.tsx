import type { Metadata } from "next";
import { PaymentPage } from "@/components/payment-page";

export const metadata: Metadata = {
  title: "Pagamento | Cinema",
};

export default function Page() {
  return <PaymentPage />;
}
