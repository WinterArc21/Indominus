// All three projections travel with the unposed skin. The rest-space slope of
// each scale is transported to the animated surface via the screen derivatives.
const scales=`
 vec3 axes=pow(abs(rawN),vec3(5.));
 axes/=max(.00001,axes.x+axes.y+axes.z);
 vec3 q=bindP;
 q+=.036*sin(q.yzx*5.4+.53*sin(9.*q.zxy))+.008*sin(21.*q.zxy);
 q*=vec3(1.11,1.47,1.22);
 vec3 tx=vec3(texture2D(normalMap,q.zy).rg,texture2D(map,q.zy).r);
 vec3 ty=vec3(texture2D(normalMap,q.xz).rg,texture2D(map,q.xz).r);
 vec3 tz=vec3(texture2D(normalMap,q.xy).rg,texture2D(map,q.xy).r);
 vec3 coat=axes.x*tx+axes.y*ty+axes.z*tz;
 vec3 fine=texture2D(normalMap,vec2(q.x+.38*q.z,q.y-.42*q.z)*3.74).rgb;
 vec3 grad=vec3(0.,tx.y-.498,tx.x-.498)*axes.x+
           vec3(ty.x-.498,0.,ty.y-.498)*axes.y+
           vec3(tz.x-.498,tz.y-.498,0.)*axes.z;
 float mottling=texture2D(pattern,vec2(q.x+.45*q.z,q.y-.6*q.z)*.382).g;
 float pebbles=texture2D(pattern,vec2(q.x-.38*q.z,q.y+.45*q.z)*.61).b;
 grad+=vec3(fine.xy-.498,.31*(fine.x-fine.y))*.36;
 grad*=2.89;
 diffuseColor.rgb*=vec3(1.03,.988,.96)*(coat.z*1.76-.58)*(.85+.31*mottling)*(.78+.47*pebbles);
`
const wrinkles=`
 vec3 du=dFdx(bindP),dv=dFdy(bindP);
 vec3 ax=dFdx(-vViewPosition),ay=dFdy(-vViewPosition);
 vec3 U=cross(ay,normal),V=cross(normal,ax);
 float det=dot(ax,U);
 vec3 slope=U*dot(grad,du)+V*dot(grad,dv);
 normal=normalize(normal+clamp(slope*sign(det)/max(.0000000001,abs(det)),vec3(-.54),vec3(.54)));
`
const dappling=`
 vec3 W=(vec4(normal,0.)*viewMatrix).xyz;
 vec3 view=normalize(cameraPosition-litP);
 vec3 glint=reflect(-view,W);
 vec2 uv=vec2(atan(glint.z,glint.x)/6.28318+.5,.67+.31*glint.y);
 vec3 leaf=texture2D(backdrop,uv,1.15).rgb;
 float fresnel=pow(1.-max(.0,dot(view,W)),3.);
 float shine=.027+.32*fresnel;
 vec2 pos=litP.xz-litP.y*vec2(.56,.37)+vec2(travel,0.);
 float canopy=texture2D(pattern,pos*.09).g;
 float broken=texture2D(pattern,pos*.28).g;
 float streaks=texture2D(pattern,pos*.085).b;
 float light=smoothstep(.401,.694,canopy*.74+broken*.26+(streaks-.5)*.29);
 float cavity=smoothstep(.01,1.76,litP.y);
 vec3 through=mix(vec3(.45,.54,.59),vec3(1.59,1.73,1.64),light);
 outgoingLight*=mix(vec3(1.),through*(.52+.48*cavity),rainforest);
 outgoingLight+=rainforest*(.23+.77*cavity)*shine*leaf*vec3(.78,.91,1.14);
`
export function illuminate(animals,world){
 const values={travel:{value:0},rainforest:{value:1},pattern:world.gravel,backdrop:world.soil}
 for(let a of animals)a.group.traverse(o=>{
  if(!o.isMesh||o.name==='Iris')return
  const skin=o.name==='Scales',mouth=o.name==='Mouth',enamel=o.name==='Teeth_and_claws'
  o.material.customProgramCacheKey=()=>o.name
  o.material.onBeforeCompile=s=>{
   Object.assign(s.uniforms,values)
   const head='varying vec3 bindP,rawN,litP;\n'
   s.vertexShader=head+s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
    bindP=position;rawN=normal;litP=(modelMatrix*vec4(transformed,1.)).xyz;`)
   s.fragmentShader=head+'uniform float travel,rainforest; uniform sampler2D pattern,backdrop;\n'+s.fragmentShader
   if(skin)s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',scales)
    .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(.285+.66*(.854-coat.z)+.12*(.52-mottling)+.09*(.47-pebbles),.194,.51);')
    .replace('#include <normal_fragment_maps>',wrinkles)
   if(mouth||enamel)s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec2 p=bindP.xy+bindP.z*vec2(.66,-.45);
    vec3 v=texture2D(pattern,p*vec2(3.1,.86)).rgb;
    diffuseColor.rgb*=vec3(1.,.94,.927)*(.58+.84*v.y)*(.76+.54*v.z);
    `).replace('#include <normal_fragment_maps>',`
    normal=normalize(normal+(v-vec3(.57,.43,.47))*${mouth?'.24':'.13'});`)
   s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',dappling+'\n#include <opaque_fragment>')
  }
 })
 return (distance,studio)=>{values.travel.value=distance;values.rainforest.value=studio?0:1}
}
