// The two corner glows, drawn live. This is the OG image generator (warped noise mapped to
// the brand colour stops, two soft blobs, grain) ported to one WebGL fragment shader.
// Time slowly moves the noise, so the glows drift and change shade like still water.
// They never react to the cursor.

const VERTEX = `
attribute vec2 p;
void main() { gl_Position = vec4(p, 0.0, 1.0); }
`;

const FRAGMENT = `
precision highp float;
uniform vec2 uSize;     // canvas size in pixels
uniform float uUnit;    // CSS pixels per canvas pixel
uniform float uTime;    // seconds
uniform float uBloom;   // 0..1 intro
uniform vec4 uA;        // bottom-left blob: centre xy, radius xy (CSS px)
uniform vec4 uB;        // top-right blob

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}

// Noise that changes over time: two slices blended, so shapes morph instead of sliding.
float tnoise(vec2 p, float t, float seed) {
  float z = t + seed;
  float zi = floor(z);
  float zf = smoothstep(0.0, 1.0, fract(z));
  return mix(noise(p + zi * 17.13), noise(p + (zi + 1.0) * 17.13), zf);
}

vec3 ramp(float f) {
  vec3 c0 = vec3(70.0, 12.0, 190.0) / 255.0;
  vec3 c1 = vec3(130.0, 10.0, 170.0) / 255.0;
  vec3 c2 = vec3(200.0, 25.0, 150.0) / 255.0;
  vec3 c3 = vec3(235.0, 35.0, 70.0) / 255.0;
  vec3 c4 = vec3(245.0, 120.0, 95.0) / 255.0;
  vec3 c5 = vec3(248.0, 196.0, 184.0) / 255.0;
  vec3 c = mix(c0, c1, smoothstep(0.0, 0.22, f));
  c = mix(c, c2, smoothstep(0.22, 0.42, f));
  c = mix(c, c3, smoothstep(0.42, 0.6, f));
  c = mix(c, c4, smoothstep(0.6, 0.78, f));
  return mix(c, c5, smoothstep(0.78, 1.0, f));
}

float blob(vec2 x, vec4 b, float wob) {
  vec2 d = (x - b.xy) / (b.zw * (0.35 + 0.65 * uBloom));
  float e = dot(d, d) * (1.0 + wob * 0.6);
  return exp(-e * e * 1.6);
}

void main() {
  vec2 px = vec2(gl_FragCoord.x, uSize.y - gl_FragCoord.y) * uUnit;
  float t = uTime / 45.0;
  vec2 w = vec2(tnoise(px / 400.0, t, 3.0), tnoise(px / 400.0, t, 4.0)) - 0.5;
  vec2 q = px + w * vec2(300.0, 250.0);
  float f = tnoise(q / 300.0, t, 1.0) * 0.7 + tnoise(q / 150.0, t, 2.0) * 0.3;
  f = smoothstep(0.18, 0.82, f);
  float wob = tnoise(px / 260.0, t * 0.8, 9.0) - 0.5;
  float a = clamp(max(blob(px, uA, wob), blob(px, uB, wob)) * 1.25, 0.0, 1.0) * uBloom;
  vec3 col = ramp(f) + (hash(gl_FragCoord.xy) - 0.5) * 0.06;
  gl_FragColor = vec4(mix(vec3(1.0), col, a), 1.0);
}
`;

/** Blob centres and radii in CSS px, per breakpoint (the OG framing on desktop). */
export function blobs(width: number, height: number): [number[], number[]] {
  if (width < 640) {
    return [
      // Kept clear of the footer at the bottom centre.
      [width * -0.18, height * 0.72, width * 0.6, height * 0.16],
      [width * 1.18, height * 0.12, width * 0.6, height * 0.16],
    ];
  }
  if (width < 1024) {
    return [
      [0, height * 0.88, width * 0.42, height * 0.3],
      [width, height * 0.12, width * 0.42, height * 0.3],
    ];
  }
  const rx = Math.min(width * 0.27, 600);
  return [
    [width * -0.025, height * 0.81, rx, height * 0.41],
    [width * 1.017, height * 0.17, rx, height * 0.41],
  ];
}

export interface Glows {
  /** Draws one frame. */
  draw(time: number, bloom: number): void;
  resize(width: number, height: number): void;
}

export function createGlows(canvas: HTMLCanvasElement): Glows | null {
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false, depth: false });
  if (!gl) return null;

  const shader = (type: number, source: string) => {
    const s = gl.createShader(type);
    if (!s) return null;
    gl.shaderSource(s, source);
    gl.compileShader(s);
    return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
  };
  const vertex = shader(gl.VERTEX_SHADER, VERTEX);
  const fragment = shader(gl.FRAGMENT_SHADER, FRAGMENT);
  const program = gl.createProgram();
  if (!vertex || !fragment || !program) return null;
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const u = (name: string) => gl.getUniformLocation(program, name);
  const uSize = u('uSize');
  const uUnit = u('uUnit');
  const uTime = u('uTime');
  const uBloom = u('uBloom');
  const uA = u('uA');
  const uB = u('uB');

  return {
    resize(width, height) {
      // The glows are pure blur, so a canvas at 3/4 of CSS size looks the same and costs less.
      const scale = Math.min(0.75, 1600 / Math.max(width, 1));
      canvas.width = Math.max(1, Math.round(width * scale));
      canvas.height = Math.max(1, Math.round(height * scale));
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(uSize, canvas.width, canvas.height);
      gl.uniform1f(uUnit, width / canvas.width);
      const [a, b] = blobs(width, height);
      gl.uniform4fv(uA, a);
      gl.uniform4fv(uB, b);
    },
    draw(time, bloom) {
      gl.uniform1f(uTime, time);
      gl.uniform1f(uBloom, bloom);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}
