import PlanCarousel from "./PlanCarousel";
import Link from "next/link";
import styles from "./pricing.module.css";

export const metadata = {
  title: "Pricing — Codebanas",
  description: "Simple plans for individuals, studios, and small teams.",
};

const PLANS = [
  {
    id: "free",
    name: "Free",
    subtitle: "Just enough to get rolling",
    price: "$0",
    cadence: null,
    note: "No card. Start in seconds.",
    cta: "Try it for free",
    variant: "secondary",
    features: [
      { text: "A free set of sections", comingSoon: true, included: true },
      { text: "Free templates on every platform", included: true },
      { text: "Bookmarks and recently viewed", included: true },
      { text: "No template credits", included: false },
      { text: "No access to the full sections library", comingSoon: true, included: false },
    ],
  },
  {
    id: "pro",
    name: "Pro",
    subtitle: "Everything you need to build",
    price: "$15",
    cadence: "/month · billed quarterly",
    note: "Cancel anytime. Templates you unlock stay yours.",
    cta: "Start with Pro",
    variant: "primary",
    featured: true,
    features: [
      { text: "1 template credit every quarter", included: true },
      { text: "Unlimited sections included", comingSoon: true, included: true },
      { text: "Unused credits stack, up to 12", included: true },
      { text: "Every new section and template as it's released", included: true },
      { text: "Single-user commercial license", included: true },
      { text: "Email support", included: true },
    ],
  },
  {
    id: "ultra",
    name: "Ultra",
    subtitle: "For studios and small teams",
    price: "$45",
    cadence: "/month · billed quarterly",
    note: "Cancel anytime. Templates you unlock stay yours.",
    cta: "Go Ultra",
    variant: "accent",
    features: [
      { text: "1 template credit every month, shared by the team", included: true },
      { text: "Unused credits stack, up to 12", included: true },
      { text: "Up to 3 team members", included: true },
      { text: "Unlimited sections included", comingSoon: true, included: true },
      { text: "Early access to new templates", included: true },
      { text: "Priority support", included: true },
      { text: "Team commercial license, unlimited client projects", included: true },
    ],
  },
];

function CheckIcon() {
  return (
    <svg className={styles.iconCheck} width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M3 8.5L6.25 11.75L13 4.5" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function CrossIcon() {
  return (
    <svg className={styles.iconCross} width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M5 5L11 11M11 5L5 11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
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
                    {plan.features.map((feature, index) => (
                      <li
                        key={index}
                        className={`${styles.featureItem} ${!feature.included ? styles.featureExcluded : ""}`}
                      >
                        {feature.included ? <CheckIcon /> : <CrossIcon />}
                        <span className={styles.featureText}>
                          {feature.text}
                          {feature.comingSoon && (
                            <span className={styles.badge}>coming soon</span>
                          )}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </article>
            </div>
          ))}
        </PlanCarousel>

        <p className={styles.footerNote}>
          Prices in USD. Local taxes may apply at checkout. Secure checkout by Blink, major cards accepted.
        </p>
      </div>
    </main>
  );
}
