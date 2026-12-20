import{$ as a,ak as o,al as c}from"./intro-Bupg8yq5.js";const l=1;function g(t){return t*Math.PI}const i=`float getDistanceAttenuation( const in float lightDistance, const in float cutoffDistance, const in float decayExponent ) {
	if ( cutoffDistance > 0.0 && decayExponent > 0.0 ) {
		return pow( saturate( - lightDistance / cutoffDistance + 1.0 ), decayExponent );
	}
	return 1.0;
}
`;let e=null;function r(){if(e)return e;const t=c.lights_pars_begin,n=t.replace(/float getDistanceAttenuation\([\s\S]*?\n}\n/,i);return n===t&&console.warn("legacyLights: could not patch getDistanceAttenuation; lighting will differ"),e=n,e}function u(t){return t.onBeforeCompile=n=>{n.fragmentShader=n.fragmentShader.replace("#include <lights_pars_begin>",r())},t.customProgramCacheKey=()=>"legacy-lights",t.needsUpdate=!0,t}function f(t){return new a().setHex(t,o)}export{l as L,u as a,g as l,f as r};
