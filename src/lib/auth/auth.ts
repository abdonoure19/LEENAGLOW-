import 'server-only'
import { getDb } from '../db/client'
import { createAuth, type AuthInstance } from './core'

const globalForAuth = globalThis as unknown as { __leenaglowAuth?: AuthInstance }

export function getAuth(): AuthInstance {
  globalForAuth.__leenaglowAuth ??= createAuth(getDb())
  return globalForAuth.__leenaglowAuth
}
