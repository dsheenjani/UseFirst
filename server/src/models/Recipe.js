import mongoose from 'mongoose';
import { commonSchemaOptions } from './schemaOptions.js';

const recipeIngredientSchema = new mongoose.Schema({
  ingredient: { type: mongoose.Schema.Types.ObjectId, ref: 'Ingredient', required: true },
  quantity: { type: Number, required: true, min: 1, validate: Number.isInteger },
}, { _id: false });

const recipeSchema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  title: { type: String, required: true, minlength: 3, maxlength: 80, trim: true },
  description: { type: String, maxlength: 300, default: '' },
  servings: { type: Number, required: true, min: 1, max: 20, validate: Number.isInteger },
  cookTimeMinutes: { type: Number, required: true, min: 5, max: 480, validate: Number.isInteger },
  tags: [{ type: String, lowercase: true, minlength: 2, maxlength: 20 }],
  ingredients: {
    type: [recipeIngredientSchema],
    required: true,
    validate: [
      { validator: (lines) => lines.length >= 1 && lines.length <= 30, message: 'A recipe needs 1–30 ingredient lines.' },
      {
        validator(lines) {
          const ids = lines.map((line) => String(line.ingredient));
          return new Set(ids).size === ids.length;
        },
        message: 'Ingredient lines must be unique.',
      },
    ],
  },
  steps: {
    type: [{ type: String, minlength: 3, maxlength: 500 }],
    required: true,
    validate: { validator: (steps) => steps.length >= 1 && steps.length <= 30, message: 'A recipe needs 1–30 steps.' },
  },
}, commonSchemaOptions);

recipeSchema.index({ owner: 1 });
recipeSchema.index({ tags: 1 });
recipeSchema.index({ title: 'text' });
recipeSchema.index({ owner: 1, title: 1 }, { unique: true });

export default mongoose.models.Recipe ?? mongoose.model('Recipe', recipeSchema);
