import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, SlidersHorizontal, X } from 'lucide-react';
import { useConfig, usePantry, usePantryMutations } from '../hooks/useData.js';
import useDebounce from '../hooks/useDebounce.js';
import { useToast } from '../components/common/Toast.jsx';
import ConfirmDialog from '../components/common/ConfirmDialog.jsx';
import {
  EmptyState,
  ErrorState,
  FormField,
  PageHeading,
  Pagination,
  Skeleton,
} from '../components/common/Common.jsx';
import SegmentedControl from '../components/common/SegmentedControl.jsx';
import PantryRow from '../components/pantry/PantryRow.jsx';
import styles from './PantryPage.module.css';

const statusOptions = [
  { value: '', label: 'All' },
  { value: 'fresh', label: 'Fresh' },
  { value: 'use_soon', label: 'Use soon' },
  { value: 'expired', label: 'Expired' },
];

export default function PantryPage() {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [location, setLocation] = useState('');
  const [status, setStatus] = useState('');
  const [sort, setSort] = useState('expiry');
  const [page, setPage] = useState(1);
  const [dialog, setDialog] = useState(null);
  const [reason, setReason] = useState('expired');
  const debouncedSearch = useDebounce(search, 300);
  const filters = { search: debouncedSearch, category, location, status, sort, page, limit: 20 };
  const pantry = usePantry(filters);
  const config = useConfig();
  const mutations = usePantryMutations();
  const notify = useToast();
  const items = pantry.data?.data ?? [];
  const activeFilters = Boolean(debouncedSearch || category || location || status);
  const busy = mutations.remove.isPending || mutations.discard.isPending;

  function resetFilters() {
    setSearch('');
    setCategory('');
    setLocation('');
    setStatus('');
    setSort('expiry');
    setPage(1);
  }

  async function confirmAction() {
    try {
      if (dialog.type === 'delete') {
        await mutations.remove.mutateAsync(dialog.item.id);
        notify(`${dialog.item.ingredient.name} removed from your pantry.`);
      } else {
        await mutations.discard.mutateAsync({ id: dialog.item.id, reason });
        notify(`${dialog.item.ingredient.name} logged in waste.`);
      }
      setDialog(null);
    } catch (error) {
      notify(error.message, 'error');
    }
  }

  return (
    <>
      <PageHeading
        title="Your pantry"
        description="Every batch, in one place. Keep an eye on what needs using first."
        actions={<Link className="button button-primary" to="/pantry/new"><Plus size={19} />Add item</Link>}
      />
      <section className={styles.filters} aria-label="Pantry filters">
        <div className={styles.search}>
          <Search size={18} />
          <input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Search pantry" aria-label="Search pantry" />
          {search && <button type="button" aria-label="Clear search" onClick={() => setSearch('')}><X size={17} /></button>}
        </div>
        <div className={styles.selects}>
          <FormField label="Category" htmlFor="pantry-category">
            <select id="pantry-category" value={category} onChange={(event) => { setCategory(event.target.value); setPage(1); }}>
              <option value="">All categories</option>
              {(config.data?.categories ?? []).map((item) => <option value={item} key={item}>{item.replaceAll('_', ' ')}</option>)}
            </select>
          </FormField>
          <FormField label="Location" htmlFor="pantry-location">
            <select id="pantry-location" value={location} onChange={(event) => { setLocation(event.target.value); setPage(1); }}>
              <option value="">All locations</option>
              {(config.data?.locations ?? ['fridge', 'pantry', 'freezer']).map((item) => <option value={item} key={item}>{item}</option>)}
            </select>
          </FormField>
          <FormField label="Sort by" htmlFor="pantry-sort">
            <select id="pantry-sort" value={sort} onChange={(event) => setSort(event.target.value)}>
              <option value="expiry">Soonest expiry</option>
              <option value="name">Name</option>
              <option value="-createdAt">Recently added</option>
            </select>
          </FormField>
        </div>
        <div className={styles.statusLine}>
          <div className={styles.statusLabel}><SlidersHorizontal size={16} /><span>Show</span></div>
          <SegmentedControl label="Pantry status" name="pantry-status" options={statusOptions} value={status} onChange={(value) => { setStatus(value); setPage(1); }} />
        </div>
      </section>

      {pantry.isLoading ? <Skeleton rows={5} /> : pantry.isError ? <ErrorState error={pantry.error} onRetry={() => pantry.refetch()} /> : items.length === 0 ? (
        <EmptyState
          title={activeFilters ? 'No pantry items match those filters.' : 'Your pantry is empty — add your first item.'}
          description={activeFilters ? 'Try another search or clear the filters.' : 'Add what you already have at home, one batch at a time.'}
          action={activeFilters
            ? <button className="button button-secondary" type="button" onClick={resetFilters}>Clear filters</button>
            : <Link className="button button-primary" to="/pantry/new"><Plus size={18} />Add your first item</Link>}
        />
      ) : (
        <>
          <div className={styles.results}><strong>{pantry.data?.pagination?.total ?? items.length}</strong> pantry {pantry.data?.pagination?.total === 1 ? 'item' : 'items'}{activeFilters && <button type="button" onClick={resetFilters}>Clear filters</button>}</div>
          <div className={styles.list}>{items.map((item) => <PantryRow item={item} key={item.id} onDiscard={(selected) => { setReason('expired'); setDialog({ type: 'discard', item: selected }); }} onDelete={(selected) => setDialog({ type: 'delete', item: selected })} />)}</div>
          <Pagination pagination={pantry.data?.pagination} page={page} onChange={setPage} />
        </>
      )}

      <ConfirmDialog
        open={Boolean(dialog)}
        title={dialog?.type === 'delete' ? 'Remove this batch?' : 'Log this item as waste?'}
        description={dialog?.type === 'delete'
          ? `Remove ${dialog?.item?.ingredient.name} from your pantry? This won’t create a waste log.`
          : `Record ${dialog?.item?.ingredient.name} as discarded and remove it from your pantry.`}
        confirmLabel={dialog?.type === 'delete' ? 'Remove item' : 'Log waste'}
        pending={busy}
        danger
        onClose={() => setDialog(null)}
        onConfirm={confirmAction}
      >
        {dialog?.type === 'discard' && <FormField label="Why are you discarding it?" htmlFor="discard-reason">
          <select id="discard-reason" value={reason} onChange={(event) => setReason(event.target.value)}>
            {(config.data?.reasons ?? ['expired', 'spoiled', 'other']).map((item) => <option value={item} key={item}>{item}</option>)}
          </select>
        </FormField>}
      </ConfirmDialog>
    </>
  );
}
