// "Moonlit valley" (chosen by Catherine Dec 2026) for The Doubt on About: real mountain ranges in place of the flat
// shapes. Four ranges of jagged rock, each fading into valley haze at its foot so the dark crest in front stands out,
// moonlight and snow on the far peaks, mist drifting between them. While the doubts play the camera sinks and the
// ranges close in around the words (`down` 0 to 1); over the ridge they drop away and catch the sunrise (`up` 0 to
// 1). Only the ranges are drawn (the rest is see-through), so the page's sky, glow and photo show behind them. It
// redraws only while on screen, at reduced resolution. No WebGL: returns null and the plain shapes stay.
const FRAG = `#version 300 es
precision highp float;
uniform vec2 R; uniform float T, down, up;
// "Moonlit valley" look: snow, mist, moonlight, sunrise rim light, steepness.
const float uSnow=.95,uFog=.6,uMoon=1.,uGlow=1.,uSteep=1.;
out vec4 o;
vec3 hex(float r,float g,float b){return vec3(r,g,b)/255.;}
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return s;}
float ridge(float x,float f,float s){float v=0.,a=.6;x=x*f+s;for(int i=0;i<6;i++){float r=1.-abs(n(vec2(x,s+float(i)*3.1))*2.-1.);v+=a*r*r;x*=2.2;a*=.46;}return v*1.15;}
float rr(float x,float f,float s){return pow(ridge(x,f,s)/1.15,1.8)*1.5;}
float ez(float t){return t<.5?4.*t*t*t:1.-pow(-2.*t+2.,3.)/2.;}
void main(){
  vec2 uv=gl_FragCoord.xy/R;float asp=R.x/R.y;vec2 p=vec2(uv.x*asp,uv.y);
  vec3 night=hex(14.,18.,22.),dusk=hex(34.,42.,50.),slate=hex(46.,55.,64.),storm=hex(62.,72.,82.),mist=hex(79.,90.,100.),fog=hex(122.,132.,141.);
  vec3 ember=hex(181.,104.,42.),gold=hex(240.,194.,122.),honey=hex(247.,221.,168.),paper=hex(243.,235.,221.);
  float ed=ez(clamp(down,0.,1.)),eu=up;
  vec3 C=vec3(0.);float A=0.;
  vec2 sun=vec2(asp*.5,.26);             // the sunrise glow sits low, centre (like the page's gold glow)
  vec2 moon=vec2(-asp*.4,1.4);           // cool light from high up-left while in the valley
  float aa=1.5/R.y;
  for(int k=0;k<4;k++){
    float fk=float(k),depth=(fk+1.)/4.;
    float base=.40-fk*.055,amp=(.24-fk*.03)*mix(1.,1.25,uSteep-1.),fr=(1.05+fk*.3)*uSteep,sd=4.+fk*7.3;
    float sh=mix(mix(-.4,.18+fk*.14,ed)*depth,-(1.4+fk*.3),eu);
    float top=base-.05+amp*rr(p.x,fr,sd)+sh;
    float d=top-uv.y;
    if(d>-aa){
      float cover=smoothstep(-aa,aa,d);
      float ex=.02;float sl=(rr(p.x+ex,fr,sd)-rr(p.x-ex,fr,sd))*amp/(2.*ex);
      float bx=.1;float bs=(rr(p.x+bx,fr,sd)-rr(p.x-bx,fr,sd))*amp/(2.*bx);
      float gx=p.x*(14.+fk*7.)+d*(5.+fk*2.)*clamp(sl*2.5,-1.,1.);
      float gully=pow(1.-abs(fbm(vec2(gx*.35,d*16.+sd))*2.-1.),6.)*smoothstep(.3,.6,fbm(vec2(p.x*6.,d*4.)+sd));
      float grit=fbm(vec2(p.x*55.+uv.y*20.,uv.y*48.)+sd);
      float strata=n(vec2(p.x*3.,(uv.y+p.x*.25*clamp(sl*2.5,-1.,1.))*55.+sd));
      // far ranges paler and bluer, the nearest almost black
      vec3 hi=k==0?mix(storm,mist,.65):(k==1?mix(storm,mist,.3):(k==2?slate:dusk*.85));
      vec3 lo=k==0?storm:(k==1?slate*.95:(k==2?dusk*.9:night*.95));
      vec3 rock=mix(hi,lo,smoothstep(0.,.22+fk*.05,d));
      rock*=.8+.32*grit; rock*=.94+.1*strata;
      rock=mix(rock,rock*.7,gully*smoothstep(0.,.03,d)*(.6+.4*grit));
      // light: moon from the upper left in the valley, the sun from behind once you crest
      float litM=clamp(bs*2.4,-1.,1.);
      float litS=clamp(-bs*sign(sun.x-p.x)*2.2,-1.,1.);
      float lit=clamp(mix(litM,litS,eu)+(fbm(vec2(p.x*7.,d*7.+sd))-.5)*.7,-1.,1.);
      rock*=mix(1.,mix(.4,1.5,lit*.5+.5),.95*exp(-d*5.));
      rock+=vec3(.55,.62,.72)*.16*uMoon*(1.-eu)*max(litM,0.)*exp(-d*6.)*(1.-fk*.15);
      // snow on the far peaks, lit by moon (cool) or sun (warm)
      if(k<2){float peak=smoothstep(base+amp*.45,base+amp*.9,top-sh);float sdep=.01+.035*fbm(vec2(p.x*5.,7.+fk));
        float patchy=smoothstep(.36,.62,fbm(vec2(p.x*14.+d*30.,d*60.)+sd));
        float sn=peak*smoothstep(sdep,sdep*.3,d)*mix(.25,1.,patchy)*(.6+.4*grit)*uSnow*(1.-fk*.35);
        vec3 snowC=mix(mix(fog,paper,.55)*(.55+.45*max(lit,0.)),mix(paper,honey,.5)*(.7+.5*max(lit,0.)),eu);
        rock=mix(rock,snowC,sn*.85);}
      // atmospheric depth: each range sinks into valley haze at its foot, so the dark crest of the range in
      // front stands clear against it (how layered ranges really read)
      vec3 haze=mix(mist,fog,.25)*(1.-fk*.16);
      rock=mix(rock,haze,smoothstep(.08,.4,d)*(.6-fk*.16));
      rock=mix(rock,haze,(.16-fk*.05));
      // sunrise: gold rim on the skyline and warm faces turned to the sun
      float near=exp(-abs(p.x-sun.x)*(1.1+fk*.5));
      rock+=gold*uGlow*eu*(.7-fk*.12)*smoothstep(.007,0.,abs(d))*near;
      rock+=mix(ember,gold,.5)*uGlow*eu*max(litS,0.)*near*smoothstep(.15,0.,d)*(.45-fk*.08);
      rock+=(h(gl_FragCoord.xy+fract(T*.37)*311.+fk)-.5)*.03;
      C=rock*cover+C*(1.-cover);A=cover+A*(1.-cover);
    }
    // mist drifting in the gap in front of each range
    if(k<3){
      float my=base+sh-.02;
      float mv=fbm(vec2(p.x*1.4-T*(.02+fk*.01),(uv.y-my)*6.+fk*5.));
      float fall=exp(-pow((uv.y-my)/(.06+.03*uFog),2.));
      float m=smoothstep(.48,.78,mv)*fall*.38*uFog*(1.-eu*.6);
      vec3 mc=mix(mix(fog,paper,.12),mix(fog,honey,.35),eu*0.);
      C=mc*m+C*(1.-m);A=m+A*(1.-m);
    }
  }
  // fog rising out of the valley floor as the doubts get louder
  float rise=ed*(1.-eu);
  float fv=fbm(vec2(p.x*1.1-T*.025,uv.y*3.-T*.015))*.7+fbm(vec2(p.x*3.-T*.04,uv.y*7.))*.3;
  float fm=smoothstep(.62*rise+.05,0.,uv.y)*smoothstep(.3,.7,fv)*.75*uFog*rise;
  C=mix(fog,mist,.4)*fm+C*(1.-fm);A=fm+A*(1.-fm);
  o=vec4(C,A);
}`;

const VERT = `#version 300 es
in vec2 a;
void main() { gl_Position = vec4(a, 0., 1.); }`;

export type Valley = { set: (down: number, up: number) => void; stop: () => void };

export function mountValley(cv: HTMLCanvasElement, still: boolean): Valley | null {
  const gl = cv.getContext("webgl2", { antialias: false, premultipliedAlpha: true, alpha: true, powerPreference: "low-power" });
  if (!gl) return null;
  const make = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return s;
  };
  const prog = gl.createProgram()!;
  gl.attachShader(prog, make(gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, make(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, "a");
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const uR = gl.getUniformLocation(prog, "R");
  const uT = gl.getUniformLocation(prog, "T");
  const uDown = gl.getUniformLocation(prog, "down");
  const uUp = gl.getUniformLocation(prog, "up");

  // Drawn below full resolution: soft scenery does not need every pixel, and it keeps laptops cool.
  const fit = () => {
    const s = Math.min(devicePixelRatio, 1.5) * 0.8;
    cv.width = Math.max(1, Math.round(cv.clientWidth * s));
    cv.height = Math.max(1, Math.round(cv.clientHeight * s));
    gl.viewport(0, 0, cv.width, cv.height);
  };
  const t0 = performance.now();
  let down = 0;
  let up = 0;
  let on = false;
  let raf = 0;
  const draw = () => {
    gl.uniform2f(uR, cv.width, cv.height);
    gl.uniform1f(uT, still ? 12 : (performance.now() - t0) / 1000);
    gl.uniform1f(uDown, down);
    gl.uniform1f(uUp, up);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const loop = () => {
    draw();
    if (on) raf = requestAnimationFrame(loop);
  };
  fit();
  draw();
  const onResize = () => {
    fit();
    draw();
  };
  addEventListener("resize", onResize);
  const io = new IntersectionObserver(([e]) => {
    on = e.isIntersecting && !still;
    cancelAnimationFrame(raf);
    if (on) loop();
    else if (e.isIntersecting) draw();
  });
  io.observe(cv);
  return {
    set: (d, u) => {
      down = d;
      up = u;
      if (!on) draw();
    },
    stop: () => {
      io.disconnect();
      cancelAnimationFrame(raf);
      removeEventListener("resize", onResize);
      gl.deleteProgram(prog);
      gl.deleteBuffer(buf);
    },
  };
}
