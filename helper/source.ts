import { getXPostId } from './xPost'
import { extractYouTubeId } from './youtubeId'

/** What a pasted link points to: a YouTube video, or a post on X. */
export type Source = {
  site: 'youtube' | 'x'
  id: string
  /** The account named in the link of a post. */
  author?: string
}

export function readLink(link: string): Source | null {
  const videoId = extractYouTubeId(link)
  if (videoId) return { site: 'youtube', id: videoId }

  const typed = link.trim()
  const address = /^https?:/i.test(typed) ? typed : `https://${typed}`
  const postId = getXPostId(address)
  if (!postId) return null

  const author = /\.com\/(\w+)\/status\//i.exec(address)?.[1]
  return { site: 'x', id: postId, author: author === 'i' ? undefined : author }
}
