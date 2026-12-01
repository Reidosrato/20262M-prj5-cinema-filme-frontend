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
  // TODO: integrar com a API de Alimentação quando o contrato estiver disponível.
  return categoryNames.map((name) => ({
    id: name.toLocaleLowerCase("pt-BR"),
    name,
    items: [],
  }));
}
