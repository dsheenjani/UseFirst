import { useEffect, useState } from 'react';
import { Check, Circle, Plus, ShoppingBasket, Trash2 } from 'lucide-react';
import { useConfig, useIngredients, useShopping, useShoppingMutations } from '../hooks/useData.js';
import { useToast } from '../components/common/Toast.jsx';
import ConfirmDialog from '../components/common/ConfirmDialog.jsx';
import { EmptyState, ErrorState, FormField, PageHeading, Skeleton } from '../components/common/Common.jsx';
import IngredientPicker from '../components/forms/IngredientPicker.jsx';
import QuantityInput from '../components/forms/QuantityInput.jsx';
import { addDays, todayString } from '../utils/formatDate.js';
import formatQuantity from '../utils/formatQuantity.js';
import styles from './ShoppingPage.module.css';

function ShoppingLine({ item, onToggle, onRemove, onMove, busy }) {
  return (
    <article className={`${styles.line} ${item.isBought ? styles.boughtLine : ''}`}>
      {item.isBought ? <span className={styles.checked}><Check size={16} aria-hidden="true" /></span> : <button type="button" className={styles.checkButton} aria-label={`Mark ${item.ingredient.name} bought`} disabled={busy} onClick={() => onToggle(item)}><Circle size={21} /></button>}
      <div className={styles.itemName}><strong>{item.ingredient.name}</strong>{item.sourceRecipe && <small>For {item.sourceRecipe.title}</small>}</div>
      <span className={styles.quantity}>{formatQuantity(item.quantity, item.ingredient.baseUnit)}</span>
      {item.isBought
        ? <button type="button" className="button button-secondary" disabled={busy} onClick={() => onMove(item)}>Move to pantry</button>
        : <button type="button" className={styles.delete} aria-label={`Remove ${item.ingredient.name} from shopping list`} disabled={busy} onClick={() => onRemove(item)}><Trash2 size={18} /></button>}
    </article>
  );
}

export default function ShoppingPage() {
  const [ingredient, setIngredient] = useState(null);
  const [quantity, setQuantity] = useState('');
  const [unit, setUnit] = useState('g');
  const [moveItem, setMoveItem] = useState(null);
  const [clearOpen, setClearOpen] = useState(false);
  const [purchasedOn, setPurchasedOn] = useState('');
  const [expiresOn, setExpiresOn] = useState('');
  const [location, setLocation] = useState('fridge');
  const [expiryTouched, setExpiryTouched] = useState(false);
  const [formError, setFormError] = useState('');
  const shopping = useShopping();
  const mutations = useShoppingMutations();
  const config = useConfig();
  const notify = useToast();
  const items = shopping.data ?? [];
  const toBuy = items.filter((item) => !item.isBought);
  const bought = items.filter((item) => item.isBought);
  const metadataQuery = useIngredients(moveItem?.ingredient.name ?? '');
  const selectedMetadata = metadataQuery.data?.find(({ id }) => id === moveItem?.ingredient.id);
  const today = todayString(config.data?.timezone ?? 'Asia/Kolkata');

  useEffect(() => {
    if (!moveItem) return;
    setPurchasedOn(today);
    setExpiresOn(addDays(today, selectedMetadata?.defaultShelfLifeDays ?? 7));
    setLocation(selectedMetadata?.defaultLocation ?? 'fridge');
    setExpiryTouched(false);
    setFormError('');
  }, [moveItem, selectedMetadata?.defaultShelfLifeDays, selectedMetadata?.defaultLocation, today]);

  useEffect(() => {
    if (!expiryTouched && purchasedOn && selectedMetadata?.defaultShelfLifeDays) {
      setExpiresOn(addDays(purchasedOn, selectedMetadata.defaultShelfLifeDays));
    }
  }, [purchasedOn, selectedMetadata?.defaultShelfLifeDays, expiryTouched]);

  async function addItem(event) {
    event.preventDefault();
    if (!ingredient || !Number.isFinite(Number(quantity)) || Number(quantity) <= 0) return;
    try {
      await mutations.add.mutateAsync({ ingredientId: ingredient.id, quantity: Number(quantity), unit });
      notify(`${ingredient.name} added to your shopping list.`);
      setIngredient(null);
      setQuantity('');
      setUnit('g');
    } catch (error) {
      notify(error.message, 'error');
    }
  }

  async function toggleBought(item) {
    try {
      await mutations.update.mutateAsync({ id: item.id, item: { isBought: true } });
      notify(`${item.ingredient.name} marked as bought.`);
    } catch (error) {
      notify(error.message, 'error');
    }
  }

  async function removeItem(item) {
    try {
      await mutations.remove.mutateAsync(item.id);
      notify(`${item.ingredient.name} removed from your list.`);
    } catch (error) {
      notify(error.message, 'error');
    }
  }

  async function moveToPantry() {
    if (!purchasedOn || !expiresOn || expiresOn < purchasedOn) {
      setFormError('Expiry must be the same day or later than the purchase date.');
      return;
    }
    try {
      await mutations.move.mutateAsync({ id: moveItem.id, options: { purchasedOn, expiresOn, location } });
      notify(`${moveItem.ingredient.name} moved to your pantry.`);
      setMoveItem(null);
    } catch (error) {
      setFormError(error.message);
    }
  }

  async function clearBought() {
    try {
      const result = await mutations.clearBought.mutateAsync();
      notify(`${result.deleted} bought ${result.deleted === 1 ? 'item' : 'items'} cleared.`);
      setClearOpen(false);
    } catch (error) {
      notify(error.message, 'error');
    }
  }

  return (
    <>
      <PageHeading title="Shopping list" description="Keep what you need close, and move new groceries straight into your pantry." />
      <form className={styles.quickAdd} onSubmit={addItem}>
        <IngredientPicker value={ingredient} onChange={(selected) => { setIngredient(selected); setUnit(selected?.baseUnit ?? 'g'); }} label="Add an ingredient" />
        <QuantityInput id="shopping-quantity" label="Amount" baseUnit={ingredient?.baseUnit} quantity={quantity} unit={unit} onChange={({ quantity: next, unit: nextUnit }) => { setQuantity(next); setUnit(nextUnit); }} />
        <button type="submit" className="button button-primary" disabled={!ingredient || !quantity || mutations.add.isPending}><Plus size={18} />{mutations.add.isPending ? 'Adding…' : 'Add'}</button>
      </form>

      {shopping.isLoading ? <Skeleton rows={4} /> : shopping.isError ? <ErrorState error={shopping.error} onRetry={() => shopping.refetch()} /> : items.length === 0 ? (
        <EmptyState title="Your shopping list is clear." description="Add an ingredient or bring in what’s missing from a recipe." />
      ) : (
        <div className={styles.sections}>
          <section className={styles.listSection}>
            <header><h2>To buy <span>{toBuy.length}</span></h2></header>
            {toBuy.length ? <div className={styles.list}>{toBuy.map((item) => <ShoppingLine item={item} key={item.id} onToggle={toggleBought} onRemove={removeItem} busy={mutations.update.isPending || mutations.remove.isPending} />)}</div> : <p className={styles.subtle}>Everything’s checked off. Nice work.</p>}
          </section>
          {bought.length > 0 && <section className={styles.listSection}>
            <header><h2>Bought <span>{bought.length}</span></h2><button className={styles.clearButton} type="button" onClick={() => setClearOpen(true)}>Clear bought</button></header>
            <div className={styles.list}>{bought.map((item) => <ShoppingLine item={item} key={item.id} onMove={setMoveItem} onRemove={removeItem} busy={mutations.move.isPending || mutations.remove.isPending} />)}</div>
          </section>}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(moveItem)}
        title={`Move ${moveItem?.ingredient.name ?? 'item'} to pantry`}
        description={`This creates a new pantry batch with ${moveItem ? formatQuantity(moveItem.quantity, moveItem.ingredient.baseUnit) : ''}.`}
        confirmLabel="Move to pantry"
        pending={mutations.move.isPending}
        onClose={() => setMoveItem(null)}
        onConfirm={moveToPantry}
      >
        <div className={styles.moveFields}>
          <FormField label="Purchased on" htmlFor="move-purchased"><input id="move-purchased" type="date" max={today} value={purchasedOn} onChange={(event) => setPurchasedOn(event.target.value)} /></FormField>
          <FormField label="Expires on" htmlFor="move-expires" hint={selectedMetadata ? `Usually lasts ${selectedMetadata.defaultShelfLifeDays} days.` : undefined}><input id="move-expires" type="date" min={purchasedOn} value={expiresOn} onChange={(event) => { setExpiresOn(event.target.value); setExpiryTouched(true); }} /></FormField>
          <FormField label="Storage location" htmlFor="move-location"><select id="move-location" value={location} onChange={(event) => setLocation(event.target.value)}>{(config.data?.locations ?? ['fridge', 'pantry', 'freezer']).map((item) => <option value={item} key={item}>{item}</option>)}</select></FormField>
          {formError && <p className={styles.formError} role="alert">{formError}</p>}
        </div>
      </ConfirmDialog>
      <ConfirmDialog open={clearOpen} title="Clear bought items?" description={`Remove all ${bought.length} bought items from your shopping list?`} confirmLabel="Clear bought" pending={mutations.clearBought.isPending} danger onClose={() => setClearOpen(false)} onConfirm={clearBought} />
    </>
  );
}
