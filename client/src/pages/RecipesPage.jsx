import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, X } from 'lucide-react';
import { useConfig, useRecipes } from '../hooks/useData.js';
import useDebounce from '../hooks/useDebounce.js';
import { EmptyState, ErrorState, PageHeading, Pagination, Skeleton } from '../components/common/Common.jsx';
import SegmentedControl from '../components/common/SegmentedControl.jsx';
import RecipeCard from '../components/recipes/RecipeCard.jsx';
import styles from './RecipesPage.module.css';

const scopes = [
  { value: 'all', label: 'All' },
  { value: 'mine', label: 'Mine' },
  { value: 'builtin', label: 'Built-in' },
];

export default function RecipesPage() {
  const [search, setSearch] = useState('');
  const [tag, setTag] = useState('');
  const [scope, setScope] = useState('all');
  const [page, setPage] = useState(1);
  const config = useConfig();
  const term = useDebounce(search, 300);
  const recipes = useRecipes({ search: term, tag, scope, page, limit: 12 });
  const items = recipes.data?.data ?? [];
  return (
    <>
      <PageHeading title="Recipes" description="Browse old favourites or save a recipe of your own." actions={<Link className="button button-primary" to="/recipes/new"><Plus size={18} />New recipe</Link>} />
      <div className={styles.filters}>
        <div className={styles.search}><Search size={18} /><input aria-label="Search recipes" placeholder="Search recipe titles" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} />{search && <button aria-label="Clear recipe search" onClick={() => setSearch('')} type="button"><X size={17} /></button>}</div>
        <SegmentedControl label="Recipe scope" name="recipe-scope" options={scopes} value={scope} onChange={(value) => { setScope(value); setPage(1); }} />
      </div>
      <div className={styles.tags} aria-label="Filter by tag">
        <button type="button" className={!tag ? styles.tagSelected : ''} onClick={() => { setTag(''); setPage(1); }}>All tags</button>
        {(config.data?.recipeTags ?? []).map((value) => <button key={value} type="button" className={tag === value ? styles.tagSelected : ''} aria-pressed={tag === value} onClick={() => { setTag(tag === value ? '' : value); setPage(1); }}>{value}</button>)}
      </div>
      {recipes.isLoading ? <Skeleton rows={4} /> : recipes.isError ? <ErrorState error={recipes.error} onRetry={() => recipes.refetch()} /> : items.length === 0 ? (
        <EmptyState title="No recipes found." description={search || tag ? 'Try another search or clear the tag filter.' : scope === 'mine' ? 'Your recipes will show up here when you create one.' : 'Try a different scope or add your own recipe.'} action={<Link to="/recipes/new" className="button button-primary"><Plus size={18} />Create a recipe</Link>} />
      ) : (
        <>
          <div className={styles.grid}>{items.map((recipe) => <RecipeCard recipe={recipe} key={recipe.id} />)}</div>
          <Pagination pagination={recipes.data?.pagination} page={page} onChange={setPage} />
        </>
      )}
    </>
  );
}
