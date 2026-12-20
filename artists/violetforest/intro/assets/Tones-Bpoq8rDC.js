import{r as v,j as h,S as M,b as x,g as y,h as p,R as w,D as T,e as E}from"./intro-Bupg8yq5.js";import{C as A}from"./react-three-fiber.esm-CQmZDO-u.js";const b=`
precision mediump float;
precision mediump int;
uniform mat4 modelViewMatrix;
uniform mat4 projectionMatrix;
attribute vec3 position;
attribute vec4 color;
varying vec3 vPosition;
varying vec4 vColor;
void main() {
  vPosition = position;
  vColor = color;
  gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 2 );
}
`,R=`
precision mediump float;
precision mediump int;
uniform float time;
varying vec3 vPosition;
varying vec4 vColor;
void main() {
  vec4 color = vec4( vColor );
  color.r += cos( vPosition.x * 4.0 * time ) * 0.5;
  gl_FragColor = color;
}
`,S={c:16.351,d:18.354,e:20.601,f:21.827},g=["c","d","e","f"];function $(){let r=null;const d=()=>{if(!r){const t=window.AudioContext||window.webkitAudioContext;r=new t}return r};return{resume(){const t=d();t.state==="suspended"&&t.resume().catch(()=>{})},playRandom(){const t=d();if(t.state!=="running")return;const s=g[Math.floor(Math.random()*g.length)],u=Math.floor(Math.random()*10),l=S[s]*Math.pow(2,u),m=1,i=100,a=.1,o=t.createGain();o.connect(t.destination),o.gain.setValueAtTime(0,t.currentTime),o.gain.setTargetAtTime(a,t.currentTime,m/1e3),o.gain.setTargetAtTime(0,t.currentTime+m/1e3,i/1e3);const n=t.createOscillator();n.type="sine",n.frequency.setValueAtTime(l,t.currentTime),n.connect(o),n.start(),setTimeout(()=>{n.stop(),n.disconnect(),o.disconnect()},m+i)},close(){r==null||r.close().catch(()=>{}),r=null}}}function j({pointer:r}){const d=v.useRef(null),{camera:t,scene:s}=x(),{geometry:u,material:l}=v.useMemo(()=>{const i=(Math.sqrt(5)+1)/2-1+Math.PI*2,a=500,o=new Float32Array(a*3*3);for(let c=0;c<a*3*3;c+=20)o[c]=Math.sin(Math.random()*i),o[c+1]=Math.sin(Math.random()*i),o[c+2]=Math.cos(Math.random()*i),o[c+3]=Math.cos(Math.random()*i);const n=new Uint8Array(a*3*4);for(let c=0;c<a*3*3;c+=4)n[c]=Math.random()*255,n[c+1]=Math.random()*255,n[c+2]=Math.random()*255,n[c+3]=Math.random()*255;const e=new y;e.setAttribute("position",new p(o,3)),e.setAttribute("color",new p(n,4,!0));const f=new w({uniforms:{time:{value:1}},vertexShader:b,fragmentShader:R,side:T,transparent:!0});return{geometry:e,material:f}},[]);return v.useEffect(()=>()=>{u.dispose(),l.dispose()},[u,l]),E(()=>{const m=d.current;if(!m)return;const i=performance.now(),{x:a,y:o}=r.current;m.rotation.y=i/1e5*(o/10),m.rotation.x=i/1e5*(a/200),l.uniforms.time.value=i/1e5*a,t.position.x=-(a/600),t.position.y=o/300,t.lookAt(s.position)}),h.jsx("mesh",{ref:d,geometry:u,material:l})}const X=["/artists/violetforest/intro/tones/hint.svg"];function P(){const r=v.useRef({x:1e3,y:1e3}),[d,t]=v.useState(()=>{const s=Math.random()*255,u=Math.random()*255;return{deg:s/5,start:`hsl(${s}, 100%, 75%)`,end:`hsl(${u}, 100%, 50%)`}});return v.useEffect(()=>{const s=$(),u=()=>window.innerWidth/2,l=()=>window.innerHeight/2,m=e=>{s.resume(),r.current={x:e.clientX-u(),y:e.clientY-l()},t({deg:e.clientX/5,start:`hsl(${e.clientX}, 100%, 75%)`,end:`hsl(${e.clientY}, 100%, 50%)`}),s.playRandom()},i=e=>{const f=e.pageX;t({deg:f,start:`hsl(${f-u()}, 100%, 75%)`,end:`hsl(${f-l()}, 50%, 50%)`})},a=e=>{s.resume(),e.touches.length>1&&(e.preventDefault(),r.current={x:e.touches[0].pageX-u(),y:e.touches[0].pageY-l()},i(e.touches[0]))},o=e=>{s.resume(),e.touches.length===1&&(e.preventDefault(),r.current={x:e.touches[0].pageX-u(),y:e.touches[0].pageY-l()},i(e.touches[0]),s.playRandom())},n=()=>s.resume();return document.addEventListener("mousemove",m),document.addEventListener("touchstart",a,{passive:!1}),document.addEventListener("touchmove",o,{passive:!1}),document.addEventListener("pointerdown",n),()=>{document.removeEventListener("mousemove",m),document.removeEventListener("touchstart",a),document.removeEventListener("touchmove",o),document.removeEventListener("pointerdown",n),s.close()}},[]),h.jsxs("div",{style:{position:"fixed",inset:0,cursor:"all-scroll",background:`linear-gradient(${d.deg}deg, ${d.start}, ${d.end})`},children:[h.jsxs(A,{legacy:!0,linear:!0,flat:!0,camera:{fov:50,near:1,far:10,position:[0,0,2]},gl:{antialias:!0,alpha:!0},style:{position:"absolute",inset:0},children:[h.jsx(j,{pointer:r}),h.jsx(M,{})]}),h.jsx("img",{src:"/artists/violetforest/intro/tones/hint.svg",alt:"",draggable:!1,style:{position:"absolute",width:75,height:"auto",left:"50%",bottom:10,transform:"translateX(-50%)",pointerEvents:"none"}})]})}export{X as PRELOAD,P as TonesSketch};
