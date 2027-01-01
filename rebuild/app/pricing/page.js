import PlanCarousel from "./PlanCarousel";
import { PLANS } from "./vayn-plans.mjs";
import Link from "next/link";
import styles from "./pricing.module.css";

export const metadata = {
  title: "Pricing — Codebanas",
  description: "Compare Vayn plans for custom faces, voice messages, overhead notes, treats and storage.",
};

function CheckIcon() {
  return (
    <svg className={styles.iconCheck} width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M3 8.5L6.25 11.75L13 4.5" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ArrowIcon() {
  return (
    <svg className={styles.arrow} width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M3 8H13M9.5 4.5L13 8L9.5 11.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function PricingPage() {
  return (
    <main className={styles.page}>
      <div className={styles.container}>
        <div className={styles.topRow}>
          <Link href="/ar" className={styles.backLink}>
            ← Back to Vayn
          </Link>
        </div>

        <PlanCarousel names={PLANS.map((plan) => plan.name)}>
          {PLANS.map((plan) => (
            <div key={plan.id} className={styles.slide}>
              <article
                data-plan={plan.id}
                className={`${styles.card} ${plan.featured ? styles.cardFeatured : ""}`}
              >
                <header className={styles.header}>
                  <h2 className={styles.planName}>{plan.name}</h2>
                  <p className={styles.subtitle}>{plan.subtitle}</p>
                </header>

                <div className={styles.priceRow}>
                  <span className={styles.price}>{plan.price}</span>
                  {plan.cadence && <span className={styles.cadence}>{plan.cadence}</span>}
                </div>

                <p className={styles.note}>{plan.note}</p>

                <button
                  type="button"
                  className={`${styles.cta} ${styles[`cta_${plan.variant}`]}`}
                >
                  <span>{plan.cta}</span>
                  <ArrowIcon />
                </button>

                <div className={styles.featuresSection}>
                  <p className={styles.featuresLabel}>YOU&apos;LL GET</p>
                  <ul className={styles.featuresList}>
                    {plan.features.map((feature) => (
                      <li key={feature} className={styles.featureItem}>
                        <CheckIcon />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </article>
            </div>
          ))}
        </PlanCarousel>

        <p className={styles.footerNote}>
          Prices in USD. Local taxes may apply at checkout.
        </p>
      </div>
    </main>
  );
}
