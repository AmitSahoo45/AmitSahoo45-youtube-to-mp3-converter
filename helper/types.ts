export type ConvertFormat = 'mp3' | 'mp4' | 'gif'

export type Format = {
    qualityLabel: string,
    url: string,
    itag?: number
}

export type ThumbnailFormat = {
    url: string,
    height: number,
    width: number
}
