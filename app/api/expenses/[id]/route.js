import { Expenses } from '@/lib/models'
import { route, body, json, oid, HttpError } from '@/lib/api'
import { cleanExpense, expenseView } from '@/lib/views'

const find = async (userId, id) => {
  const e = await Expenses.findOne({ _id: oid(id), userId })
  if (!e) throw new HttpError(404, 'Expense not found')
  return e
}

export const GET = route(async (req, { userId, params }) => json(expenseView(await find(userId, params.id))))

export const PUT = route(async (req, { userId, params }) => {
  const e = await find(userId, params.id)
  Object.assign(e, await cleanExpense(userId, await body(req)))
  await e.save()
  return json(expenseView(e))
})

export const DELETE = route(async (req, { userId, params }) => {
  await (await find(userId, params.id)).deleteOne()
  return json({ ok: true })
})
