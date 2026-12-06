import { type NextRequest, NextResponse } from 'next/server'
import { handleUpload } from '@/features/media/services/upload.service'
import {
  corsPreflight,
  isTrustedWriteOrigin,
  withCors,
} from '@/server/http/cors'

// www.19981204.xyz/notes/ uploads memo media here with the admin cookie.
export function OPTIONS(req: NextRequest) {
  return corsPreflight(req, 'POST, OPTIONS')
}

export async function POST(req: NextRequest) {
  if (!isTrustedWriteOrigin(req)) {
    return withCors(
      req,
      NextResponse.json({ error: 'Forbidden origin' }, { status: 403 }),
    )
  }
  return withCors(req, await handleUpload(req))
}
