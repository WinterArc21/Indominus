import bpy,glob,os
from mathutils import Vector
for path in glob.glob("models/*.glb"):
 bpy.ops.wm.read_factory_settings(use_empty=True)
 bpy.ops.import_scene.gltf(filepath=os.path.abspath(path))
 print("FILE",path,"bones",len(bpy.data.armatures[0].bones),"actions",len(bpy.data.actions))
 for frame in [1,38,69,103]:
  bpy.context.scene.frame_set(frame)
  dg=bpy.context.evaluated_depsgraph_get()
  ext=[]
  for obj in bpy.context.scene.objects:
   if obj.type!='MESH':continue
   o=obj.evaluated_get(dg)
   ext+= [o.matrix_world @ Vector(q) for q in o.bound_box]
  print(frame,"dimensions",*[round(max(ax)-min(ax),3) for ax in zip(*ext)])
