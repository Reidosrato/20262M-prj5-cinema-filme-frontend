import type { Metadata } from "next";
import { OrderConfirmed } from "@/components/order-confirmed";

export const metadata: Metadata = {
  title: "Pedido confirmado | Cinema",
};

export default function Page() {
  return <OrderConfirmed />;
}
