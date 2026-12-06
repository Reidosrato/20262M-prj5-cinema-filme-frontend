// Tipos e utilitários do fluxo de ingresso usados no navegador e no servidor.

/** Prefixo público do app (o proxy publica o frontend em /cinema). */
export const APP_BASE = "/cinema";

export const ingressoRoutes = {
  assentos: (filmeId: number, sessaoId: number) =>
    `${APP_BASE}/assentos?filme=${filmeId}&sessao=${sessaoId}`,
  carrinho: `${APP_BASE}/carrinho`,
  alimentacao: `${APP_BASE}/alimentacao`,
  pagamento: `${APP_BASE}/pagamento`,
  pedidoConfirmado: `${APP_BASE}/pedido-confirmado`,
  catalogo: `${APP_BASE}/#filmes`,
  filme: (filmeId: number) => `${APP_BASE}/filmes/${filmeId}`,
};

export type PrecoOption = {
  precoId: number;
  descricao: string;
  valor: number;
};

export type SessionInfo = {
  sessaoId: number;
  filmeId: number;
  salaId: number;
  filmeTitulo: string;
  salaNome: string;
  salaTipo: string;
  startsAt: string;
  posterUrl: string;
};

export type CartItem = {
  assentoId: number;
  code: string;
  precoId: number;
  precoDescricao: string;
  valor: number;
};

export type CartState = SessionInfo & { items: CartItem[] };

export type ReservaState = CartState & {
  reservaId: number;
  bloqueadoAte: string;
  vinculos: Array<{ assentoReservaId: number; assentoId: number }>;
};

export type FoodCartItem = {
  /** produto ou combo do serviço de alimentação (ids de tabelas diferentes). */
  kind: "produto" | "combo";
  id: number;
  name: string;
  price: number;
  quantity: number;
};

export type PedidoState = {
  ingresso:
    | (ReservaState & {
        tickets: Array<{
          ticketId: number;
          codigo: string;
          assentoReservaId: number;
        }>;
      })
    | null;
  alimentacao: FoodCartItem[];
  /** Pedido registrado no serviço de alimentação, quando houve comida. */
  pedidoAlimentacaoId: number | null;
  formaPagamento: string;
  total: number;
  confirmadoEm: string;
};

const STORAGE = {
  cart: "cinema_ingresso_cart",
  food: "cinema_alimentacao_cart",
  reserva: "cinema_ingresso_reserva",
  pedido: "cinema_pedido",
} as const;

/** Evento disparado sempre que o carrinho muda (o header escuta para o contador). */
export const CART_CHANGE_EVENT = "cinema-cart-change";

function read<T>(key: string): T | null {
  try {
    const raw = window.sessionStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function write(key: string, value: unknown) {
  window.sessionStorage.setItem(key, JSON.stringify(value));
  window.dispatchEvent(new Event(CART_CHANGE_EVENT));
}

function remove(key: string) {
  window.sessionStorage.removeItem(key);
  window.dispatchEvent(new Event(CART_CHANGE_EVENT));
}

/**
 * Carrinho único do site. Ingressos e alimentação são independentes:
 * é possível comprar só ingressos, só comida, ou os dois.
 */
export const ingressoStorage = {
  getCart: () => read<CartState>(STORAGE.cart),
  setCart: (cart: CartState) => write(STORAGE.cart, cart),
  clearCart: () => remove(STORAGE.cart),
  getFood: () => read<FoodCartItem[]>(STORAGE.food) ?? [],
  setFood: (items: FoodCartItem[]) =>
    items.length > 0 ? write(STORAGE.food, items) : remove(STORAGE.food),
  clearFood: () => remove(STORAGE.food),
  getReserva: () => read<ReservaState>(STORAGE.reserva),
  setReserva: (reserva: ReservaState) => write(STORAGE.reserva, reserva),
  clearReserva: () => remove(STORAGE.reserva),
  getPedido: () => read<PedidoState>(STORAGE.pedido),
  setPedido: (pedido: PedidoState) => write(STORAGE.pedido, pedido),
};

/** Quantidade total de itens no carrinho (assentos + unidades de comida). */
export function cartCount() {
  const tickets = ingressoStorage.getCart()?.items.length ?? 0;
  const food = ingressoStorage.getFood().reduce((sum, item) => sum + item.quantity, 0);
  return tickets + food;
}

export function foodTotal(items: FoodCartItem[]) {
  return items.reduce((sum, item) => sum + item.price * item.quantity, 0);
}

export function foodKey(item: Pick<FoodCartItem, "kind" | "id">) {
  return `${item.kind ?? "produto"}-${item.id}`;
}

/** Soma `delta` à quantidade de um item de comida (remove quando chega a zero). */
export function updateFoodItem(
  items: FoodCartItem[],
  item: Omit<FoodCartItem, "quantity">,
  delta: number,
) {
  const key = foodKey(item);
  const existing = items.find((i) => foodKey(i) === key);
  const quantity = (existing?.quantity ?? 0) + delta;
  if (quantity <= 0) return items.filter((i) => foodKey(i) !== key);
  if (existing) return items.map((i) => (foodKey(i) === key ? { ...i, quantity } : i));
  return [...items, { ...item, quantity }];
}

const cinemaTimeZone = "America/Sao_Paulo";

export function formatBRL(value: number) {
  return value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export function formatSessionDate(value: string) {
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: cinemaTimeZone,
    weekday: "short",
    day: "2-digit",
    month: "short",
  }).format(new Date(value));
}

export function formatSessionTime(value: string) {
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: cinemaTimeZone,
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

export function cartTotal(items: CartItem[]) {
  return items.reduce((sum, item) => sum + item.valor, 0);
}

const ROW_LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

/**
 * O backend não informa fileira/número dos assentos, só o id. Os assentos da
 * sala são ordenados por id e distribuídos em fileiras (A, B, C...) para gerar
 * um código legível como "C7".
 */
export function seatColumns(total: number) {
  return Math.min(20, Math.max(8, Math.ceil(total / 10)));
}

export function seatCode(index: number, columns: number) {
  const row = Math.floor(index / columns);
  const letter =
    row < ROW_LETTERS.length
      ? ROW_LETTERS[row]
      : `${ROW_LETTERS[Math.floor(row / ROW_LETTERS.length) - 1]}${ROW_LETTERS[row % ROW_LETTERS.length]}`;
  return { row: letter, number: (index % columns) + 1, code: `${letter}${(index % columns) + 1}` };
}
