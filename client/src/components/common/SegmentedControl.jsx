import styles from './SegmentedControl.module.css';

export default function SegmentedControl({ label, options, value, onChange, name = 'segment' }) {
  return (
    <div className={styles.control} role="radiogroup" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={value === option.value}
          tabIndex={value === option.value ? 0 : -1}
          className={value === option.value ? styles.selected : ''}
          onClick={() => onChange(option.value)}
          onKeyDown={(event) => {
            if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
            event.preventDefault();
            const current = options.findIndex((item) => item.value === value);
            const delta = event.key === 'ArrowRight' ? 1 : -1;
            const next = options[(current + delta + options.length) % options.length];
            onChange(next.value);
            document.getElementById(`${name}-${next.value}`)?.focus();
          }}
          id={`${name}-${option.value}`}
        >{option.label}</button>
      ))}
    </div>
  );
}
