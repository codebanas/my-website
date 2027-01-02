import { PLANS } from "../pricing/vayn-plans.mjs";
import CheckoutDancer from "./CheckoutDancer";
import CheckoutForm from "./CheckoutForm";
import styles from "./checkout.module.css";

export const metadata = {
  title: "Checkout — Codebanas",
  description: "Complete your monthly Banas subscription checkout.",
};

const REPEAT_COUNT = 4;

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
            {Array.from({ length: REPEAT_COUNT }).map((_, index) => (
              <span key={index} className={styles.repeatWord}>
                CHECKOUT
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
