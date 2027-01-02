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
    PLANS.find((plan) => plan.id === requested) ??
    PLANS.find((plan) => plan.id === "plus");

  const from = params?.from === "studio" ? "studio" : "pricing";

  return (
    <main className={styles.page}>
      <CheckoutForm key={selectedPlan.id} plan={selectedPlan} plans={PLANS} from={from} />
    </main>
  );
}
