import { useState } from 'react';
import { Link } from 'react-router-dom';
import { MoreHorizontal, Package, Pencil, Trash2, TriangleAlert } from 'lucide-react';
import { ExpiryChip } from '../common/Common.jsx';
import formatQuantity from '../../utils/formatQuantity.js';
import styles from './PantryRow.module.css';

export default function PantryRow({ item, onDiscard, onDelete }) {
  const [menuOpen, setMenuOpen] = useState(false);
  return (
    <article className={styles.row}>
      <div className={styles.icon}><Package size={20} /></div>
      <div className={styles.main}>
        <div className={styles.titleLine}><h2>{item.ingredient.name}</h2><ExpiryChip daysLeft={item.daysLeft} status={item.status} /></div>
        <p>{formatQuantity(item.quantity, item.ingredient.baseUnit)} <span>·</span> {item.location} <span>·</span> Expires {item.expiresOn}</p>
        {item.note && <small>{item.note}</small>}
      </div>
      <div className={styles.actions}>
        <Link className={styles.edit} to={`/pantry/${item.id}/edit`} aria-label={`Edit ${item.ingredient.name}`}><Pencil size={17} />Edit</Link>
        <div className={styles.menuWrap}>
          <button type="button" className={styles.more} aria-label={`More actions for ${item.ingredient.name}`} aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}><MoreHorizontal size={20} /></button>
          {menuOpen && <div className={styles.menu} role="menu">
            <button type="button" role="menuitem" onClick={() => { setMenuOpen(false); onDiscard(item); }}><TriangleAlert size={16} />Discard</button>
            <button type="button" role="menuitem" onClick={() => { setMenuOpen(false); onDelete(item); }}><Trash2 size={16} />Delete</button>
          </div>}
        </div>
      </div>
    </article>
  );
}
