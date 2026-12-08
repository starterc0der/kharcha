import { Expenses, Tags } from '@/lib/models'
import { route, body, json, HttpError } from '@/lib/api'
import { isDay } from '@/lib/money'
import { cleanExpense, expenseView } from '@/lib/views'

// Expenses between from and to (inclusive, YYYY-MM-DD), newest first.
export const GET = route(async (req, { userId }) => {
  const p = new URL(req.url).searchParams
  const q = { userId }
  if (isDay(p.get('from')) || isDay(p.get('to'))) q.day = { ...(isDay(p.get('from')) && { $gte: p.get('from') }), ...(isDay(p.get('to')) && { $lte: p.get('to') }) }
  const list = await Expenses.find(q).sort({ day: -1, createdAt: -1 }).limit(5000).lean()
  return json(list.map(expenseView))
})

// One expense ({ amount, day, tagId, note }) or many ({ items: [...] }, the bulk screen). All or nothing.
export const POST = route(async (req, { userId }) => {
  const b = await body(req)
  const raw = Array.isArray(b.items) ? b.items : [b]
  if (!raw.length || raw.length > 200) throw new HttpError(400, 'Add between 1 and 200 rows at a time')
  const docs = []
  for (const [i, x] of raw.entries()) {
    try { docs.push(await cleanExpense(userId, x)) } catch (e) { throw raw.length > 1 ? new HttpError(400, `Row ${i + 1}: ${e.message}`) : e }
  }
  const saved = await Expenses.insertMany(docs)
  await Tags.updateMany({ _id: { $in: docs.map(d => d.tagId) }, userId }, { lastUsedAt: new Date() })
  return json(saved.map(expenseView), 201)
})
