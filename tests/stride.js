import {createAnimal} from '../animal.js'
import {V} from '../geometry.js'
for(let r of [false,true]){
 const a=createAnimal(r,[null,null,null])
 let maxerror=0,mid=0
 for(let i=0;i<240;i++){
  let s=i/240
  let states=a.pose(s*a.period,1,0,s)
  states.forEach(({phase,x,z},j)=>{
   let foot=a.bones[a.legs[j].foot],v=foot.getWorldPosition(V()).divideScalar(a.size)
   if(phase<(r?.458:.491))maxerror=Math.max(maxerror,v.distanceTo(V(x-.259,.218,z)))
   if(i%12===0&&j===0)console.log([s,v.x,v.y,a.bones[a.legs[0].hip].rotation.z,a.bones[a.legs[0].knee].rotation.z].map(k=>k.toFixed(2)).join(' '))
  })
 }
 console.log(a.group.name,'max plant error',maxerror)
 if(!(maxerror<1e-5))throw new Error('Planted foot drift')
}
