import { Link } from 'react-router-dom';
import { ArrowRight, CookingPot, Plus } from 'lucide-react';
import { useAuth } from '../hooks/useAuth.js';
import { usePantrySummary, useSuggestions } from '../hooks/useData.js';
import { ErrorState, PageHeading, Skeleton } from '../components/common/Common.jsx';
import StatTile from '../components/common/StatTile.jsx';
import ExpiryCard from '../components/pantry/ExpiryCard.jsx';
import SuggestionCard from '../components/recipes/SuggestionCard.jsx';
import styles from './DashboardPage.module.css';

export default function DashboardPage() {
  const { user } = useAuth();
  const summary = usePantrySummary();
  const suggestions = useSuggestions({ includePartial: true, minMatch: 1, limit: 3 });
  const pantry = summary.data;
  const topSuggestions = suggestions.data ?? [];
  const firstName = user?.name?.split(' ')[0] ?? 'there';

  return (
    <>
      <PageHeading title={`Good to see you, ${firstName}.`} description="Here’s what’s happening in your kitchen today." actions={<Link className="button button-primary" to="/pantry/new"><Plus size={18} />Add item</Link>} />
      {pantry?.expired > 0 && <Link className={styles.expiredBanner} to="/pantry?status=expired"><span>{pantry.expired} {pantry.expired === 1 ? 'item has' : 'items have'} expired — review them.</span><ArrowRight size={18} /></Link>}
      <section className={styles.stats} aria-label="Pantry summary">
        {summary.isLoading ? <Skeleton rows={1} /> : summary.isError ? <ErrorState error={summary.error} onRetry={() => summary.refetch()} /> : (
          <>
            <StatTile title="In pantry" value={pantry.total} note="batches tracked" to="/pantry" />
            <StatTile title="Use soon" value={pantry.useSoon} note="within a few days" to="/pantry?status=use_soon" tone="soon" />
            <StatTile title="Expired" value={pantry.expired} note="review or log as waste" to="/pantry?status=expired" tone="danger" />
          </>
        )}
      </section>
      <section className={styles.section}>
        <div className={styles.sectionHeader}><div><h2>Use first</h2><p>What’s closest to its best-by date.</p></div><Link to="/pantry?sort=expiry">View pantry <ArrowRight size={16} /></Link></div>
        {summary.isLoading ? <Skeleton rows={2} /> : summary.isError ? null : pantry.useFirst.length === 0 ? (
          <div className={styles.sectionEmpty}>{pantry.total === 0 ? 'Your pantry is empty — add your first item.' : 'No items need using right away.'}</div>
        ) : <div className={styles.expiryShelf}>{pantry.useFirst.map((item) => <ExpiryCard item={item} key={item.id} />)}</div>}
      </section>
      <section className={styles.section}>
        <div className={styles.sectionHeader}><div><h2>Cook this now</h2><p>Recipes that make the most of what you already have.</p></div><Link to="/cook">See all ideas <ArrowRight size={16} /></Link></div>
        {suggestions.isLoading ? <Skeleton rows={2} /> : suggestions.isError ? <ErrorState error={suggestions.error} onRetry={() => suggestions.refetch()} /> : topSuggestions.length === 0 ? (
          <div className={styles.sectionEmpty}>Add a few pantry items and we’ll find something good to cook.</div>
        ) : <div className={styles.suggestions}>{topSuggestions.map((suggestion) => <SuggestionCard suggestion={suggestion} key={suggestion.recipe.id} />)}</div>}
      </section>
      <div className={styles.quickActions}>
        <Link to="/pantry/new"><Plus size={18} />Add pantry item</Link>
        <Link to="/cook"><CookingPot size={18} />What can I cook?</Link>
      </div>
    </>
  );
}
