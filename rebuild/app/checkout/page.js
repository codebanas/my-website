import Link from "next/link";
import { PLANS } from "../pricing/vayn-plans.mjs";
import CheckoutForm from "./CheckoutForm";
import styles from "./checkout.module.css";

export const metadata = {
  title: "Checkout — Codebanas",
  description: "Complete your monthly Banas subscription checkout.",
};

export default async function CheckoutPage({ searchParams }) {
  const params = await searchParams;
  const requested = typeof params?.plan === "string" ? params.plan.toLowerCase() : "plus";
  const selectedPlan =
    PLANS.find((plan) => plan.id === requested && plan.id !== "free") ??
    PLANS.find((plan) => plan.id === "plus");

  return (
    <main className={styles.page}>
      <Link href="/pricing" className={styles.backButton} aria-label="Back to Pricing" title="Back to Pricing">
        <span className={styles.backIcon} aria-hidden="true" />
      </Link>

      <div className={styles.container}>
        <header className={styles.header}>
          <h1 className={styles.title}>Checkout</h1>
          <span className={styles.planBadge}>
            Banas {selectedPlan.name} · {selectedPlan.price} / mo
          </span>
        </header>

        <CheckoutForm plan={selectedPlan} />
      </div>
    </main>
  );
}
