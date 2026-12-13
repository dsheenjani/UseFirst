import mongoose from 'mongoose';
import { commonSchemaOptions } from './schemaOptions.js';

const shoppingItemSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  ingredient: { type: mongoose.Schema.Types.ObjectId, ref: 'Ingredient', required: true },
  quantity: {
    type: Number,
    required: true,
    min: 1,
    max: 1000000,
    validate: Number.isInteger,
  },
  isBought: { type: Boolean, default: false },
  sourceRecipe: { type: mongoose.Schema.Types.ObjectId, ref: 'Recipe' },
}, commonSchemaOptions);

shoppingItemSchema.index(
  { user: 1, ingredient: 1 },
  { unique: true, partialFilterExpression: { isBought: false } },
);

export default mongoose.models.ShoppingItem ?? mongoose.model('ShoppingItem', shoppingItemSchema);
