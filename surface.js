// All three projections travel with the unposed skin. The rest-space slope of
// each scale is transported to the animated surface via the screen derivatives.
const sampleHide=`
 uniform vec4 frameSize; // hip height, skull origin, eye level datum, scale
 vec3 sampleHide(vec2 uv, float coarse, float creased){
  vec3 a=vec3(texture2D(normalMap,uv).rg,texture2D(map,uv).r);
  vec2 b=uv*vec2(.49,.61)+vec2(.67,.33);
  vec3 plate=vec3(texture2D(normalMap,b).rg,texture2D(map,b).r);
  vec2 c=uv*vec2(1.84,1.64);
  vec3 grain=vec3(texture2D(normalMap,c).rg,texture2D(map,c).r);
  return mix(mix(a,plate,coarse),grain,creased);
 }
`
const scales=`
 // Use area change under skinning to bunch the hide on the inside of a bend.
 float restArea=length(cross(dFdx(bindP),dFdy(bindP)))*frameSize.w*frameSize.w;
 float area=length(cross(dFdx(litP),dFdy(litP)));
 float load=smoothstep(.018,.25,1.-area/max(1.e-14,restArea));
 float flank=bindP.y-frameSize.x;
 vec3 muzzle=bindP-vec3(frameSize.y,frameSize.z,0.);
 float oral=smoothstep(.02,.42,muzzle.x)*(1.-smoothstep(.15,.31,abs(bindP.z)))
            *(1.-smoothstep(.09,.23,abs(muzzle.y+.026)))*smoothstep(.18,.85,abs(rawN.y));
 // Occlude canopy reflections deep inside the nares, including in
 // close-up views where a specular highlight can fill the opening.
 vec3 nasal=vec3(muzzle.xy,abs(muzzle.z));
 vec3 hole=frameSize.w<.7?nasal/vec3(.9,.922,.862)-vec3(1.906,.306,.301):nasal-vec3(1.925,.361,.316);
 float recess=dot(hole,vec3(-.59,-.205,-.781));
 float lengthwise=dot(hole,vec3(-.13,.975,-.172));
 float across=dot(hole,vec3(.798,0.,-.603))+(frameSize.w<.7?.31:.455)*lengthwise+.51*lengthwise*lengthwise;
 float vent=smoothstep(.008,.076,recess)*(1.-smoothstep(.164,.23,length(hole)))
             *(1.-smoothstep(.052,.086,abs(across)));
 float cheek=smoothstep(-.35,.36,muzzle.x)*smoothstep(-.33,.28,muzzle.y);
 float joint=(1.-smoothstep(.61,1.15,abs(bindP.x-.31)))*(1.-smoothstep(.29,.99,abs(flank+.57)));
 float throat=(1.-smoothstep(.14,.81,abs(muzzle.x+.51)))*smoothstep(.0,.63,-muzzle.y);
 float folds=clamp(joint+throat,0.,1.);
 float field=texture2D(pattern,bindP.xy*.54+bindP.z*.19).g;
 float broad=clamp(cheek*(.55+.98*(field-.35))+.51*smoothstep(.48,1.,flank),0.,1.);
 float small=clamp(folds*.58+.74*smoothstep(.75,1.6,-flank)+.28*load,0.,1.);

 vec3 axes=pow(abs(rawN),vec3(5.));
 axes/=max(.00001,axes.x+axes.y+axes.z);
 vec3 q=bindP;
 q+=.036*sin(q.yzx*5.4+.53*sin(9.*q.zxy))+.008*sin(21.*q.zxy);
 q*=vec3(.89,1.185,1.02);
 vec3 tx=sampleHide(q.zy,broad,small);
 vec3 ty=sampleHide(q.xz,broad,small);
 vec3 tz=sampleHide(q.xy,broad,small);
 vec3 coat=axes.x*tx+axes.y*ty+axes.z*tz;
 vec3 fine=texture2D(normalMap,vec2(q.x+.38*q.z,q.y-.42*q.z)*3.74).rgb;
 vec3 grad=vec3(0.,tx.y-.498,tx.x-.498)*axes.x+
           vec3(ty.x-.498,0.,ty.y-.498)*axes.y+
           vec3(tz.x-.498,tz.y-.498,0.)*axes.z;
 float mottling=texture2D(pattern,vec2(q.x+.45*q.z,q.y-.6*q.z)*.382).g;
 float pebbles=texture2D(pattern,vec2(q.x-.38*q.z,q.y+.45*q.z)*.61).b;
 grad+=vec3(fine.xy-.498,.31*(fine.x-fine.y))*.36;
 grad*=2.39+.83*pebbles;
 // Curved compression lines follow the hip and the base of the throat.
 float pleat=bindP.x+.47*flank*flank+.069*sin(5.2*bindP.y+bindP.z)+.026*(pebbles-.5);
 float f=pleat*69.+2.*sin(21.*pleat);
 float pinch=folds*(.14+.86*load)*(1.-smoothstep(.32,2.8,fwidth(f)));
 grad+=vec3(1.,.94*flank,0.)*.48*pinch*cos(f)*smoothstep(-.1,1.,sin(f));
 float ridge=1.-.36*pinch*smoothstep(.34,1.,sin(f));
 // Shallow, interrupted scar across one cheek. Break up both the scale
 // pattern and its highlights at the healed edges.
 float side=step(0.,bindP.z);
 float line=muzzle.y-.22-(muzzle.x-.92)*(.83-.23*side)+.027*sin(15.*muzzle.x)+.018*(pebbles-.5);
 float lengthMask=1.-smoothstep(.166,.348,abs(muzzle.x-.988));
 float scar=(1.-smoothstep(.004,.022,abs(line)))*lengthMask*smoothstep(.19,.41,abs(bindP.z));
 grad=mix(grad,vec3(-.67,1.,0.)*sign(line)*.54,scar*.86);
 diffuseColor.rgb*=ridge*(1.+scar*(.47+.48*field));
 float slick=smoothstep(.39,.76,field*.62+pebbles*.38);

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
 float shine=.021+.24*fresnel;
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
   if(mouth){
    // A narrowly opened jaw blocks the sky over the tongue. Leave the
    // highlights along the exposed gums and lower lid visible.
    s.uniforms.gape={get value(){return -a.bones[4].rotation.z}}
    s.fragmentShader='uniform float gape;\n'+s.fragmentShader
    s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
      float inside=(1.-smoothstep(.14,.34,abs(bindP.z)))*smoothstep(${(a.N-.28).toFixed(2)},${(a.N+.12).toFixed(2)},bindP.x);
      float daylight=smoothstep(.085,.71,gape)*smoothstep(${(a.N+.08).toFixed(2)},${(a.N+1.59).toFixed(2)},bindP.x);
      float grain=texture2D(pattern,bindP.xz*vec2(6.,9.)+bindP.y*.36).r;
      outgoingLight*=mix(1.,.028+(.26+.29*grain)*daylight,inside);
      outgoingLight*=mix(vec3(1.),vec3(1.,.66,.63),inside);
      #include <opaque_fragment>`)
   }
   if(skin)s.uniforms.frameSize={value:[a.H,a.N,a.Y,a.size]}
   if(skin)s.fragmentShader=s.fragmentShader.replace('void main()',sampleHide+'void main()').replace('#include <map_fragment>',scales)
    .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(.409+.77*(.854-coat.z)+.12*(.52-mottling)-.157*slick+.08*scar+.078*pinch+.235*oral,.226,.65);')
    .replace('#include <normal_fragment_maps>',wrinkles)
   if(skin)s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
     outgoingLight*=mix(vec3(1.),vec3(.16,.061,.047),oral)*(1.-.976*vent);
     #include <opaque_fragment>`)
   if(mouth||enamel)s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec2 p=bindP.xy+bindP.z*vec2(.66,-.45);
    vec3 v=texture2D(pattern,p*vec2(3.1,.86)).rgb;
    diffuseColor.rgb*=vec3(1.,.94,.927)*(.58+.84*v.y)*(.76+.54*v.z);
    `).replace('#include <normal_fragment_maps>',`
    normal=normalize(normal+(v-vec3(.57,.43,.47))*${mouth?'.39':'.19'});`)
   s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',dappling+'\n#include <opaque_fragment>')
  }
 })
 return (distance,studio)=>{values.travel.value=distance;values.rainforest.value=studio?0:1}
}
