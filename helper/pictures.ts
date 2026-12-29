/** A picture for the artwork. The first address that works is used. */
export type Picture = {
  id: string
  addresses: string[]
  /** The moving version. Only GIFs have one. */
  film?: string
}

/** Not every video has the large picture, so the smaller one comes second. */
export const videoPicture = (videoId: string): Picture => ({
  id: videoId,
  addresses: ['maxresdefault', 'hqdefault'].map((name) => `https://i.ytimg.com/vi/${videoId}/${name}.jpg`),
})

/** X only sends a GIF's file to its own pages, so it reaches the browser through this site. */
export const gifFile = (key: string) => `/api/download?gif=${key}`

export const gifPicture = (key: string): Picture => ({
  id: key,
  addresses: [`https://pbs.twimg.com/tweet_video_thumb/${key}.jpg`],
  film: gifFile(key),
})
