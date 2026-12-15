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
 /* Entry (E: 0 -> 1): the light starts as two textured glows by the top-right and bottom-left
    corners, like the share image, and grows out of them until the whole ribbon is free. */
 float tx=fbm(w*1.1+vec2(t*.05,-t*.04)+q*2.2);
 vec2 a=R/min(R.x,R.y);
 float rad=mix(1.25,5.,E)+(q.y-.5)*.9;
 float d1=length(p-a*vec2(1.,.5)),d2=length(p+a*vec2(1.,.4));
 float g=max(smoothstep(rad,rad-1.1,d1),smoothstep(rad,rad-1.1,d2));
 I=mix(max(I*g,g),I*g,smoothstep(0.,.35,E));
 float base=q.x*.5+t*.025;
 vec3 col=(ramp(base+s.x*.18)*b1+ramp(base+s2.x*.18+.33)*b2)/max(b1+b2,1e-3);
 col=mix(ramp(clamp((tx-.22)*1.05,0.,.5)),col,clamp((b1+b2)*2.5,0.,1.)); /* glow colour where the ribbon is thin */
 col+=vec3(1.,.88,.9)*pow(clamp(b1+b2,0.,1.),4.)*.12;  /* soft hot core */
 vec3 bg=mix(vec3(1.),vec3(.027,.024,.043),D);        /* D eases 0 (white) -> 1 (dark) */
 gl_FragColor=vec4(mix(bg,col,mix(pow(I,.9)*.95,I,D)),1.);}
`;

/** Smoothstep easing, 0 -> 1. */
const ease = (x: number) => x * x * (3 - 2 * x);

export interface Ribbon {
  /** True when WebGL runs in software (no GPU): the page then shows one still frame. */
  software: boolean;
  resize(width: number, height: number): void;
  /**
   * Draws one frame. Time is in seconds; dark eases 0 (white page) -> 1 (dark page);
   * entry eases 0 (two corner glows) -> 1 (the full ribbon).
   */
  draw(time: number, dark: number, entry: number): void;
}

export function createRibbon(canvas: HTMLCanvasElement): Ribbon | null {
  const options: WebGLContextAttributes = { antialias: false, alpha: false, depth: false };
  // The browser refuses a context with this flag when WebGL would run on the CPU.
  const fast: WebGLRenderingContext | null = canvas.getContext('webgl', {
    ...options,
    failIfMajorPerformanceCaveat: true,
  });
  const gl: WebGLRenderingContext | null = fast ?? canvas.getContext('webgl', options);
  if (!gl) return null;

  const compile = (type: number, source: string) => {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    return gl.getShaderParameter(shader, gl.COMPILE_STATUS) ? shader : null;
  };
  const vertex = compile(gl.VERTEX_SHADER, VERTEX);
  const fragment = compile(gl.FRAGMENT_SHADER, FRAGMENT);
  const program = gl.createProgram();
  if (!vertex || !fragment || !program) return null;
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);

  // One triangle that covers the screen.
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const uSize = gl.getUniformLocation(program, 'R');
  const uTime = gl.getUniformLocation(program, 'T');
  const uDark = gl.getUniformLocation(program, 'D');
  const uEntry = gl.getUniformLocation(program, 'E');

  // Chrome still hands out a SwiftShader (CPU) context with the flag above, so check the name too.
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  const renderer = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : '';

  return {
    software: !fast || /swiftshader|llvmpipe|softpipe|software/i.test(renderer),
    resize(width, height) {
      // Pure blur, so 3/4 resolution looks identical and saves power. Capped at 1600 px.
      const scale = Math.min(0.75, 1600 / Math.max(width, 1));
      canvas.width = Math.max(1, Math.round(width * scale));
      canvas.height = Math.max(1, Math.round(height * scale));
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(uSize, canvas.width, canvas.height);
    },
    draw(time, dark, entry) {
      gl.uniform1f(uTime, time);
      gl.uniform1f(uDark, ease(dark));
      gl.uniform1f(uEntry, ease(entry));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}
