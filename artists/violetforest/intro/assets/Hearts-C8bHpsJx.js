import{r as c,j as r,I as M,b as v,S as j,y as g,D as h,e as w,ab as C,ac as L,f as R,V as P}from"./intro-Bupg8yq5.js";import{C as A}from"./react-three-fiber.esm-CQmZDO-u.js";import{O as z}from"./OBJLoader-DVcrfHpq.js";import{r as B,m as F}from"./fxhash-B4iCJNHZ.js";const p="/artists/violetforest/intro/hearts/",E=`${p}models/heart.obj`,S=`${p}models/tribalheart.obj`,x=["px","nx","py","ny","pz","nz"].map(t=>`${p}textures/cube/${t}.png`),T=`
  uniform vec3 viewVector;
  uniform float c;
  uniform float p;
  varying float intensity;
  void main() {
    vec3 vNormal = normalize( normalMatrix * normal );
    vec3 vNormel = normalize( normalMatrix * viewVector );
    intensity = pow( c - dot(vNormal, vNormel), p );
    gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
  }
`,_=`
  uniform vec2 iResolution;
  uniform float iGlobalTime;
  uniform float fx;
  uniform float fx2;
  uniform float fx3;
  uniform float fx4;
  uniform float fx5;
  uniform float fx6;
  uniform float fx7;
  uniform float fx8;
  uniform float fx9;
  uniform float fx10;
  uniform float fx11;
  uniform float fx12;
  uniform float fx13;

  vec3 hsv2rgb(vec3 c) {
    vec4 K = vec4(fx2, fx3 / 2.640, 1.0 / 3.0, 3.0);
    vec3 p = abs(fract(c.xxx + K.xyz) * 6.0 - K.www);
    return c.z * mix(K.xxx, clamp(p - K.xxx, 0.0, fx5), c.y);
  }

  float range(float val, float mi, float ma) {
    return val * (ma - mi) + mi;
  }

  void main(void) {
    vec2 p = -1.0 + 2.0 * gl_FragCoord.xy / iResolution.xy;
    float t = iGlobalTime / 5.;

    float x = p.x;
    float y = p.y;

    float mov0 = x+y+cos(sin(t)*2.0)*fx10+sin(x/100.)*1000.;
    float mov1 = y / 0.3 +  t;
    float mov2 = x / fx6;

    float c1 = abs(sin(mov1+t)/2.+mov2/2.-mov1-mov2+t);
    float c2 = abs(sin(c1+sin(mov0/fx11+t)+sin(y/40.+t)+sin((x+y)/fx9)*3.));
    float c3 = abs(sin(c2+cos(mov1+mov2+c2)+cos(mov2)+sin(x/fx13)));

    vec3 col = hsv2rgb(vec3(range(c2, fx4, 0.95), range(c3, 0.5, fx), range(c3, fx8, fx7)));

    gl_FragColor = vec4(col, 1.);
  }
`,i=(t,o)=>Math.random()*(o-t)+t;function D(t){const o=F(t),n=(e,a)=>e+(a-e)*o();return{iGlobalTime:{value:5},iResolution:{value:new P},fx:{value:n(-.5,1.1)},fx2:{value:n(.6,1.3)},fx3:{value:n(1.8,2.3)},fx4:{value:n(.15,1.5)},fx5:{value:n(.5,3.5)},fx6:{value:n(-.2,-.25)},fx7:{value:n(-.9,3.2)},fx8:{value:n(.5,1)},fx9:{value:n(0,50)},fx10:{value:n(0,50)},fx11:{value:n(0,50)},fx12:{value:n(0,50)},fx13:{value:n(0,50)}}}function I(t){return new Promise((o,n)=>{const e=new Image;e.onload=()=>o(e),e.onerror=()=>n(new Error(`Could not load ${t}`)),e.src=t})}function G(){const t=document.createElement("canvas");t.width=t.height=256;const o=t.getContext("2d"),n=o.createLinearGradient(0,0,0,256);return n.addColorStop(0,"#ffffff"),n.addColorStop(.5,"#9a9aa6"),n.addColorStop(1,"#2a2a30"),o.fillStyle=n,o.fillRect(0,0,256,256),t}async function X(){const t=await Promise.all(x.map(I)).catch(()=>x.map(G)),o=new C(t);return o.mapping=L,o.needsUpdate=!0,o}function k({fxhash:t}){const{gl:o,size:n}=v(),e=c.useMemo(()=>D(t),[t]),a=c.useMemo(()=>Date.now(),[]),[s]=c.useState(()=>[window.innerWidth,window.innerHeight]);return c.useEffect(()=>{o.getDrawingBufferSize(e.iResolution.value)},[o,n,e]),w(()=>{e.iGlobalTime.value=(Date.now()-a)*.001}),r.jsxs("mesh",{position:[0,0,-100],children:[r.jsx("boxGeometry",{args:[s[0],s[1],1]}),r.jsx("shaderMaterial",{uniforms:e,vertexShader:T,fragmentShader:_})]})}function H(){const t=[];for(let o=0;o<3;o++)t.push({position:[i(30,75),i(-30,30),-35],rotationZ:Math.random()*20-50,scale:i(2,5)});for(let o=0;o<3;o++)t.push({position:[i(-75,-30),i(-30,30),-40],rotationZ:Math.random()*20-10,scale:i(2,5)});return t.push({position:[i(-20,20),i(20,30),-40],rotationZ:Math.random()*20-10,scale:i(3,6)}),t.push({position:[i(-20,20),i(-30,-40),-40],rotationZ:Math.random()*50-10,scale:i(3,6)}),t}function y(t,o){return t.traverse(n=>{n instanceof R&&(n.material=o)}),t}async function O(){const t=new z,[o,n,e]=await Promise.all([X(),t.loadAsync(E),t.loadAsync(S).catch(()=>null)]),a=new g({envMap:o,color:16777215,roughness:.2,metalness:1,side:h,wireframe:!0}),s=new g({envMap:o,color:16777215,roughness:.1,metalness:1,side:h}),l=H().map(({position:u,rotationZ:f,scale:m})=>{const d=y(n.clone(),a);return d.position.set(...u),d.rotation.z=f,d.scale.setScalar(m),d});return e&&(y(e,s),e.position.set(0,-42,-50),e.rotation.y=10,e.scale.setScalar(120),l.push(e)),{envMap:o,models:l,tribal:e,dispose:()=>{o.dispose(),a.dispose(),s.dispose()}}}const b=.03,$=.01;function K(t){const o=v(e=>e.gl),n=c.useRef({dragging:!1,lastX:0,velocity:0});return c.useEffect(()=>{if(!t)return;const e=o.domElement,a=n.current;e.style.cursor="grab";const s=f=>{a.dragging=!0,a.lastX=f.clientX,a.velocity=0,e.setPointerCapture(f.pointerId),e.style.cursor="grabbing"},l=f=>{if(!a.dragging)return;const m=(f.clientX-a.lastX)*$;a.lastX=f.clientX,t.rotation.y+=m,a.velocity=m},u=()=>{a.dragging=!1,e.style.cursor="grab"};return e.addEventListener("pointerdown",s),e.addEventListener("pointermove",l),e.addEventListener("pointerup",u),e.addEventListener("pointercancel",u),()=>{e.removeEventListener("pointerdown",s),e.removeEventListener("pointermove",l),e.removeEventListener("pointerup",u),e.removeEventListener("pointercancel",u),e.style.cursor=""}},[o,t]),n}function N({models:t,tribal:o}){const n=K(o);return w(()=>{const e=n.current;for(const a of t)a!==o?a.rotation.y+=b:e.dragging||(e.velocity+=(b-e.velocity)*.03,a.rotation.y+=e.velocity)}),r.jsx(r.Fragment,{children:t.map(e=>r.jsx("primitive",{object:e},e.uuid))})}function V({fxhash:t}){const[o,n]=c.useState(null),e=v(a=>a.scene);return c.useEffect(()=>{let a=!1,s=null;return O().then(l=>{s=l,a?l.dispose():n(l)}).catch(l=>console.error("Hearts failed to load",l)),()=>{a=!0,s==null||s.dispose()}},[]),c.useEffect(()=>{if(o)return e.background=o.envMap,()=>{e.background=null}},[e,o]),o?r.jsxs(r.Fragment,{children:[r.jsx(k,{fxhash:t}),r.jsx(N,{models:o.models,tribal:o.tribal}),r.jsx(j,{})]}):null}const q=[E,S,...x];function Q({fxhash:t}={}){const[o]=c.useState(()=>t??new URLSearchParams(window.location.search).get("fxhash")??B());return r.jsx("div",{style:{position:"fixed",inset:0,background:"#000"},children:r.jsx(A,{legacy:!0,linear:!0,flat:!0,camera:{fov:90,near:1,far:300,position:[0,0,M?50:0]},style:{position:"absolute",inset:0,touchAction:"none"},children:r.jsx(V,{fxhash:o})})})}export{Q as HeartsSketch,q as PRELOAD};
