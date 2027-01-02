import { PLANS } from "../pricing/vayn-plans.mjs";
import CheckoutDancer from "./CheckoutDancer";
import CheckoutForm from "./CheckoutForm";
import styles from "./checkout.module.css";

export const metadata = {
  title: "Checkout — Codebanas",
  description: "Complete your monthly Banas subscription checkout.",
};

const STACK_LINES = ["HURRAY", "YOU'RE", "ALMOST", "THERE"];

export default async function CheckoutPage({ searchParams }) {
  const params = await searchParams;
  const requested = typeof params?.plan === "string" ? params.plan.toLowerCase() : "plus";
  const selectedPlan =
    PLANS.find((plan) => plan.id === requested) ??
    PLANS.find((plan) => plan.id === "plus");

  return (
    <main className={styles.page}>
      <div className={styles.layout}>
        <section className={styles.showcaseCol} aria-hidden="true">
          <div className={styles.repeatStack}>
            {STACK_LINES.map((line) => (
              <span key={line} className={styles.repeatWord}>
                {line}
              </span>
            ))}
          </div>
          <CheckoutDancer />
        </section>

        <CheckoutForm key={selectedPlan.id} plan={selectedPlan} />
      </div>
    </main>
  );
}
