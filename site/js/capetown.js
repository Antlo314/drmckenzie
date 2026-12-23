/* ============================================================
   Table Mountain at sunrise · hero scene for the Cape Town retreat
   One fragment shader paints the sky, the mountain, the "tablecloth"
   cloud and Table Bay in the retreat's colors. It renders at a capped
   size and 30 fps, stops when it's off screen, steps its size down on
   slow phones, and leaves the still picture in CSS if WebGL is missing.
   window.__cape.set(p) moves the camera with the scroll (0 to 1).
   ============================================================ */
(function () {
  'use strict';
  const canvas = document.querySelector('.ct-scene');
  if (!canvas) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
  if (!gl) { canvas.remove(); return; }

  const FRAG = `
precision highp float;
uniform vec2 R; uniform float T; uniform float P; uniform float I;
float ss(float a,float b,float x){float t=clamp((x-a)/(b-a),0.,1.);return t*t*(3.-2.*t);}
float hash(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p),u=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),u.x),u.y);}
float fbm3(vec2 p){float v=0.,a=.5;for(int i=0;i<3;i++){v+=a*noise(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return v;}
float fbm4(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*noise(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return v;}
float fbm5(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*noise(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return v;}
float pk(float x,float c,float w,float p){return pow(clamp(1.-abs(x-c)/w,0.,1.),p);}
float ridge(float x){
  float d=fbm4(vec2(x*7.+3.,1.3))-.47;
  float b=.13*ss(-1.75,-.55,x)*(1.-ss(.45,1.7,x));
  b=max(b,.235*ss(-.98,-.52,x)*(1.-ss(.42,.80,x)));
  float pl=(.385+.018*(noise(vec2(x*9.,7.))-.5)-.022*ss(.02,.05,x)*(1.-ss(.06,.09,x)))*ss(-.50,-.40,x)*(1.-ss(.38,.53,x));
  float dp=.345*pk(x,-.70,.46,1.25)+.03*pk(x,-.655,.09,1.);
  float lh=.25*pk(x,.84,.24,1.05);
  float q=(x-1.16)/.24,sh=.125*exp(-q*q);
  float m=max(max(b,pl),max(dp,max(lh,sh)));
  return m+d*(.05-.034*ss(.36,.38,pl))*ss(.03,.2,m);
}
void main(){
  vec2 uv=gl_FragCoord.xy/R; float a=R.x/R.y; bool wide=a>1.;
  float U=min(a*.60,wide?.68:.88)*(1.+.22*P);
  float hz=(wide?.225:.345)-.05*P;
  float X=(uv.x-.5)*a/U, Y=(uv.y-hz)/U;
  float sx=wide?-.93:-.70, sy=mix(.12,.52,I)+.25*P;
  float ax=abs(X-sx);
  vec3 col;
  if(Y>0.){
    float h=clamp(Y/(wide?1.15:1.9),0.,1.);
    col=mix(vec3(1.,.812,.478),vec3(1.,.969,.910),ss(0.,.34,h));
    col=mix(col,vec3(.890,.941,.992),ss(.28,.85,h));
    float d=length(vec2(X-sx,Y-sy));
    col=mix(col,vec3(1.,.722,.110),.60*exp(-d*3.4));
    col=mix(col,vec3(1.,.965,.867),.9*exp(-d*d*22.));
    col=mix(col,vec3(1.,.992,.957),1.-ss(.098,.105,d));
    float ci=fbm5(vec2(X*1.3+T*.012,Y*5.5-X*.6+3.));
    col=mix(col,vec3(1.),.75*ss(.50,.78,ci)*ss(.18,.5,Y));
    if(Y<.52){
      float f=.075+.14*(fbm4(vec2(X*2.2+11.,4.))-.3)+.05*pk(X,-1.35,.5,1.);
      vec3 fc=mix(vec3(.663,.753,.918),vec3(.969,.812,.588),exp(-ax*1.6)*.7);
      fc=mix(fc,vec3(1.,.941,.812),(1.-ss(0.,.12,Y))*.6);
      col=mix(col,fc,1.-ss(-.004,.004,Y-f));
      float m=ridge(X), ins=1.-ss(-.004,.004,Y-m);
      if(ins>0.){
        const float e=.012;
        float g1=fbm5(vec2(X*13.+Y*3.,Y*4.2+2.)),g2=fbm5(vec2((X-e)*13.+Y*3.,Y*4.2+2.));
        float sl=(ridge(X+e)-ridge(X-e))/(2.*e);
        float li=clamp(.5+(g1-g2)*5.2+sl*.22-(X-sx)*.03,0.,1.);
        float rel=Y/max(m,.02);
        float cf=ss(.50,.66,rel+.18*(g1-.5))*ss(.16,.24,m);
        vec3 rock=mix(vec3(.137,.251,.561),vec3(.541,.525,.690),ss(.22,.5,li));
        rock=mix(rock,vec3(1.,.773,.420),ss(.5,.85,li));
        vec3 veg=mix(vec3(0.,.251,.227),vec3(0.,.467,.286),ss(.2,.5,li));
        veg=mix(veg,vec3(.247,.604,.357),ss(.52,.85,li));
        vec3 mc=mix(veg,rock,cf)*(1.-.10*cf*ss(.45,.6,noise(vec2(X*3.,Y*70.))));
        mc=mix(mc,mix(vec3(.788,.839,.925),vec3(1.,.886,.671),exp(-ax*1.1)),(1.-ss(0.,.30,Y))*.62);
        mc=mix(mc,vec3(1.,.914,.722),(1.-ss(0.,.02,m-Y))*ss(.45,.8,li)*.8);
        col=mix(col,mc,ins);
      }
      float cy=ss(0.,.004,Y)*(1.-ss(.02,.055,Y));
      if(cy>0.){
        vec2 k=floor(vec2(X*120.,Y*150.));
        float tw=.75+.25*sin(T*1.4+hash(k+9.)*40.);
        col=mix(col,vec3(1.,.969,.886),cy*step(.72,hash(k))*.5*tw*ss(.35,.6,noise(vec2(X*9.,Y*3.)))*(1.-ss(1.1,1.35,abs(X-.05))));
      }
      float ex=ss(-.60,-.34,X)*(1.-ss(.32,.60,X));
      if(ex>0.&&Y>.16){
        float n=fbm5(vec2(X*3.2-T*.05,Y*7.+T*.045+fbm3(vec2(X*4.+T*.03,Y*4.))*1.4));
        float q=(Y-.392-.03*noise(vec2(X*5.-T*.12,T*.1)))/.05;
        float bd=exp(-q*q)*ex;
        float sp=ss(.20,.38,Y)*(1.-ss(.385,.45,Y))*ss(-.50,-.34,X)*(1.-ss(.34,.52,X));
        float cl=clamp(ss(.46,.80,n*.75+bd*.62)*sqrt(bd)+.95*ss(.50,.72,n)*sp,0.,1.);
        col=mix(col,mix(vec3(.875,.902,.969),vec3(1.,.980,.941),ss(.35,.65,n)),cl*.96);
      }
    }
  }else{
    float D=clamp(-Y*U/hz,0.,1.), z=1./(D+.045);
    float u=X*(2.+z*.42), v=-7.5*log(D+.05);
    float w=noise(vec2(u*2.1+T*.10,v*4.+T*.55))*.6+noise(vec2(u*5.2-T*.16,v*9.-T*.8))*.4;
    col=mix(vec3(.561,.718,.902),vec3(.122,.337,.722),ss(0.,.30,D));
    col=mix(col,vec3(0.,.137,.584),ss(.22,.75,D));
    col=mix(col,vec3(0.,.102,.439),ss(.7,1.,D));
    float q=(X-sx)/(.16+.55*D), g=exp(-q*q);
    col=mix(col,vec3(.357,.525,.812),.38*ss(.52,.72,w));
    col=mix(col,vec3(1.,.798,.394),clamp(g*(.32*(1.-D)+.75*ss(.50,.68,w))*(1.-.35*D),0.,1.));
    col=mix(col,vec3(1.,.945,.812),(1.-ss(0.,.02,D))*.6);
  }
  gl_FragColor=vec4(mix(col,vec3(1.,.93,.80),(1.-I)*.35),1.);
}`;

  const shader = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  };
  const prog = gl.createProgram();
  try {
    gl.attachShader(prog, shader(gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'));
    gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error('link');
  } catch (err) { console.warn('Cape Town scene:', err); canvas.remove(); return; }
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.bindAttribLocation(prog, 0, 'p');
  gl.vertexAttribPointer(gl.getAttribLocation(prog, 'p'), 2, gl.FLOAT, false, 0, 0);
  const U = n => gl.getUniformLocation(prog, n);
  const uR = U('R'), uT = U('T'), uP = U('P'), uI = U('I');

  let budget = 520000, p = 0, visible = true, queued = false, last = -1e9, start = 0, slow = 0;
  function resize() {
    const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1;
    const k = Math.min(Math.min(devicePixelRatio || 1, 2), Math.sqrt(budget / (w * h)));
    canvas.width = Math.max(2, Math.round(w * k)); canvas.height = Math.max(2, Math.round(h * k));
    gl.viewport(0, 0, canvas.width, canvas.height);
  }
  function draw(now) {
    const t = reduced ? 8 : (now - start) / 1000;
    const k = Math.min(1, t / 3.2);
    gl.uniform2f(uR, canvas.width, canvas.height);
    gl.uniform1f(uT, t);
    gl.uniform1f(uP, p);
    gl.uniform1f(uI, reduced ? 1 : 1 - Math.pow(1 - k, 3));     // the sun comes up
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function loop(now) {
    queued = false;
    if (!visible || document.hidden) return;
    if (!start) start = now;
    const gap = now - last;
    if (gap > 30) {
      // two seconds of frames far behind 30 fps: halve the pixels, once or twice
      if (gap < 500 && gap > 55 && budget > 140000 && ++slow > 24) { slow = 0; budget /= 2; resize(); }
      last = now; draw(now);
    }
    queue();
  }
  function queue() { if (!queued && !reduced) { queued = true; requestAnimationFrame(loop); } }

  resize();
  draw(0);
  canvas.classList.add('on');
  queue();
  new ResizeObserver(() => { resize(); draw(reduced ? 0 : Math.max(last, start)); }).observe(canvas);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) queue(); }).observe(canvas);
  document.addEventListener('visibilitychange', queue);
  canvas.addEventListener('webglcontextlost', () => canvas.remove());
  window.__cape = { set: v => { p = v; } };
})();
