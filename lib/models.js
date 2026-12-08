import mongoose from 'mongoose'
import { COLORS } from './money.js'

const { Schema, models, model } = mongoose
const id = Schema.Types.ObjectId

const User = new Schema({
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },
  failedLogins: { type: Number, default: 0 },
  lockedUntil: Date,
}, { timestamps: true })

// A tag's group is the part of its name before the last dash ("travel-bike" -> "travel").
// Colour belongs to the group, so every tag in a group carries the same one.
const Tag = new Schema({
  userId: { type: id, required: true },
  name: { type: String, required: true, match: /^[a-z0-9]+(-[a-z0-9]+)*$/, maxlength: 40 },
  color: { type: String, enum: Object.keys(COLORS), default: 'amber' },
  lastUsedAt: { type: Date, default: null },
}, { timestamps: true })
Tag.index({ userId: 1, name: 1 }, { unique: true })

// amount is whole paise so sums never drift; day is the local date (YYYY-MM-DD) it was spent.
const Expense = new Schema({
  userId: { type: id, required: true },
  tagId: { type: id, required: true },
  amount: { type: Number, required: true, min: 1, max: 1e9 },
  day: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
  note: { type: String, default: '', maxlength: 120, trim: true },
  mode: { type: String, enum: ['cash', 'online'] }, // how it was paid; older expenses have none
}, { timestamps: true })
Expense.index({ userId: 1, day: -1 })

export const Users = models.User || model('User', User)
export const Tags = models.Tag || model('Tag', Tag)
export const Expenses = models.Expense || model('Expense', Expense)
