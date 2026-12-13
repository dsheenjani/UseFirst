import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import styles from './StepsEditor.module.css';

export default function StepsEditor({ steps, onChange }) {
  function move(index, offset) {
    const updated = [...steps];
    const next = index + offset;
    [updated[index], updated[next]] = [updated[next], updated[index]];
    onChange(updated);
  }
  return (
    <section className={styles.editor} aria-label="Recipe steps">
      {steps.map((step, index) => (
        <div className={styles.row} key={`step-${index}`}>
          <span className={styles.number}>{index + 1}</span>
          <textarea aria-label={`Step ${index + 1}`} minLength={3} maxLength={500} rows="2" value={step} onChange={(event) => onChange(steps.map((value, current) => current === index ? event.target.value : value))} />
          <div className={styles.actions}>
            <button type="button" aria-label={`Move step ${index + 1} up`} disabled={index === 0} onClick={() => move(index, -1)}><ArrowUp size={17} /></button>
            <button type="button" aria-label={`Move step ${index + 1} down`} disabled={index === steps.length - 1} onClick={() => move(index, 1)}><ArrowDown size={17} /></button>
            <button type="button" aria-label={`Remove step ${index + 1}`} disabled={steps.length <= 1} onClick={() => onChange(steps.filter((_, current) => current !== index))}><Trash2 size={17} /></button>
          </div>
        </div>
      ))}
      <button className="button button-secondary" type="button" disabled={steps.length >= 30} onClick={() => onChange([...steps, ''])}><Plus size={17} />Add step</button>
    </section>
  );
}
