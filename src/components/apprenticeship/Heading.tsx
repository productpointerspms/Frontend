import type { ReactNode } from "react";
import styles from "./apprenticeship.module.css";

/** Eyebrow + section title. `id` labels the section via aria-labelledby. */
export default function Heading({ id, eyebrow, children, large = false }: { id: string; eyebrow: string; children: ReactNode; large?: boolean }) {
  return (
    <>
      <p className={styles.eyebrow}>{eyebrow}</p>
      <h2 id={id} className={large ? styles.h2Lg : styles.h2}>{children}</h2>
    </>
  );
}
