import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CookingPot } from 'lucide-react';
import { useSuggestions } from '../hooks/useData.js';
import { EmptyState, ErrorState, PageHeading, Skeleton } from '../components/common/Common.jsx';
import SuggestionCard from '../components/recipes/SuggestionCard.jsx';
import styles from './CookPage.module.css';

export default function CookPage() {
  const [includePartial, setIncludePartial] = useState(true);
  const suggestions = useSuggestions({ includePartial, minMatch: 1, limit: 50 });
  return (
    <>
      <PageHeading title="What can I cook?" description="Good ideas from the ingredients you have on hand." />
      <label className={styles.switch}>
        <span><strong>Show partial matches</strong><small>Include recipes that need a few more ingredients.</small></span>
        <input type="checkbox" role="switch" checked={includePartial} onChange={(event) => setIncludePartial(event.target.checked)} />
      </label>
      {suggestions.isLoading ? <Skeleton rows={5} /> : suggestions.isError ? <ErrorState error={suggestions.error} onRetry={() => suggestions.refetch()} /> : suggestions.data.length === 0 ? (
        <EmptyState
          title={includePartial ? 'Add a few items to your pantry to get suggestions.' : 'No recipes are ready just yet.'}
          description="Try adding pantry items or turn on partial matches for more ideas."
          action={<Link className="button button-primary" to="/pantry/new"><CookingPot size={18} />Add pantry items</Link>}
        />
      ) : (
        <div className={styles.list}>{suggestions.data.map((suggestion) => <SuggestionCard key={suggestion.recipe.id} suggestion={suggestion} />)}</div>
      )}
    </>
  );
}
