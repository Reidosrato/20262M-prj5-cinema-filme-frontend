"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { finalizarPagamento } from "@/lib/ingresso-api";
import type { ApiReserva } from "@/lib/ingresso-api";
import { CheckoutStepper } from "./checkout-stepper";
import { CinemaHeader } from "./cinema-header";

type ReservaDraft = {
  sessaoId: number;
  filmeTitulo: string;
  salaNome: string;
  salaTipo: string;
  startsAt: string;
  vinculos: Array<{
    assentoReservaId: number;
    assentoId: number;
    code: string;
    precoId: number;
    precoDescricao: string;
    valor: number;
  }>;
};

type FormErrors = Partial<
  Record<"nome" | "email" | "cpf" | "cartao" | "validade" | "cvv", string>
>;

function isValidCpf(raw: string): boolean {
  const digits = raw.replace(/\D/g, "");
  if (digits.length !== 11 || /^(\d)\1{10}$/.test(digits)) return false;

  let sum = 0;
  for (let i = 0; i < 9; i++) sum += Number(digits[i]) * (10 - i);
  let check1 = (sum * 10) % 11;
  if (check1 === 10) check1 = 0;
  if (check1 !== Number(digits[9])) return false;

  sum = 0;
  for (let i = 0; i < 10; i++) sum += Number(digits[i]) * (11 - i);
  let check2 = (sum * 10) % 11;
  if (check2 === 10) check2 = 0;
  return check2 === Number(digits[10]);
}

function isValidCardNumber(raw: string): boolean {
  const digits = raw.replace(/\D/g, "");
  if (digits.length < 13 || digits.length > 19 || /^(\d)\1+$/.test(digits)) {
    return false;
  }
  let sum = 0;
  let shouldDouble = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let digit = Number(digits[i]);
    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    shouldDouble = !shouldDouble;
  }
  return sum % 10 === 0;
}

function isValidExpiry(raw: string): boolean {
  const match = raw.match(/^(0[1-9]|1[0-2])\/(\d{2})$/);
  if (!match) return false;
  const month = Number(match[1]);
  const year = 2000 + Number(match[2]);
  const now = new Date();
  const exp = new Date(year, month, 0, 23, 59, 59);
  return exp >= now;
}

function formatCpf(value: string) {
  const d = value.replace(/\D/g, "").slice(0, 11);
  return d
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d{1,2})$/, "$1-$2");
}

function formatCard(value: string) {
  return value
    .replace(/\D/g, "")
    .slice(0, 16)
    .replace(/(\d{4})(?=\d)/g, "$1 ");
}

function formatExpiry(value: string) {
  const d = value.replace(/\D/g, "").slice(0, 4);
  if (d.length <= 2) return d;
  return `${d.slice(0, 2)}/${d.slice(2)}`;
}

export function PaymentPage({ reserva }: { reserva: ApiReserva }) {
  const router = useRouter();
  const [draft, setDraft] = useState<ReservaDraft | null>(null);
  const [metodo, setMetodo] = useState<"credito" | "debito" | "pix">("credito");

  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [cpf, setCpf] = useState("");
  const [cartao, setCartao] = useState("");
  const [validade, setValidade] = useState("");
  const [cvv, setCvv] = useState("");
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitError, setSubmitError] = useState("");
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    const raw = window.sessionStorage.getItem("cinema_ingresso_reserva");
    if (raw) {
      setDraft(JSON.parse(raw) as ReservaDraft);
    }
  }, []);

  const total =
    draft?.vinculos.reduce((acc, item) => acc + Number(item.valor ?? 0), 0) ?? 0;

  function validateForm(): boolean {
    const nextErrors: FormErrors = {};

    const cleanName = nome.trim();
    const parts = cleanName.split(/\s+/);
    if (
      parts.length < 2 ||
      cleanName.length < 5 ||
      !/^[A-Za-zÀ-ÖØ-öø-ÿ\s]+$/.test(cleanName) ||
      /(.)\1{2,}/i.test(cleanName)
    ) {
      nextErrors.nome = "Informe nome e sobrenome válidos (apenas letras).";
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) {
      nextErrors.email = "Informe um e-mail válido (ex.: nome@dominio.com).";
    }

    if (!isValidCpf(cpf)) {
      nextErrors.cpf = "Informe um CPF válido com 11 dígitos.";
    }

    if (metodo === "credito" || metodo === "debito") {
      if (!isValidCardNumber(cartao)) {
        nextErrors.cartao = "Número de cartão inválido.";
      }
      if (!isValidExpiry(validade)) {
        nextErrors.validade = "Validade inválida ou expirada (MM/AA).";
      }
      if (!/^\d{3,4}$/.test(cvv)) {
        nextErrors.cvv = "CVV deve ter 3 ou 4 dígitos.";
      }
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  function handleConfirmPayment() {
    if (!draft) return;
    setSubmitError("");
    if (!validateForm()) return;

    startTransition(async () => {
      try {
        const confirmed = await finalizarPagamento(
          reserva.reserva_id,
          draft.vinculos.map((v) => ({
            assentoReservaId: v.assentoReservaId,
            precoId: v.precoId,
          })),
        );

        window.sessionStorage.setItem(
          "cinema_ingresso_confirmed",
          JSON.stringify({
            ...draft,
            reservaId: reserva.reserva_id,
            metodo,
            total,
            clienteNome: nome.trim(),
            tickets: confirmed.tickets,
          }),
        );
        window.sessionStorage.removeItem("cinema_ingresso_cart");
        router.push(`/pedido-confirmado?reservaId=${reserva.reserva_id}`);
      } catch (err) {
        setSubmitError(
          err instanceof Error
            ? err.message
            : "Erro ao confirmar pagamento e emitir ingressos.",
        );
      }
    });
  }

  const assentoCodes = draft?.vinculos.map((v) => v.code).join(", ") ?? "—";

  return (
    <main className="cinema-page min-h-screen">
      <CinemaHeader />
      <CheckoutStepper currentStep={5} />

      <div className="film-detail-content">
        <Link className="back-link" href="/carrinho">
          <ArrowLeft aria-hidden="true" size={16} />
          Voltar
        </Link>

        <h1>Checkout</h1>

        <div className="checkout-grid">
          <div style={{ display: "grid", gap: "1.25rem" }}>
            <div className="checkout-card">
              <h3>Dados do Cliente</h3>
              <div className="form-grid-2">
                <div className="field-group">
                  <label htmlFor="cliente-nome">Nome completo *</label>
                  <input
                    className={`field-input ${errors.nome ? "invalid" : ""}`}
                    id="cliente-nome"
                    onChange={(e) => setNome(e.target.value)}
                    placeholder="Ex.: Ana Paula Silva"
                    type="text"
                    value={nome}
                  />
                  {errors.nome && <span className="field-error">{errors.nome}</span>}
                </div>

                <div className="field-group">
                  <label htmlFor="cliente-email">E-mail *</label>
                  <input
                    className={`field-input ${errors.email ? "invalid" : ""}`}
                    id="cliente-email"
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="ana@email.com"
                    type="email"
                    value={email}
                  />
                  {errors.email && (
                    <span className="field-error">{errors.email}</span>
                  )}
                </div>

                <div className="field-group">
                  <label htmlFor="cliente-cpf">CPF *</label>
                  <input
                    className={`field-input ${errors.cpf ? "invalid" : ""}`}
                    id="cliente-cpf"
                    onChange={(e) => setCpf(formatCpf(e.target.value))}
                    placeholder="000.000.000-00"
                    type="text"
                    value={cpf}
                  />
                  {errors.cpf && <span className="field-error">{errors.cpf}</span>}
                </div>
              </div>
            </div>

            <div className="checkout-card">
              <h3>Forma de Pagamento</h3>

              <div className="payment-method-tabs" role="tablist">
                {[
                  { id: "credito", label: "Crédito" },
                  { id: "debito", label: "Débito" },
                  { id: "pix", label: "PIX" },
                ].map((tab) => (
                  <button
                    aria-selected={metodo === tab.id}
                    className={`payment-method-btn ${metodo === tab.id ? "active" : ""}`}
                    key={tab.id}
                    onClick={() => {
                      setMetodo(tab.id as "credito" | "debito" | "pix");
                      setErrors({});
                    }}
                    role="tab"
                    type="button"
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {metodo === "pix" ? (
                <div style={{ textAlign: "center", padding: "1rem 0" }}>
                  <div
                    aria-hidden="true"
                    style={{
                      width: 112,
                      height: 112,
                      margin: "0 auto 0.85rem",
                      borderRadius: 12,
                      background: "#dce5e1",
                      display: "grid",
                      gridTemplateColumns: "repeat(4, 1fr)",
                      gap: 6,
                      padding: 16,
                    }}
                  >
                    {Array.from({ length: 16 }).map((_, idx) => (
                      <span
                        key={idx}
                        style={{
                          borderRadius: 3,
                          background:
                            [0, 1, 2, 4, 5, 7, 10, 11, 12, 14].includes(idx)
                              ? "#4b615b"
                              : "transparent",
                        }}
                      />
                    ))}
                  </div>
                  <strong style={{ display: "block", fontSize: "0.92rem" }}>
                    QR Code PIX
                  </strong>
                  <p style={{ fontSize: "0.8rem", color: "#686e6a", margin: "0.25rem 0 0.75rem" }}>
                    Escaneie com seu banco. O código expira em 10 minutos.
                  </p>
                  <code
                    style={{
                      display: "inline-block",
                      background: "#dce5e1",
                      color: "#162421",
                      padding: "0.45rem 0.9rem",
                      borderRadius: 8,
                      fontSize: "0.8rem",
                    }}
                  >
                    00020126...CINEPLAT...{total.toFixed(2).replace(".", ",")}
                  </code>
                </div>
              ) : (
                <div style={{ display: "grid", gap: "1rem" }}>
                  <div className="field-group">
                    <label htmlFor="card-number">Número do cartão *</label>
                    <input
                      className={`field-input ${errors.cartao ? "invalid" : ""}`}
                      id="card-number"
                      onChange={(e) => setCartao(formatCard(e.target.value))}
                      placeholder="0000 0000 0000 0000"
                      type="text"
                      value={cartao}
                    />
                    {errors.cartao && (
                      <span className="field-error">{errors.cartao}</span>
                    )}
                  </div>

                  <div className="form-grid-2">
                    <div className="field-group">
                      <label htmlFor="card-expiry">Validade *</label>
                      <input
                        className={`field-input ${errors.validade ? "invalid" : ""}`}
                        id="card-expiry"
                        onChange={(e) => setValidade(formatExpiry(e.target.value))}
                        placeholder="MM/AA"
                        type="text"
                        value={validade}
                      />
                      {errors.validade && (
                        <span className="field-error">{errors.validade}</span>
                      )}
                    </div>

                    <div className="field-group">
                      <label htmlFor="card-cvv">CVV *</label>
                      <input
                        className={`field-input ${errors.cvv ? "invalid" : ""}`}
                        id="card-cvv"
                        onChange={(e) =>
                          setCvv(e.target.value.replace(/\D/g, "").slice(0, 4))
                        }
                        placeholder="123"
                        type="text"
                        value={cvv}
                      />
                      {errors.cvv && (
                        <span className="field-error">{errors.cvv}</span>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          <aside className="checkout-card">
            <h3>Revisão Final</h3>
            <strong style={{ display: "block" }}>
              {draft?.filmeTitulo ?? "Sessão"}
            </strong>
            <span
              style={{
                display: "block",
                fontSize: "0.82rem",
                color: "#686e6a",
                marginTop: "0.2rem",
              }}
            >
              {draft?.salaNome} — {draft?.salaTipo}
            </span>
            <span
              style={{
                display: "block",
                fontSize: "0.82rem",
                color: "#686e6a",
                marginBottom: "1rem",
              }}
            >
              Assentos: {assentoCodes}
            </span>

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                fontSize: "0.9rem",
                color: "#686e6a",
                padding: "0.85rem 0",
                borderTop: "1px solid #ece7dc",
                borderBottom: "1px solid #ece7dc",
              }}
            >
              <span>Ingressos</span>
              <span>R$ {total.toFixed(2).replace(".", ",")}</span>
            </div>

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                margin: "1.1rem 0 1.25rem",
              }}
            >
              <strong>Total</strong>
              <strong style={{ fontSize: "1.25rem", color: "#d96b43" }}>
                R$ {total.toFixed(2).replace(".", ",")}
              </strong>
            </div>

            {submitError && (
              <p className="field-error" role="alert" style={{ marginBottom: "0.75rem" }}>
                {submitError}
              </p>
            )}

            <button
              className="button button-primary"
              disabled={isPending || !draft}
              onClick={handleConfirmPayment}
              style={{ width: "100%", justifyContent: "center" }}
              type="button"
            >
              {isPending ? "Processando..." : "Confirmar e Pagar"}
            </button>

            <p
              style={{
                textAlign: "center",
                fontSize: "0.75rem",
                color: "#8c918d",
                margin: "0.65rem 0 0",
              }}
            >
              Pagamento protegido e criptografado
            </p>
          </aside>
        </div>
      </div>
    </main>
  );
}