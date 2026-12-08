import { Expenses, Tags } from '@/lib/models'
import { route, body, json, oid, HttpError } from '@/lib/api'
import { cleanTagName, groupOf } from '@/lib/money'
import { tagView } from '@/lib/views'

// Rename a tag. Its expenses follow it (they point at the tag's id); moving into an existing group takes that group's colour.
export const PUT = route(async (req, { userId, params }) => {
  const tag = await Tags.findOne({ _id: oid(params.id), userId })
  if (!tag) throw new HttpError(404, 'Tag not found')
  const name = cleanTagName((await body(req)).name)
  if (!name) throw new HttpError(400, 'Give the tag a name, like food-office')
  if (name.length > 40) throw new HttpError(400, 'Keep the tag name under 40 characters')
  if (name === tag.name) return json(tagView(tag))
  if (await Tags.exists({ userId, name })) throw new HttpError(409, `You already have ${name}`)
  const g = groupOf(name)
  const mate = await Tags.findOne({ userId, _id: { $ne: tag._id }, name: { $in: [g, new RegExp(`^${g}-`)] } })
  tag.name = name
  if (mate) tag.color = mate.color
  await tag.save()
  return json(tagView(tag))
})

// Deletes a tag and every expense filed under it (the page confirms first, showing how many).
export const DELETE = route(async (req, { userId, params }) => {
  const tag = await Tags.findOne({ _id: oid(params.id), userId })
  if (!tag) throw new HttpError(404, 'Tag not found')
  const { deletedCount } = await Expenses.deleteMany({ userId, tagId: tag._id })
  await tag.deleteOne()
  return json({ ok: true, expensesDeleted: deletedCount })
})
