/* The stage: a small WebGL2 renderer for dark worlds made of boxes, light and words.
   A chip, a circuit board and a loudspeaker can all be built from boxes, so every page here shares this file.
     const S = Stage(canvas)            null when the browser cannot
     S.boxes(id, Float32Array)          14 numbers a box: corner x y z, size w h d, colour r g b, kind, seed, part, layer, spare
     S.photo(id, url)                   a texture; resolves when it is on the graphics card
     S.sign(id, rows, font)             words that stand in the world
     S.draw(state)                      one frame
   Kinds of box: 0 wears the photograph, 1 memory, 2 logic, 3 big plain parts, 4 metal, 5 gives light. */
(function () {
  'use strict';
  const V = {
    add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s],
    dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    len: a => Math.hypot(...a), norm: a => V.mul(a, 1 / (Math.hypot(...a) || 1)), mix: (a, b, t) => a.map((x, i) => x + (b[i] - x) * t)
  };
  const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; };
  const persp = (fy, asp, n, f, sx, sy) => { const t = 1 / Math.tan(fy / 2); return new Float32Array([t / asp, 0, 0, 0, 0, t, 0, 0, -sx, -sy, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]); };
  const look = (e, c) => { const z = V.norm(V.sub(e, c)), x = V.norm(V.cross([0, 1, 0], z)), y = V.cross(z, x); return { m: new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -V.dot(x, e), -V.dot(y, e), -V.dot(z, e), 1]), x, y, z }; };
  const PARTS = 72;

  const COMMON = `#version 300 es
precision highp float; precision highp int;
uniform vec3 uCam, uPulse, uPulseCol, uNight; uniform float uPulseR, uTime; uniform vec2 uFog;
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
vec3 fog(vec3 c, vec3 w){ float d=distance(uCam,w); return mix(uNight,c,exp(-max(d-uFog.x,0.)*uFog.y)); }
`;
  const BOX_VS = `#version 300 es
precision highp float; precision highp int;
layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec3 aPos; layout(location=3) in vec3 aSize; layout(location=4) in vec3 aCol; layout(location=5) in vec4 aM; layout(location=6) in float aX;
uniform mat4 uVP; uniform vec3 uOff; uniform float uRise, uUpTo, uLit[${PARTS}], uHeat[${PARTS}]; uniform vec4 uDrop;
out vec3 vW, vL, vS, vN, vC; out vec4 vM; out vec2 vK; flat out vec3 vMid;
void main(){
  vec3 s=aSize; float g=uUpTo<0.?1.:clamp((uUpTo-aM.w)*1.4-aM.y*.4,0.,1.); s.y*=uRise*g; if(g<=0.) s=vec3(0);
  vec3 o=aPos; o.y*=mix(1.,uRise,step(0.,uRise));
  vL=p*s; vS=s; vN=n; vC=aCol; vM=aM; int i=int(aM.z+.5); vK=vec2(uLit[i],uHeat[i]); vMid=o+s*vec3(.5,1.,.5)+uOff;
  vW=o+vL+uOff; gl_Position=uVP*vec4(vW,1.);
}`;
  const BOX_FS = COMMON + `
in vec3 vW, vL, vS, vN, vC; in vec4 vM; in vec2 vK; flat in vec3 vMid; out vec4 o;
uniform sampler2D uTex; uniform vec4 uRect; uniform float uAmb, uHeatK, uFine, uGain, uFade; uniform vec4 uWave; uniform vec4 uSheet;
vec3 ramp(float t){ return mix(mix(vec3(.004,.006,.035),vec3(.55,.03,.25),smoothstep(0.,.45,t)),mix(vec3(1.3,.28,.04),vec3(2.6,1.9,.9),smoothstep(.7,1.,t)),smoothstep(.35,.8,t)); }
void main(){
  vec3 N=vN, E=normalize(uCam-vW); int kind=int(vM.x+.5); float top=step(.5,N.y), px=length(fwidth(vW))*.7, h=clamp(vL.y/max(vS.y,1e-4),0.,1.);
  vec3 alb=vC;
  if(kind==0){ vec2 q=top>.5?vW.xz:mix(vMid.xz,vW.xz,.8); vec2 uv=(q-uRect.xy)/uRect.zw; vec3 t=texture(uTex,uv).rgb; alb=t*t*uGain; }
  else if(kind==1){ vec2 c=vL.xz/(uFine*vec2(1.15,.62)), f=abs(fract(c)-.5); float w=clamp(px/uFine*1.4,0.,1.), line=smoothstep(.5,.3,max(f.x,f.y)); alb*=mix(.35+1.1*line*(.7+.6*hash(floor(c))),.95,w); float bank=step(.93,fract(vL.x/(uFine*9.)))+step(.93,fract(vL.z/(uFine*7.))); alb*=1.-.6*min(bank,1.)*(1.-w); }
  else if(kind==2){ vec2 c=vL.xz/uFine; float w=clamp(px/uFine*1.2,0.,1.), a=hash(floor(c*vec2(1.,.5))+vM.y*91.), b=hash(floor(c*vec2(.23,.31))+vM.y*17.); alb*=mix(.35+.95*a*a+.5*b,.92,w); }
  else if(kind==3){ vec2 f=abs(vL.xz/vS.xz-.5)*2.; alb*=.55+.6*step(max(f.x,f.y),.72)+.5*step(max(f.x,f.y),.3); }
  if(kind==5){ o=vec4(mix(uNight,fog(vC*vK.x*(N.y>.5?1.15:abs(N.x)>.5?.3:.55),vW),uFade),1.); return; }
  /* the night itself: what little light the city makes for its own streets */
  float lit=vK.x; vec3 c=alb*uAmb*lit*mix(.12+.42*h,1.,top);
  /* windows */
  if(top<.5&&kind<4){ vec2 q=vec2(abs(N.x)>.5?vW.z:vW.x,vW.y)/(uFine*vec2(.8,.7)), f=fract(q); float w=clamp(px/uFine*2.4,0.,1.), on=step(.8,hash(floor(q)+vM.y*37.)); on*=step(.25,f.x)*step(f.x,.8)*step(.3,f.y)*step(f.y,.75); c+=mix(on,.045,w)*(alb*.6+vec3(1.,.62,.34)*dot(alb,vec3(.5)))*2.6*lit; }
  /* the pulse is the lamp */
  vec3 L=uPulse-vW; float d2=dot(L,L), r2=uPulseR*uPulseR; L/=sqrt(d2+1e-5); float att=r2/(r2+d2*3.); att*=att; float df=max(dot(N,L),0.)*.85+.15;
  vec3 H=normalize(L+E); float sp=pow(max(dot(N,H),0.),kind==4?38.:70.); vec3 lampAlb=alb+dot(alb,vec3(.33))*.35+.012;
  c+=lampAlb*uPulseCol*att*df*5.+uPulseCol*sp*att*(kind==4?1.6:.5)*(.3+alb*1.4);
  /* glass on glass: a thin film turns its colour with the angle, as a real die does */
  vec3 film=.5+.5*cos(6.283*(dot(N,E)*1.4+vM.y*.3+vec3(0.,.33,.67))); c*=mix(vec3(1.),.55+film*.9,kind==4?.12:.3);
  /* edges */
  vec2 e=min(vL.xz,vS.xz-vL.xz); float ed=top>.5?min(e.x,e.y):vS.y-vL.y; ed=1.-smoothstep(0.,max(px*1.6,.0035*uFine/.04),ed); c+=alb*ed*(uAmb*.75*lit+att*2.5)*clamp(1.4-px/uFine,0.15,1.);
  /* the clock, the heat, and the light that prints */
  if(uWave.w>0.){ float d=abs(length(vW.xz-uWave.xy)-uWave.z); c+=(alb*3.+vec3(.12,.1,.08))*uWave.w*exp(-d*d*9.)*(.35+top); }
  if(uHeatK>0.) c=mix(c,ramp(vK.y)*(.35+.65*mix(h,1.,top))*(.5+1.6*dot(alb,vec3(.4))+.25),uHeatK);
  if(uSheet.w>0.){ float d=abs(vW.x-uSheet.x), y=smoothstep(.5,.0,abs(vW.y-uSheet.y)); c+=vec3(.62,.42,1.5)*exp(-d*d*uSheet.z)*uSheet.w*(alb+.15)*(top*1.+.25)*y; }
  o=vec4(mix(uNight,fog(max(c,0.),vW),uFade),1.);
}`;
  const GROUND_VS = `#version 300 es
layout(location=0) in vec2 p; uniform mat4 uVP; uniform vec4 uG; out vec3 vW; void main(){ vW=vec3(uG.x+p.x*uG.z,uG.y,uG.w+p.y*uG.z); gl_Position=uVP*vec4(vW,1.); }`;
  const GROUND_FS = COMMON + `
in vec3 vW; out vec4 o; uniform vec4 uPool[6]; uniform vec4 uPoolCol[6];
void main(){ vec3 c=uNight*.6; for(int i=0;i<6;i++){ if(uPoolCol[i].w<=0.) continue; vec2 q=abs(vW.xz-uPool[i].xy)-uPool[i].zw; float d=length(max(q,0.))+min(max(q.x,q.y),0.)*.0; c+=uPoolCol[i].rgb*uPoolCol[i].w*(.10*exp(-d*.55)+.22*exp(-d*2.6)); }
  vec3 L=uPulse-vW; float d2=dot(L,L), r2=uPulseR*uPulseR; float a=r2/(r2+d2*3.); c+=uPulseCol*a*a*.10*(.8+.4*hash(floor(vW.xz*90.))); o=vec4(fog(c,vW),1.); }`;
  const LINE_VS = `#version 300 es
layout(location=0) in vec2 p; layout(location=1) in vec3 a; layout(location=2) in vec3 b; layout(location=3) in float w; layout(location=4) in vec3 col; uniform mat4 uVP; uniform vec2 uPx; out vec2 vQ; out vec3 vC; out float vLen;
void main(){ vec4 A=uVP*vec4(a,1.),B=uVP*vec4(b,1.); if(A.w<.01&&B.w<.01){ gl_Position=vec4(2.,2.,2.,1.); return; } if(A.w<.01) A=mix(A,B,(.01-A.w)/(B.w-A.w)); if(B.w<.01) B=mix(B,A,(.01-B.w)/(A.w-B.w));
  vec2 s=(B.xy/B.w-A.xy/A.w)*uPx; float l=length(s); s=l>1e-3?s/l:vec2(1.,0.); vec4 P=mix(A,B,p.x); float half_=w*uPx.y/P.w*uVP[1][1]*1.0, m=max(half_,1.1); vC=col*min(half_/m+.25,1.); vQ=vec2((p.x*2.-1.)*(l*.5+m*3.),p.y*3.); vLen=l*.5; vec2 off=(vec2(-s.y,s.x)*p.y+s*(p.x*2.-1.))*m*3.; gl_Position=P+vec4(off/uPx*P.w,0.,0.); }`;
  const LINE_FS = `#version 300 es
precision highp float; in vec2 vQ; in vec3 vC; in float vLen; out vec4 o; void main(){ float g=exp(-vQ.y*vQ.y*1.6); o=vec4(vC*g,0.); }`;
  const DOT_VS = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in float s; layout(location=2) in vec3 c; uniform mat4 uVP; uniform vec2 uPx; out vec3 vC; void main(){ gl_Position=uVP*vec4(p,1.); float r=s*uPx.y*uVP[1][1]/max(gl_Position.w,.01); gl_PointSize=clamp(r*2.,1.5,240.); vC=c*min(1.,r*r/1.2+.15); }`;
  const DOT_FS = `#version 300 es
precision highp float; in vec3 vC; out vec4 o; void main(){ vec2 q=gl_PointCoord*2.-1.; float d=dot(q,q); if(d>1.) discard; float g=exp(-d*5.)+.5*exp(-d*40.); o=vec4(vC*g*(1.-d),0.); }`;
  const SIGN_VS = `#version 300 es
layout(location=0) in vec2 p; uniform mat4 uVP; uniform vec3 uO,uU,uV; out vec2 vP; void main(){ vP=p*.5+.5; gl_Position=uVP*vec4(uO+uU*vP.x+uV*vP.y,1.); }`;
  const SIGN_FS = `#version 300 es
precision highp float; in vec2 vP; out vec4 o; uniform sampler2D uTex; uniform float uRows, uShow, uDim, uW[8]; uniform vec3 uInk, uHot;
void main(){ float r=floor((1.-vP.y)*uRows); int i=int(clamp(r,0.,7.)); float before=0.,all=0.; for(int k=0;k<8;k++){ if(k<i) before+=uW[k]; if(float(k)<uRows) all+=uW[k]; }
  float at=before+min(vP.x,uW[i]), pen=uShow*(all+.6); float on=smoothstep(0.,.03,pen-at), age=max(pen-at,0.); float a=texture(uTex,vec2(vP.x,1.-vP.y)).a; vec3 c=mix(uInk,uHot*2.6,exp(-age*5.)); float ghost=.035; o=vec4(c*a*uDim*max(on,ghost),a*uDim*max(on*.92,ghost)); }`;
  const FULL_VS = `#version 300 es
layout(location=0) in vec2 p; out vec2 v; void main(){ v=p*.5+.5; gl_Position=vec4(p,0.,1.); }`;
  const DOWN_FS = `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform sampler2D uTex; uniform vec2 uT, uPart; uniform float uFirst; void main(){ vec3 c=vec3(0); for(int x=-1;x<=1;x+=2) for(int y=-1;y<=1;y+=2) c+=min(texture(uTex,min((v+vec2(x,y)*uT)*uPart,uPart-uT*.5)).rgb,vec3(14.)); c*=.25; if(uFirst>.5){ float l=max(c.r,max(c.g,c.b)); c*=smoothstep(.5,1.6,l); } o=vec4(c,1.); }`;
  const UP_FS = `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform sampler2D uTex; uniform vec2 uT; void main(){ vec3 c=texture(uTex,v).rgb*4.; c+=2.*(texture(uTex,v+uT*vec2(1,0)).rgb+texture(uTex,v-uT*vec2(1,0)).rgb+texture(uTex,v+uT*vec2(0,1)).rgb+texture(uTex,v-uT*vec2(0,1)).rgb); c+=texture(uTex,v+uT).rgb+texture(uTex,v-uT).rgb+texture(uTex,v+uT*vec2(1,-1)).rgb+texture(uTex,v+uT*vec2(-1,1)).rgb; o=vec4(c/16.,1.); }`;
  const POST_FS = `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform sampler2D uTex, uBloom; uniform float uExp, uBloomK, uTime; uniform vec2 uScrim, uPart, uEdge; uniform vec3 uFlash;
vec3 tone(vec3 x){ return (x*(2.51*x+.03))/(x*(2.43*x+.59)+.14); }
void main(){ vec3 c=texture(uTex,min(v*uPart,uPart-uEdge)).rgb+texture(uBloom,v).rgb*uBloomK; vec2 q=v-.5; c*=1.-dot(q,q)*.75; c*=1.-uScrim.x*smoothstep(.6,.24,v.x); c*=1.-uScrim.y*smoothstep(.62,.18,v.y); c=tone(c*uExp+uFlash); c=pow(c,vec3(1./2.2)); float g=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233))+uTime)*43758.5453); o=vec4(c+(g-.5)*.014,1.); }`;

  window.Stage = function (canvas, opt = {}) {
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' }); if (!gl) return null;
    const full = !!gl.getExtension('EXT_color_buffer_float'); if (!full && !gl.getExtension('EXT_color_buffer_half_float')) return null; const [IN, FM, TY] = full ? [gl.R11F_G11F_B10F, gl.RGB, gl.UNSIGNED_INT_10F_11F_11F_REV] : [gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT];
    gl.getExtension('OES_texture_float_linear'); const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
    const prog = (vs, fs) => { const p = gl.createProgram(); [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(([t, s]) => { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); }); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const a = gl.getActiveUniform(p, i), n = a.name.replace(/\[0\]$/, ''); u[n] = gl.getUniformLocation(p, a.name); } return { p, u }; };
    const P = { box: prog(BOX_VS, BOX_FS), ground: prog(GROUND_VS, GROUND_FS), line: prog(LINE_VS, LINE_FS), dot: prog(DOT_VS, DOT_FS), sign: prog(SIGN_VS, SIGN_FS), down: prog(FULL_VS, DOWN_FS), up: prog(FULL_VS, UP_FS), post: prog(FULL_VS, POST_FS) };
    const buf = (d, use = gl.STATIC_DRAW) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, use); return b; };
    const attr = (i, n, stride, off, div = 0) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, stride * 4, off * 4); gl.vertexAttribDivisor(i, div); };
    /* one cube without its floor, one square, one line quad */
    const F = [[[0, 1, 0], [[0, 1, 0], [0, 1, 1], [1, 1, 1], [1, 1, 0]]], [[0, 0, 1], [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]]], [[0, 0, -1], [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]]], [[1, 0, 0], [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]]], [[-1, 0, 0], [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]]]];
    const cube = buf(new Float32Array(F.flatMap(([n, q]) => [0, 1, 2, 0, 2, 3].flatMap(i => [...q[i], ...n])))), quad = buf(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1])), strip = buf(new Float32Array([0, -1, 1, -1, 0, 1, 1, 1]));
    const flat = gl.createVertexArray(); gl.bindVertexArray(flat); gl.bindBuffer(gl.ARRAY_BUFFER, quad); attr(0, 2, 2, 0);
    const MANY = 6000, room = new Float32Array(MANY * 10), pour = (b, a, n) => { const l = Math.min(a.length, room.length - room.length % n); for (let i = 0; i < l; i++) room[i] = a[i]; gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, room, 0, l); };
    const lineB = buf(room, gl.DYNAMIC_DRAW), lineV = gl.createVertexArray(); gl.bindVertexArray(lineV); gl.bindBuffer(gl.ARRAY_BUFFER, strip); attr(0, 2, 2, 0); gl.bindBuffer(gl.ARRAY_BUFFER, lineB); attr(1, 3, 10, 0, 1); attr(2, 3, 10, 3, 1); attr(3, 1, 10, 6, 1); attr(4, 3, 10, 7, 1);
    const dotB = buf(room, gl.DYNAMIC_DRAW), dotV = gl.createVertexArray(); gl.bindVertexArray(dotV); gl.bindBuffer(gl.ARRAY_BUFFER, dotB); attr(0, 3, 7, 0); attr(1, 1, 7, 3); attr(2, 3, 7, 4); gl.bindVertexArray(null);
    const groups = {}, photos = {}, signs = {};
    const blank = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, blank); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([20, 14, 70, 255]));
    const upload = src => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, opt.lean ? 4 : 8); return t; };

    /* where the picture is made: many samples, then one, then its glow */
    let W = 0, H = 0, w1 = 0, h1 = 0, part = 1, ms, msC, msD, out, chain = [];
    const share = k => { part = k; w1 = Math.max(2, Math.round(W * k)); h1 = Math.max(2, Math.round(H * k)); };
    const target = (w, h) => { const t = gl.createTexture(), f = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, IN, w, h, 0, FM, TY, null); [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v)); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, w, h }; };
    const drop = r => { gl.deleteTexture(r.t); gl.deleteFramebuffer(r.f); };
    function size(w, h) {
      if (w === W && h === H) return; W = canvas.width = w; H = canvas.height = h; share(part); if (ms) { gl.deleteFramebuffer(ms); gl.deleteRenderbuffer(msC); gl.deleteRenderbuffer(msD); drop(out); chain.forEach(drop); }
      const n = Math.min(opt.lean ? 2 : 4, gl.getParameter(gl.MAX_SAMPLES)); ms = gl.createFramebuffer(); msC = gl.createRenderbuffer(); msD = gl.createRenderbuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, ms);
      gl.bindRenderbuffer(gl.RENDERBUFFER, msC); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, IN, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, msC);
      gl.bindRenderbuffer(gl.RENDERBUFFER, msD); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, msD);
      out = target(w, h); chain = []; let a = w, b = h; for (let i = 0; i < 6 && Math.min(a, b) > 12; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); chain.push(target(a, b)); }
    }
    const use = p => { gl.useProgram(p.p); return p.u; };
    const shared = (u, s, vp) => { gl.uniformMatrix4fv(u.uVP, false, vp); gl.uniform3fv(u.uCam, s.cam); gl.uniform3fv(u.uPulse, s.pulse); gl.uniform3fv(u.uPulseCol, s.pulseCol); gl.uniform3fv(u.uNight, s.night); gl.uniform1f(u.uPulseR, s.pulseR); gl.uniform2fv(u.uFog, s.fog); if (u.uTime) gl.uniform1f(u.uTime, s.time % 100); };
    const pool = new Float32Array(24), poolC = new Float32Array(24);

    function draw(s) {
      const B = look(s.cam, s.look), far = s.far || 400, near = Math.max(.004, s.near || .02), vp = mul(persp(s.fov, W / H, near, far, s.shift[0], s.shift[1]), B.m);
      gl.bindFramebuffer(gl.FRAMEBUFFER, ms); gl.viewport(0, 0, w1, h1); gl.clearColor(...s.night, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND);
      if (s.ground) { const u = use(P.ground); shared(u, s, vp); gl.uniform4f(u.uG, s.look[0], s.ground.y, 160, s.look[2]); pool.fill(0); poolC.fill(0); s.ground.pools.slice(0, 6).forEach((p, i) => { pool.set(p.at, i * 4); poolC.set(p.col, i * 4); }); gl.uniform4fv(u.uPool, pool); gl.uniform4fv(u.uPoolCol, poolC); gl.bindVertexArray(flat); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
      let u = use(P.box); shared(u, s, vp); gl.uniform1fv(u.uLit, s.lit); gl.uniform1fv(u.uHeat, s.heat); gl.uniform1f(u.uAmb, s.amb); gl.uniform1f(u.uHeatK, s.heatK || 0); gl.uniform4fv(u.uWave, s.wave || [0, 0, 0, 0]); gl.uniform4fv(u.uSheet, s.sheet || [0, 0, 0, 0]); gl.uniform1i(u.uTex, 0); gl.activeTexture(gl.TEXTURE0); gl.enable(gl.CULL_FACE);
      s.show.forEach(g => { const G = groups[g.id]; if (!G || !G.n) return; gl.bindTexture(gl.TEXTURE_2D, photos[g.photo] || blank); gl.uniform4fv(u.uRect, g.rect || [0, 0, 1, 1]); gl.uniform3fv(u.uOff, g.off || [0, 0, 0]); gl.uniform1f(u.uRise, g.rise == null ? 1 : g.rise); gl.uniform1f(u.uUpTo, g.upTo == null ? -1 : g.upTo); gl.uniform1f(u.uFine, g.fine || .04); gl.uniform1f(u.uGain, g.gain || 1); gl.uniform1f(u.uFade, g.fade == null ? 1 : g.fade); gl.bindVertexArray(G.v); gl.drawArraysInstanced(gl.TRIANGLES, 0, 30, G.n); });
      gl.disable(gl.CULL_FACE); gl.enable(gl.BLEND); gl.depthMask(false);
      if (s.signs && s.signs.length) { u = use(P.sign); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.uniformMatrix4fv(u.uVP, false, vp); gl.uniform1i(u.uTex, 0); gl.uniform3fv(u.uInk, s.ink); gl.uniform3fv(u.uHot, s.pulseCol); gl.bindVertexArray(flat); s.signs.forEach(t => { const T = signs[t.id]; if (!T || t.dim < .01) return; gl.bindTexture(gl.TEXTURE_2D, T.t); gl.uniform1f(u.uRows, T.n); gl.uniform1fv(u.uW, T.w); gl.uniform1f(u.uShow, t.show); gl.uniform1f(u.uDim, t.dim); gl.uniform3fv(u.uO, t.o); gl.uniform3fv(u.uU, t.u); gl.uniform3fv(u.uV, t.v); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }); }
      gl.blendFunc(gl.ONE, gl.ONE); const nl = Math.min(MANY, s.lines.length / 10), nd = Math.min(MANY, s.dots.length / 7);
      if (nl) { u = use(P.line); gl.uniformMatrix4fv(u.uVP, false, vp); gl.uniform2f(u.uPx, w1 / 2, h1 / 2); gl.bindVertexArray(lineV); pour(lineB, s.lines, 10); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, nl); }
      if (nd) { u = use(P.dot); gl.uniformMatrix4fv(u.uVP, false, vp); gl.uniform2f(u.uPx, w1 / 2, h1 / 2); gl.bindVertexArray(dotV); pour(dotB, s.dots, 7); gl.drawArrays(gl.POINTS, 0, nd); }
      gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, out.f); gl.blitFramebuffer(0, 0, w1, h1, 0, 0, w1, h1, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]); gl.bindVertexArray(flat);
      u = use(P.down); gl.uniform1i(u.uTex, 0); let from = out; chain.forEach((c, i) => { gl.bindFramebuffer(gl.FRAMEBUFFER, c.f); gl.viewport(0, 0, c.w, c.h); gl.bindTexture(gl.TEXTURE_2D, from.t); gl.uniform2f(u.uT, .5 / c.w, .5 / c.h); gl.uniform1f(u.uFirst, i ? 0 : 1); gl.uniform2f(u.uPart, i ? 1 : w1 / W, i ? 1 : h1 / H); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); from = c; });
      u = use(P.up); gl.uniform1i(u.uTex, 0); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); for (let i = chain.length - 1; i > 0; i--) { const c = chain[i - 1]; gl.bindFramebuffer(gl.FRAMEBUFFER, c.f); gl.viewport(0, 0, c.w, c.h); gl.bindTexture(gl.TEXTURE_2D, chain[i].t); gl.uniform2f(u.uT, 1 / chain[i].w, 1 / chain[i].h); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); } gl.disable(gl.BLEND);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); u = use(P.post); gl.uniform1i(u.uTex, 0); gl.uniform1i(u.uBloom, 1); gl.bindTexture(gl.TEXTURE_2D, out.t); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, chain[0].t); gl.uniform1f(u.uExp, s.exposure); gl.uniform1f(u.uBloomK, .22); gl.uniform2f(u.uPart, w1 / W, h1 / H); gl.uniform2f(u.uEdge, .6 / W, .6 / H); gl.uniform1f(u.uTime, s.time % 10); gl.uniform2fv(u.uScrim, s.scrim); gl.uniform3fv(u.uFlash, s.flash || [0, 0, 0]); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.activeTexture(gl.TEXTURE0); gl.bindVertexArray(null);
      return { vp, basis: B };
    }
    return {
      size, share, draw, V, get w() { return W; }, get h() { return H; },
      boxes(id, d, moving) { let G = groups[id]; if (!G) { G = groups[id] = { v: gl.createVertexArray(), b: gl.createBuffer() }; gl.bindVertexArray(G.v); gl.bindBuffer(gl.ARRAY_BUFFER, cube); attr(0, 3, 6, 0); attr(1, 3, 6, 3); gl.bindBuffer(gl.ARRAY_BUFFER, G.b); attr(2, 3, 14, 0, 1); attr(3, 3, 14, 3, 1); attr(4, 3, 14, 6, 1); attr(5, 4, 14, 9, 1); attr(6, 1, 14, 13, 1); gl.bindVertexArray(null); } gl.bindBuffer(gl.ARRAY_BUFFER, G.b); if (moving && G.n === d.length / 14) gl.bufferSubData(gl.ARRAY_BUFFER, 0, d); else gl.bufferData(gl.ARRAY_BUFFER, d, moving ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW); G.n = d.length / 14; },
      async photo(id, url) { const r = await fetch(url); if (!r.ok) throw new Error(url + ' ' + r.status); const b = await createImageBitmap(await r.blob()); photos[id] = upload(b); b.close(); },
      sign(id, rows, font, weight = 600) {
        const c = document.createElement('canvas'), g = c.getContext('2d'), K = opt.lean ? 96 : 150, set = () => { g.font = `${weight} ${K}px ${font}`; g.fontStretch = 'normal'; }; set(); const wide = Math.max(...rows.map(r => g.measureText(r).width)) + K * .3, lead = 1.06, rowH = Math.round(K * lead); c.width = Math.ceil(wide); c.height = rowH * rows.length; const g2 = c.getContext('2d'); g2.font = `${weight} ${K}px ${font}`; g2.fillStyle = '#fff'; g2.textBaseline = 'alphabetic'; const w = new Float32Array(8); rows.forEach((r, i) => { g2.fillText(r, 0, i * rowH + K * .82); w[i] = g2.measureText(r).width / c.width; });
        if (signs[id]) gl.deleteTexture(signs[id].t); signs[id] = { t: upload(c), n: rows.length, w, aspect: c.width / c.height, em: K / c.height }; return signs[id];
      },
      sync() { gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); }
    };
  };
  window.Stage.V = V; window.Stage.PARTS = PARTS;
})();
