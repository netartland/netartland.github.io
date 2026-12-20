import{j as s,r as l,S as O,u as M,b as T,i as R,d as A,V as b,I as L,e as g,f as D,T as G,k as _,l as y}from"./intro-Bupg8yq5.js";import{C as k}from"./react-three-fiber.esm-CQmZDO-u.js";import{O as F}from"./OBJLoader-DVcrfHpq.js";import{L as I,r as j,l as P,a as U}from"./legacyLights-CsgwTzZa.js";const d="/artists/violetforest/intro/sludge-flower/",K=[`${d}seamless5.png`,`${d}obj/hand.obj`,`${d}obj/bouquet.obj`],$=`
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}
`,E=`
uniform sampler2D baseTexture;
uniform float baseSpeed;
uniform sampler2D noiseTexture;
uniform float noiseScale;
uniform float alpha;
uniform float time;
// Crop the texture to cover the screen instead of stretching it.
uniform vec2 uvScale;
uniform vec2 uvOffset;
varying vec2 vUv;
`,W=E+`
void main() {
  vec2 uv = vUv * uvScale + uvOffset;
  vec2 uvTimeShift = uv + vec2( -0.3, 1.5 ) * time * baseSpeed;
  vec4 noiseGeneratorTimeShift = texture2D( noiseTexture, uvTimeShift );
  vec2 uvNoiseTimeShift = uv + noiseScale * vec2( noiseGeneratorTimeShift.r, noiseGeneratorTimeShift.b );
  vec4 baseColor = texture2D( baseTexture, uvNoiseTimeShift );
  baseColor.a = alpha;
  gl_FragColor = baseColor;
}
`,q=E+`
uniform vec2 slosh;
uniform float stir;
vec2 current(vec2 uv, float scale, vec2 drift, float t) {
  return texture2D( noiseTexture, uv * scale + drift * t ).rb - 0.5;
}
void main() {
  vec2 uv = vUv * uvScale + uvOffset;
  float t = time * baseSpeed;
  vec2 a = current( uv - slosh * 0.5, 0.5, vec2( 0.6, 0.25 ), t );
  vec2 b = current( uv + a * 0.4 - slosh * 1.0, 0.8, vec2( -0.35, 0.5 ), t );
  vec2 c = current( uv + b * 0.4 - slosh * 1.5, 1.2, vec2( 0.2, -0.45 ), t );
  float churn = noiseScale * ( 1.0 + stir );
  vec2 flow = uv - slosh * 0.25 + churn * ( a * 0.6 + b * 0.45 + c * 0.3 );
  vec4 baseColor = texture2D( baseTexture, flow );
  baseColor.a = alpha;
  gl_FragColor = baseColor;
}
`,S=1885/1060,w=-800;function B(){const o=M(G,`${d}seamless5.png`),t=l.useRef(null),{camera:a,size:n}=T(),e=l.useMemo(()=>(o.wrapS=o.wrapT=R,o.needsUpdate=!0,new A({uniforms:{uvScale:{value:new b(1,1)},uvOffset:{value:new b(0,0)},baseTexture:{value:o},baseSpeed:{value:.05},noiseTexture:{value:o},noiseScale:{value:.5337},alpha:{value:1},time:{value:10},slosh:{value:new b},stir:{value:0}},vertexShader:$,fragmentShader:L?q:W})),[o]);l.useEffect(()=>()=>e.dispose(),[e]),l.useEffect(()=>{const c=t.current,v=a;if(!c)return;const f=2*(v.position.z-w)*Math.tan(v.fov*Math.PI/360),u=f*(n.width/n.height);c.scale.set(u,f,1);const p=u/f,h=e.uniforms;p>S?h.uvScale.value.set(1,S/p):h.uvScale.value.set(p/S,1),h.uvOffset.value.set((1-h.uvScale.value.x)/2,(1-h.uvScale.value.y)/2)},[a,n,e]);const r=C(),i=l.useRef(new b);return g((c,v)=>{const{x:m,y:f}=r.current,u=i.current;u.x+=(m-u.x)*.015,u.y+=(-f-u.y)*.015,e.uniforms.slosh.value.addScaledVector(u,v*.1),e.uniforms.stir.value=Math.min(u.length(),1)*.4,e.uniforms.time.value+=v}),s.jsx("mesh",{ref:t,position:[0,0,w],material:e,children:s.jsx("planeGeometry",{args:[1,1]})})}function z(){const[o,t]=M(F,[`${d}obj/hand.obj`,`${d}obj/bouquet.obj`]);l.useMemo(()=>{for(const e of[o,t])e.traverse(r=>{r instanceof D&&(Array.isArray(r.material)?r.material:[r.material]).forEach(c=>U(c))})},[o,t]);const a=l.useRef(null),n=C();return g(({camera:e,size:r})=>{const i=a.current;if(!i)return;const c=e,v=c.position.z*Math.tan(c.fov*Math.PI/360),m=v*(r.width/r.height),f=Math.min(40,m*.25),u=Math.min(25,v*.18),{x:p,y:h}=n.current,x=.03;i.rotation.z+=(-p*.5-i.rotation.z)*x,i.rotation.y+=(p*.3-i.rotation.y)*x,i.rotation.x+=(h*.25-i.rotation.x)*x,i.position.x+=(8+p*f-i.position.x)*x,i.position.y+=(-3-h*u-i.position.y)*x}),s.jsxs("group",{ref:a,position:[8,-3,0],children:[s.jsx("primitive",{object:o,scale:60}),s.jsx("primitive",{object:t,scale:60})]})}function C(){const o=l.useRef({x:0,y:0});return l.useEffect(()=>{if(!L)return;let t=null;const a=e=>{var f;if(e.beta==null||e.gamma==null)return;const r=((f=screen.orientation)==null?void 0:f.angle)??0;let i=e.gamma,c=e.beta;r===90?[i,c]=[e.beta,-e.gamma]:(r===270||r===-90)&&([i,c]=[-e.beta,e.gamma]),t??(t=c);const v=u=>y.clamp(u/60,-1,1),m=o.current;m.x+=(v(i)-m.x)*.1,m.y+=(v(c-t)-m.y)*.1};window.addEventListener("deviceorientation",a);const n=()=>_();return window.addEventListener("pointerdown",n,{once:!0}),()=>{window.removeEventListener("pointerdown",n),window.removeEventListener("deviceorientation",a)}},[]),o}const H=[6825141,46504,8454016,16755200];function V(){const o=l.useRef([]);return g(()=>{const t=Date.now(),[a,n,e,r]=o.current;a&&a.position.set(Math.sin(t*5e-4*.7)*20,75,Math.cos(t*5e-4*.3)*30),n&&n.position.set(Math.cos(t*.005*.3)*30,Math.sin(t*5e-4*.5)*40,Math.sin(t*5e-4*.7)*30),e&&e.position.set(Math.sin(t*5e-4*.7)*30,Math.cos(t*5e-4*.3),Math.sin(t*5e-4*.5)*30),r&&r.position.set(Math.sin(t*5e-4*.3)*30,Math.cos(t*5e-4*.7)*30,Math.sin(t*5e-4*.5)*30)}),s.jsx(s.Fragment,{children:H.map((t,a)=>s.jsx("pointLight",{ref:n=>{o.current[a]=n},color:j(t),intensity:P(2),distance:75,decay:I,children:s.jsxs("mesh",{children:[s.jsx("sphereGeometry",{args:[.5,16,8]}),s.jsx("meshBasicMaterial",{color:j(t)})]})},t))})}function Y(){const{camera:o,scene:t}=T(),a=l.useRef({x:0,y:0});return l.useEffect(()=>{const n=e=>{a.current={x:(e.clientX-window.innerWidth/2)/2,y:(e.clientY-window.innerHeight/2)/2}};return document.addEventListener("mousemove",n),()=>document.removeEventListener("mousemove",n)},[]),g(()=>{const{x:n,y:e}=a.current;o.position.x+=(-n-o.position.x)*.001,o.position.y+=(e-o.position.y)*.001,o.position.x=y.clamp(o.position.x,-120,120),o.position.y=y.clamp(o.position.y,-20,30),o.lookAt(t.position)}),null}function Q(){return s.jsx("div",{style:{position:"fixed",inset:0,background:"#000"},children:s.jsxs(k,{legacy:!0,linear:!0,flat:!0,camera:{fov:45,near:1,far:2e3,position:[0,0,275]},gl:{antialias:!0},style:{position:"absolute",inset:0},children:[s.jsxs(l.Suspense,{fallback:null,children:[s.jsx(B,{}),s.jsx(V,{}),s.jsx(z,{}),s.jsx(O,{})]}),s.jsx(Y,{})]})})}export{K as PRELOAD,Q as SludgeFlowerSketch};
