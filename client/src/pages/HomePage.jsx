import { Link } from 'react-router-dom';
import { ChefHat, CookingPot, Package } from 'lucide-react';
import { PageHeading } from '../components/common/Common.jsx';
import styles from './HomePage.module.css';

export default function HomePage() {
  return (
    <>
      <PageHeading title="Your kitchen, in rhythm." description="Keep an eye on what you have and make the most of every ingredient." />
      <section className={styles.welcome}>
        <span className={styles.kicker}>Welcome to UseFirst</span>
        <h2>Start with what’s already in your kitchen.</h2>
        <p>Track pantry batches, find a good next meal, and waste a little less along the way.</p>
        <div className={styles.actions}>
          <Link className="button button-primary" to="/pantry"><Package size={18} />Open your pantry</Link>
          <Link className="button button-secondary" to="/cook"><CookingPot size={18} />Find something to cook</Link>
          <Link className="button button-secondary" to="/recipes"><ChefHat size={18} />Browse recipes</Link>
        </div>
      </section>
    </>
  );
}
