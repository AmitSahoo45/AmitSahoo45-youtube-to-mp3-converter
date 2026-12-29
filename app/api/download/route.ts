import { execFile } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

import { isXGifKey } from '@/helper/xPost';

export const maxDuration = 60;

const run = promisify(execFile);

// Spelled out instead of imported, because this is how the Next.js build knows to ship the program with this route.
const FFMPEG = join(process.cwd(), 'node_modules/ffmpeg-static', process.platform === 'win32' ? 'ffmpeg.exe' : 'ffmpeg');

// X's GIFs have no sound track, uneven frame timing and B-frames, and WhatsApp rejects some of them.
async function toShareableMp4(source: ArrayBuffer): Promise<Blob> {
    const folder = await mkdtemp(join(tmpdir(), 'gif-'));

    try {
        const input = join(folder, 'in.mp4');
        const output = join(folder, 'out.mp4');
        await writeFile(input, Buffer.from(source));
        await run(FFMPEG, [
            '-v', 'error',
            '-i', input,
            '-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=stereo',
            '-vf', "scale='trunc(max(iw,480)/2)*2':-2:flags=lanczos,fps=30,format=yuv420p",
            '-c:v', 'libx264', '-profile:v', 'baseline', '-preset', 'veryfast', '-crf', '20',
            '-c:a', 'aac', '-b:a', '64k',
            '-shortest', '-movflags', '+faststart',
            output,
        ], { timeout: 50000 });

        return new Blob([await readFile(output)]);
    } finally {
        await rm(folder, { recursive: true, force: true });
    }
}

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

        // The page previews the original. Only saving converts it.
        const save = request.nextUrl.searchParams.get('save') === '1';
        const body = save ? (await toShareableMp4(await upstream.arrayBuffer())).stream() : upstream.body;

        return new Response(body, {
            headers: {
                'Content-Type': 'video/mp4',
                'Content-Disposition': `attachment; filename="x-${key}.mp4"`,
            },
        });
    } catch (error) {
        console.error('Error in /api/download', error);
        return NextResponse.json({ error: 'GIF not available' }, { status: 502 });
    }
}
