import { servirFotoDelAlbum } from '@/lib/client-portal/imagen-taller'

export async function GET(_request: Request, { params }: { params: Promise<{ photoId: string }> }) {
  return servirFotoDelAlbum((await params).photoId)
}
