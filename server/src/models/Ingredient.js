import mongoose from 'mongoose';
import { commonSchemaOptions } from './schemaOptions.js';

export const ingredientCategories = [
  'vegetable', 'fruit', 'dairy_eggs', 'grain', 'legume',
  'spice', 'meat_fish', 'bakery', 'condiment', 'other',
];

const ingredientSchema = new mongoose.Schema({
  name: { type: String, required: true, minlength: 2, maxlength: 60, trim: true },
  category: { type: String, enum: ingredientCategories, required: true },
  baseUnit: { type: String, enum: ['g', 'ml', 'pcs'], required: true },
  defaultShelfLifeDays: { type: Number, required: true, min: 1, validate: Number.isInteger },
  defaultLocation: { type: String, enum: ['fridge', 'pantry', 'freezer'], required: true },
  isStaple: { type: Boolean, default: false },
  aliases: [{ type: String, lowercase: true, trim: true }],
}, commonSchemaOptions);

ingredientSchema.index({ name: 1 }, { unique: true, collation: { locale: 'en', strength: 2 } });
ingredientSchema.index({ aliases: 1 });

export default mongoose.models.Ingredient ?? mongoose.model('Ingredient', ingredientSchema);
