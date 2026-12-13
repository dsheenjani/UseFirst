import { Link } from 'react-router-dom';
import { ChefHat, Clock3, Users } from 'lucide-react';
import styles from './RecipeCard.module.css';

export default function RecipeCard({ recipe }) {
  return (
    <article className={styles.card}>
      <div className={styles.art}><ChefHat size={28} /></div>
      <div className={styles.body}>
        <div className={styles.title}>
          <h2>{recipe.title}</h2>
          {recipe.isMine && <span className={styles.mine}>Mine</span>}
        </div>
        {recipe.description && <p className={styles.description}>{recipe.description}</p>}
        <div className={styles.meta}><span><Clock3 size={15} />{recipe.cookTimeMinutes} min</span><span><Users size={15} />{recipe.servings} servings</span></div>
        <div className={styles.tags}>{recipe.tags?.map((tag) => <span key={tag}>{tag}</span>)}</div>
        <Link className={styles.link} to={`/recipes/${recipe.id}`}>View recipe <span aria-hidden="true">→</span></Link>
      </div>
    </article>
  );
}
