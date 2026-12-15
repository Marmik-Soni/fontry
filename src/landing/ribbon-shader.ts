// The living ribbon gradient behind the landing page, as one WebGL fragment shader.
// Two soft ribbons of light in the brand colours bend, travel and sweep; layered noise
// (domain warping) makes them flow like liquid. No textures, no libraries.

const VERTEX = `attribute vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }`;

const FRAGMENT = `precision highp float;
uniform vec2 R;uniform float T;uniform float D;uniform float E;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);vec2 u=f*f*f*(f*(f*6.-15.)+10.);
 return mix(mix(h(i),h(i+vec2(1,0)),u.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),u.x),u.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<3;i++){v+=a*n(p);p=p*1.9+vec2(1.7,9.2);a*=.45;}return v;}
vec3 ramp(float f){f=fract(f);
 vec3 c0=vec3(70,12,190)/255.,c1=vec3(130,10,170)/255.,c2=vec3(200,25,150)/255.,c3=vec3(235,35,70)/255.,c4=vec3(245,120,95)/255.,c5=vec3(248,196,184)/255.;
 float x=f*2.;if(x>1.)x=2.-x; /* there and back so the loop is seamless */
 vec3 c=mix(c0,c1,smoothstep(0.,.2,x));c=mix(c,c2,smoothstep(.2,.4,x));c=mix(c,c3,smoothstep(.4,.6,x));c=mix(c,c4,smoothstep(.6,.8,x));return mix(c,c5,smoothstep(.8,1.,x));}
/* One ribbon of light: a soft band along a wave that bends, twists and travels. */
float band(vec2 p,float t,float k,float w){
 float y=.32*sin(p.x*1.3*k+t*.55)+.16*sin(p.x*2.6-t*.4*k+1.7)+.08*sin(p.x*4.1+t*.7);
 float d=p.y-y;float wid=w*(.75+.5*sin(p.x*1.7+t*.3*k));
 return exp(-d*d/(wid*wid));}
void main(){
 vec2 uv=gl_FragCoord.xy/R;
 vec2 p=(uv-.5)*R/min(R.x,R.y)*2.; /* scale by the shorter side: same composition on any ratio */
 float t=T;
 vec2 q=vec2(fbm(p*.9+vec2(0,t*.12)),fbm(p*.9+vec2(5.2,1.3)-t*.1));
 vec2 w=p+(q-.5)*1.1;               /* liquid warp */
 /* rotate the space slowly so the ribbon sweeps */
 float r=.55+.18*sin(t*.11);mat2 m=mat2(cos(r),-sin(r),sin(r),cos(r));
 vec2 s=m*w;
 vec2 s2=s*vec2(.8,1.1)+vec2(.6,-.5);
 float b1=band(s,t,1.,.36)+band(s,t,1.,.9)*.35;
 float b2=(band(s2,t+11.,.8,.3)+band(s2,t+11.,.8,.8)*.3)*.85;
 float I=clamp(b1+b2,0.,1.);
 /* Entry (E: 0 -> 1): the ribbons drift in from the top-right and bottom-left corners. A soft,
    liquid-edged reveal travels along that diagonal towards the middle while the light fades up. */
 vec2 a=R/min(R.x,R.y);
 float u=abs(dot(p,a))/dot(a,a);                 /* 0 in the middle, 1 at those two corners */
 float front=mix(1.15,-.5,E);
 I*=smoothstep(front-.55,front+.25,u+(q.y-.5)*.6)*smoothstep(0.,.5,E+.15);
 float base=q.x*.5+t*.025;
 vec3 col=(ramp(base+s.x*.18)*b1+ramp(base+s2.x*.18+.33)*b2)/max(b1+b2,1e-3);
 col+=vec3(1.,.88,.9)*pow(clamp(b1+b2,0.,1.),4.)*.12;  /* soft hot core */
 vec3 bg=mix(vec3(1.),vec3(.027,.024,.043),D);        /* D eases 0 (white) -> 1 (dark) */
 gl_FragColor=vec4(mix(bg,col,mix(pow(I,.9)*.95,I,D)),1.);}
`;

/** Smoothstep easing, 0 -> 1. */
const ease = (x: number) => x * x * (3 - 2 * x);

export interface Ribbon {
  /** True when WebGL runs in software (no GPU): the page then shows one still frame. */
  software: boolean;
  /**
   * The shader compiles in the background where the browser allows it, so the page never
   * freezes for it. Ask each frame: 'pending' until it can draw, then 'ready' (or 'failed').
   */
  status(): 'pending' | 'ready' | 'failed';
  resize(width: number, height: number): void;
  /**
   * Draws one frame. Time is in seconds; dark eases 0 (white page) -> 1 (dark page);
   * entry eases 0 (nothing yet) -> 1 (the full ribbon, arrived from two corners).
   */
  draw(time: number, dark: number, entry: number): void;
}

// KHR_parallel_shader_compile: lets the driver compile off the main thread.
const COMPLETION_STATUS_KHR = 0x91_b1;
const COMPILE_WAIT_MS = 1500;

export function createRibbon(canvas: HTMLCanvasElement): Ribbon | null {
  // low-power: a gradient never needs the big GPU, and waking it up on a dual-GPU laptop
  // costs a visible hitch.
  const options: WebGLContextAttributes = {
    antialias: false,
    alpha: false,
    depth: false,
    powerPreference: 'low-power',
  };
  // The browser refuses a context with this flag when WebGL would run on the CPU.
  const fast: WebGLRenderingContext | null = canvas.getContext('webgl', {
    ...options,
    failIfMajorPerformanceCaveat: true,
  });
  const gl: WebGLRenderingContext | null = fast ?? canvas.getContext('webgl', options);
  if (!gl) return null;
  // Chrome still hands out a SwiftShader (CPU) context with the flag above, so check the name too.
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  const renderer = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : '';

  const vertex = gl.createShader(gl.VERTEX_SHADER);
  const fragment = gl.createShader(gl.FRAGMENT_SHADER);
  const program = gl.createProgram();
  if (!vertex || !fragment || !program) return null;
  gl.shaderSource(vertex, VERTEX);
  gl.shaderSource(fragment, FRAGMENT);
  gl.compileShader(vertex);
  gl.compileShader(fragment);
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  // Asking for any compile or link result before the driver is done blocks the main thread,
  // so nothing is checked until the extension says the work is finished.
  const parallel = gl.getExtension('KHR_parallel_shader_compile') !== null;
  gl.linkProgram(program);
  // Send the work to the GPU now; some browsers hold it back until something forces a flush.
  gl.flush();
  const started = performance.now();

  let state: 'pending' | 'ready' | 'failed' = 'pending';
  let size: [number, number] = [1, 1];
  let uSize: WebGLUniformLocation | null = null;
  let uTime: WebGLUniformLocation | null = null;
  let uDark: WebGLUniformLocation | null = null;
  let uEntry: WebGLUniformLocation | null = null;

  const finish = () => {
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      state = 'failed';
      return;
    }
    gl.useProgram(program);
    // One triangle that covers the screen.
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    uSize = gl.getUniformLocation(program, 'R');
    uTime = gl.getUniformLocation(program, 'T');
    uDark = gl.getUniformLocation(program, 'D');
    uEntry = gl.getUniformLocation(program, 'E');
    gl.uniform2f(uSize, ...size);
    state = 'ready';
  };

  return {
    software: !fast || /swiftshader|llvmpipe|softpipe|software/i.test(renderer),
    status() {
      // If the browser never reports the background compile as done, stop waiting after a
      // moment and ask directly: a short hitch beats a page with no gradient.
      if (
        state === 'pending' &&
        (!parallel ||
          gl.getProgramParameter(program, COMPLETION_STATUS_KHR) === true ||
          performance.now() - started > COMPILE_WAIT_MS)
      ) {
        finish();
      }
      return state;
    },
    resize(width, height) {
      // Pure blur, so 3/4 resolution looks identical and saves power. Capped at 1600 px.
      const scale = Math.min(0.75, 1600 / Math.max(width, 1));
      canvas.width = Math.max(1, Math.round(width * scale));
      canvas.height = Math.max(1, Math.round(height * scale));
      size = [canvas.width, canvas.height];
      gl.viewport(0, 0, canvas.width, canvas.height);
      if (state === 'ready') gl.uniform2f(uSize, ...size);
    },
    draw(time, dark, entry) {
      if (state !== 'ready') return;
      gl.uniform1f(uTime, time);
      gl.uniform1f(uDark, ease(dark));
      gl.uniform1f(uEntry, ease(entry));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}
