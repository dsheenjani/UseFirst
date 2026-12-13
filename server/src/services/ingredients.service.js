import Ingredient from '../models/Ingredient.js';
import escapeRegex from '../utils/escapeRegex.js';

export async function searchIngredients({ search, category, limit }) {
  const filter = {};
  if (category) filter.category = category;

  let nameMatch;
  if (search) {
    const escapedPrefix = `^${escapeRegex(search)}`;
    nameMatch = new RegExp(escapedPrefix, 'i');
    filter.$or = [{ name: nameMatch }, { aliases: nameMatch }];
  }

  const ingredients = await Ingredient.find(filter)
    .select('name category baseUnit defaultShelfLifeDays defaultLocation isStaple')
    .collation({ locale: 'en', strength: 2 })
    .lean();

  ingredients.sort((a, b) => {
    const aNameMatch = nameMatch ? nameMatch.test(a.name) : false;
    const bNameMatch = nameMatch ? nameMatch.test(b.name) : false;
    if (aNameMatch !== bNameMatch) return aNameMatch ? -1 : 1;
    return a.name.localeCompare(b.name);
  });

  return ingredients.slice(0, limit).map((ingredient) => ({
    id: String(ingredient._id),
    name: ingredient.name,
    category: ingredient.category,
    baseUnit: ingredient.baseUnit,
    defaultShelfLifeDays: ingredient.defaultShelfLifeDays,
    defaultLocation: ingredient.defaultLocation,
    isStaple: ingredient.isStaple,
  }));
}
