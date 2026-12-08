import mongoose from 'mongoose'

// Serverless functions are reused between requests, so keep one connection on globalThis.
const cache = globalThis._mongo || (globalThis._mongo = { conn: null, promise: null })

export async function db() {
  if (cache.conn) return cache.conn
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is not set')
  cache.promise ||= mongoose.connect(process.env.MONGODB_URI, { bufferCommands: false })
  try {
    cache.conn = await cache.promise
  } catch (e) {
    cache.promise = null
    throw e
  }
  return cache.conn
}
