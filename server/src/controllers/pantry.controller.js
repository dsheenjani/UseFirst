import {
  createPantryItem,
  deletePantryItem,
  discardPantryItem,
  getPantryItem,
  getPantrySummary,
  listPantry,
  updatePantryItem,
} from '../services/pantry.service.js';

export async function listPantryItems(req, res) {
  const result = await listPantry(req.user.id, req.validated.query);
  res.json(result);
}

export async function pantrySummary(req, res) {
  res.json({ data: await getPantrySummary(req.user.id) });
}

export async function createPantry(req, res) {
  const item = await createPantryItem(req.user.id, req.validated.body);
  res.status(201).json({ data: item });
}

export async function pantryDetail(req, res) {
  const item = await getPantryItem(req.user.id, req.validated.params.id);
  res.json({ data: item });
}

export async function updatePantry(req, res) {
  const item = await updatePantryItem(req.user.id, req.validated.params.id, req.validated.body);
  res.json({ data: item });
}

export async function deletePantry(req, res) {
  await deletePantryItem(req.user.id, req.validated.params.id);
  res.json({ data: { deleted: true } });
}

export async function discardPantry(req, res) {
  const wasteLog = await discardPantryItem(
    req.user.id,
    req.validated.params.id,
    req.validated.body.reason,
  );
  res.json({ data: wasteLog });
}
