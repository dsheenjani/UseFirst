import mongoose from 'mongoose';
import { commonSchemaOptions, isCalendarDate } from './schemaOptions.js';
import { getToday, addCalendarDays } from '../utils/today.js';

const pantryItemSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: false },
  ingredient: { type: mongoose.Schema.Types.ObjectId, ref: 'Ingredient', required: true },
  quantity: {
    type: Number,
    required: true,
    min: 1,
    max: 1000000,
    validate: Number.isInteger,
  },
  location: { type: String, enum: ['fridge', 'pantry', 'freezer'], required: true },
  purchasedOn: {
    type: String,
    required: true,
    validate: { validator: isCalendarDate, message: 'Must be a valid YYYY-MM-DD date.' },
  },
  expiresOn: {
    type: String,
    required: true,
    validate: { validator: isCalendarDate, message: 'Must be a valid YYYY-MM-DD date.' },
  },
  note: { type: String, maxlength: 200, default: '' },
}, commonSchemaOptions);

pantryItemSchema.pre('validate', function validateDates() {
  if (!isCalendarDate(this.purchasedOn) || !isCalendarDate(this.expiresOn)) return;
  if (this.purchasedOn > getToday()) this.invalidate('purchasedOn', 'Purchase date cannot be in the future.');
  if (this.expiresOn < this.purchasedOn) this.invalidate('expiresOn', 'Expiry cannot be before purchase.');
  if (this.expiresOn > addCalendarDays(this.purchasedOn, 3650)) {
    this.invalidate('expiresOn', 'Expiry cannot be more than 3650 days after purchase.');
  }
});

pantryItemSchema.index({ user: 1, expiresOn: 1 });
pantryItemSchema.index({ user: 1, ingredient: 1, expiresOn: 1 });

export default mongoose.models.PantryItem ?? mongoose.model('PantryItem', pantryItemSchema);
