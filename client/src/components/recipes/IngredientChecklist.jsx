import { Check, CircleHelp, MinusCircle, X } from 'lucide-react';
import formatQuantity from '../../utils/formatQuantity.js';
import styles from './IngredientChecklist.module.css';

const stateCopy = {
  enough: ['Enough', Check],
  partial: ['Partly', MinusCircle],
  missing: ['Missing', X],
  staple: ['Kitchen staple', CircleHelp],
};

export default function IngredientChecklist({ lines }) {
  return (
    <ul className={styles.list}>
      {lines.map(({ ingredient, required, available, missing, status }) => {
        const [label, Icon] = stateCopy[status];
        return (
          <li key={ingredient.id} className={styles.row}>
            <span className={`${styles.state} ${styles[status]}`}><Icon size={17} />{label}</span>
            <span className={styles.name}>{ingredient.name}{ingredient.isStaple && <small> · staple</small>}</span>
            <span className={styles.quantity}>
              {status === 'staple' ? 'As needed' : `${formatQuantity(required, ingredient.baseUnit)} required`}
              {status !== 'staple' && <small>{formatQuantity(available, ingredient.baseUnit)} on hand{missing ? ` · ${formatQuantity(missing, ingredient.baseUnit)} short` : ''}</small>}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
