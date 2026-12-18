import Link from "next/link";
import { ChevronDown } from "lucide-react";
import Heading from "./Heading";
import { faqs } from "./content";
import styles from "./apprenticeship.module.css";

export default function FAQ() {
  return (
    <section className={styles.section} style={{ paddingTop: 0 }} aria-labelledby="faq-title">
      <div className={`${styles.container} ${styles.faqGrid}`}>
        <div>
          <Heading id="faq-title" eyebrow="FREQUENTLY ASKED QUESTIONS">Everything You Need to Know.</Heading>
          <div className={styles.stillQuestion}>
            <h3>Still have a question?</h3>
            <p>Reach out to our team. We&apos;re happy to help you understand the programme and determine whether it&apos;s the right next step for you.</p>
            <Link href="/contact" className={styles.button}>Send Message</Link>
          </div>
        </div>
        <div className={styles.faqList}>
          {faqs.map((faq, index) => (
            <details key={faq.q} className={styles.faqItem} open={index === 0}>
              <summary>{faq.q}<ChevronDown size={16} aria-hidden="true" /></summary>
              <p>{faq.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
