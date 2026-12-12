import {createAnimal} from '../animal.js'
import {V} from '../geometry.js'
for(let r of [false,true]){
 const a=createAnimal(r,[null,null,null])
 let legEnvelope=[0,0],footmax=[0,0],hands=[10,10]
 const horn=a.group.getObjectByName('Teeth_and_claws'),skin=a.group.getObjectByName('Scales')
 for(let g of [skin,horn]){
  const {position:p}=g.geometry.attributes
  const hand=[],foot=[],v=V()
  for(let j=0;j<p.count;j++){
    if(p.getX(j)>1.2&&p.getX(j)<3.8&&p.getY(j)<1.6)hand.push(j)
    else if(p.getY(j)<.45&&p.getZ(j)>0)foot.push(j)
  }
  for(let i=0;i<120;i++){
    let s=i/120,states=a.pose(i*.133,1,0,s)
    let toe=20,h=20
    for(let j of hand)h=Math.min(h,g.applyBoneTransform(j,v.fromBufferAttribute(p,j)).y)
    for(let j of foot)toe=Math.min(toe,g.applyBoneTransform(j,v.fromBufferAttribute(p,j)).y)
    if(g===horn&&i%10===0)console.log(r,i,toe.toFixed(3),h.toFixed(3))
    let id=g===horn?1:0
    legEnvelope[id]=Math.min(legEnvelope[id],toe)
    if(s<.53)footmax[id]=Math.max(footmax[id],toe)
    hands[id]=Math.min(hands[id],h)
  }
 }
 console.log(a.group.name,legEnvelope,footmax,hands)
 if(!(Math.min(...hands)>0))throw new Error('Hand crosses ground')
}
