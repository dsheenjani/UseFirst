import { useId } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import IngredientPicker from './IngredientPicker.jsx';
import QuantityInput from './QuantityInput.jsx';
import styles from './IngredientRowsEditor.module.css';

function IngredientRow({ row, index, rows, onChange, onRemove }) {
  const prefix = useId();
  return (
    <div className={styles.row}>
      <IngredientPicker
        id={`${prefix}-ingredient`}
        value={row.ingredient}
        onChange={(ingredient) => onChange(index, { ...row, ingredient, unit: ingredient?.baseUnit ?? row.unit })}
        label={`Ingredient ${index + 1}`}
      />
      <QuantityInput
        id={`${prefix}-quantity`}
        baseUnit={row.ingredient?.baseUnit}
        label="Amount"
        quantity={row.quantity}
        unit={row.unit}
        onChange={(value) => onChange(index, { ...row, ...value })}
      />
      <button className={styles.remove} type="button" aria-label={`Remove ingredient ${index + 1}`} disabled={rows.length <= 1} onClick={() => onRemove(index)}><Trash2 size={18} /></button>
    </div>
  );
}

export default function IngredientRowsEditor({ rows, onChange }) {
  function update(index, row) {
    onChange(rows.map((item, current) => current === index ? row : item));
  }
  function remove(index) {
    onChange(rows.filter((_, current) => current !== index));
  }
  return (
    <section className={styles.editor} aria-label="Recipe ingredients">
      {rows.map((row, index) => <IngredientRow key={row.key} row={row} index={index} rows={rows} onChange={update} onRemove={remove} />)}
      <button className="button button-secondary" type="button" disabled={rows.length >= 30} onClick={() => onChange([...rows, { key: `${Date.now()}-${rows.length}`, ingredient: null, quantity: '', unit: 'g' }])}><Plus size={17} />Add ingredient</button>
    </section>
  );
}
