export type FoodItem = {
  id: number;
  name: string;
  description: string;
  price: number;
};

export type FoodCategory = {
  id: string;
  name: string;
  items: FoodItem[];
};

const categoryNames = ["Combos", "Pipoca", "Bebidas", "Lanches"];

export async function getFoodMenu(): Promise<FoodCategory[]> {
  const response = await fetch(
    `${process.env.NEXT_PUBLIC_ALIMENTACAO_API_URL}/alimentacao/categorias`,
  );

  if (!response.ok) {
    throw new Error("Failed to fetch food menu");
  }

  return response.json();
}