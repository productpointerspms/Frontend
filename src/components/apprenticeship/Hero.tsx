import Image from "next/image";
import styles from "./apprenticeship.module.css";

export default function Hero() {
  return (
    <section className={styles.hero} aria-labelledby="apprenticeship-hero-title">
      <Image src="/images/ppip/hero.png" alt="" fill priority sizes="100vw" className={styles.heroBg} />
      <div className={styles.heroOverlay} aria-hidden="true" />
      <div className={`${styles.container} ${styles.heroInner}`}>
        <p className={styles.heroBadge}>PRODUCTPOINTERS APPRENTICESHIP PROGRAMME</p>
        <h1 id="apprenticeship-hero-title" className={styles.heroTitle}>Turn Your Knowledge Into <em>Practical Experience.</em></h1>
        <p className={styles.heroText}>Move beyond the basics. Gain hands-on experience in your chosen technology or digital discipline. Work on practical projects, collaborate with professionals, receive expert mentorship and build a portfolio that demonstrates your skills and prepares you for real-world opportunities.</p>
        <div className={styles.heroActions}>
          <a href="#pricing" className={styles.button}>Apply for the Apprenticeship</a>
          <a href="#tracks" className={styles.buttonOutline}>Explore the Tracks</a>
        </div>
        <p className={styles.heroFacts}>12 Weeks | 8 Specialized Tracks | 100% Online</p>
      </div>
    </section>
  );
}
