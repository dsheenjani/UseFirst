import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useConfig, useRecipe, useRecipeMutations } from '../hooks/useData.js';
import { useToast } from '../components/common/Toast.jsx';
import ConfirmDialog from '../components/common/ConfirmDialog.jsx';
import { ErrorState, FormField, PageHeading, Skeleton } from '../components/common/Common.jsx';
import IngredientRowsEditor from '../components/forms/IngredientRowsEditor.jsx';
import StepsEditor from '../components/forms/StepsEditor.jsx';
import styles from './RecipeFormPage.module.css';

const blankLine = (key = 'ingredient-0') => ({ key, ingredient: null, quantity: '', unit: 'g' });

export default function RecipeFormPage() {
  const { id } = useParams();
  const editing = Boolean(id);
  const navigate = useNavigate();
  const recipeQuery = useRecipe(id);
  const config = useConfig();
  const mutations = useRecipeMutations();
  const notify = useToast();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [servings, setServings] = useState('2');
  const [cookTimeMinutes, setCookTimeMinutes] = useState('20');
  const [tags, setTags] = useState([]);
  const [ingredients, setIngredients] = useState([blankLine()]);
  const [steps, setSteps] = useState(['']);
  const [errors, setErrors] = useState({});
  const [deleteOpen, setDeleteOpen] = useState(false);
  const mutation = editing ? mutations.update : mutations.create;

  useEffect(() => {
    const recipe = recipeQuery.data;
    if (!recipe) return;
    setTitle(recipe.title);
    setDescription(recipe.description ?? '');
    setServings(String(recipe.servings));
    setCookTimeMinutes(String(recipe.cookTimeMinutes));
    setTags(recipe.tags);
    setIngredients(recipe.availability.lines.map((line, index) => ({
      key: `recipe-${index}`,
      ingredient: line.ingredient,
      quantity: String(line.required),
      unit: line.ingredient.baseUnit,
    })));
    setSteps(recipe.steps);
  }, [recipeQuery.data]);

  function toggleTag(tag) {
    setTags((current) => current.includes(tag) ? current.filter((value) => value !== tag) : current.length < 6 ? [...current, tag] : current);
  }

  async function submit(event) {
    event.preventDefault();
    const next = {};
    if (title.trim().length < 3 || title.trim().length > 80) next.title = 'Use 3–80 characters.';
    const servingsNumber = Number(servings);
    const timeNumber = Number(cookTimeMinutes);
    if (!Number.isInteger(servingsNumber) || servingsNumber < 1 || servingsNumber > 20) next.servings = 'Servings must be a whole number from 1 to 20.';
    if (!Number.isInteger(timeNumber) || timeNumber < 5 || timeNumber > 480) next.cookTime = 'Cooking time must be a whole number from 5 to 480 minutes.';
    if (!ingredients.length || ingredients.some(({ ingredient, quantity }) => !ingredient || !Number.isFinite(Number(quantity)) || Number(quantity) <= 0)) next.ingredients = 'Choose an ingredient and enter a positive amount for every line.';
    const ingredientIds = ingredients.filter(({ ingredient }) => ingredient).map(({ ingredient }) => ingredient.id);
    if (new Set(ingredientIds).size !== ingredientIds.length) next.ingredients = 'Each ingredient can only be listed once.';
    if (!steps.length || steps.some((step) => step.trim().length < 3 || step.trim().length > 500)) next.steps = 'Each step must be between 3 and 500 characters.';
    setErrors(next);
    if (Object.keys(next).length) return;

    const body = {
      title: title.trim(),
      description: description.trim(),
      servings: servingsNumber,
      cookTimeMinutes: timeNumber,
      tags,
      ingredients: ingredients.map(({ ingredient, quantity, unit }) => ({ ingredientId: ingredient.id, quantity: Number(quantity), unit })),
      steps: steps.map((step) => step.trim()),
    };
    try {
      const result = editing
        ? await mutation.mutateAsync({ id, recipe: body })
        : await mutation.mutateAsync(body);
      notify(editing ? 'Recipe updated.' : 'Recipe created.');
      navigate(`/recipes/${result.id ?? id}`);
    } catch (error) {
      if (error.code === 'VALIDATION_ERROR') setErrors((current) => ({ ...current, ingredients: error.details?.[0]?.message ?? error.message }));
      else notify(error.message, 'error');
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

  if (editing && recipeQuery.isLoading) return <Skeleton rows={5} />;
  if (editing && recipeQuery.isError) return <ErrorState error={recipeQuery.error} onRetry={() => recipeQuery.refetch()} />;

  return (
    <div className={styles.page}>
      <Link to={editing ? `/recipes/${id}` : '/recipes'} className="back-link">← {editing ? 'Back to recipe' : 'All recipes'}</Link>
      <PageHeading title={editing ? 'Edit recipe' : 'Create a recipe'} description="Keep the ingredients and steps clear, so it’s easy to cook again." />
      <form className={styles.form} onSubmit={submit} noValidate>
        <FormField label="Recipe title" htmlFor="recipe-title" error={errors.title}><input className={styles.input} id="recipe-title" maxLength="80" minLength="3" value={title} onChange={(event) => setTitle(event.target.value)} required /></FormField>
        <FormField label="Description (optional)" htmlFor="recipe-description" hint="Up to 300 characters."><textarea className={styles.input} id="recipe-description" rows="2" maxLength="300" value={description} onChange={(event) => setDescription(event.target.value)} /></FormField>
        <div className={styles.metaGrid}>
          <FormField label="Servings" htmlFor="servings" error={errors.servings}><input className={styles.input} id="servings" type="number" min="1" max="20" step="1" value={servings} onChange={(event) => setServings(event.target.value)} /></FormField>
          <FormField label="Cooking time (minutes)" htmlFor="cook-time" error={errors.cookTime}><input className={styles.input} id="cook-time" type="number" min="5" max="480" step="1" value={cookTimeMinutes} onChange={(event) => setCookTimeMinutes(event.target.value)} /></FormField>
        </div>
        <fieldset className={styles.tagField}>
          <legend>Tags</legend>
          <p>Choose up to 6 that fit this recipe.</p>
          <div className={styles.tags}>{(config.data?.recipeTags ?? []).map((tag) => <button type="button" key={tag} aria-pressed={tags.includes(tag)} disabled={!tags.includes(tag) && tags.length >= 6} className={tags.includes(tag) ? styles.tagSelected : ''} onClick={() => toggleTag(tag)}>{tag}</button>)}</div>
        </fieldset>
        <section className={styles.editorSection}>
          <div><h2>Ingredients</h2><p>Quantities are converted to grams, millilitres or pieces.</p></div>
          {errors.ingredients && <p className={styles.error} role="alert">{errors.ingredients}</p>}
          <IngredientRowsEditor rows={ingredients} onChange={setIngredients} />
        </section>
        <section className={styles.editorSection}>
          <div><h2>Steps</h2><p>Add clear, short instructions in cooking order.</p></div>
          {errors.steps && <p className={styles.error} role="alert">{errors.steps}</p>}
          <StepsEditor steps={steps} onChange={setSteps} />
        </section>
        <div className={styles.actions}>
          <Link className="button button-secondary" to={editing ? `/recipes/${id}` : '/recipes'}>Cancel</Link>
          {editing && recipeQuery.data?.isMine && <button type="button" className="button button-secondary" onClick={() => setDeleteOpen(true)}>Delete</button>}
          <button type="submit" className="button button-primary" disabled={mutation.isPending}>{mutation.isPending ? 'Saving…' : editing ? 'Save changes' : 'Create recipe'}</button>
        </div>
      </form>
      <ConfirmDialog open={deleteOpen} title="Delete this recipe?" description={`“${title}” will be permanently removed.`} confirmLabel="Delete recipe" danger pending={mutations.remove.isPending} onClose={() => setDeleteOpen(false)} onConfirm={removeRecipe} />
    </div>
  );
}
