export type FoodItem = {
  id: number;
  name: string;
  description?: string;
  price: number;
  kind?: "produto" | "combo";
  quantity?: number;
};

export type FoodCategory = {
  id: string;
  name: string;
  items: FoodItem[];
};

type ApiProdutoTipo = {
  id: number;
  nome: string;
  status: number;
};

type ApiProduto = {
  id: number;
  nome: string;
  descricao?: string;
  produto_preco_base: number;
  produtoTipoId: number;
  status: number;
};

type ApiCombo = {
  id: number;
  nome: string;
  descricao?: string;
  combo_preco: number;
  status: number;
};

async function fetchAlimentacaoApi<T>(path: string): Promise<T> {
  process.env.ALIMENTACAO_API_URL ||
  process.env.CINEMA_API_URL ||
  "http://localhost:7511/cinema/gateway";
  const response = await fetch(`${baseUrl}${path}`, {
    next: { revalidate: 60 },
  });
  if (!response.ok) {
    throw new Error(`Failed to fetch from alimentacao API: ${response.status}`);
  }
  return response.json();
}

export async function getFoodMenu(): Promise<FoodCategory[]> {
  const [tipos, produtos, combos] = await Promise.all([
    fetchAlimentacaoApi<ApiProdutoTipo[]>("/produto-tipo"),
    fetchAlimentacaoApi<ApiProduto[]>("/produto?status=1"),
    fetchAlimentacaoApi<ApiCombo[]>("/combo?status=1"),
  ]);

  const categories: FoodCategory[] = tipos.map(tipo => ({
    id: String(tipo.id),
    name: tipo.nome,
    items: produtos
      .filter(p => p.produtoTipoId === tipo.id)
      .map(p => ({
        id: p.id,
        name: p.nome,
        description: p.descricao,
        price: Number(p.produto_preco_base),
        kind: "produto" as const,
      })),
  }));

  if (combos.length > 0) {
    categories.push({
      id: "combos",
      name: "Combos",
      items: combos.map(c => ({
        id: c.id,
        name: c.nome,
        description: c.descricao,
        price: Number(c.combo_preco),
        kind: "combo" as const,
      })),
    });
  }

  return categories;
}
