/* Heights of the sound bars in the drawing below, as parts of the row. */
const LEVELS = [
  0.3, 0.52, 0.44, 0.7, 0.94, 0.62, 0.8, 0.5, 0.36, 0.58, 0.88, 1, 0.74, 0.56, 0.66, 0.42, 0.28, 0.48, 0.78,
  0.9, 0.6, 0.72, 0.54, 0.34, 0.46, 0.68, 0.84, 0.64, 0.4, 0.5, 0.32, 0.22,
]
const STEP = 10

const Bars = ({ empty = 0 }: { empty?: number }) => {
  const width = LEVELS.length * 2 * STEP

  return (
    <svg viewBox={`0 0 ${width} 96`} className="mt-3 block w-full" aria-hidden="true">
      {LEVELS.map((level, i) => (
        <rect key={i} x={i * STEP} y={48 - level * 46} width="6" height={level * 92} rx="3" className="fill-accent" />
      ))}
      {Array.from({ length: empty }, (_, i) => (
        <rect key={i} x={(LEVELS.length + i) * STEP} y="45" width="6" height="6" rx="3" className="fill-soft" />
      ))}
    </svg>
  )
}

/** The same sound twice: a bigger file has more room, but nothing new to put in it. */
export const SoundSizes = () => (
  <figure className="space-y-9">
    <div>
      <p className="font-medium">The sound on YouTube, about 128 to 160 kbps</p>
      <Bars />
    </div>
    <div>
      <p className="font-medium">The same sound saved at 320 kbps</p>
      <Bars empty={LEVELS.length} />
    </div>
    <figcaption className="max-w-[56ch] text-soft">
      Width is file size. The dots are space with no extra sound in it.
    </figcaption>
  </figure>
)

/* Where the ball is in each picture of the GIF below, in dots from the left and from the top. */
const BALL = [
  [0, 0],
  [0, 2],
  [1, 4],
  [1, 2],
  [2, 1],
  [3, 2],
  [3, 4],
  [4, 3],
]

/** A GIF of a bouncing ball, twice: as whole pictures, and as an MP4 that only keeps what moves. */
export const GifSizes = () => (
  <figure className="space-y-9">
    <div>
      <p className="font-medium">A GIF is a row of whole pictures</p>
      <svg viewBox="0 0 640 64" className="mt-3 block w-full" aria-hidden="true">
        <defs>
          <pattern id="picture" width="8" height="8" patternUnits="userSpaceOnUse">
            <circle cx="4" cy="4" r="1.6" className="fill-soft" />
          </pattern>
          <g id="ball" className="fill-accent">
            {[1, 2, 4, 5, 6, 7, 8, 9, 10, 11, 13, 14].map((i) => (
              <circle key={i} cx={(i % 4) * 8 + 4} cy={Math.floor(i / 4) * 8 + 4} r="3.7" />
            ))}
          </g>
        </defs>
        {BALL.map(([x, y], i) => (
          <g key={i}>
            <path d={`M${i * 80} 0h64v64h-64z`} fill="url(#picture)" />
            <use href="#ball" x={i * 80 + x * 8} y={y * 8} />
          </g>
        ))}
      </svg>
    </div>
    <div>
      <p className="font-medium">An MP4 keeps one, then mostly the changes</p>
      <svg viewBox="0 0 640 64" className="mt-3 block w-full" aria-hidden="true">
        <path d="M0 0h64v64H0z" fill="url(#picture)" />
        {BALL.map(([x, y], i) => (
          <use key={i} href="#ball" x={i ? 40 + i * 40 : x * 8} y={y * 8} />
        ))}
      </svg>
    </div>
    <figcaption className="max-w-[56ch] text-soft">
      Width is file size, roughly. The same moving picture usually takes less space as an MP4.
    </figcaption>
  </figure>
)

/** Both picture sizes in one field of dots. A dot is 20 by 20 pixels: 64 by 36 dots make 720p, 32 by 18 make 360p. */
export const PictureSizes = () => (
  <figure>
    <p className="font-medium">720p</p>
    <svg viewBox="0 0 640 360" className="my-3 block w-full" aria-hidden="true">
      <pattern id="dots-720" width="10" height="10" patternUnits="userSpaceOnUse">
        <circle cx="5" cy="5" r="2.6" className="fill-soft" />
      </pattern>
      <pattern id="dots-360" width="10" height="10" patternUnits="userSpaceOnUse">
        <circle cx="5" cy="5" r="4.2" className="fill-accent" />
      </pattern>
      <path d="M0 0h640v360H320V180H0z" fill="url(#dots-720)" />
      <path d="M0 180h320v180H0z" fill="url(#dots-360)" />
    </svg>
    <p className="font-medium text-link">360p</p>
    <figcaption className="mt-8 max-w-[56ch] text-soft">
      Each dot stands for 400 pixels. 720p has four times as many as 360p.
    </figcaption>
  </figure>
)
