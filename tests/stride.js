import {createAnimal} from '../animal.js'
import {V} from '../geometry.js'
for(let r of [false,true]){
 const a=createAnimal(r,[null,null,null])
 let maxerror=0,handError=0
 for(let i=0;i<240;i++){
  let s=i/240
  if(r){
   const hands=a.pose(.39,1,0,s).slice(2)
   if(hands.length!==2)throw new Error('Missing hand contacts')
   hands.forEach(({phase,x,z,weight},j)=>{
    if(weight!==1)throw new Error('Expected full support')
    const wrist=a.bones[a.legs[j].wrist].getWorldPosition(V()).divideScalar(a.size)
    if(phase<.426)handError=Math.max(handError,wrist.distanceTo(V(x-.261,.887,z)))
   })
  }
  let states=a.pose(s*a.period,1,0,s)
  states.forEach(({phase,x,z},j)=>{
   if(j>=2)return
   let foot=a.bones[a.legs[j].foot],v=foot.getWorldPosition(V()).divideScalar(a.size)
   if(phase<(r?.458:.491))maxerror=Math.max(maxerror,v.distanceTo(V(x-.259,.218,z)))
   if(i%12===0&&j===0)console.log([s,v.x,v.y,a.bones[a.legs[0].hip].rotation.z,a.bones[a.legs[0].knee].rotation.z].map(k=>k.toFixed(2)).join(' '))
  })
 }
 if(r)console.log('Max wrist error',handError)
 if(!(handError<1e-5))throw new Error('Planted hand drift')
 console.log(a.bones.length,'bones',a.group.name,'max plant error',maxerror)
 if(!(maxerror<1e-5))throw new Error('Planted foot drift')
}
