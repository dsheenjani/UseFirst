import { getWasteSummary, listWaste } from '../services/waste.service.js';

export async function listWasteLogs(req, res) {
  res.json(await listWaste(req.user.id, req.validated.query));
}

export async function wasteSummary(req, res) {
  res.json({ data: await getWasteSummary(req.user.id, req.validated.query.months) });
}
