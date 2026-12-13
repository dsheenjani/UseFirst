import Ingredient from '../models/Ingredient.js';
import Recipe from '../models/Recipe.js';
import ingredientData from '../../data/ingredients.js';
import systemRecipes from '../../data/system-recipes.js';

export async function seedReferenceData() {
  for (const ingredient of ingredientData) {
    await Ingredient.updateOne(
      { name: ingredient.name },
      { $set: { ...ingredient, isStaple: ingredient.isStaple ?? false } },
      { upsert: true, collation: { locale: 'en', strength: 2 } },
    );
  }

  const ingredients = await Ingredient.find().select('_id name').lean();
  const ingredientIds = new Map(ingredients.map(({ _id, name }) => [name, _id]));

  for (const recipe of systemRecipes) {
    const ingredientsForRecipe = recipe.ingredients.map(([name, quantity]) => {
      const ingredientId = ingredientIds.get(name);
      if (!ingredientId) throw new Error(`Unknown reference ingredient: ${name}`);
      return { ingredient: ingredientId, quantity };
    });

    await Recipe.updateOne(
      { owner: null, title: recipe.title },
      {
        $set: {
          servings: recipe.servings,
          cookTimeMinutes: recipe.cookTimeMinutes,
          tags: recipe.tags,
          ingredients: ingredientsForRecipe,
          steps: recipe.steps,
        },
        $setOnInsert: { owner: null, title: recipe.title },
      },
      { upsert: true },
    );
  }

  return { ingredients: ingredientData.length, recipes: systemRecipes.length };
}
