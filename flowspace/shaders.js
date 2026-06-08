export const RAIN_SHADER_SOURCE = `precision highp float;

uniform vec3 iResolution;
uniform float iTime;
uniform vec4 iMouse;
uniform sampler2D iChannel0;
uniform float uBlur;

#define S(a, b, t) smoothstep(a, b, t)
#define texture texture2D

vec3 N13(float p) {
  vec3 p3 = fract(vec3(p) * vec3(.1031,.11369,.13787));
  p3 += dot(p3, p3.yzx + 19.19);
  return fract(vec3((p3.x + p3.y)*p3.z, (p3.x+p3.z)*p3.y, (p3.y+p3.z)*p3.x));
}

float N(float t) {
  return fract(sin(t*12345.564)*7658.76);
}

float Saw(float b, float t) {
  return S(0., b, t)*S(1., b, t);
}

vec2 DropLayer2(vec2 uv, float t) {
  vec2 UV = uv;
  uv.y += t*0.75;
  vec2 a = vec2(6., 1.);
  vec2 grid = a*2.;
  vec2 id = floor(uv*grid);
  float colShift = N(id.x);
  uv.y += colShift;
  id = floor(uv*grid);
  vec3 n = N13(id.x*35.2+id.y*2376.1);
  vec2 st = fract(uv*grid)-vec2(.5, 0);
  float x = n.x-.5;
  float y = UV.y*20.;
  float wiggle = sin(y+sin(y));
  x += wiggle*(.5-abs(x))*(n.z-.5);
  x *= .7;
  float ti = fract(t+n.z);
  y = (Saw(.85, ti)-.5)*.9+.5;
  vec2 p = vec2(x, y);
  float d = length((st-p)*a.yx);
  float mainDrop = S(.4, .0, d);
  float r = sqrt(S(1., y, st.y));
  float cd = abs(st.x-x);
  float trail = S(.23*r, .15*r*r, cd);
  float trailFront = S(-.02, .02, st.y-y);
  trail *= trailFront*r*r;
  y = UV.y;
  float trail2 = S(.2*r, .0, cd);
  float droplets = max(0., (sin(y*(1.-y)*120.)-st.y))*trail2*trailFront*n.z;
  y = fract(y*10.)+(st.y-.5);
  float dd = length(st-vec2(x, y));
  droplets = S(.3, 0., dd);
  float m = mainDrop+droplets*r*trailFront;
  return vec2(m, trail);
}

float StaticDrops(vec2 uv, float t) {
  uv *= 40.;
  vec2 id = floor(uv);
  uv = fract(uv)-.5;
  vec3 n = N13(id.x*107.45+id.y*3543.654);
  vec2 p = (n.xy-.5)*.7;
  float d = length(uv-p);
  float fade = Saw(.025, fract(t+n.z));
  float c = S(.3, 0., d)*fract(n.z*10.)*fade;
  return c;
}

vec2 Drops(vec2 uv, float t, float l0, float l1, float l2) {
  float s = StaticDrops(uv, t)*l0;
  vec2 m1 = DropLayer2(uv, t)*l1;
  vec2 m2 = DropLayer2(uv*1.85, t)*l2;
  float c = s+m1.x+m2.x;
  c = S(.3, 1., c);
  return vec2(c, max(m1.y*l0, m2.y*l1));
}

vec3 textureBlur(in sampler2D tex, in vec2 uv, in float lod) {
  float r = clamp(lod / 7.0, 0.0, 1.0);
  float px = 1.0 / max(iResolution.x, iResolution.y);
  vec2 off = vec2(px) * (3.0 + r * 28.0);
  vec3 col = vec3(0.0);
  vec2 off2 = off * 2.2;
  col += texture(tex, uv).rgb * 0.16;
  col += texture(tex, uv + vec2( off.x, 0.0)).rgb * 0.11;
  col += texture(tex, uv + vec2(-off.x, 0.0)).rgb * 0.11;
  col += texture(tex, uv + vec2(0.0,  off.y)).rgb * 0.11;
  col += texture(tex, uv + vec2(0.0, -off.y)).rgb * 0.11;
  col += texture(tex, uv + vec2( off.x,  off.y)).rgb * 0.07;
  col += texture(tex, uv + vec2(-off.x,  off.y)).rgb * 0.07;
  col += texture(tex, uv + vec2( off.x, -off.y)).rgb * 0.07;
  col += texture(tex, uv + vec2(-off.x, -off.y)).rgb * 0.07;
  col += texture(tex, uv + vec2( off2.x, 0.0)).rgb * 0.03;
  col += texture(tex, uv + vec2(-off2.x, 0.0)).rgb * 0.03;
  col += texture(tex, uv + vec2(0.0,  off2.y)).rgb * 0.03;
  col += texture(tex, uv + vec2(0.0, -off2.y)).rgb * 0.03;
  return col;
}

void mainImage(out vec4 fragColor, in vec2 fragCoord) {
  vec2 uv = (fragCoord.xy-.5*iResolution.xy) / iResolution.y;
  vec2 UV = fragCoord.xy/iResolution.xy;
  vec3 M = iMouse.xyz/iResolution.xyz;
  float T = iTime+M.x*2.;

  T = mod(iTime, 102.);
  T = mix(T, M.x*102., M.z>0.?1.:0.);

  float t = T*.2;
  float userRain = iMouse.z>0. ? M.y : sin(T*.05)*.3+.7;
  float rainAmount = userRain;
  float maxBlur = mix(3., 6., rainAmount);
  float minBlur = 2.;

  float story = 0.;
  float heart = 0.;

  story = S(0., 70., T);

  t = min(1., T/70.);
  t = 1.-t;
  t = (1.-t*t)*70.;

  float zoom= mix(.3, 1.2, story);
  uv *=zoom;
  minBlur = 4.+S(.5, 1., story)*3.;
  maxBlur = 6.+S(.5, 1., story)*1.5;

  float blurK = mix(0.55, 2.1, clamp(uBlur, 0.0, 1.0));
  minBlur *= blurK;
  maxBlur *= blurK;

  vec2 hv = uv-vec2(.0, -.1);
  hv.x *= .5;
  float s = S(110., 70., T);
  hv.y-=sqrt(abs(hv.x))*.5*s;
  heart = length(hv);
  heart = S(.4*s, .2*s, heart)*s;
  rainAmount = max(userRain, heart);

  maxBlur-=heart;
  uv *= 1.5;
  t *= .25;

  UV = (UV-.5)*(.9+zoom*.1)+.5;

  float staticDrops = S(-.5, 1., rainAmount)*2.8;
  float layer1 = S(.25, .75, rainAmount);
  float layer2 = S(.0, .5, rainAmount);

  vec2 c = Drops(uv, t, staticDrops, layer1, layer2);

  vec2 e = vec2(.001, 0.);
  float cx = Drops(uv+e, t, staticDrops, layer1, layer2).x;
  float cy = Drops(uv+e.yx, t, staticDrops, layer1, layer2).x;
  vec2 n = vec2(cx-c.x, cy-c.x);
  float drop = S(0.22, 0.92, c.x);
  n *= mix(1.9, 2.8, drop);

  n *= 1.-S(60., 85., T);
  c.y *= 1.-S(80., 100., T)*.8;

  float focus = mix(maxBlur-c.y, minBlur, S(.1, .2, c.x));
  vec2 refr = clamp(UV + n * (1.15 + 0.95 * drop), 0.0, 1.0);
  vec2 disp = n * (0.014 + 0.018 * drop);
  float focus2 = focus * (0.95 + 0.15 * drop);
  vec3 col;
  col.r = textureBlur(iChannel0, clamp(refr + disp, 0.0, 1.0), focus2).r;
  col.g = textureBlur(iChannel0, refr, focus2).g;
  col.b = textureBlur(iChannel0, clamp(refr - disp, 0.0, 1.0), focus2).b;

  vec3 normal = normalize(vec3(n * 4.0, 1.0));
  vec3 viewDir = vec3(0.0, 0.0, 1.0);
  vec3 lightDir = normalize(vec3(-0.35, 0.25, 1.0));
  vec3 halfDir = normalize(lightDir + viewDir);
  float spec = pow(max(0.0, dot(normal, halfDir)), 72.0);
  float fres = pow(1.0 - max(0.0, dot(normal, viewDir)), 4.0);
  float sparkle = (0.95 * spec + 0.35 * fres) * drop;
  col += vec3(0.75, 0.82, 0.90) * sparkle;
  col *= mix(1.0, 1.08, drop);

  t = (T+3.)*.5;
  float colFade = sin(t*.2)*.5+.5+story;
  col *= mix(vec3(1.), vec3(.8, .9, 1.3), colFade);
  float fade = S(0., 10., T);
  float lightning = sin(t*sin(t*10.));
  lightning *= pow(max(0., sin(t+sin(t))), 10.);
  col *= 1.+lightning*fade*mix(1., .1, story*story);
  col *= 1.-dot(UV-=.5, UV);

  col = mix(pow(col, vec3(1.2)), col, heart);
  fade *= S(102., 97., T);
  col *= fade;

  fragColor = vec4(col, 1.);
}

void main() {
  mainImage(gl_FragColor, gl_FragCoord.xy);
}`;

export const SNOW_SHADER_SOURCE = `precision highp float;
uniform vec2 iResolution;
uniform float iTime;
uniform float uAmount;
float hash12(vec2 p) {
  return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
}

void main() {
  vec2 fragCoord = gl_FragCoord.xy;
  float snowAcc = 0.0;

  float res = iResolution.y;
  float gradient = (1.0 - fragCoord.y / max(1.0, iResolution.y)) * 0.42;
  float random = hash12(fragCoord + vec2(iTime * 17.0, iTime * 29.0));

  float intensity = clamp(uAmount, 0.0, 1.0);
  float keepChance = mix(0.05, 0.11, intensity);
  float brightness = mix(0.55, 1.1, intensity);

  for (int k = 0; k < 6; k++) {
    for (int i = 0; i < 12; i++) {
      float cellSize = 2.0 + (float(i) * 3.0);
      float invI = 1.0 / max(1.0, float(i));
      float downSpeed = 0.32 + (sin(iTime * 0.4 + float(k + i * 20)) + 1.0) * 0.00010;

      vec2 uv = (fragCoord.xy / res)
        + vec2(
          0.012 * sin((iTime + float(k * 6185)) * 0.6 + float(i)) * (5.0 * invI),
          downSpeed * (iTime + float(k * 1352)) * invI
        );

      vec2 uvStep = (ceil((uv) * cellSize - vec2(0.5, 0.5)) / cellSize);

      float x = fract(sin(dot(uvStep.xy, vec2(12.9898 + float(k) * 12.0, 78.233 + float(k) * 315.156))) * 43758.5453 + float(k) * 12.0) - 0.5;
      float y = fract(sin(dot(uvStep.xy, vec2(62.2364 + float(k) * 23.0, 94.674 + float(k) * 95.0))) * 62159.8432 + float(k) * 12.0) - 0.5;

      float randomMagnitude1 = sin(iTime * 2.5) * 0.7 / cellSize;
      float randomMagnitude2 = cos(iTime * 2.5) * 0.7 / cellSize;

      float d = 5.0 * distance((uvStep.xy + vec2(x * sin(y), y) * randomMagnitude1 + vec2(y, x) * randomMagnitude2), uv.xy);

      float omiVal = fract(sin(dot(uvStep.xy, vec2(32.4691, 94.615))) * 31572.1684);
      if (omiVal < keepChance) {
        float shape = 15.0 + (x * 6.3);
        float newd = (x + 1.0) * 0.42 * clamp(1.9 - d * shape * (cellSize / 1.4), 0.0, 1.0);
        snowAcc += newd;
      }
    }
  }

  vec3 baseA = vec3(0.04, 0.06, 0.10);
  vec3 baseB = vec3(0.06, 0.10, 0.16);
  vec3 bg = mix(baseA, baseB, clamp(gradient, 0.0, 1.0));

  vec3 snowCol = vec3(0.90, 0.95, 1.0) * snowAcc * brightness;
  vec3 col = bg + snowCol + gradient * vec3(0.10, 0.18, 0.24);
  col += random * 0.01;
  col = clamp(col, 0.0, 1.0);

  gl_FragColor = vec4(col, 1.0);
}`;

export const ensureShaderScript = (id, source) => {
  if (typeof document === "undefined") return;
  const existing = document.getElementById(id);
  if (existing && existing.tagName && existing.tagName.toLowerCase() === "script") {
    if (existing.getAttribute("type") === "x-shader/x-fragment") existing.textContent = source;
    return;
  }
  if (existing) existing.remove();
  const el = document.createElement("script");
  el.id = id;
  el.type = "x-shader/x-fragment";
  el.textContent = source;
  document.head.appendChild(el);
};
