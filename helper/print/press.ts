import type { Picture } from '@/helper/pictures'
import { FRAG, VERT, WAVE_POINTS } from './shader'

/** What the artwork is showing: nothing pasted yet, the video, or one of its files. */
export type Look = 'link' | 'video' | 'making-mp3' | 'making-mp4' | 'making-gif' | 'mp3' | 'mp4' | 'gif'

type Size = {
  width: number
  height: number
  /** The header and the link box cover the artwork at the top and the bottom. */
  top: number
  bottom: number
  /** Text on top of the artwork, as x, y, width and height. The wave runs around it. */
  text?: number[][]
}

export type Press = {
  resize: (size: Size) => void
  /** Reads the colours of the current paper from the page and prints with them. */
  usePaper: () => void
  show: (look: Look, picture: Picture | null) => void
  /** Prints the strip that shows a video on its way to becoming a file. */
  printStrip: (picture: HTMLImageElement) => void
  /** Moves the place where the strip turns into its file, as a part of the width. Null puts it back. */
  slide: (to: number | null) => void
  pluck: (x: number, y: number, movedY: number) => void
  pause: (paused: boolean) => void
  destroy: () => void
}

type Options = {
  /** No movement: every change is drawn once, finished. */
  still: boolean
  /** Set for the strip. Says what its right-hand end shows. */
  strip?: 'bars' | 'picture'
}

type Move = { from: number; to: number; start: number; length: number }
type Dial = 'ink' | 'bars' | 'photo' | 'loud' | 'drawn'

const STRING_POINTS = 40

/* One shader compiles at a time, so the opening screen never waits for the strip further down. */
let compiling = Promise.resolve()
const REST_AFTER = 25_000
const REACH = 1.6
const CUT = 0.67
const PICTURE_W = 1280
const PICTURE_H = 720
const SCREENS = ['dots', 'grain', 'thread', 'dither']

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(2 - 2 * t, 3) / 2)

function smooth(from: number, to: number, x: number) {
  const t = Math.min(1, Math.max(0, (x - from) / (to - from)))
  return t * t * (3 - 2 * t)
}

const toRgb = (hex: string) =>
  [1, 3, 5].map((at) => parseInt(hex.trim().slice(at, at + 2), 16) / 255) as [number, number, number]

function loadImage(src: string) {
  return new Promise<HTMLImageElement | null>((resolve) => {
    const image = new Image()
    image.crossOrigin = 'anonymous'
    image.onload = () => resolve(image)
    image.onerror = () => resolve(null)
    image.src = src
  })
}

async function loadPicture({ addresses, film }: Picture) {
  for (const address of addresses) {
    const image = await loadImage(address)
    /* When YouTube does not have a picture, it sends a tiny grey one instead. */
    if (image && (film || image.naturalWidth > 200)) return film ? copy(image) : trim(image)
  }
  return null
}

/** A GIF keeps its own shape. */
function copy(image: HTMLImageElement) {
  const canvas = document.createElement('canvas')
  canvas.width = image.naturalWidth
  canvas.height = image.naturalHeight
  canvas.getContext('2d')?.drawImage(image, 0, 0)
  return canvas
}

/** Cuts the picture to 16:9, which removes the black bars on the smaller one. */
function trim(image: HTMLImageElement) {
  const canvas = document.createElement('canvas')
  canvas.width = PICTURE_W
  canvas.height = PICTURE_H
  const scale = Math.max(PICTURE_W / image.naturalWidth, PICTURE_H / image.naturalHeight)
  const w = image.naturalWidth * scale
  const h = image.naturalHeight * scale
  canvas.getContext('2d')?.drawImage(image, (PICTURE_W - w) / 2, (PICTURE_H - h) / 2, w, h)
  return canvas
}

function plainPicture() {
  const canvas = document.createElement('canvas')
  canvas.width = PICTURE_W
  canvas.height = PICTURE_H
  return canvas
}

/** The darkest and lightest tones, so a flat picture still prints with full contrast. */
function readLevels(picture: HTMLCanvasElement | HTMLVideoElement): [number, number] {
  const small = document.createElement('canvas')
  small.width = 64
  small.height = 36
  const context = small.getContext('2d')
  if (!context) return [0, 1]
  context.drawImage(picture, 0, 0, 64, 36)
  const { data } = context.getImageData(0, 0, 64, 36)
  const tones: number[] = []
  for (let i = 0; i < data.length; i += 4) {
    tones.push((data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114) / 255)
  }
  tones.sort((a, b) => a - b)
  const dark = tones[Math.floor(tones.length * 0.03)]
  const light = tones[Math.floor(tones.length * 0.97)]
  return light - dark > 0.15 ? [dark, light] : [Math.max(0, dark - 0.2), Math.min(1, light + 0.2)]
}

/** Returns null when the browser cannot draw it, so the caller can show something simpler. */
export function createPress(canvas: HTMLCanvasElement, { still, strip }: Options): Press | null {
  const context = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false })
  if (!context) return null
  const gl = context

  let program: WebGLProgram | null = null
  let ready = false
  let destroyed = false
  let paused = false
  let frame = 0

  const places = new Map<string, WebGLUniformLocation | null>()
  const at = (name: string) => {
    if (!places.has(name)) places.set(name, gl.getUniformLocation(program!, name))
    return places.get(name)!
  }

  let paper = { sheet: [1, 1, 1], tint: [0, 0, 0], deep: [0, 0, 0], night: 0, screen: [1, 0, 0, 0] }
  let size: Size = { width: 0, height: 0, top: 0, bottom: 0 }
  let density = 1

  let picture: HTMLCanvasElement | null = null
  let shape = PICTURE_W / PICTURE_H
  let levels: [number, number] = [0, 1]
  let pictureOf: string | null = null
  let loading: string | null = null
  let blank = false
  let wanted: { look: Look; picture: Picture | null } = { look: 'link', picture: null }

  let film: HTMLVideoElement | null = null
  let filmLoad: AbortController | null = null
  let filmAt = -1
  let levelsAt = 0

  const dials: Record<Dial, number> = { ink: 0, bars: 0, photo: 0, loud: 0, drawn: 0 }
  const moves = new Map<Dial, Move>()
  let sweeping = false
  let sweep = -1
  let cut = CUT
  let cutGoal = CUT

  const string = new Float32Array(STRING_POINTS)
  const speed = new Float32Array(STRING_POINTS)
  let ringing = false

  let time = 3
  let pace = still ? 0 : 1
  let lastFrame = 0
  let lastDraw = 0
  let lastTouch = 0

  /* ---------- setting up ---------- */

  function build(done: () => void) {
    if (destroyed || gl.isContextLost()) {
      done()
      return
    }
    const vertex = gl.createShader(gl.VERTEX_SHADER)!
    const fragment = gl.createShader(gl.FRAGMENT_SHADER)!
    gl.shaderSource(vertex, VERT)
    gl.shaderSource(fragment, FRAG)
    gl.compileShader(vertex)
    gl.compileShader(fragment)
    program = gl.createProgram()!
    gl.attachShader(program, vertex)
    gl.attachShader(program, fragment)
    gl.bindAttribLocation(program, 0, 'a')
    gl.linkProgram(program)

    /* Compiling can take a moment. Where the browser allows it, wait without blocking the page. */
    const parallel = gl.getExtension('KHR_parallel_shader_compile')
    const check = () => {
      const alive = !destroyed && !gl.isContextLost()
      if (alive && parallel && !gl.getProgramParameter(program!, parallel.COMPLETION_STATUS_KHR)) {
        setTimeout(check, 16)
        return
      }
      if (alive && gl.getProgramParameter(program!, gl.LINK_STATUS)) finish()
      done()
    }
    check()
  }

  const queueBuild = () => {
    compiling = compiling.then(() => new Promise<void>(build))
  }

  function finish() {
    places.clear()
    gl.useProgram(program)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)

    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]))
    ready = true
    if (picture) upload(picture)

    if (!strip) turn('drawn', 1, 1900)
    wake()
  }

  function upload(next: HTMLCanvasElement) {
    picture = next
    shape = next.width / next.height
    levels = readLevels(next)
    if (ready) send(next)
  }

  function send(next: TexImageSource) {
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, next)
    gl.generateMipmap(gl.TEXTURE_2D)
  }

  /* ---------- moving ---------- */

  function turn(dial: Dial, to: number, length: number) {
    if (still) {
      dials[dial] = to
      moves.delete(dial)
      return
    }
    const going = moves.get(dial)
    if (going ? going.to === to : dials[dial] === to) return
    moves.set(dial, { from: dials[dial], to, start: performance.now(), length })
  }

  function apply(look: Look) {
    const isMp3 = look === 'mp3' || look === 'making-mp3'
    /* Without a picture there is nothing to print, but the sound bars still work in plain ink. */
    const shown = look !== 'link' && pictureOf !== null && pictureOf === wanted.picture?.id && (!blank || isMp3)
    turn('ink', shown ? 1 : 0, shown ? 1700 : 900)
    turn('bars', isMp3 ? 1 : 0, isMp3 ? 1200 : 800)
    turn('loud', look === 'making-mp3' ? 1 : 0, 900)
    turn('photo', look === 'mp4' ? 1 : 0, look === 'mp4' ? 2000 : 600)
    sweeping = look === 'making-mp4' && !still
    if (sweeping && sweep < 0) sweep = 0
    if (look === 'gif' && shown) startFilm()
    else stopFilm()
    wake()
  }

  /** A GIF that is ready plays in the print. Where that is not allowed, its still picture stays. */
  async function startFilm() {
    const address = wanted.picture?.film
    if (film || filmLoad || still || !address) return
    const load = (filmLoad = new AbortController())
    try {
      /* Safari only plays a video from a server that can send parts of it, so get the whole file first. */
      const reply = await fetch(address, { signal: load.signal })
      if (!reply.ok) return
      const file = await reply.blob()
      if (filmLoad !== load) return
      film = document.createElement('video')
      film.muted = film.loop = film.playsInline = true
      film.src = URL.createObjectURL(file)
      filmAt = -1
      wake()
    } catch {
      /* The still picture is already there. */
    }
  }

  function stopFilm() {
    filmLoad?.abort()
    filmLoad = null
    if (!film) return
    film.pause()
    URL.revokeObjectURL(film.src)
    film = null
  }

  /** Prints the picture the GIF has reached. */
  function printFilm(now: number) {
    if (!film || film.paused) return false
    if (now - lastTouch > REST_AFTER) film.pause()
    if (film.readyState > 1 && film.currentTime !== filmAt) {
      filmAt = film.currentTime
      send(film)
      /* Many GIFs start on a black or empty picture, so its tones say little about the rest. */
      if (now - levelsAt > 300) {
        levelsAt = now
        const [dark, light] = readLevels(film)
        levels = [Math.min(levels[0], dark), Math.max(levels[1], light)]
      }
    }
    return true
  }

  function moveString(seconds: number) {
    const steps = Math.min(6, Math.max(1, Math.round(seconds * 120)))
    const h = seconds / steps
    let energy = 0
    for (let step = 0; step < steps; step++) {
      for (let i = 0; i < STRING_POINTS; i++) {
        const left = string[Math.max(0, i - 1)]
        const right = string[Math.min(STRING_POINTS - 1, i + 1)]
        speed[i] += ((left - 2 * string[i] + right) * 900 - string[i] * 70 - speed[i] * 3) * h
      }
      for (let i = 0; i < STRING_POINTS; i++) {
        string[i] = Math.max(-1.2, Math.min(1.2, string[i] + speed[i] * h))
        energy = Math.max(energy, Math.abs(string[i]), Math.abs(speed[i]) / 8)
      }
    }
    ringing = energy > 0.004
    if (!ringing) string.fill(0)
  }

  function tick(now: number) {
    frame = 0
    if (destroyed || paused || !ready) return
    const seconds = Math.min(0.05, (now - lastFrame) / 1000 || 0.016)
    lastFrame = now

    moves.forEach((move, dial) => {
      const t = Math.min(1, Math.max(0, (now - move.start) / move.length))
      dials[dial] = move.from + (move.to - move.from) * ease(t)
      if (t === 1) moves.delete(dial)
    })

    if (sweep >= 0) {
      sweep += seconds / 2.6
      if (sweep >= 1) sweep = sweeping ? 0 : -1
    }
    if (ringing) moveString(seconds)
    const sliding = Math.abs(cutGoal - cut) > 0.0005
    if (sliding) cut += (cutGoal - cut) * (1 - Math.exp(-seconds * 8))

    /* The wave drifts while somebody is here, then comes to rest so an idle tab costs nothing. */
    const drifting = !still && !strip && dials.ink < 1
    const goal = !drifting ? 0 : wanted.look === 'making-gif' ? 5 : now - lastTouch < REST_AFTER ? 1 : 0
    pace += (goal - pace) * Math.min(1, seconds * 1.2)
    if (dials.loud > 0) time += seconds
    else time += seconds * pace

    const playing = printFilm(now)
    const lively = moves.size > 0 || ringing || sliding || sweep >= 0 || dials.loud > 0
    if (lively || now - lastDraw > 30) {
      draw()
      lastDraw = now
    }
    if (lively || playing || (drifting && pace > 0.01)) request()
  }

  function request() {
    if (!frame && !paused && !destroyed) frame = requestAnimationFrame(tick)
  }

  function wake() {
    if (!ready || paused) return
    lastTouch = performance.now()
    if (film?.paused) film.play().catch(() => {})
    if (!frame) lastFrame = lastTouch
    request()
  }

  /* ---------- printing ---------- */

  const wave = new Float32Array(WAVE_POINTS * 2)
  /** The free height at each point of the wave: where the heading ends, and where the link box starts. */
  const gaps = Array.from({ length: WAVE_POINTS }, () => [-Infinity, Infinity])
  const landscape = () => size.width > 700 && size.width > size.height

  function findGaps() {
    const { width: w, height: h, text = [] } = size
    const linkBox = text.length ? text[text.length - 1][1] : h
    for (let i = 0; i < WAVE_POINTS; i++) {
      const x = Math.min(Math.max((i - 1) / (WAVE_POINTS - 3), 0), 1) * w
      gaps[i] = [-Infinity, Infinity]
      for (const [left, top, width, height] of text) {
        if (landscape() && (x < left - 90 || x > left + width + 90)) continue
        if (top < linkBox) gaps[i][0] = Math.max(gaps[i][0], top + height)
        else gaps[i][1] = Math.min(gaps[i][1], top)
      }
    }
  }

  /** Ink reaches REACH times the thickness from the middle of the wave, and none of it may touch the text. */
  function keepOffText() {
    gaps.forEach(([ceiling, floor], i) => {
      const thick = Math.max(4, Math.min(wave[i * 2 + 1], ((floor - ceiling) / 2 / REACH) * 0.75))
      wave[i * 2] = Math.min(Math.max(wave[i * 2], ceiling + thick * REACH), floor - thick * REACH)
      wave[i * 2 + 1] = thick
    })
  }

  /** Lays the wave between the heading and the link box. On landscape screens it then rises to the right. */
  function layWave() {
    const h = size.height
    for (let i = 0; i < WAVE_POINTS; i++) {
      const x = (i - 1) / (WAVE_POINTS - 3)
      const drift = Math.sin(time * 0.34 - x * 3)
      if (landscape()) {
        wave[i * 2] = h * (0.575 + 0.055 * Math.sin(x * 9.5 - 2.4) - 0.38 * smooth(0.42, 1.06, x) + 0.03 * drift)
        wave[i * 2 + 1] = h * (0.115 + 0.035 * smooth(0.4, 0.8, x))
      } else {
        const [ceiling, floor] = gaps[i]
        const half = Math.max(0, (floor - ceiling) / 2)
        const thick = Math.min(h * 0.09, (half / REACH) * 0.6)
        const swing = Math.min(half - thick * REACH, h * 0.1)
        wave[i * 2] = (ceiling + floor) / 2 + swing * (0.82 * Math.cos(x * 3.4) + 0.18 * drift)
        wave[i * 2 + 1] = thick
      }
    }

    keepOffText()
    /* Round off the corners that the limits leave behind. */
    for (let pass = 0; pass < 2; pass++) {
      let before = wave[0]
      let beforeThick = wave[1]
      for (let i = 2; i < wave.length - 2; i += 2) {
        const [middle, thick] = [wave[i], wave[i + 1]]
        wave[i] = (before + 2 * middle + wave[i + 2]) / 4
        wave[i + 1] = (beforeThick + 2 * thick + wave[i + 3]) / 4
        before = middle
        beforeThick = thick
      }
    }
    keepOffText()
    return wave
  }

  function draw() {
    if (!ready || !size.width) return
    const { width: w, height: h, top, bottom } = size
    const wide = w > 700
    const room = h - top - bottom

    /* Fill the space, but never cut away more than a quarter of the picture. */
    let fw: number
    let fh: number
    const melt: [number, number] = [0, 0]
    if (strip) {
      fw = Math.max(w, h * shape)
      fh = fw / shape
    } else {
      fw = Math.max(w, wide ? room * shape : Math.min(w * 1.3, room * shape))
      fh = Math.min(fw / shape, room / 0.72)
      fw = fh * shape
      /* Where the picture does not reach the edge of its space, it melts into the paper. */
      if (fw < w) melt[0] = Math.min(240, (w - fw) * 0.9, fw * 0.3)
      if (fh < room && !wide) melt[1] = Math.min(86, room - fh)
    }
    const middle = strip ? h / 2 : top + room / 2
    const x = (w - fw) / 2
    const y = strip ? (h - fh) * 0.42 : wide ? top + (room - fh) * 0.36 : middle - fh / 2

    gl.viewport(0, 0, canvas.width, canvas.height)
    gl.uniform2f(at('uRes'), canvas.width, canvas.height)
    gl.uniform1f(at('uDpr'), density)
    gl.uniform1f(at('uTime'), time)
    gl.uniform3fv(at('uPaper'), paper.sheet)
    gl.uniform3fv(at('uTint'), paper.tint)
    gl.uniform3fv(at('uDeep'), paper.deep)
    gl.uniform1f(at('uNight'), paper.night)
    gl.uniform4fv(at('uScreen'), paper.screen)
    gl.uniform2f(at('uPicSize'), shape, 1)
    gl.uniform2fv(at('uLevels'), levels)
    gl.uniform4f(at('uFrame'), x, y, fw, fh)
    gl.uniform2f(at('uRoom'), strip ? 0 : top, strip ? h : h - bottom)
    gl.uniform2fv(at('uMelt'), melt)
    gl.uniform1f(at('uPicOn'), strip ? 1 : dials.ink)
    gl.uniform1f(at('uBars'), dials.bars)
    gl.uniform1f(at('uPhoto'), dials.photo)
    gl.uniform1f(at('uLoud'), dials.loud)
    gl.uniform1f(at('uPan'), strip === 'bars' ? 1 : strip === 'picture' ? 2 : 0)
    gl.uniform1f(at('uCut'), cut)
    gl.uniform1f(at('uMid'), middle)
    gl.uniform1f(at('uBarMax'), (strip ? h : room) * (wide ? 0.43 : 0.4))
    gl.uniform1f(at('uCell'), w > 1700 ? 6 : wide ? 5.2 : 4)
    gl.uniform1f(at('uDraw'), dials.drawn)
    gl.uniform1f(at('uSweep'), sweep)
    gl.uniform2f(at('uFrom'), wide ? w * 0.72 : w * 0.5, h - bottom * 0.6)
    gl.uniform1fv(at('uString'), string)
    if (!strip) gl.uniform2fv(at('uWave'), layWave())
    gl.uniform1f(at('uTwist'), 0.5 * Math.sin(time * 0.15 + 1))
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    canvas.dataset.ready = 'true'
  }

  /* ---------- the browser takes the graphics card away now and then ---------- */

  const onLost = (event: Event) => {
    event.preventDefault()
    ready = false
    delete canvas.dataset.ready
  }
  const onRestored = queueBuild
  canvas.addEventListener('webglcontextlost', onLost)
  canvas.addEventListener('webglcontextrestored', onRestored)

  /* ---------- what the page can ask for ---------- */

  const press: Press = {
    resize(next) {
      size = next
      findGaps()
      /* Sharp on phones, but no more dots than a large laptop screen on big monitors. */
      density = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(4_200_000 / (next.width * next.height)))
      canvas.width = Math.round(next.width * density)
      canvas.height = Math.round(next.height * density)
      draw()
    },

    usePaper() {
      const css = getComputedStyle(document.documentElement)
      const read = (name: string) => css.getPropertyValue(name).trim()
      paper = {
        sheet: toRgb(read('--paper')),
        tint: toRgb(read('--accent')),
        deep: toRgb(read('--ink')),
        night: read('--night') === '1' ? 1 : 0,
        screen: SCREENS.map((name) => (name === read('--screen') ? 1 : 0)),
      }
      draw()
      wake()
    },

    show(look, picture) {
      wanted = { look, picture }
      if (!picture || picture.id === pictureOf) {
        apply(look)
        return
      }

      /* A different picture: let the old one drain away while the new one loads. */
      const { id } = picture
      stopFilm()
      turn('ink', 0, 450)
      wake()
      if (loading === id) return
      loading = id
      const started = performance.now()
      loadPicture(picture).then(async (loaded) => {
        const drain = dials.ink > 0 ? 450 - (performance.now() - started) : 0
        if (drain > 0) await new Promise((resolve) => setTimeout(resolve, drain))
        if (loading === id) loading = null
        if (destroyed || wanted.picture?.id !== id) return
        blank = !loaded
        upload(loaded || plainPicture())
        pictureOf = id
        dials.bars = dials.photo = 0
        moves.delete('bars')
        moves.delete('photo')
        apply(wanted.look)
      })
    },

    printStrip(image) {
      upload(trim(image))
      draw()
      wake()
    },

    slide(to) {
      cutGoal = to === null ? CUT : Math.min(0.95, Math.max(0.05, to))
      wake()
    },

    pluck(x, y, movedY) {
      if (still || !ready) return
      if (film) wake()
      if (dials.ink > 0.5) return
      const { width: w } = size
      const near = Math.min(WAVE_POINTS - 2, Math.max(1, Math.round((x / w) * (WAVE_POINTS - 3)) + 1))
      const away = (y - wave[near * 2]) / (wave[near * 2 + 1] * 1.3)
      const push = Math.exp(-away * away) * Math.max(-60, Math.min(60, movedY)) * 0.11
      for (let i = 0; i < STRING_POINTS; i++) {
        const beside = (i / (STRING_POINTS - 1) - x / w) / 0.09
        speed[i] += push * Math.exp(-beside * beside)
      }
      ringing = true
      wake()
    },

    pause(next) {
      if (paused === next) return
      paused = next
      if (paused) {
        cancelAnimationFrame(frame)
        frame = 0
        film?.pause()
      } else wake()
    },

    destroy() {
      destroyed = true
      cancelAnimationFrame(frame)
      stopFilm()
      canvas.removeEventListener('webglcontextlost', onLost)
      canvas.removeEventListener('webglcontextrestored', onRestored)
    },
  }

  press.usePaper()
  queueBuild()
  return press
}
