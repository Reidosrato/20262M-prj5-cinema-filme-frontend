"use client";

import { Check } from "lucide-react";

const STEPS = [
  { number: 1, label: "Sessão" },
  { number: 2, label: "Assentos" },
  { number: 3, label: "Alimentação" },
  { number: 4, label: "Carrinho" },
  { number: 5, label: "Pagamento" },
];

export function CheckoutStepper({ currentStep }: { currentStep: 2 | 4 | 5 }) {
  return (
    <nav aria-label="Progresso da compra" className="checkout-stepper">
      {STEPS.map((step, index) => {
        const isDone = step.number < currentStep;
        const isActive = step.number === currentStep;
        return (
          <div
            key={step.number}
            style={{ display: "inline-flex", alignItems: "center", gap: "0.65rem" }}
          >
            <div
              className={`stepper-item ${isDone ? "done" : ""} ${isActive ? "active" : ""}`}
            >
              <span className="stepper-circle">
                {isDone ? <Check aria-hidden="true" size={14} /> : step.number}
              </span>
              <span>{step.label}</span>
            </div>
            {index < STEPS.length - 1 && (
              <span className={`stepper-line ${isDone ? "done" : ""}`} />
            )}
          </div>
        );
      })}
    </nav>
  );
}