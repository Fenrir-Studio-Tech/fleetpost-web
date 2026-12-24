import{n as e,o as t,t as n}from"./scene-Dpa99OQ0.js";var r=`#version 300 es
precision highp float;
layout(location=0) in vec4 a0; layout(location=1) in vec4 a1; layout(location=2) in vec4 a2;
layout(location=3) in vec4 b0; layout(location=4) in vec4 b1; layout(location=5) in vec4 b2;
uniform vec4 uStage;   // width, height, front, top
uniform vec4 uStrip;   // strip, its height, how long the ground is, swell in px
uniform vec4 uLens;    // eye, far, curl, tall
uniform vec2 uLean;    // where the back of a solid shows
uniform vec4 uRing;    // x, place along the ground, radius, strength
uniform vec3 uPointer; // px, strength
uniform vec3 uMove;    // progress, how far dots stray on the way, 1 when it is an opening
uniform float uTime, uDpr;
uniform bool uLight;
out vec4 vColor;
out float vNear;
float square(float v){ return v*v; }
float hash(float n){ return fract(sin(n*12.9898)*43758.5453); }
void main(){
  float kind = mix(a2.w, b2.w, step(.001, uMove.x));
  bool light = kind > 2.5 && kind < 3.5;
  gl_Position = vec4(2., 2., 0., 1.);
  gl_PointSize = 0.;
  if (light != uLight) return;

  float id = float(gl_VertexID), h1 = hash(id+1.), h2 = hash(id+71.3), h3 = hash(id+191.7);
  // Each dot leaves in its turn; its own way takes half of the whole move.
  float own = clamp(uMove.x*2. - b1.w*.86 - h1*.14, 0., 1.);
  float t = own*own*(3.-2.*own);
  float x = mix(a0.x, b0.x, t), depth = mix(a0.y, b0.y, t), high = mix(a0.z, b0.z, own*own);
  // What belongs to today lands on the front edge first, then slides down it.
  if (b0.z < 0. && a0.z > 0.) {
    float land = smoothstep(0., .68, own);
    x = mix(a0.x, b0.x, land); depth = mix(a0.y, 0., land);
    high = mix(a0.z, 0., land*land) + b0.z*smoothstep(.6, 1., own);
  }
  vec3 off = mix(a1.xyz, b1.xyz, t);
  // Sand: each grain at its own speed, back at the top when it reaches the foot.
  if (kind > 3.5) { off.y = mod(off.y - uTime*(26. + 60.*h1), max(1., off.z)); off.z = 0.; }
  float r = mix(a0.w, b0.w, t);
  vec3 color = mix(a2.rgb, b2.rgb, t);
  float away = sin(own*3.14159);
  // A post that has just gone out swells before it settles.
  if (kind == 1. && uMove.z < .5) {
    float born = smoothstep(.3, .7, (b2.r-b2.b) - (a2.r-a2.b))*away;
    off *= 1. + born*1.5; r *= 1. + born*1.1; color = mix(color, vec3(1., .95, .7), born*.7);
  }

  // The ground breathes, more as it goes away; its front edge does not move.
  float loose = smoothstep(0., .14, abs(depth));
  float swell = sin(x*.0052 + depth*8. - uTime*.75)*.6 + sin(x*.0105 - depth*13. + uTime*.5)*.4;
  high += swell*uStrip.w*loose*(kind == 2. ? .25 : 1.);
  if (kind < .5) { float crest = smoothstep(.35, 1., swell)*loose; color *= 1. + crest*.55; r *= 1. + crest*.3; }
  if (kind == 2.) color *= 1. + .3*pow(max(0., sin(off.x*.016 - off.y*.008 - uTime*1.05)), 18.);

  // The ring runs along the ground: down the front edge, then up into the month.
  float along = depth >= 0. ? depth*uStrip.z + min(high, 0.) : uStage.z - uStrip.x + depth*uStrip.z*.3;
  float ring = uRing.w*exp(-square((distance(vec2(x, along), uRing.xy) - uRing.z)/62.));
  if (kind == 2.) ring = uRing.w*exp(-square((distance(vec2(uLens.x + off.x, along + off.y*.8), uRing.xy) - uRing.z)/90.));
  if (!light) {
    high += ring*(depth == 0. ? 0. : 30.);
    color = mix(color, kind == 0. ? vec3(1., .83, 0.) : vec3(1., .96, .8), min(1., ring*1.3));
    r *= 1. + ring*(kind == 0. ? 1.7 : .35);
  } else color *= 1. + ring*1.5;

  float k = depth >= 0. ? 1./(1. + depth*(1./uLens.y - 1.)) : 1. - depth*.16;
  float climb = depth > 0. ? (1.-k)/(1.-uLens.y)*(1.-uLens.z) + uLens.z*pow(depth, 2.4) : 0.;
  float ground = depth < 0. ? uStrip.x - depth*uStrip.y : uStage.z - (uStage.z-uStage.w)*climb;
  float up = high > 0. && depth > 0. ? high*uLens.w : high;
  vec2 p = vec2(uLens.x + (x-uLens.x)*k + (off.x - off.z*uLean.x)*k, ground - (up + off.y - off.z*uLean.y)*k);

  // On the way, a slow current carries them round and a few come close.
  vec2 c = p/uStage.x*5.;
  // In an opening everything is carried; in a journey between two pictures the ground mostly holds.
  float carried = away*uMove.y*(uMove.z > .5 || kind > .5 ? 1. : .2);
  p += carried*(vec2(sin(c.y*2.1+uTime)+cos(c.x*1.3), cos(c.x*2.3-uTime)+sin(c.y*1.7))*26. + (vec2(h2, h3)-.5)*70.);
  r *= 1. + carried*2.4*pow(h2, 7.);

  if (kind < 1.5) {
    vec2 d = p - uPointer.xy;
    float near = exp(-dot(d, d)/6400.)*uPointer.z*(high < 0. ? .3 : 1.);
    p.y -= near*13.; r *= 1. + near*.7; color *= 1. + near*.9;
  }

  // On its way in, a dot shows as soon as it moves; its light comes when it has landed.
  float shown = light ? smoothstep(.6, 1., own) : 1.;
  float px = r*k*2.*uDpr;
  vNear = clamp(.5 - k*.3 - off.z*.0002, .01, .98);
  // Too bright stays the same colour: yellow never turns to lemon.
  vColor = vec4(color/max(1., max(color.r, max(color.g, color.b))), r <= 0. ? 0. : min(1., px/1.1)*mix(1., shown, step(.001, b0.w - a0.w)));
  gl_PointSize = light ? px : max(px, 1.1) + 1.;
  gl_Position = vec4(p.x/uStage.x*2.-1., 1.-p.y/uStage.y*2., 0., 1.);
}`,i=`#version 300 es
precision highp float;
uniform bool uLight;
in vec4 vColor;
in float vNear;
out vec4 frag;
void main(){
  float d = length(gl_PointCoord - .5)*2.;
  if (uLight) {
    float glow = d < .35 ? 1. - d*1.857 : max(0., 1. - d)*.538;
    gl_FragDepth = vNear;
    frag = vec4(vColor.rgb*glow*vColor.a, 0.);
    return;
  }
  float soft = fwidth(d);
  float a = vColor.a*(1. - smoothstep(1.-soft*1.5, 1., d));
  if (a < .01) discard;
  // What is in front hides what is behind; soft edges hide nothing.
  gl_FragDepth = a > .5 ? vNear : .999;
  frag = vec4(vColor.rgb*a, a);
}`,a=2e4,o=2500,s=1150,c=.5;function l({max:l,onGone:u}){let d=document.createElement(`canvas`);d.style.cssText=`display:block;position:absolute;inset:0;pointer-events:none`;let f=d.getContext(`webgl2`,{antialias:!1,powerPreference:`low-power`});if(!f)return null;let p=f.createProgram();for(let[e,t]of[[f.VERTEX_SHADER,r],[f.FRAGMENT_SHADER,i]]){let n=f.createShader(e);if(!n)return null;f.shaderSource(n,t),f.compileShader(n),f.attachShader(p,n)}if(f.linkProgram(p),!f.getProgramParameter(p,f.LINK_STATUS)){for(let e of f.getAttachedShaders(p)??[])console.error(f.getShaderInfoLog(e));return f.getExtension(`WEBGL_lose_context`)?.loseContext(),null}f.useProgram(p),f.enable(f.BLEND),f.enable(f.DEPTH_TEST),f.depthFunc(f.LEQUAL);let m=Object.fromEntries([`uStage`,`uStrip`,`uLens`,`uLean`,`uRing`,`uPointer`,`uMove`,`uTime`,`uDpr`,`uLight`].map(e=>[e,f.getUniformLocation(p,e)])),h=[f.createBuffer(),f.createBuffer()];h.forEach((e,t)=>{f.bindBuffer(f.ARRAY_BUFFER,e);for(let e=0;e<3;e++)f.enableVertexAttribArray(t*3+e),f.vertexAttribPointer(t*3+e,4,f.FLOAT,!1,48,e*16)});let g=new Float32Array(l*12),_=new Float32Array(l*12),v=new Map,y=[],b=0,x=null,S=null,C=null,w=1,T=0,E={ms:0},D=()=>{},O=null,k=Math.min(2,window.devicePixelRatio||1),A=0,j=0,M=0,N=0,P=0,F=!0,I={x:0,along:0,reach:0,at:-1150},L={x:0,y:0,on:0,target:0};function R(){v=new Map,y=Array.from({length:l},(e,t)=>l-1-t),b=0,g.fill(0),_.fill(0)}R();function z({groups:e,data:r,view:i},a,o){if(!o){let e=g;g=_,_=e.fill(0),a!==void 0&&R()}let s=new Map,c=[],l=[],u=new Set(e.map(e=>e.key));for(let[e,t]of v)u.has(e)||l.push(...t);for(let t of e){let e=v.get(t.key)??[];for(;e.length>t.count;)l.push(e.pop());for(;e.length<t.count&&y.length>0;){let t=y.pop();e.push(t),c.push(t)}s.set(t.key,e);let n=t.from*12;for(let t of e){let e=t*12;for(let t=0;t<12;t++)_[e+t]=r[n+t];n+=12,t>=b&&(b=t+1)}}for(let e of l){let t=e*12;if(!o)for(let e=0;e<12;e++)_[t+e]=g[t+e];_[t+2]+=40,_[t+3]=0}let d=a??(o?E.gather:void 0)??.12;for(let e of c){let r=e*12;for(let e=0;e<12;e++)g[r+e]=_[r+e];let a=_[r+1];g[r]=_[r]+(t(e+3)-.5)*i.width*1.5*d,a>=0&&(g[r+1]=a+(t(e+17)*.95-a)*d),g[r+2]=Math.max(1,_[r+2])+(60+t(e+29)*420)*d,g[r+3]=d===1&&_[r+11]!==n.light?_[r+3]*.8:0}for(let e of l)y.push(e);v=s}function B(){let e=S.view;if(!C||w>=1)return e;let t=w*w*(3-2*w),n=(e,n)=>e+(n-e)*t;return{...e,front:n(C.front,e.front),top:n(C.top,e.top),strip:n(C.strip,e.strip),stripHeight:n(C.stripHeight,e.stripHeight),eye:n(C.eye,e.eye),far:n(C.far,e.far),curl:n(C.curl,e.curl),tall:n(C.tall,e.tall)}}function ee(){[g,_].forEach((e,t)=>{f.bindBuffer(f.ARRAY_BUFFER,h[t]),f.bufferData(f.ARRAY_BUFFER,e.subarray(0,b*12),f.DYNAMIC_DRAW)})}function V(){if(!S)return;let{width:e,height:t}=S.view,n=Math.round(e*k),r=Math.round(t*k);d.width===n&&d.height===r||(d.width=n,d.height=r,d.style.width=`${e}px`,d.style.height=`${t}px`,f.viewport(0,0,n,r))}function H(){if(w=1,D(),D=()=>{},!O)return;let{element:e,next:t,how:n,resolve:r}=O;O=null,$(e,t,n).then(r)}function U(){O?.resolve(),O=null,H()}let W=()=>{M||!S||!F||(j=0,M=requestAnimationFrame(K))},G=()=>{N=performance.now()+a,W()};function K(t){if(M=0,!f||!S)return;let n=j?t-j:16;if(j=t,te(n))return;w<1&&(w=Math.min(1,(t-T)/E.ms),w===1&&H());let r=B();A+=Math.min(50,n)/1e3*Math.min(1,Math.max(0,(N-t)/o)),L.on+=(L.target-L.on)*(1-Math.exp(-n/160));let i=(t-I.at)/s;f.uniform4f(m.uStage,r.width,r.height,r.front,r.top),f.uniform4f(m.uStrip,r.strip,r.stripHeight,(r.front-r.top)*2.4,(r.front-r.top)*.03),f.uniform4f(m.uLens,r.eye,r.far,r.curl,r.tall);let a=L.on*(L.x/r.width-.5);f.uniform2f(m.uLean,e[0]-a*.9,e[1]),f.uniform4f(m.uRing,I.x,I.along,I.reach*i,i<1?1-i*i*i:0),f.uniform3f(m.uPointer,L.x,L.y,L.on),f.uniform3f(m.uMove,w,E.gather??E.stray??0,E.gather===void 0?0:1),f.uniform1f(m.uTime,A),f.uniform1f(m.uDpr,k),f.depthMask(!0),f.clear(f.COLOR_BUFFER_BIT|f.DEPTH_BUFFER_BIT),f.uniform1i(m.uLight,0),f.blendFunc(f.ONE,f.ONE_MINUS_SRC_ALPHA),f.drawArrays(f.POINTS,0,b),f.depthMask(!1),f.uniform1i(m.uLight,1),f.blendFuncSeparate(f.ONE_MINUS_DST_COLOR,f.ONE,f.ZERO,f.ONE),f.drawArrays(f.POINTS,0,b),!M&&F&&(w<1||i<1||t<N)&&(M=requestAnimationFrame(K))}function te(e){return P=e>38&&e<250?P+e:Math.max(0,P-e),P<2e3?!1:(P=0,k>1?(k=1,V(),!1):(q(),!0))}function q(){U(),S=null,u()}let J=new AbortController,Y={signal:J.signal,passive:!0,capture:!0},X=()=>{w<1&&(T=-1/0)};window.addEventListener(`pointerdown`,X,Y),window.addEventListener(`keydown`,X,Y),window.addEventListener(`pointermove`,e=>{if(!S||!F||e.pointerType!==`mouse`)return;let t=d.getBoundingClientRect(),n=e.clientX-t.left,r=e.clientY-t.top;L.target=+(n>0&&r>0&&n<t.width&&r<t.height),L.target&&(L.x=n,L.y=r,G())},Y);let Z=e=>{e.preventDefault(),q()};d.addEventListener(`webglcontextlost`,Z);let Q=new IntersectionObserver(e=>{F=e.at(-1)?.isIntersecting??!0,F?G():w<1&&H()});Q.observe(d);function $(e,t,n){let r=w<1&&x===e&&n.gather===void 0,i=S?.view.width===t.view.width&&S.view.height===t.view.height;if(r&&w>c&&i)return O?.resolve(),new Promise(r=>{O={element:e,next:t,how:n,resolve:r}});let a=r&&w<=c,o=S&&x===e&&i&&n.stray!==void 0?B():null;return a||(U(),C=o),x!==e&&(R(),e.append(d),x=e,F=!0),S=t,V(),z(t,n.gather,a),ee(),a||(E=n,T=performance.now(),w=n.ms>0&&F?0:1),n.gather===void 0&&n.stray===void 0?W():G(),w===1?Promise.resolve():new Promise(e=>{let t=D;D=()=>{t(),e()}})}return{stand:$,ring:(e,t)=>{if(!S)return;let{width:n,front:r,top:i}=S.view,a=(r-i)*2.4;Object.assign(I,{x:e,along:t,reach:Math.hypot(Math.max(e,n-e),a-t)+90,at:performance.now()}),G()},leave:e=>{x===e&&(U(),d.remove(),x=null,S=null)},dispose:()=>{U(),S=null,cancelAnimationFrame(M),J.abort(),Q.disconnect(),d.removeEventListener(`webglcontextlost`,Z),d.remove(),f.getExtension(`WEBGL_lose_context`)?.loseContext()}}}export{l as createCrowd};