import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChefHat, ChevronDown, Clock3, Sparkles, Users } from 'lucide-react';
import { MatchMeter } from '../common/Common.jsx';
import formatQuantity from '../../utils/formatQuantity.js';
import styles from './SuggestionCard.module.css';

export default function SuggestionCard({ suggestion }) {
  const [showMissing, setShowMissing] = useState(false);
  const { recipe } = suggestion;
  return (
    <article className={styles.card}>
      <div className={styles.top}>
        <span className={styles.icon}><ChefHat size={19} /></span>
        <div className={styles.title}>
          <Link to={`/recipes/${recipe.id}`}><h2>{recipe.title}</h2></Link>
          <div className={styles.meta}><span><Clock3 size={14} />{recipe.cookTimeMinutes} min</span><span><Users size={14} />{recipe.servings} servings</span></div>
        </div>
        {suggestion.cookable && <span className={styles.ready}><Sparkles size={14} />Ready to cook</span>}
      </div>
      <MatchMeter matchPercent={suggestion.matchPercent} haveCount={suggestion.haveCount} requiredCount={suggestion.requiredCount} />
      {suggestion.usesExpiringSoon?.length > 0 && <div className={styles.expiring}>
        {suggestion.usesExpiringSoon.map((item) => <span key={item.ingredientId}><Sparkles size={13} />Uses {item.name} · {item.daysLeft === 0 ? 'today' : `${item.daysLeft} day${item.daysLeft === 1 ? '' : 's'} left`}</span>)}
      </div>}
      {suggestion.missing?.length > 0 && <div className={styles.missing}>
        <button type="button" aria-expanded={showMissing} onClick={() => setShowMissing(!showMissing)}>Missing {suggestion.missing.length} <ChevronDown size={16} /></button>
        {showMissing && <ul>{suggestion.missing.map((item) => <li key={item.ingredientId}>{item.name}: {formatQuantity(item.missingQuantity, item.baseUnit)}</li>)}</ul>}
      </div>}
      <Link to={`/recipes/${recipe.id}`} className="button button-secondary">View recipe</Link>
    </article>
  );
}
