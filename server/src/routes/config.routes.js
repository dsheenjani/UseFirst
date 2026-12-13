import { Router } from 'express';
import { env } from '../config/env.js';

const router = Router();

router.get('/', (req, res) => {
  res.json({
    data: {
      timezone: env.APP_TIMEZONE,
      useSoonDays: env.USE_SOON_DAYS,
      units: { g: ['g', 'kg'], ml: ['ml', 'l'], pcs: ['pcs'] },
      locations: ['fridge', 'pantry', 'freezer'],
      categories: ['vegetable', 'fruit', 'dairy_eggs', 'grain', 'legume', 'spice', 'meat_fish', 'bakery', 'condiment', 'other'],
      reasons: ['expired', 'spoiled', 'other'],
      recipeTags: ['quick', 'breakfast', 'dinner', 'vegetarian', 'non-vegetarian', 'beverage', 'high-protein'],
    },
  });
});

export default router;
