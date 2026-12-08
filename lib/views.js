import { HttpError, oid } from './api.js'
import { Tags } from './models.js'
import { isDay, toPaise } from './money.js'

export const tagView = t => ({ id: String(t._id), name: t.name, color: t.color, lastUsedAt: t.lastUsedAt })
export const expenseView = e => ({ id: String(e._id), tagId: String(e.tagId), amount: e.amount, day: e.day, note: e.note })

// Validates one expense from the client (amount in rupees) against the user's own tags.
export async function cleanExpense(userId, b) {
  const amount = toPaise(b?.amount)
  if (!amount) throw new HttpError(400, 'Enter an amount above ₹0')
  if (!isDay(b?.day)) throw new HttpError(400, 'Pick a valid date')
  if (!b?.tagId) throw new HttpError(400, 'Pick a tag')
  const tagId = oid(b.tagId)
  if (!(await Tags.exists({ _id: tagId, userId }))) throw new HttpError(400, 'That tag no longer exists')
  return { userId, tagId, amount, day: b.day, note: String(b.note || '').slice(0, 120) }
}
