import styles from './BarList.module.css';

export default function BarList({ title, items, labelKey, emptyLabel = 'No data yet.' }) {
  const max = Math.max(1, ...items.map((item) => item.count));
  return (
    <section className={styles.panel}>
      <h2>{title}</h2>
      {items.length === 0 ? <p className={styles.empty}>{emptyLabel}</p> : (
        <ul className={styles.list}>
          {items.map((item) => (
            <li key={item[labelKey]}>
              <span className={styles.label}>{String(item[labelKey]).replaceAll('_', ' ')}</span>
              <span className={styles.track} aria-hidden="true"><span style={{ width: `${Math.max(4, item.count / max * 100)}%` }} /></span>
              <strong>{item.count}</strong>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
