import * as T from 'three'
import {FullScreenQuad} from 'three/addons/postprocessing/Pass.js'

// Preserve the focal plane and blur only distant surfaces. The one-sided
// depth gate stops the foreground silhouette from bleeding into foliage.
export function forestLens(renderer, camera, lite){
 const direct=scene=>renderer.render(scene,camera)
 if(lite||!renderer.extensions.has('EXT_color_buffer_float'))return direct
 const film=new T.WebGLRenderTarget(1,1,{
  type:T.HalfFloatType,samples:Math.min(4,renderer.capabilities.maxSamples),
  depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType)
 })
 const size=new T.Vector2(),uniforms={
  frame:{value:film.texture},depth:{value:film.depthTexture},size:{value:size},
  nearFar:{value:new T.Vector2(camera.near,camera.far)},dist:{value:1}
 }
 const pass=new FullScreenQuad(new T.ShaderMaterial({
  uniforms,depthTest:false,depthWrite:false,
  vertexShader:`varying vec2 st;
    void main(){ st=uv;gl_Position=vec4(position.xy,0.,1.); }`,
  fragmentShader:`
   varying vec2 st;
   uniform sampler2D frame,depth;
   uniform vec2 size,nearFar;
   uniform float dist;
   float linearDepth(vec2 uv){
    float t=texture2D(depth,uv).x;
    return nearFar.x*nearFar.y/mix(nearFar.y,nearFar.x,t);
   }
   void main(){
    float z=linearDepth(st);
    float isolated=1.-smoothstep(4.,13.,dist);
    float back=z-dist-max(.64,dist*.2);
    float radius=(.004+.008*isolated)*min(size.y,1150.)*clamp(back/max(z,.001),0.,1.);
    vec3 col=texture2D(frame,st).rgb;
    if(radius>.47){
     vec2 v=vec2(1.,0.);
     float total=1.;
     for(int i=0;i<22;i++){
      v=mat2(-.73737,.67549,-.67549,-.73737)*v;
      vec2 sampleUV=st+v*radius*sqrt((float(i)+.55)/22.)/size;
      float w=smoothstep(.04,.52,linearDepth(sampleUV)-dist-max(.5,dist*.18));
      col+=w*texture2D(frame,sampleUV).rgb;
      total+=w;
     }
     col/=total;
    }
    vec2 r=st-.5;
    col*=1.-.29*dot(r,r);
    gl_FragColor=vec4(col,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 }))
 return (scene,target,studio)=>{
  if(studio)return direct(scene)
  renderer.getDrawingBufferSize(size)
  if(size.x!==film.width||size.y!==film.height)film.setSize(size.x,size.y)
  uniforms.dist.value=target.distanceTo(camera.position)
  renderer.setRenderTarget(film)
  direct(scene)
  renderer.setRenderTarget(null)
  pass.render(renderer)
 }
}
