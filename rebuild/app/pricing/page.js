import PricingArm from "./PricingArm";
import PlanCarousel from "./PlanCarousel";
import PricingBottomFade from "./PricingBottomFade";
import PricingHero from "./PricingHero";
import { PLANS } from "./vayn-plans.mjs";
import Link from "next/link";
import styles from "./pricing.module.css";

export const metadata = {
  title: "Pricing — Codebanas",
  description: "Compare Banas plans for custom faces, voice messages, overhead notes, treats and storage.",
};

function CheckIcon() {
  return <span className={styles.iconCheck} aria-hidden="true" />;
}

function ArrowIcon() {
  return <span className={styles.arrow} aria-hidden="true" />;
}

export default function PricingPage() {
  return (
    <main className={styles.page} data-pricing-page="">
      <Link href="/ar" className={styles.backButton} data-pricing-back="" aria-label="Back to Banas" title="Back to Banas">
        <span className={styles.backIcon} aria-hidden="true" />
      </Link>
      <div className={styles.container}>
        <PricingHero />

        <div className={styles.cardsGroup} data-pricing-group="">
          <PlanCarousel names={PLANS.map((plan) => plan.name)}>
          {PLANS.map((plan) => (
            <div key={plan.id} className={styles.slide}>
              <article
                data-plan={plan.id}
                className={`${styles.card} ${plan.featured ? styles.cardFeatured : ""}`}
              >
                {plan.id !== "free" && (
                  <span className={styles.planSymbol} data-plan={plan.id} data-plan-symbol="" aria-hidden="true" />
                )}
                <header className={styles.header}>
                  <div className={styles.planNameRow}>
                    <h2 className={styles.planName}>{plan.name}</h2>
                    {plan.popular && <span className={styles.popularPill}>MOST POPULAR</span>}
                  </div>
                  <p className={styles.subtitle}>{plan.subtitle}</p>
                </header>

                <div className={styles.priceRow}>
                  <span className={styles.price}>{plan.price}</span>
                  {plan.cadence && <span className={styles.cadence}>{plan.cadence}</span>}
                </div>

                {plan.id === "free" ? (
                  <button
                    type="button"
                    className={`${styles.cta} ${styles[`cta_${plan.variant}`]}`}
                  >
                    <span>{plan.cta}</span>
                    <ArrowIcon />
                  </button>
                ) : (
                  <Link
                    href={`/checkout?plan=${plan.id}`}
                    className={`${styles.cta} ${styles[`cta_${plan.variant}`]}`}
                  >
                    <span>{plan.cta}</span>
                    <ArrowIcon />
                  </Link>
                )}

                <div className={styles.featuresSection}>
                  <ul className={styles.featuresList}>
                    {plan.features.map((feature, index) => {
                      const isObj = typeof feature === "object" && feature !== null;
                      return (
                        <li key={index} className={styles.featureItem}>
                          <CheckIcon />
                          <span>
                            {isObj ? (
                              <>
                                {feature.text}
                                <strong className={styles.featureBold}>{feature.bold}</strong>
                              </>
                            ) : (
                              feature
                            )}
                          </span>
                        </li>
                      );
                    })}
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
      </div>
      <PricingBottomFade />
      <PricingArm />
    </main>
  );
}
