// Creates (or resets the password of) the one kharcha account.
// Usage: node --env-file=.env.local scripts/create-user.mjs you@example.com 'a-long-password'
import bcrypt from 'bcryptjs'
import mongoose from 'mongoose'

const [email, password] = process.argv.slice(2)
if (!email || !password || password.length < 8) { console.error('Usage: create-user.mjs <email> <password of 8+ characters>'); process.exit(1) }
await mongoose.connect(process.env.MONGODB_URI)
const users = mongoose.connection.db.collection('users')
const now = new Date()
const r = await users.updateOne({ email: email.toLowerCase() },
  { $set: { passwordHash: await bcrypt.hash(password, 10), failedLogins: 0, lockedUntil: null, updatedAt: now }, $setOnInsert: { createdAt: now } }, { upsert: true })
console.log(r.upsertedCount ? 'created' : 'password reset', email)
await mongoose.disconnect()
