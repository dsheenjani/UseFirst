import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Leaf } from 'lucide-react';
import { useWaste, useWasteSummary } from '../hooks/useData.js';
import { EmptyState, ErrorState, PageHeading, Pagination, Skeleton } from '../components/common/Common.jsx';
import StatTile from '../components/common/StatTile.jsx';
import BarList from '../components/common/BarList.jsx';
import { formatDate } from '../utils/formatDate.js';
import formatQuantity from '../utils/formatQuantity.js';
import styles from './WastePage.module.css';

export default function WastePage() {
  const [months, setMonths] = useState(6);
  const [page, setPage] = useState(1);
  const summary = useWasteSummary(months);
  const logs = useWaste(page);
  const data = summary.data;
  const records = logs.data?.data ?? [];
  return (
    <>
      <PageHeading title="Waste insights" description="A clear look at what was discarded, and a chance to keep improving." actions={<label className={styles.period}>Period<select value={months} onChange={(event) => setMonths(Number(event.target.value))}><option value="3">Last 3 months</option><option value="6">Last 6 months</option><option value="12">Last 12 months</option></select></label>} />
      {summary.isLoading ? <Skeleton rows={1} /> : summary.isError ? <ErrorState error={summary.error} onRetry={() => summary.refetch()} /> : (
        <>
          {data.totalDiscarded === 0 ? <EmptyState title="Nothing wasted — nice work." description="When you log an item as discarded, it will show up here." action={<Link className="button button-secondary" to="/pantry">Back to pantry <ArrowRight size={17} /></Link>} /> : <div className={styles.summary}><StatTile title="Items discarded" value={data.totalDiscarded} note={`in the last ${months} months`} /><div className={styles.positive}><Leaf size={19} /><span>Every small step helps keep good food on the table.</span></div></div>}
          <div className={styles.charts}>
            <BarList title="By category" items={data.byCategory} labelKey="category" />
            <BarList title="Why items were discarded" items={data.byReason} labelKey="reason" />
            <div className={styles.monthBars}><BarList title="By month" items={data.byMonth} labelKey="month" /></div>
          </div>
        </>
      )}
      <section className={styles.recent}>
        <h2>Recent logs</h2>
        {logs.isLoading ? <Skeleton rows={3} /> : logs.isError ? <ErrorState error={logs.error} onRetry={() => logs.refetch()} /> : records.length === 0 ? <p className={styles.none}>No waste logs yet.</p> : (
          <>
            <ul className={styles.logList}>
              {records.map((item) => <li key={item.id}><div><strong>{item.ingredientName}</strong><small>{item.reason} · {formatDate(String(item.loggedAt).slice(0, 10))}</small></div><span>{formatQuantity(item.quantity, item.baseUnit)}</span></li>)}
            </ul>
            <Pagination pagination={logs.data?.pagination} page={page} onChange={setPage} />
          </>
        )}
      </section>
    </>
  );
}
