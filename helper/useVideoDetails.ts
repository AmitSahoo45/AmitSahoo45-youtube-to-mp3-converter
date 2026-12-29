import { useEffect, useState } from 'react'

type VideoDetails = {
  title: string
  channel: string
}

/**
 * Asks YouTube for a video's title so people can check they pasted the right link.
 * Some videos do not share this. That never blocks converting, so failures stay quiet.
 */
export function useVideoDetails(videoId: string | null): VideoDetails | null {
  const [found, setFound] = useState<(VideoDetails & { videoId: string }) | null>(null)

  useEffect(() => {
    if (!videoId) return

    const request = new AbortController()
    const watchUrl = encodeURIComponent(`https://www.youtube.com/watch?v=${videoId}`)

    fetch(`https://www.youtube.com/oembed?format=json&url=${watchUrl}`, {
      signal: request.signal,
      credentials: 'omit',
    })
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => {
        if (typeof data?.title === 'string') {
          setFound({ videoId, title: data.title, channel: String(data.author_name || '') })
        }
      })
      .catch(() => {})

    return () => request.abort()
  }, [videoId])

  return found && found.videoId === videoId ? found : null
}
