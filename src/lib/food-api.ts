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

type ApiProdutoTipo = {
  id: number;
  nome: string;
  status: number;
};

type ApiProduto = {
  id: number;
  nome: string;
  descricao: string | null;
  preco: string | number;
  status: number;
  produtoTipoId: number;
  produtoTipo: ApiProdutoTipo;
};

type ApiCombo = {
  id: number;
  nome: string;
  descricao: string | null;
  preco: string | number;
  status: number;
};

async function fetchAlimentacaoApi<T>(path: string): Promise<T> {
  const baseUrl = process.env.ALIMENTACAO_API_URL || "http://localhost:7513/alimentacao";
  const normalizedBaseUrl = `${baseUrl.replace(/\/+$/, "")}/`;
  const normalizedPath = path.replace(/^\/+/, "");

  const response = await fetch(new URL(normalizedPath, normalizedBaseUrl), {
    cache: "no-store",
    signal: AbortSignal.timeout(5000),
  });

  if (!response.ok) {
    throw new Error(`API de alimentação respondeu com HTTP ${response.status}`);
  }

  return response.json() as Promise<T>;
}

export async function getFoodMenu(): Promise<FoodCategory[]> {
  const [tipos, produtos, combos] = await Promise.all([
    fetchAlimentacaoApi<ApiProdutoTipo[]>("/produto-tipo"),
    fetchAlimentacaoApi<ApiProduto[]>("/produto?status=1"),
    fetchAlimentacaoApi<ApiCombo[]>("/combo?status=1"),
  ]);

  const categories: FoodCategory[] = tipos
    .filter((tipo) => tipo.status === 1)
    .map((tipo) => ({
      id: tipo.nome.toLocaleLowerCase("pt-BR"),
      name: tipo.nome,
      items: produtos
        .filter((p) => p.produtoTipoId === tipo.id && p.status === 1)
        .map((p) => ({
          id: p.id,
          name: p.nome,
          description: p.descricao || "",
          price: Number(p.preco),
        })),
    }));

  if (combos.filter((c) => c.status === 1).length > 0) {
    categories.push({
      id: "combos",
      name: "Combos",
      items: combos
        .filter((c) => c.status === 1)
        .map((c) => ({
          id: c.id,
          name: c.nome,
          description: c.descricao || "",
          price: Number(c.preco),
        })),
    });
  }

  return categories;
}