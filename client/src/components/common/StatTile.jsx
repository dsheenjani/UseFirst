import { ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import styles from './StatTile.module.css';

export default function StatTile({ title, value, note, to, tone = 'default' }) {
  const contents = (
    <>
      <span className={styles.label}>{title}</span>
      <strong className={styles.value}>{value}</strong>
      {note && <span className={styles.note}>{note}</span>}
      {to && <ArrowUpRight size={17} className={styles.arrow} aria-hidden="true" />}
    </>
  );
  return to
    ? <Link className={`${styles.tile} ${styles[tone]}`} to={to} aria-label={`${title}: ${value}. View items`} >{contents}</Link>
    : <div className={`${styles.tile} ${styles[tone]}`}>{contents}</div>;
}
