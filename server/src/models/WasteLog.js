import mongoose from 'mongoose';
import { commonSchemaOptions } from './schemaOptions.js';

const wasteLogSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  ingredient: { type: mongoose.Schema.Types.ObjectId, ref: 'Ingredient', required: true },
  ingredientName: { type: String, required: true },
  category: { type: String, required: true },
  quantity: { type: Number, required: true, min: 1, max: 1000000, validate: Number.isInteger },
  baseUnit: { type: String, enum: ['g', 'ml', 'pcs'], required: true },
  reason: { type: String, enum: ['expired', 'spoiled', 'other'], required: true },
  loggedAt: { type: Date, default: Date.now },
}, commonSchemaOptions);

wasteLogSchema.index({ user: 1, loggedAt: -1 });

export default mongoose.models.WasteLog ?? mongoose.model('WasteLog', wasteLogSchema);
