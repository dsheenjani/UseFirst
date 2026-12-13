import { searchIngredients } from '../services/ingredients.service.js';

export async function listIngredients(req, res) {
  const ingredients = await searchIngredients(req.validated.query);
  res.json({ data: ingredients });
}
