import { Check } from "lucide-react";

const STEPS = [
  { number: 1, label: "Sessão" },
  { number: 2, label: "Assentos" },
  { number: 3, label: "Alimentação" },
  { number: 4, label: "Carrinho" },
  { number: 5, label: "Pagamento" },
];

/** currentStep 6 marca todas as etapas como concluídas (pedido confirmado). */
export function CheckoutStepper({
  currentStep,
}: {
  currentStep: 2 | 3 | 4 | 5 | 6;
}) {
  return (
    <nav aria-label="Progresso da compra" className="checkout-stepper">
      {STEPS.map((step, index) => {
        const isDone = step.number < currentStep;
        const isActive = step.number === currentStep;
        return (
          <div className="stepper-step" key={step.number}>
            <div
              aria-current={isActive ? "step" : undefined}
              className={`stepper-item ${isDone ? "done" : ""} ${isActive ? "active" : ""}`}
            >
              <span className="stepper-circle">
                {isDone ? <Check aria-hidden="true" size={13} /> : step.number}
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
