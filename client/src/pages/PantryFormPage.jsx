import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useConfig, usePantryItem, usePantryMutations } from '../hooks/useData.js';
import { useToast } from '../components/common/Toast.jsx';
import { ErrorState, FormField, PageHeading } from '../components/common/Common.jsx';
import IngredientPicker from '../components/forms/IngredientPicker.jsx';
import QuantityInput from '../components/forms/QuantityInput.jsx';
import { addDays, todayString } from '../utils/formatDate.js';
import { validateCalendarRange, validateQuantity } from '../utils/validators.js';
import styles from './PantryFormPage.module.css';

export default function PantryFormPage() {
  const { id } = useParams();
  const editing = Boolean(id);
  const navigate = useNavigate();
  const itemQuery = usePantryItem(id);
  const config = useConfig();
  const mutations = usePantryMutations();
  const notify = useToast();
  const timezone = config.data?.timezone ?? 'Asia/Kolkata';
  const today = useMemo(() => todayString(timezone), [timezone]);
  const [ingredient, setIngredient] = useState(null);
  const [quantity, setQuantity] = useState('');
  const [unit, setUnit] = useState('g');
  const [location, setLocation] = useState('fridge');
  const [purchasedOn, setPurchasedOn] = useState(today);
  const [expiresOn, setExpiresOn] = useState('');
  const [note, setNote] = useState('');
  const [expiryTouched, setExpiryTouched] = useState(editing);
  const [errors, setErrors] = useState({});
  const mutation = editing ? mutations.update : mutations.create;

  useEffect(() => {
    if (!itemQuery.data) return;
    const item = itemQuery.data;
    setIngredient(item.ingredient);
    setQuantity(String(item.quantity));
    setUnit(item.ingredient.baseUnit);
    setLocation(item.location);
    setPurchasedOn(item.purchasedOn);
    setExpiresOn(item.expiresOn);
    setNote(item.note ?? '');
    setExpiryTouched(true);
  }, [itemQuery.data]);

  useEffect(() => {
    if (editing || expiryTouched || !ingredient?.defaultShelfLifeDays || !purchasedOn) return;
    setExpiresOn(addDays(purchasedOn, ingredient.defaultShelfLifeDays));
  }, [editing, expiryTouched, ingredient?.id, ingredient?.defaultShelfLifeDays, purchasedOn]);

  function selectIngredient(selected) {
    setIngredient(selected);
    if (selected) {
      setUnit(selected.baseUnit);
      setLocation(selected.defaultLocation);
      setExpiryTouched(false);
    }
  }

  async function submit(event) {
    event.preventDefault();
    const nextErrors = {};
    if (!editing && !ingredient) nextErrors.ingredient = 'Choose an ingredient.';
    if (!validateQuantity(quantity)) nextErrors.quantity = 'Enter a quantity greater than zero.';
    const dateError = validateCalendarRange(purchasedOn, expiresOn, today);
    if (dateError) nextErrors.expiresOn = dateError;
    if (!expiresOn) nextErrors.expiresOn = 'Choose an expiry date.';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    const body = {
      quantity: Number(quantity),
      unit,
      location,
      purchasedOn,
      expiresOn,
      note: note.trim(),
    };
    if (!editing) body.ingredientId = ingredient.id;
    try {
      if (editing) await mutation.mutateAsync({ id, item: body });
      else await mutation.mutateAsync(body);
      notify(editing ? 'Pantry item updated.' : 'Added to your pantry.');
      navigate('/pantry');
    } catch (error) {
      const field = error.details?.find?.(({ field: name }) => name)?.field;
      if (field) setErrors({ [field]: error.details[0].message });
      else notify(error.message, 'error');
    }
  }

  if (editing && itemQuery.isLoading) return <div className={styles.loading}>Loading pantry item…</div>;
  if (editing && itemQuery.isError) return <ErrorState error={itemQuery.error} onRetry={() => itemQuery.refetch()} />;

  return (
    <div className={styles.page}>
      <Link to="/pantry" className="back-link">← Back to pantry</Link>
      <PageHeading title={editing ? 'Edit pantry item' : 'Add to your pantry'} description={editing ? 'Update the details for this batch.' : 'Add one batch at a time so expiry dates stay useful.'} />
      <form className={styles.form} onSubmit={submit} noValidate>
        {!editing && <IngredientPicker value={ingredient} onChange={selectIngredient} error={errors.ingredient} />}
        {editing && <FormField label="Ingredient" htmlFor="ingredient-disabled"><input id="ingredient-disabled" className={styles.input} disabled value={ingredient?.name ?? ''} /></FormField>}
        <QuantityInput id="quantity" baseUnit={ingredient?.baseUnit} quantity={quantity} unit={unit} onChange={({ quantity: next, unit: nextUnit }) => { setQuantity(next); setUnit(nextUnit); }} error={errors.quantity} />
        <FormField label="Storage location" htmlFor="location">
          <select className={styles.input} id="location" value={location} onChange={(event) => setLocation(event.target.value)}>
            {(config.data?.locations ?? ['fridge', 'pantry', 'freezer']).map((value) => <option value={value} key={value}>{value}</option>)}
          </select>
        </FormField>
        <div className={styles.dateGrid}>
          <FormField label="Purchased on" htmlFor="purchased-on">
            <input className={styles.input} id="purchased-on" type="date" value={purchasedOn} max={today} onChange={(event) => setPurchasedOn(event.target.value)} />
          </FormField>
          <FormField label="Expires on" htmlFor="expires-on" error={errors.expiresOn} hint={ingredient?.defaultShelfLifeDays ? `Usually lasts ${ingredient.defaultShelfLifeDays} days.` : undefined}>
            <input className={styles.input} id="expires-on" type="date" value={expiresOn} min={purchasedOn} onChange={(event) => { setExpiresOn(event.target.value); setExpiryTouched(true); }} />
          </FormField>
        </div>
        <FormField label="Note (optional)" htmlFor="note" hint="A short reminder, up to 200 characters.">
          <textarea className={styles.input} id="note" rows="3" maxLength="200" value={note} onChange={(event) => setNote(event.target.value)} />
        </FormField>
        <div className={styles.actions}>
          <Link className="button button-secondary" to="/pantry">Cancel</Link>
          <button type="submit" className="button button-primary" disabled={mutation.isPending}>{mutation.isPending ? 'Saving…' : editing ? 'Save changes' : 'Add to pantry'}</button>
        </div>
      </form>
    </div>
  );
}
