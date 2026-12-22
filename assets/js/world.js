// The three worlds as one living picture behind the page.
// Without WebGL, or with reduced motion, the still pictures in the HTML stay visible.
(() => {
  const canvas = document.querySelector('canvas[data-world]');
  if (!canvas) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  if (reduce.matches) return;
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
  if (!gl) return;

  const base = canvas.dataset.assets;
  const first = Number(canvas.dataset.world);          // world shown at the top of this page
  const sections = [...document.querySelectorAll('[data-scene]')];
  const small = Math.min(innerWidth, innerHeight) < 700 && devicePixelRatio * innerWidth < 1300;
  const s = small ? '-s' : '';
  const files = {
    uSea: `worlds/sea${s}.webp`, uShip: `worlds/ship${s}.webp`,
    uRain: 'infect-everything-key-art.webp', uNight: 'nobody-survives-midnight-key-art.webp',
  };
  const needed = sections.length > 1 ? Object.keys(files) : [['uSea', 'uShip'], ['uRain'], ['uNight']][first];

  const vert = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  const frag = `
precision highp float;
uniform vec2 uRes,uPtr;uniform float uT,uIn,uFirst,uLeave;uniform vec2 uEdge;
uniform sampler2D uSea,uShip,uRain,uNight;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n(p);p=p*2.03+7.1;a*=.5;}return s;}
vec2 cover(vec2 uv,float ar,vec2 focus,float zoom){
  float A=uRes.x/uRes.y;vec2 k=A>ar?vec2(1.,ar/A):vec2(A/ar,1.);k/=zoom;
  return uv*k+(1.-k)*focus;}

vec3 sunset(vec2 uv){
  float A=uRes.x/uRes.y;bool tall=A<.95;
  vec2 q=cover(uv,1.5,tall?vec2(.86,.5):vec2(.5,1.),1.02);
  q+=uPtr*vec2(.004,.002);
  const float hz=.761;
  float sea=smoothstep(hz,hz+.012,q.y);
  // the far ships and the island stay still
  float still=max(step(.575,q.x)*step(q.x,.73)*step(q.y,.805),step(.79,q.x)*step(q.y,.80));
  float d=(q.y-hz)*4.2;
  vec2 w=vec2(n(vec2(q.x*26.+uT*.5,q.y*190.-uT*1.1)),n(vec2(q.x*20.-uT*.35,q.y*150.+uT*.8)))-.5;
  vec2 o=w*vec2(.020,.010)*sea*(1.-still*.92)*clamp(d+.15,0.,1.);
  float cloud=(1.-sea)*smoothstep(.55,.1,q.y);
  o.x+=(fbm(q*3.+vec2(uT*.03,0.))-.5)*.022*cloud;
  vec3 c=texture2D(uSea,q+o).rgb;
  float gl=pow(n(vec2(q.x*70.+uT*.7,q.y*420.-uT*1.6)),7.);
  c+=vec3(1.,.78,.42)*gl*sea*1.5*exp(-pow((q.x-.77)*4.,2.))*(1.-still);
  c+=vec3(1.,.62,.2)*.07*(.5+.5*sin(uT*.6))*exp(-dot((q-vec2(.755,.66))*vec2(3.4,5.),(q-vec2(.755,.66))*vec2(3.4,5.)));
  // the ship rides its own wave
  float k=tall?.44:1.;
  vec2 an=vec2(.30,.86),to=tall?vec2(.752,.80):an;
  float sail=(1.-uIn)*(tall?.35:.45);
  vec2 p=q-uPtr*vec2(.010,.004)-to-vec2(sail-uLeave*.35,sin(uT*.8)*.0035-.002);
  p/=k;float r=sin(uT*.62+.6)*.011+.004*sin(uT*1.3);
  p.x*=1.5;p=mat2(cos(r),-sin(r),sin(r),cos(r))*p;p.x/=1.5;
  vec2 sp=(p+an);
  float flag=smoothstep(.452,.485,sp.x)*step(sp.x,.50)*step(.07,sp.y)*step(sp.y,.17);
  sp.y+=flag*sin(uT*5.-sp.x*190.)*.0035;
  float canv=smoothstep(.70,.30,sp.y);
  sp.x+=canv*.0022*sin(uT*1.1+sp.y*9.);
  vec2 su=sp/vec2(.6,.9375);
  if(su.x>0.&&su.x<1.&&su.y>0.&&su.y<1.){
    vec4 S=texture2D(uShip,su);
    float dip=smoothstep(.905,.93,sp.y+n(vec2(sp.x*40.,uT*1.4))*.018);
    S*=1.-dip*.8;c=c*(1.-S.a)+S.rgb;}
  // bow wave
  vec2 f=(p+an-vec2(.42,.905))*vec2(3.6,26.);
  float foam=smoothstep(.62,.9,fbm(vec2(sp.x*34.+uT*1.6,sp.y*80.))+.45*exp(-dot(f,f)))*exp(-dot(f,f)*.9);
  c=mix(c,vec3(.98,.91,.80),foam*.75);
  return c;}

float drops(vec2 uv,float sc,float sp,float w){
  uv.x+=uv.y*.13;vec2 g=vec2(uv.x*sc,uv.y*sc*.12+uT*sp);
  float col=floor(g.x);g.y+=h(vec2(col,3.))*17.;
  float id=h(vec2(col,floor(g.y)));vec2 f=fract(g)-vec2(.5,.5);
  return smoothstep(w,0.,abs(f.x))*smoothstep(.5,.0,abs(f.y))*step(.62,id);}
vec3 rain(vec2 uv){
  float A=uRes.x/uRes.y;
  vec2 q=cover(uv,1.778,A<1.?vec2(.90,.5):vec2(.62,.6),1.05)+uPtr*vec2(.006,.003);
  float street=smoothstep(.60,.72,q.y)*smoothstep(.40,.56,q.x+(q.y-.6)*.5);
  vec2 o=(vec2(n(vec2(q.x*60.,q.y*90.-uT*2.4)),n(vec2(q.x*50.+9.,q.y*120.+uT*2.)))-.5)*vec2(.010,.006)*street;
  vec3 c=texture2D(uRain,q+o).rgb;
  float fl=.92+.08*n(vec2(uT*7.,1.))-.35*step(.985,n(vec2(uT*3.1,7.)));
  vec2 L=(q-vec2(.795,.32))*vec2(1.8,1.);
  c*=mix(1.,fl,exp(-dot(L,L)*14.));
  vec2 M=(q-vec2(.80,.56))*vec2(2.2,1.);
  float fog=fbm(vec2(q.x*3.-uT*.05,q.y*5.+uT*.02));
  c+=vec3(.30,.52,.34)*exp(-dot(M,M)*9.)*(.10+.16*fog)*fl;
  c+=vec3(.7,.75,.8)*fog*fog*.05;
  float asp=A;vec2 r=vec2(uv.x*asp,uv.y);
  float lit=.25+1.5*exp(-dot(L,L)*5.);
  c+=vec3(.80,.86,.84)*(drops(r,46.,2.1,.045)*.34+drops(r+3.7,82.,1.7,.06)*.20+drops(r+8.1,24.,3.0,.022)*.42)*lit;
  float rp=0.;for(int i=0;i<3;i++){vec2 g=q*vec2(46.,64.)*(1.+float(i)*.6)+float(i)*4.;vec2 id=floor(g);
    float t=fract(uT*1.1+h(id));vec2 f=(fract(g)-.5)*vec2(1.,1.8);
    rp+=smoothstep(.06,0.,abs(length(f)-t*.45))*(1.-t)*step(.7,h(id+floor(uT*1.1+h(id))));}
  c+=vec3(.75,.85,.78)*rp*street*.22;
  c+=(h(gl_FragCoord.xy+fract(uT)*91.)-.5)*.055;
  return c;}

vec3 night(vec2 uv){
  float A=uRes.x/uRes.y;
  vec2 q=cover(uv,1.778,A<1.?vec2(.80,.5):vec2(.62,.6),1.05)+uPtr*vec2(.006,.003);
  float man=exp(-dot((q-vec2(.745,.42))*vec2(12.,5.),(q-vec2(.745,.42))*vec2(12.,5.)));
  vec2 o=vec2(0.);
  float cloak=smoothstep(.745,.79,q.x)*smoothstep(.80,.775,q.x)*step(.3,q.y)*step(q.y,.52);
  o.x+=cloak*sin(uT*4.2+q.y*60.)*.0022;
  vec3 c=texture2D(uNight,q+o).rgb;
  float dune=smoothstep(.50,.66,q.y);
  float haze=fbm(vec2(q.x*2.2-uT*.16,q.y*7.+uT*.02));
  float band=exp(-pow((q.y-.52)*6.,2.));
  c+=vec3(.62,.36,.20)*pow(haze,2.)*band*.42*(1.-man*.8);
  float ribs=fbm(vec2(q.x*9.-uT*1.15+q.y*6.,q.y*46.));
  c+=vec3(1.,.66,.36)*smoothstep(.56,.80,ribs)*dune*.22*(1.-man);
  vec2 g=vec2(q.x*120.-uT*16.,q.y*230.+sin(uT+q.x*8.)*1.6);vec2 id=floor(g),f=fract(g)-.5;
  c+=vec3(1.,.76,.48)*step(.988,h(id))*smoothstep(.4,.0,length(f*vec2(.6,1.)))*smoothstep(.40,.6,q.y)*.4;
  vec2 sg=q*vec2(150.,84.);vec2 si=floor(sg);float st=step(.988,h(si+4.));
  c+=vec3(.86,.84,1.)*st*smoothstep(.28,0.,length(fract(sg)-.5))*smoothstep(.36,.05,q.y)*(.35+.65*sin(uT*1.7+h(si)*40.)*.5+.2);
  vec2 m=(q-vec2(.857,.225))*vec2(1.78,1.);
  c+=vec3(1.,.70,.40)*exp(-dot(m,m)*26.)*(.10+.05*sin(uT*.7));
  return c;}

vec3 pick(float w,vec2 uv){return w<.5?sunset(uv):w<1.5?rain(uv):night(uv);}
void main(){
  vec2 uv=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y)/uRes;
  float A=uRes.x/uRes.y,x=uv.x*A;
  // edges between two worlds: a swell of water, then a drift of sand
  float w1=.035*sin(x*5.+uT*.9)+.022*sin(x*11.-uT*1.3)+.05*(fbm(vec2(x*3.,uT*.25))-.5);
  float w2=.16*(fbm(vec2(x*1.6-uT*.12,uv.y*2.))-.5)+.05*(fbm(vec2(x*9.-uT*.9,uv.y*22.))-.5);
  float a=smoothstep(-.004,.006,uv.y-uEdge.x+w1),b=smoothstep(-.07,.07,uv.y-uEdge.y+w2);
  vec3 c;
  if(b>=1.)c=pick(uFirst+2.,uv);
  else if(b>0.)c=mix(a>.5?pick(uFirst+1.,uv):pick(uFirst,uv),pick(uFirst+2.,uv),b);
  else if(a>=1.)c=pick(uFirst+1.,uv);
  else if(a<=0.)c=pick(uFirst,uv);
  else c=mix(pick(uFirst,uv),pick(uFirst+1.,uv),a);
  float crest=smoothstep(.022,.0,abs(uv.y-uEdge.x+w1+.004))*step(.001,a+.9)*step(uEdge.x,1.15)*step(-.15,uEdge.x);
  c=mix(c,vec3(.95,.85,.72),crest*.6*n(vec2(x*40.,uT*2.)));
  gl_FragColor=vec4(c,1.);
}`;

  const compile = (type, src) => {
    const o = gl.createShader(type); gl.shaderSource(o, src); gl.compileShader(o);
    if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o));
    return o;
  };
  let prog;
  try {
    prog = gl.createProgram();
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, vert));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, frag));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error('link');
  } catch (e) { console.warn('Living picture off:', e.message); return; }
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const at = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(at);
  gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
  const u = name => gl.getUniformLocation(prog, name);
  const U = { res: u('uRes'), ptr: u('uPtr'), t: u('uT'), in: u('uIn'), first: u('uFirst'), edge: u('uEdge'), leave: u('uLeave') };

  const load = async (name, unit) => {
    gl.uniform1i(u(name), unit);
    gl.activeTexture(gl.TEXTURE0 + unit);
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 0]));
    if (!needed.includes(name)) return;
    const blob = await (await fetch(base + files[name])).blob();
    const img = await createImageBitmap(blob, { premultiplyAlpha: 'premultiply' });
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR);
    img.close?.();
  };

  let budget = small ? 5e5 : 1.5e6, px = 0, py = 0, tx = 0, ty = 0, shown = 0, last = 0, slow = 0, raf = 0;
  const still = new URLSearchParams(location.search).get('t');      // fixed time for pictures
  const size = () => {
    const w = canvas.clientWidth, hh = canvas.clientHeight;
    const k = Math.min(devicePixelRatio || 1, 2, Math.sqrt(budget / (w * hh)));
    canvas.width = Math.round(w * k); canvas.height = Math.round(hh * k);
    gl.viewport(0, 0, canvas.width, canvas.height);
  };
  const end = document.querySelector('[data-after-worlds]');
  const draw = now => {
    raf = requestAnimationFrame(draw);
    const vh = canvas.clientHeight;
    if (end && end.getBoundingClientRect().top <= 0) return;          // covered by the page below
    const dt = now - last; last = now;
    if (!still && dt < 400 && dt > 34 && ++slow > 45) { slow = 0; budget = Math.max(2.2e5, budget * .6); size(); }
    const top = i => sections[i] ? sections[i].getBoundingClientRect().top / vh : 9;
    px += (tx - px) * .05; py += (ty - py) * .05;
    const t = still ? Number(still) : (now - shown) / 1000;
    gl.uniform2f(U.res, canvas.width, canvas.height);
    gl.uniform2f(U.ptr, px, py);
    gl.uniform1f(U.t, t + 3);
    gl.uniform1f(U.in, 1 - Math.pow(1 - Math.min(1, t / 3.2), 3));
    gl.uniform1f(U.first, first);
    gl.uniform1f(U.leave, Math.max(0, Math.min(1, -top(0))));
    gl.uniform2f(U.edge, top(1) * 1.2 - .1, top(2) * 1.24 - .14);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  addEventListener('pointermove', e => { tx = e.clientX / innerWidth * 2 - 1; ty = e.clientY / innerHeight * 2 - 1; }, { passive: true });
  addEventListener('resize', size);
  document.addEventListener('visibilitychange', () => {
    cancelAnimationFrame(raf);
    if (!document.hidden && shown) { last = performance.now(); raf = requestAnimationFrame(draw); }
  });
  reduce.addEventListener('change', () => { if (reduce.matches) { cancelAnimationFrame(raf); document.documentElement.classList.remove('living'); } });
  canvas.addEventListener('webglcontextlost', () => { cancelAnimationFrame(raf); document.documentElement.classList.remove('living'); });
  size();
  Promise.all(Object.keys(files).map(load)).then(() => {
    shown = last = performance.now();
    raf = requestAnimationFrame(draw);
    requestAnimationFrame(() => requestAnimationFrame(() => document.documentElement.classList.add('living')));
  }).catch(e => console.warn('Living picture off:', e.message));
})();
