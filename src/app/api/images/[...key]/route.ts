import type { NextRequest } from 'next/server'
import { getImageResponse } from '@/features/media/services/image-delivery.service'

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ key: string[] }> },
) {
  return getImageResponse(req, params)
}
