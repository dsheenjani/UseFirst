import { Link } from 'react-router-dom';
import { MapPin } from 'lucide-react';
import { ExpiryChip } from '../common/Common.jsx';
import formatQuantity from '../../utils/formatQuantity.js';
import styles from './ExpiryCard.module.css';

export default function ExpiryCard({ item }) {
  return (
    <Link to={`/pantry/${item.id}/edit`} className={styles.card}>
      <span className={styles.category}>{item.ingredient.category.replaceAll('_', ' ')}</span>
      <strong>{item.ingredient.name}</strong>
      <span className={styles.quantity}>{formatQuantity(item.quantity, item.ingredient.baseUnit)}</span>
      <span className={styles.location}><MapPin size={14} />{item.location}</span>
      <ExpiryChip daysLeft={item.daysLeft} status={item.status} />
    </Link>
  );
}
