import mongoose from 'mongoose';
import { commonSchemaOptions } from './schemaOptions.js';

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, minlength: 2, maxlength: 60, trim: true },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
    maxlength: 254,
    match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  },
  passwordHash: { type: String, required: true, select: false },
}, commonSchemaOptions);

export default mongoose.models.User ?? mongoose.model('User', userSchema);
