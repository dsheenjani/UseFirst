import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ChefHat, Clock3, CookingPot, Pencil, ShoppingBasket, Trash2, Users } from 'lucide-react';
import { useRecipe, useRecipeMutations } from '../hooks/useData.js';
import { useToast } from '../components/common/Toast.jsx';
import ConfirmDialog from '../components/common/ConfirmDialog.jsx';
import { ErrorState, Skeleton } from '../components/common/Common.jsx';
import IngredientChecklist from '../components/recipes/IngredientChecklist.jsx';
import formatQuantity from '../utils/formatQuantity.js';
import styles from './RecipeDetailPage.module.css';

export default function RecipeDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const recipeQuery = useRecipe(id);
  const mutations = useRecipeMutations();
  const notify = useToast();
  const [dialog, setDialog] = useState('');
  const [cookError, setCookError] = useState([]);
  const recipe = recipeQuery.data;
  const missingCount = recipe?.availability.lines.filter(({ status, missing }) => status !== 'staple' && missing > 0).length ?? 0;
  const busy = mutations.cook.isPending || mutations.remove.isPending || mutations.addMissing.isPending;

  async function cook() {
    setCookError([]);
    try {
      await mutations.cook.mutateAsync(id);
      setDialog('');
      notify(`${recipe.title} cooked — your pantry has been updated.`);
    } catch (error) {
      if (error.code === 'INSUFFICIENT_STOCK') setCookError(error.details?.items ?? []);
      else notify(error.message, 'error');
    }
  }

  async function addMissing() {
    try {
      const result = await mutations.addMissing.mutateAsync(id);
      notify(result.added || result.updated ? 'Missing ingredients added to your shopping list.' : 'Everything missing is already on your shopping list.');
    } catch (error) {
      notify(error.message, 'error');
    }
  }

  async function removeRecipe() {
    try {
      await mutations.remove.mutateAsync(id);
      notify('Recipe deleted.');
      navigate('/recipes');
    } catch (error) {
      notify(error.message, 'error');
    }
  }

  if (recipeQuery.isLoading) return <Skeleton rows={5} />;
  if (recipeQuery.isError) return <ErrorState error={recipeQuery.error} onRetry={() => recipeQuery.refetch()} />;
  if (!recipe) return null;

  return (
    <>
      <Link to="/recipes" className={styles.back}><ArrowLeft size={17} />All recipes</Link>
      <header className={styles.hero}>
        <div className={styles.illustration}><ChefHat size={38} /></div>
        <div className={styles.heroBody}>
          <div className={styles.tags}>{recipe.tags.map((tag) => <span key={tag}>{tag}</span>)}</div>
          <h1>{recipe.title}</h1>
          {recipe.description && <p>{recipe.description}</p>}
          <div className={styles.meta}><span><Clock3 size={17} />{recipe.cookTimeMinutes} min</span><span><Users size={17} />{recipe.servings} servings</span></div>
        </div>
      </header>
      <div className={styles.actions}>
        <button type="button" className="button button-primary" onClick={() => { setCookError([]); setDialog('cook'); }}><CookingPot size={18} />Cook this</button>
        <button type="button" className="button button-secondary" aria-describedby={!missingCount ? 'no-missing-items' : undefined} disabled={!missingCount || mutations.addMissing.isPending} title={!missingCount ? 'You have everything needed for this recipe.' : undefined} onClick={addMissing}><ShoppingBasket size={18} />{mutations.addMissing.isPending ? 'Adding…' : 'Add missing to shopping'}</button>
        {!missingCount && <span id="no-missing-items" className={styles.noMissing}>You have everything needed for this recipe.</span>}
        {recipe.isMine && <Link to={`/recipes/${id}/edit`} className="button button-secondary"><Pencil size={17} />Edit</Link>}
        {recipe.isMine && <button type="button" className="button button-secondary" onClick={() => setDialog('delete')}><Trash2 size={17} />Delete</button>}
      </div>
      <div className={styles.columns}>
        <section className={styles.section}>
          <h2>Ingredients</h2>
          <IngredientChecklist lines={recipe.availability.lines} />
        </section>
        <section className={styles.section}>
          <h2>Method</h2>
          <ol className={styles.steps}>{recipe.steps.map((step, index) => <li key={`${index}-${step}`}><span>{index + 1}</span><p>{step}</p></li>)}</ol>
        </section>
      </div>
      <ConfirmDialog
        open={dialog === 'cook'}
        title={`Cook ${recipe.title}?`}
        description="This will use up:"
        confirmLabel="Cook this recipe"
        pending={mutations.cook.isPending}
        onClose={() => { setDialog(''); setCookError([]); }}
        onConfirm={cook}
      >
        {cookError.length > 0 ? (
          <div className={styles.shortfall} role="alert">
            <strong>There isn’t enough stock to cook this yet.</strong>
            <ul>{cookError.map((item) => <li key={item.ingredientId}>{item.name}: {formatQuantity(item.missing, recipe.availability.lines.find(({ ingredient }) => ingredient.id === item.ingredientId)?.ingredient.baseUnit ?? 'g')} short (need {formatQuantity(item.required, recipe.availability.lines.find(({ ingredient }) => ingredient.id === item.ingredientId)?.ingredient.baseUnit ?? 'g')}, have {formatQuantity(item.available, recipe.availability.lines.find(({ ingredient }) => ingredient.id === item.ingredientId)?.ingredient.baseUnit ?? 'g')})</li>)}</ul>
          </div>
        ) : <ul className={styles.confirmList}>{recipe.availability.lines.filter(({ status }) => status !== 'staple').map(({ ingredient, required }) => <li key={ingredient.id}>{ingredient.name} · {formatQuantity(required, ingredient.baseUnit)}</li>)}</ul>}
      </ConfirmDialog>
      <ConfirmDialog
        open={dialog === 'delete'}
        title="Delete this recipe?"
        description={`“${recipe.title}” will be permanently removed from your recipes.`}
        confirmLabel="Delete recipe"
        pending={mutations.remove.isPending}
        danger
        onClose={() => setDialog('')}
        onConfirm={removeRecipe}
      />
    </>
  );
}
