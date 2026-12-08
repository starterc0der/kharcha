import { Expenses, Tags } from '@/lib/models'
import { route, body, json, HttpError } from '@/lib/api'
import { COLORS, cleanTagName, groupOf } from '@/lib/money'
import { tagView } from '@/lib/views'

// The user's tags, most recently used first (the Add screen shows the top ones), with all-time count and total.
export const GET = route(async (req, { userId }) => {
  const [tags, sums] = await Promise.all([
    Tags.find({ userId }).sort({ lastUsedAt: -1, name: 1 }).lean(),
    Expenses.aggregate([{ $match: { userId } }, { $group: { _id: '$tagId', count: { $sum: 1 }, total: { $sum: '$amount' } } }]),
  ])
  const by = Object.fromEntries(sums.map(s => [String(s._id), s]))
  return json(tags.map(t => ({ ...tagView(t), count: by[String(t._id)]?.count || 0, total: by[String(t._id)]?.total || 0 })))
})

// New tag. The colour is the group's: picking one recolours every tag in that group.
export const POST = route(async (req, { userId }) => {
  const b = await body(req)
  const name = cleanTagName(b.name)
  if (!name) throw new HttpError(400, 'Give the tag a name, like food-office')
  if (name.length > 40) throw new HttpError(400, 'Keep the tag name under 40 characters')
  const color = COLORS[b.color] ? b.color : 'amber'
  if (await Tags.exists({ userId, name })) throw new HttpError(409, `You already have ${name}`)
  const g = groupOf(name)
  const mates = (await Tags.find({ userId }).select('name').lean()).filter(t => groupOf(t.name) === g)
  await Tags.updateMany({ _id: { $in: mates.map(t => t._id) } }, { color })
  const t = await Tags.create({ userId, name, color })
  return json(tagView(t), 201)
})
