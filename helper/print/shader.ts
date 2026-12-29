/**
 * Draws the artwork on the home page like a print: a sound wave, or the picture of
 * the pasted video, in the two inks of the chosen paper.
 * The uniforms are set in press.ts. Lengths are in CSS pixels from the top left.
 */
export const VERT = `#version 300 es
in vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }`

/** Points that describe the ribbon. One lies outside the screen at each end. */
export const WAVE_POINTS = 13

export const FRAG = `#version 300 es
precision highp float;
const int WAVE = ${WAVE_POINTS};
out vec4 o;

uniform vec2  uRes;      // canvas size, device px
uniform float uDpr;
uniform float uTime;

uniform vec3  uPaper;    // the sheet
uniform vec3  uTint;     // first ink
uniform vec3  uDeep;     // second ink
uniform float uNight;    // 0 inks on paper, 1 light on dark
uniform vec4  uScreen;   // how much of each print method: dots, grain, thread, dither

uniform sampler2D uPic;
uniform vec2  uPicSize;
uniform vec2  uLevels;   // darkest and lightest tone in the picture
uniform vec4  uFrame;    // where the picture goes: x, y, w, h in CSS px
uniform vec2  uRoom;     // top and bottom edge of the space for the picture
uniform vec2  uMelt;     // how far the edges melt into the paper: sideways, up and down. 0: a clean cut
uniform float uPicOn;
uniform float uBars;
uniform float uPhoto;
uniform float uLoud;
uniform float uPan;      // the strip that shows every stage side by side. 1: ends in sound bars, 2: ends in the real picture
uniform float uCut;      // where the strip turns into its file, as a part of the width
uniform float uBarMax;   // loudest bar, CSS px from the middle
uniform float uMid;      // middle line of the bars, CSS px
uniform float uCell;     // size of one printed dot in the picture, CSS px
uniform float uDraw;     // how much of the ribbon has been drawn, left to right
uniform float uSweep;    // where the colour band is while a video is being made, below 0: none
uniform vec2  uFrom;     // where the ink starts spreading, CSS px
uniform float uString[40];
uniform vec2  uWave[WAVE]; // points along the ribbon, left to right: middle and thickness in CSS px
uniform float uTwist;    // where the light falls on the ribbon

const float TAU = 6.2831853;

float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y);
}

/* ---- four ways of printing a tone ---- */
float dots(float c, vec2 p, float ang, float cell){
  float s = sin(ang), k = cos(ang);
  vec2 q = mat2(k, -s, s, k) * p * TAU / cell;
  float h = .5 + .25 * (cos(q.x) + cos(q.y));
  float aa = clamp(1.7 / (cell * uDpr), .08, .5);
  return smoothstep(1. - aa, 1. + aa, c * 1.06 + h - .02);
}
float grain(float c, vec2 p, float salt){
  vec2 g = floor(p * uDpr / max(1., uDpr * .75));
  float n = hash(g + salt);
  float n2 = hash(floor(g * .5) + salt + 7.);
  n = mix(n, n2, .3);
  return smoothstep(n - .16, n + .16, c);
}
float thread(float c, vec2 p, float cell, float salt){
  float row = floor(p.y / cell);
  float wob = (noise(vec2(p.x * .035, row * 3.1 + salt)) - .5) * .28;
  float h = .5 + .5 * cos(TAU * (p.y / cell));
  h = clamp(h * .92 + .04 + wob, 0., 1.);
  float aa = clamp(1.5 / (cell * uDpr), .08, .5);
  return smoothstep(1. - aa, 1. + aa, c * 1.04 + h);
}
float bayer(vec2 p){
  ivec2 i = ivec2(mod(p, 8.));
  int x = i.x ^ i.y, y = i.y;
  int v = ((x & 1) << 5) | ((y & 1) << 4) | ((x & 2) << 2) | ((y & 2) << 1) | ((x & 4) >> 1) | ((y & 4) >> 2);
  return (float(v) + .5) / 64.;
}
float dither(float c, vec2 p, float cell, float salt){
  float b = bayer(floor(p / cell) + salt);
  return smoothstep(b - .06, b + .06, c);
}

float print1(float c, vec2 p, float cell, float second){
  c = clamp(c, 0., 1.);
  if (c < .012) return 0.;
  float r = 0.;
  if (uScreen.x > .001) r += uScreen.x * dots(c, p, second > .5 ? 1.309 : .2618, cell);
  if (uScreen.y > .001) r += uScreen.y * grain(c, p, second * 31.);
  if (uScreen.z > .001) r += uScreen.z * thread(c, p + vec2(0., second * cell * .5), cell, second * 9.);
  if (uScreen.w > .001) r += uScreen.w * dither(c, p, max(floor(cell * .42 * uDpr + .5), 1.) / uDpr, second * 3.);
  return r * smoothstep(.012, .06, c);
}

/* ---- the ribbon: a sound wave out of focus ---- */
float stringAt(float x){
  float f = clamp(x, 0., 1.) * 39.;
  int i = int(floor(f));
  return mix(uString[i], uString[min(i + 1, 39)], fract(f));
}
vec2 ribbon(vec2 p, vec2 S){
  /* a smooth curve through the points from press.ts: x is the middle of the ribbon, y its thickness */
  float at = clamp(p.x / S.x, 0., 1.) * float(WAVE - 3) + 1.;
  int i = min(int(at), WAVE - 3);
  float t = at - float(i);
  vec2 a = uWave[i - 1], b = uWave[i], c = uWave[i + 1], d = uWave[i + 2];
  vec2 k1 = c - a, k2 = 2. * a - 5. * b + 4. * c - d, k3 = 3. * (b - c) + d - a;
  vec2 mid = b + .5 * t * (k1 + t * (k2 + t * k3));
  float slope = .5 * (k1.x + t * (2. * k2.x + t * 3. * k3.x)) * float(WAVE - 3) / S.x;

  float u = (p.y - mid.x - stringAt(p.x / S.x) * S.y * .09) / sqrt(1. + slope * slope) / mid.y;
  float tw = sin((p.x - S.x * .5) / S.y * 5.2 + 1.7 + uTwist);
  float lit = exp(-pow((u - tw * .52) / .62, 2.));
  float body = smoothstep(1.28, .52, abs(u));

  float tint = body * mix(1.02, .30, lit);
  float deep = body * .34 * pow(1. - lit, 2.) * smoothstep(.1, 1., abs(u));

  if (uNight > .5) {
    float glow = exp(-pow(u / 1.15, 2.));
    tint = body * mix(.20, 1., lit) + glow * .10;
    deep = pow(lit, 3.) * body * .34;
    return vec2(tint, deep);
  }
  float hug = exp(-pow(max(abs(u) - .72, 0.) / .62, 2.));
  float side = smoothstep(-.9, .9, -tw * sign(u));      /* the side away from the light is darker */
  deep += (1. - body) * hug * mix(.05, .30, side);
  return vec2(tint, deep);
}

/* ---- the picture ---- */
vec2 cover(vec2 p){
  vec2 k = uFrame.zw / uPicSize;
  float z = max(k.x, k.y);
  vec2 size = uPicSize * z;
  vec2 off = (uFrame.zw - size) * .5;
  return (p - uFrame.xy - off) / size;
}
vec2 separate(vec3 c){
  c = clamp((c - uLevels.x) / (uLevels.y - uLevels.x), 0., 1.);
  float l = dot(c, vec3(.299, .587, .114));
  float gb = (c.g + c.b) * .5;
  float warm = clamp(1. - gb / max(c.r, .08), 0., 1.) * smoothstep(.04, .3, c.r);
  if (uNight > .5) {
    float tint = clamp(pow(l, .95) * .95 + warm * .5, 0., 1.);
    float pale = pow(smoothstep(.42, 1., l), 1.25) * (1. - warm * .5);
    return vec2(tint, pale);
  }
  float dark = 1. - l;
  float tint = clamp(warm * 1.05 + smoothstep(.12, .95, dark) * .42, 0., 1.);
  float deep = clamp(pow(clamp(1. - c.r * .9, 0., 1.), 1.45) * .98, 0., 1.);
  return vec2(tint, deep);
}

float box(vec2 p, vec2 b, float r){
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r;
}

void main(){
  vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) / uDpr;
  vec2 S = uRes / uDpr;

  /* ribbon */
  vec2 rib = vec2(0.);
  if (uPicOn < .999 && uPan < .5) {
    float drawn = smoothstep(0., 1., (uDraw * 1.5 - p.x / S.x) * 2.);
    if (drawn > 0.) rib = ribbon(p, S) * drawn;
  }
  float soft = .62;                         /* the ribbon keeps some smooth tone */
  vec2 ribP = vec2(print1(rib.x, p, 3.4, 0.), print1(rib.y, p, 3.4, 1.));
  vec2 cov = mix(ribP, rib, soft);

  vec3 photo = vec3(0.); float photoOn = 0.;

  if (uPicOn > .001) {
    float along = p.x / S.x;
    float hazy = uPan > .5 ? 1. - smoothstep(uCut * .15, uCut * .6, along) : 0.;   /* the strip starts out of focus */

    /* bars: the picture is cut into columns, then each column drops to its loudness */
    float want = S.x > 700. ? 16. : 10.;
    float n = floor(S.x / want);
    float pitch = S.x / n;
    float i = clamp(floor(p.x / pitch), 0., n - 1.);
    float cx = (i + .5) * pitch;
    float across = clamp((i + .5) / n, 0., 1.);
    float order = abs(across - .5) * 2.;
    float b = uPan > 1.5 ? 0. : uPan > .5 ? smoothstep(uCut - .07, uCut + .07, cx / S.x) : clamp(uBars * 1.7 - order * .7, 0., 1.);
    b = b * b * (3. - 2. * b);

    float midPic = uFrame.y + uFrame.w * .5;
    float mid = mix(midPic, uMid, b);
    float colu = clamp((cx - uFrame.x) / uFrame.z, .01, .99);
    float bright = dot(textureLod(uPic, vec2(colu, .5), 6.).rgb, vec3(.333));
    float beat = noise(vec2(i * .55, uTime * 2.6)) * .62 + noise(vec2(i * 1.7 + 9., uTime * 4.1)) * .38;
    float still = noise(vec2(i * .42 + 3., 1.)) * .55 + hash(vec2(i, 3.)) * .45;
    float level = mix(still, beat, uLoud);
    level = clamp((level - .22) / .5, 0., 1.);
    float env = uPan > .5 ? 1. : pow(sin(3.14159 * clamp(across * .94 + .03, 0., 1.)), .55);
    float amp = uBarMax * env * mix(.12, 1., level * mix(.8, 1., bright));

    float reach = uFrame.w * .5 + uMelt.y * .5;
    float hh = mix(reach, amp, b);
    float cut = smoothstep(0., .3, b);
    float gap = floor(pitch * .42 * cut * uDpr + .35) / uDpr;      /* whole pixels, so no hairlines */
    float ww = gap < .01 ? pitch * .5 + 1. : (pitch - gap) * .5;
    float sd = box(vec2(p.x - cx, p.y - mid), vec2(ww, hh), min(ww, hh) * cut);
    float inside = b > .0005 ? clamp(.5 - sd * uDpr, 0., 1.) : 1.;
    inside *= step(uRoom.x, p.y) * step(p.y, uRoom.y);

    float inner = mix(reach, uFrame.w * .5, b);
    vec2 q = vec2(p.x, midPic + (p.y - mid) / hh * inner);
    vec2 uv = cover(q);
    vec2 past = abs(q - uFrame.xy - uFrame.zw * .5) - uFrame.zw * .5 + uMelt * .5;
    vec2 gone = clamp(past / max(uMelt, vec2(1.)), 0., 1.);
    float melt = (1. - smoothstep(0., 1., gone.x)) * (1. - smoothstep(0., 1., gone.y));
    float lod = max(max(gone.x, gone.y) * 5., b * 3.6);
    lod = max(lod, 7.2 * hazy);
    vec3 c = textureLod(uPic, uv, min(lod, 7.2)).rgb;

    vec2 sep = separate(c);
    sep.x = max(sep.x, .5 * b);                /* bars never vanish in a pale picture */
    sep *= melt;
    float cell = mix(uCell, uCell * .85, b);
    vec2 pr = vec2(print1(sep.x, p, cell, 0.), print1(sep.y, p, cell, 1.));
    pr = mix(pr, sep, .16 + .4 * hazy) * inside;

    /* ink spreads from the link box */
    float far = length(S);
    float front = uPicOn * (far + 420.) - 210.;
    float dist = length((p - uFrom) * vec2(1., 1.15));
    float edge = (front - dist) / 210. + (noise(p * .02) - .5) * .5;
    float wet = smoothstep(0., 1., edge);
    float wetP = mix(wet, print1(wet, p, uCell, 0.), .7);
    cov = mix(cov, pr, wetP);

    /* the real picture comes up through the dots */
    float spot = .5 + .25 * (cos(p.x * 1.05) + cos(p.y * 1.05));
    float down = clamp((p.y - uFrame.y + uMelt.y * .5) / (uFrame.w + uMelt.y), 0., 1.);
    float ph = smoothstep(0., .5, uPhoto * 2.9 - down * 1.4 - (1. - spot));
    if (uSweep >= 0.) {
      float band = 1. - smoothstep(0., .17, abs(down - (uSweep * 1.5 - .25)));
      ph = max(ph, smoothstep(0., .5, band * 1.5 - (1. - spot)));
    }
    if (uPan > 1.5) ph = smoothstep(0., .5, smoothstep(uCut - .11, uCut + .13, along) * 1.6 - (1. - spot));
    photoOn = ph * (1. - smoothstep(0., .5, max(gone.x, gone.y))) * inside * wetP * step(.001, uPhoto + step(0., uSweep) + step(1.5, uPan));
    photo = c;
  }

  vec3 color = mix(uPaper, uTint, clamp(cov.x, 0., 1.));
  color = mix(color, uDeep, clamp(cov.y, 0., 1.) * mix(.92, 1., uNight));
  color = mix(color, photo, photoOn);

  /* the sheet itself */
  float g = hash(floor(p * uDpr) + 5.) - .5;
  color += g * mix(.012, .02, uNight);
  o = vec4(color, 1.);
}`
