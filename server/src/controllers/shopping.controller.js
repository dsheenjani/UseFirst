import {
  addMissingFromRecipe,
  addShoppingItem,
  clearBoughtItems,
  deleteShoppingItem,
  listShoppingItems,
  moveShoppingItemToPantry,
  updateShoppingItem,
} from '../services/shopping.service.js';

export async function listShopping(req, res) {
  res.json({ data: await listShoppingItems(req.user.id) });
}

export async function addShopping(req, res) {
  const result = await addShoppingItem(req.user.id, req.validated.body);
  res.status(result.status).json({ data: result.item });
}

export async function addRecipeMissing(req, res) {
  res.json({ data: await addMissingFromRecipe(req.user.id, req.validated.params.recipeId) });
}

export async function updateShopping(req, res) {
  const item = await updateShoppingItem(req.user.id, req.validated.params.id, req.validated.body);
  res.json({ data: item });
}

export async function deleteShopping(req, res) {
  await deleteShoppingItem(req.user.id, req.validated.params.id);
  res.json({ data: { deleted: true } });
}

export async function deleteBought(req, res) {
  res.json({ data: await clearBoughtItems(req.user.id) });
}

export async function moveToPantry(req, res) {
  const item = await moveShoppingItemToPantry(
    req.user.id,
    req.validated.params.id,
    req.validated.body,
  );
  res.status(201).json({ data: item });
}
