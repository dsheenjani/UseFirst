import {
  cookRecipe,
  createRecipe,
  deleteRecipe,
  getRecipeDetail,
  getSuggestions,
  listRecipes,
  updateRecipe,
} from '../services/recipe.service.js';

export async function listRecipeItems(req, res) {
  res.json(await listRecipes(req.user.id, req.validated.query));
}

export async function recipeSuggestions(req, res) {
  res.json({ data: await getSuggestions(req.user.id, req.validated.query) });
}

export async function recipeDetail(req, res) {
  res.json({ data: await getRecipeDetail(req.user.id, req.validated.params.id) });
}

export async function createRecipeItem(req, res) {
  const recipe = await createRecipe(req.user.id, req.validated.body);
  res.status(201).json({ data: recipe });
}

export async function updateRecipeItem(req, res) {
  const recipe = await updateRecipe(req.user.id, req.validated.params.id, req.validated.body);
  res.json({ data: recipe });
}

export async function deleteRecipeItem(req, res) {
  await deleteRecipe(req.user.id, req.validated.params.id);
  res.json({ data: { deleted: true } });
}

export async function cookRecipeItem(req, res) {
  res.json({ data: await cookRecipe(req.user.id, req.validated.params.id) });
}
