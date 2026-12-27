const X_POST_URL = /^https?:\/\/(?:www\.|mobile\.)?(?:x|twitter)\.com\/(?:i\/web|\w{1,15})\/status\/(\d{1,19})(?:[/?#]|$)/i;
const X_POST_ID = /^\d{1,19}$/;
const X_GIF_URL = /^https:\/\/video\.twimg\.com\/tweet_video\/([\w-]{1,64})\.mp4(?:\?|$)/;
const X_GIF_KEY = /^[\w-]{1,64}$/;

export function getXPostId(url: string): string | null {
    return X_POST_URL.exec(url.trim())?.[1] ?? null;
}

export function isXPostId(value: unknown): value is string {
    return typeof value === 'string' && X_POST_ID.test(value);
}

export function getXGifKey(url: unknown): string | null {
    return typeof url === 'string' ? X_GIF_URL.exec(url)?.[1] ?? null : null;
}

export function isXGifKey(value: unknown): value is string {
    return typeof value === 'string' && X_GIF_KEY.test(value);
}
