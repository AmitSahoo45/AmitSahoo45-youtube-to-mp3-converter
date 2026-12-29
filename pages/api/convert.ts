import type { NextApiRequest, NextApiResponse } from 'next';
import axios from 'axios';

import { Format, ThumbnailFormat } from '@/helper/types';
import { isAllowedDownloadUrl, isAllowedThumbnailUrl } from '@/helper/safeUrl';
import { isYouTubeId } from '@/helper/youtubeId';
import { getXGifKey, isXPostId } from '@/helper/xPost';

// Public guest credentials of X's own web app, the same ones yt-dlp uses.
// If lookups start failing, copy the current values from yt-dlp's extractor/twitter.py.
const X_GUEST_BEARER = 'AAAAAAAAAAAAAAAAAAAAANRILgAAAAAAnNwIzUejRCOuH5E6I8xnZz4puTs%3D1Zv7ttfk8LF81IUq16cHjhLTvJu4FA33AGWWjCpTnA';
const X_POST_QUERY = '2ICDjqPd81tulZcYrtpTuQ/TweetResultByRestId';

type Data = {
    success: boolean;
    link?: string;
    title?: string;
    error?: string;
    thumbnail?: ThumbnailFormat[];
    formats?: Format[];
};

export default async function handler(
    req: NextApiRequest,
    res: NextApiResponse<Data>
) {
    if (req.method !== 'POST')
        return res.status(405).json({ success: false });

    const { token, text, type } = req.body;

    if (!token)
        return res.status(400).json({ success: false, error: 'Missing token or text' });

    if (type === 'gif' ? !isXPostId(text) : !isYouTubeId(text))
        return res.status(400).json({ success: false, error: type === 'gif' ? 'Invalid post id' : 'Invalid video id' });

    try {
        const secretKey = process.env.RECAPTCHA_SECRET_KEY;

        if (!secretKey)
            return res.status(500).json({ success: false, error: 'Internal server error' });

        const verificationUrl = `https://www.google.com/recaptcha/api/siteverify?secret=${secretKey}&response=${token}`;

        const response = await axios.post(verificationUrl);
        const { success, score } = response.data;

        console.log('reCAPTCHA verification:' + score + ' ' + success);

        if (!success)
            return res.status(400).json({ success: false, error: 'reCAPTCHA verification failed' });

        if (score < 0.5)
            return res.status(400).json({ success: false, error: 'Verification failed. Refresh the page and try again.' });

        if (type === 'gif') {
            // X answers 404 to clients without a browser-like User-Agent.
            const headers = { Authorization: `Bearer ${X_GUEST_BEARER}`, 'User-Agent': 'Mozilla/5.0' };

            const { data: guest } = await axios.post('https://api.x.com/1.1/guest/activate.json', null, { headers, timeout: 10000 });
            const { data: post } = await axios.get(`https://x.com/i/api/graphql/${X_POST_QUERY}`, {
                params: {
                    variables: JSON.stringify({ tweetId: text, withCommunity: false, includePromotedContent: false, withVoice: false }),
                    features: '{}',
                },
                headers: { ...headers, 'x-guest-token': guest.guest_token },
                timeout: 10000,
            });

            const result = post.data?.tweetResult?.result;
            const media: { type: string; video_info?: { variants?: { url?: string }[] } }[] =
                (result?.tweet ?? result)?.legacy?.extended_entities?.media ?? [];
            const gifKey = getXGifKey(media.find((item) => item.type === 'animated_gif')?.video_info?.variants?.[0]?.url);

            if (!gifKey)
                return res.status(404).json({ success: false, error: 'No GIF found in this post' });

            return res.status(200).json({
                success: true,
                link: `/api/download?gif=${gifKey}`,
                title: `x-${gifKey}.mp4`,
            });
        }

        const internalSecret = process.env.BACKEND_INTERNAL_SECRET;

        if (!internalSecret)
            return res.status(500).json({ success: false, error: 'Internal server error' });

        let fetchVideoUrl;

        switch (type) {
            case 'mp3':
                fetchVideoUrl = `${process.env.NEXT_PUBLIC_API_KEY}/api/fetchVideo`;
                break;
            case 'mp4':
                fetchVideoUrl = `${process.env.NEXT_PUBLIC_API_KEY}/api/convertToMp4`;
                break;

            default:
                return res.status(400).json({ success: false, error: 'Invalid type' });
        }
        const { data } = await axios.post(fetchVideoUrl, { text }, {
            headers: { Authorization: `Bearer ${internalSecret}` },
            timeout: 120000,
        });

        if (type === 'mp4')
            return res.status(200).json({
                success: true,
                title: data.title,
                thumbnail: Array.isArray(data.thumbnail)
                    ? data.thumbnail.filter((item: ThumbnailFormat) => isAllowedThumbnailUrl(item?.url))
                    : data.thumbnail,
                formats: Array.isArray(data.adaptiveFormats)
                    ? data.adaptiveFormats.filter((item: Format) => isAllowedDownloadUrl(item?.url))
                    : data.adaptiveFormats,
            })

        return res.status(200).json({
            success: true,
            link: data.link,
            title: data.title,
        });
    } catch (error) {
        const status = axios.isAxiosError(error) ? error.response?.status : undefined;
        console.error('Error in /api/convert', { status });
        return res.status(500).json({ success: false, error: 'Conversion failed' });
    }
}