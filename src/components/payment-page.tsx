"use client";

import { ArrowLeft, Clock3, CreditCard, QrCode, ShieldCheck } from "lucide-react";
import { useEffect, useState, useTransition, type FormEvent } from "react";
import { cancelarReservaAction, pagarPedidoAction } from "@/app/ingresso-actions";
import {
  cartTotal,
  foodKey,
  foodTotal,
  formatBRL,
  formatSessionDate,
  formatSessionTime,
  ingressoRoutes,
  ingressoStorage,
  type FoodCartItem,
  type ReservaState,
} from "@/lib/ingresso-shared";
import { CheckoutStepper } from "./checkout-stepper";
import { CinemaHeader } from "./cinema-header";

type PayMethod = "credito" | "debito" | "pix";

const PAY_METHODS: Array<{ key: PayMethod; label: string }> = [
  { key: "credito", label: "Crédito" },
  { key: "debito", label: "Débito" },
  { key: "pix", label: "PIX" },
];

type FormErrors = Partial<Record<"nome" | "email" | "cartao" | "validade" | "cvv", string>>;

function onlyDigits(value: string) {
  return value.replace(/\D/g, "");
}

function formatCountdown(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export function PaymentPage() {
  const [reserva, setReserva] = useState<ReservaState | null>(null);
  const [food, setFood] = useState<FoodCartItem[]>([]);
  const [ticketsPendentes, setTicketsPendentes] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [method, setMethod] = useState<PayMethod>("credito");
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [cpf, setCpf] = useState("");
  const [cartao, setCartao] = useState("");
  const [validade, setValidade] = useState("");
  const [cvv, setCvv] = useState("");
  const [errors, setErrors] = useState<FormErrors>({});
  const [apiError, setApiError] = useState("");
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    const storedReserva = ingressoStorage.getReserva();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- leitura única do sessionStorage
    setReserva(storedReserva);
    setFood(ingressoStorage.getFood());
    // Ingressos no carrinho sem reserva: precisa finalizar no carrinho primeiro.
    setTicketsPendentes(!storedReserva && (ingressoStorage.getCart()?.items.length ?? 0) > 0);
    setLoaded(true);
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const remainingMs = reserva ? new Date(reserva.bloqueadoAte).getTime() - now : 0;
  const expired = Boolean(reserva) && remainingMs <= 0;
  const ticketsSubtotal = reserva ? cartTotal(reserva.items) : 0;
  const total = ticketsSubtotal + foodTotal(food);
  const hasOrder = Boolean(reserva) || food.length > 0;

  function validate(): FormErrors {
    const next: FormErrors = {};
    if (!nome.trim()) next.nome = "Informe o nome completo.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      next.email = "Informe um e-mail válido.";
    }
    if (method !== "pix") {
      const digits = onlyDigits(cartao);
      if (digits.length < 13 || digits.length > 19) next.cartao = "Número do cartão inválido.";
      if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(validade.trim())) next.validade = "Use MM/AA.";
      if (!/^\d{3,4}$/.test(cvv.trim())) next.cvv = "CVV inválido.";
    }
    return next;
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!hasOrder || expired) return;
    const formErrors = validate();
    setErrors(formErrors);
    setApiError("");
    if (Object.keys(formErrors).length > 0) return;

    startTransition(async () => {
      const result = await pagarPedidoAction({
        ingresso: reserva
          ? {
              reservaId: reserva.reservaId,
              sessaoId: reserva.sessaoId,
              itens: reserva.vinculos.map((vinculo) => {
                const item = reserva.items.find((i) => i.assentoId === vinculo.assentoId);
                return { assentoReservaId: vinculo.assentoReservaId, precoId: item?.precoId ?? 0 };
              }),
            }
          : undefined,
        alimentacao: food.map((item) => ({
          kind: item.kind ?? "produto",
          id: item.id,
          quantity: item.quantity,
        })),
      });
      if (!result.ok) {
        setApiError(result.message);
        return;
      }
      const ingresso = reserva ? { ...reserva, tickets: result.tickets } : null;

      ingressoStorage.setPedido({
        ingresso,
        alimentacao: food,
        pedidoAlimentacaoId: result.pedidoAlimentacaoId,
        formaPagamento: PAY_METHODS.find((m) => m.key === method)?.label ?? method,
        total,
        confirmadoEm: new Date().toISOString(),
      });
      ingressoStorage.clearReserva();
      ingressoStorage.clearCart();
      ingressoStorage.clearFood();
      window.location.assign(ingressoRoutes.pedidoConfirmado);
    });
  }

  function handleCancel() {
    startTransition(async () => {
      if (reserva) {
        await cancelarReservaAction(reserva.reservaId);
        ingressoStorage.clearReserva();
      }
      window.location.assign(ingressoRoutes.carrinho);
    });
  }

  function chooseSeatsAgain() {
    if (!reserva) return;
    ingressoStorage.clearReserva();
    window.location.assign(ingressoRoutes.assentos(reserva.filmeId, reserva.sessaoId));
  }

  return (
    <main className="cinema-page ingresso-page min-h-screen">
      <CinemaHeader />
      {(reserva || ticketsPendentes) && <CheckoutStepper currentStep={5} />}

      <div className="checkout-content">
        <button
          className="back-link text-button"
          disabled={isPending}
          onClick={handleCancel}
          type="button"
        >
          <ArrowLeft aria-hidden="true" size={16} />
          Voltar ao carrinho
        </button>

        <div className="ingresso-heading">
          <h1>Pagamento</h1>
          {reserva && !expired && (
            <p className="inline-icon">
              <Clock3 aria-hidden="true" size={13} />
              Assentos reservados por mais{" "}
              <strong className="mono">{formatCountdown(remainingMs)}</strong>
            </p>
          )}
        </div>

        {!loaded ? null : ticketsPendentes || !hasOrder ? (
          <div className="checkout-empty">
            <CreditCard aria-hidden="true" size={26} />
            <h2>{ticketsPendentes ? "Reserva não gerada" : "Nenhum pedido em andamento"}</h2>
            <p>Finalize o pedido no carrinho para seguir para o pagamento.</p>
            <a className="button button-primary" href={ingressoRoutes.carrinho}>
              Ir para o carrinho
            </a>
          </div>
        ) : reserva && expired ? (
          <div className="checkout-empty">
            <Clock3 aria-hidden="true" size={26} />
            <h2>O tempo para pagamento expirou</h2>
            <p>Os assentos foram liberados. Escolha os assentos novamente para continuar.</p>
            <button className="button button-primary" onClick={chooseSeatsAgain} type="button">
              Escolher assentos
            </button>
          </div>
        ) : (
          <form noValidate onSubmit={handleSubmit}>
            {(apiError || Object.keys(errors).length > 0) && (
              <p className="checkout-alert" role="alert">
                {apiError || "Preencha corretamente os campos destacados antes de continuar."}
              </p>
            )}

            <div className="checkout-grid">
              <div className="checkout-stack">
                <section className="checkout-card" aria-labelledby="pay-customer-title">
                  <h2 id="pay-customer-title">Dados do Cliente</h2>
                  <div className="form-grid">
                    <label className="form-field">
                      Nome completo *
                      <input
                        aria-invalid={Boolean(errors.nome)}
                        autoComplete="name"
                        onChange={(e) => setNome(e.target.value)}
                        placeholder="João da Silva"
                        value={nome}
                      />
                    </label>
                    <label className="form-field">
                      E-mail *
                      <input
                        aria-invalid={Boolean(errors.email)}
                        autoComplete="email"
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="joao@email.com"
                        type="email"
                        value={email}
                      />
                    </label>
                    <label className="form-field">
                      CPF
                      <input
                        inputMode="numeric"
                        onChange={(e) => setCpf(e.target.value)}
                        placeholder="000.000.000-00"
                        value={cpf}
                      />
                    </label>
                  </div>
                </section>

                <section className="checkout-card" aria-labelledby="pay-method-title">
                  <h2 id="pay-method-title">Forma de Pagamento</h2>
                  <div className="pay-methods" role="radiogroup" aria-label="Forma de pagamento">
                    {PAY_METHODS.map(({ key, label }) => (
                      <button
                        aria-checked={method === key}
                        className={`pay-method ${method === key ? "active" : ""}`}
                        key={key}
                        onClick={() => setMethod(key)}
                        role="radio"
                        type="button"
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  {method === "pix" ? (
                    <div className="pix-box">
                      <div className="qr-placeholder">
                        <QrCode aria-hidden="true" size={64} />
                      </div>
                      <strong>QR Code PIX</strong>
                      <span>O pagamento é confirmado ao clicar em “Confirmar e Pagar”.</span>
                    </div>
                  ) : (
                    <div className="form-grid">
                      <label className="form-field wide">
                        Número do cartão
                        <input
                          aria-invalid={Boolean(errors.cartao)}
                          autoComplete="off"
                          inputMode="numeric"
                          onChange={(e) => setCartao(e.target.value)}
                          placeholder="0000 0000 0000 0000"
                          value={cartao}
                        />
                      </label>
                      <label className="form-field">
                        Validade
                        <input
                          aria-invalid={Boolean(errors.validade)}
                          autoComplete="off"
                          onChange={(e) => setValidade(e.target.value)}
                          placeholder="MM/AA"
                          value={validade}
                        />
                      </label>
                      <label className="form-field">
                        CVV
                        <input
                          aria-invalid={Boolean(errors.cvv)}
                          autoComplete="off"
                          inputMode="numeric"
                          onChange={(e) => setCvv(e.target.value)}
                          placeholder="000"
                          value={cvv}
                        />
                      </label>
                    </div>
                  )}
                </section>
              </div>

              <aside className="checkout-card sticky" aria-labelledby="pay-review-title">
                <h2 id="pay-review-title">Revisão Final</h2>
                {reserva && (
                  <>
                    <div>
                      <strong>{reserva.filmeTitulo}</strong>
                      <p className="checkout-note" style={{ textAlign: "left" }}>
                        {reserva.salaNome} · {formatSessionDate(reserva.startsAt)} ·{" "}
                        {formatSessionTime(reserva.startsAt)}
                      </p>
                      <p className="checkout-note" style={{ textAlign: "left" }}>
                        Assentos:{" "}
                        <span className="mono">{reserva.items.map((i) => i.code).join(", ")}</span>
                      </p>
                    </div>
                    {reserva.items.map((item) => (
                      <div className="summary-row muted" key={item.assentoId}>
                        <span>
                          {item.code} · {item.precoDescricao}
                        </span>
                        <span className="mono">{formatBRL(item.valor)}</span>
                      </div>
                    ))}
                    <div className="summary-row muted">
                      <span>Reserva</span>
                      <span className="mono">#{reserva.reservaId}</span>
                    </div>
                  </>
                )}
                {food.length > 0 && (
                  <>
                    <strong>Alimentação</strong>
                    {food.map((item) => (
                      <div className="summary-row muted" key={foodKey(item)}>
                        <span>
                          {item.quantity}× {item.name}
                        </span>
                        <span className="mono">{formatBRL(item.price * item.quantity)}</span>
                      </div>
                    ))}
                  </>
                )}
                <div className="summary-row total">
                  <strong>Total</strong>
                  <strong className="mono">{formatBRL(total)}</strong>
                </div>
                <button
                  className="button button-primary button-block"
                  disabled={isPending}
                  type="submit"
                >
                  {isPending ? "Processando..." : "Confirmar e Pagar"}
                </button>
                <p className="checkout-note inline-icon">
                  <ShieldCheck aria-hidden="true" size={12} />
                  Pagamento simulado: os dados do cartão não são enviados nem armazenados.
                </p>
              </aside>
            </div>
          </form>
        )}
      </div>
    </main>
  );
}
