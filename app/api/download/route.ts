import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

import { isXGifKey } from '@/helper/xPost';

// Browsers ignore <a download> on cross-origin links, so the GIF is streamed through this origin.
export async function GET(request: NextRequest) {
    const key = request.nextUrl.searchParams.get('gif');

    if (!isXGifKey(key))
        return NextResponse.json({ error: 'Invalid GIF' }, { status: 400 });

    try {
        const upstream = await fetch(`https://video.twimg.com/tweet_video/${key}.mp4`, {
            cache: 'no-store',
            redirect: 'error',
        });

        if (!upstream.ok || !upstream.body)
            return NextResponse.json({ error: 'GIF not available' }, { status: 502 });

        return new Response(upstream.body, {
            headers: {
                'Content-Type': 'video/mp4',
                'Content-Disposition': `attachment; filename="x-${key}.mp4"`,
            },
        });
    } catch {
        return NextResponse.json({ error: 'GIF not available' }, { status: 502 });
    }
}
