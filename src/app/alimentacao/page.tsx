import type { Metadata } from "next";
import { FoodPage } from "@/components/food-page";
import { getFoodMenu } from "@/lib/food-api";

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: "Alimentação | Cinema",
  description: "Confira as categorias de alimentação do cinema.",
};

export default async function Alimentacao() {
  const categories = await getFoodMenu();

  return <FoodPage categories={categories} />;
}