import { AlertCircle, ArrowLeft, ChevronLeft, ChevronRight, Clock3, Check, LoaderCircle, RefreshCw } from 'lucide-react';
import styles from './Common.module.css';

export function PageHeading({ title, description, actions }) {
  return (
    <header className={styles.heading}>
      <div>
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {actions && <div className={styles.headingActions}>{actions}</div>}
    </header>
  );
}

export function LoadingState({ label = 'Loading' }) {
  return (
    <div className={styles.loading} role="status" aria-label={label}>
      <span className={styles.spinner}><LoaderCircle size={22} /></span>
      <span>{label}…</span>
    </div>
  );
}

export function Skeleton({ rows = 4 }) {
  return (
    <div className={styles.skeletons} aria-label="Loading content" role="status">
      {Array.from({ length: rows }, (_, index) => <span className={styles.skeleton} key={index} />)}
      <span className={styles.srOnly}>Loading content…</span>
    </div>
  );
}

export function EmptyState({ title, description, action }) {
  return (
    <div className={styles.empty}>
      <div className={styles.emptyIcon}><Check size={23} /></div>
      <h2>{title}</h2>
      {description && <p>{description}</p>}
      {action}
    </div>
  );
}

export function ErrorState({ error, onRetry }) {
  return (
    <div className={styles.error} role="alert">
      <AlertCircle size={21} />
      <div>
        <strong>We couldn’t load this right now.</strong>
        <p>{error?.message ?? 'Please try again.'}</p>
        {onRetry && <button type="button" className="button button-secondary" onClick={onRetry}><RefreshCw size={16} /> Retry</button>}
      </div>
    </div>
  );
}

export function FormField({ label, htmlFor, error, hint, children }) {
  return (
    <div className={styles.field}>
      <label htmlFor={htmlFor}>{label}</label>
      {children}
      {error && <span className={styles.fieldError} role="alert">{error}</span>}
      {!error && hint && <span className={styles.hint}>{hint}</span>}
    </div>
  );
}

export function ExpiryChip({ daysLeft, status }) {
  const expired = status === 'expired' || daysLeft < 0;
  const soon = status === 'use_soon' || (daysLeft >= 0 && daysLeft <= 3);
  const text = expired
    ? 'Expired'
    : daysLeft === 0
      ? 'Today'
      : daysLeft === 1
        ? '1 day left'
        : soon
          ? `${daysLeft} days left`
          : `Fresh · ${daysLeft} days`;
  const Icon = expired ? AlertCircle : soon ? Clock3 : Check;
  const kind = expired ? 'expired' : soon ? 'soon' : 'fresh';
  return <span className={`${styles.expiry} ${styles[kind]}`}><Icon size={15} aria-hidden="true" />{text}</span>;
}

export function MatchMeter({ matchPercent, haveCount, requiredCount, label }) {
  const value = Math.max(0, Math.min(100, Number(matchPercent) || 0));
  const text = label ?? `${haveCount ?? 0} of ${requiredCount ?? 0} ingredients`;
  return (
    <div className={styles.match}>
      <div
        className={styles.track}
        role="progressbar"
        aria-label="Recipe ingredient match"
        aria-valuenow={value}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <span style={{ width: `${value}%` }} />
      </div>
      <span>{text} <strong>{value}%</strong></span>
    </div>
  );
}

export function Pagination({ pagination, page, onChange }) {
  if (!pagination || pagination.totalPages <= 1) return null;
  return (
    <nav className={styles.pagination} aria-label="Pagination">
      <button type="button" className="button button-secondary" disabled={page <= 1} onClick={() => onChange(page - 1)}>
        <ChevronLeft size={17} /> Previous
      </button>
      <span>Page {page} of {pagination.totalPages}</span>
      <button type="button" className="button button-secondary" disabled={page >= pagination.totalPages} onClick={() => onChange(page + 1)}>
        Next <ChevronRight size={17} />
      </button>
    </nav>
  );
}

export function BackLink({ to = -1, children = 'Back' }) {
  return <a className="back-link" href={typeof to === 'string' ? to : undefined} onClick={typeof to === 'number' ? (event) => { event.preventDefault(); window.history.back(); } : undefined}><ArrowLeft size={17} />{children}</a>;
}
