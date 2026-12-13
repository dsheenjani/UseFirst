import { FormField } from '../common/Common.jsx';
import styles from './QuantityInput.module.css';

const unitsByBase = { g: ['g', 'kg'], ml: ['ml', 'l'], pcs: ['pcs'] };

export default function QuantityInput({ id, label = 'Quantity', baseUnit, quantity, unit, onChange, error, disabled = false }) {
  const units = unitsByBase[baseUnit] ?? ['g'];
  const selectedUnit = units.includes(unit) ? unit : units[0];
  return (
    <FormField label={label} htmlFor={id} error={error}>
      <div className={styles.group}>
        <input
          id={id}
          type="number"
          min="0"
          step="any"
          inputMode="decimal"
          value={quantity}
          disabled={disabled || !baseUnit}
          onChange={(event) => onChange({ quantity: event.target.value, unit: selectedUnit })}
          aria-invalid={Boolean(error)}
          required
        />
        <select
          aria-label={`${label} unit`}
          value={selectedUnit}
          disabled={disabled || !baseUnit}
          onChange={(event) => onChange({ quantity, unit: event.target.value })}
        >
          {units.map((item) => <option value={item} key={item}>{item}</option>)}
        </select>
      </div>
    </FormField>
  );
}
