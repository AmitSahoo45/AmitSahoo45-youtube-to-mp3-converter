import getVideoId from 'get-video-id';

const YT_ID = /^[a-zA-Z0-9_-]{11}$/;
const LIVE_URL = /youtube\.com\/live\/([a-zA-Z0-9_-]{11})(?:[/?#&]|$)/i;

export function isYouTubeId(value: unknown): value is string {
    return typeof value === 'string' && YT_ID.test(value);
}

/** Reads the video id from a pasted link. Returns null for anything that is not a YouTube video. */
export function extractYouTubeId(link: string): string | null {
    const trimmed = link.trim();
    if (!trimmed)
        return null;

    const live = trimmed.match(LIVE_URL);
    if (live)
        return live[1];

    const { id, service } = getVideoId(trimmed);
    return service === 'youtube' && isYouTubeId(id) ? id : null;
}
