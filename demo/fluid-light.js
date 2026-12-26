import * as T from 'three'

// Light the receiving surfaces from different parts of the flame. The
// terminal mip of the lighting volume carries the simulated thermal power.
export function lightRig(renderer,scene,fire,view,id,ground){
  const tree=id==='tree',house=id==='house'
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFShadowMap
  const samples=[]
  for(let i=0;i<3;i++){
    const spot=new T.SpotLight(i===1?0xffab44:0xff6922,1,3.8,1.31,.72,1.5)
    spot.castShadow=true
    spot.shadow.mapSize.set(384,384)
    spot.shadow.camera.near=.038
    spot.shadow.camera.far=3.8
    spot.shadow.bias=-.00046
    spot.shadow.normalBias=.002
    spot.shadow.radius=3.8
    const z=house?.86:.5
    spot.target.position.set(.5+(i-1)*.43,0,z+(i===1?-.39:.35))
    samples.push(spot)
    scene.add(spot,spot.target)
  }
  const warm={value:view.irradiance},gain={value:1}
  const lit=T.ShaderChunk.lights_fragment_begin.replace(
    'getSpotLightInfo( spotLight, geometryPosition, directLight );',
    'getSpotLightInfo( spotLight, geometryPosition, directLight ); directLight.color*=thermalPower;')
  const fireLit=lit.replace('getPointLightInfo( pointLight, geometryPosition, directLight );',
    'getPointLightInfo( pointLight, geometryPosition, directLight ); directLight.color*=thermalPower;')
  const seen=new Set()
  scene.traverse(o=>{
    if(!o.isMesh||!o.material.isMeshStandardMaterial)return
    o.castShadow=o!==ground&&!o.material.transparent&&o.position.z>=0&&!o.userData.distant
    o.receiveShadow=true
    const m=o.material
    if(seen.has(m))return
    seen.add(m)
    const previous=m.onBeforeCompile,key=m.customProgramCacheKey()
    m.customProgramCacheKey=()=>key+'-firelit'
    m.onBeforeCompile=(shader,r)=>{
      previous.call(m,shader,r)
      shader.uniforms.heatVolume=warm
      shader.uniforms.fireGain=gain
      shader.vertexShader='uniform float fireGain;uniform sampler2D heatVolume;varying float thermalPower;\n'+shader.vertexShader.replace(
        '#include <begin_vertex>',`#include <begin_vertex>
        thermalPower=fireGain*clamp(sqrt(textureLod(heatVolume,vec2(.5),14.).x*38.),0.,3.2);`)
      shader.fragmentShader='varying float thermalPower;\n'+shader.fragmentShader.replace('#include <lights_fragment_begin>',fireLit)
    }
  })
  return time=>{
    gain.value=.18+.82*view.growth
    const power=fire.light.intensity
    for(let i=0;i<3;i++){
      const a=time*4.6+i*2.7
      samples[i].position.set((house?.62:.5)+(i-1)*.14+.029*Math.sin(a),
        (house?.49:tree?.44:.36)+.047*Math.cos(a*1.35),(house?.859:.56)+.138*Math.sin(a*.51))
      samples[i].intensity=power*(tree?3.8:house?3.3:5.7)*(1+.12*Math.sin(a))
    }
  }
}

export function asphalt(renderer,ground,camera,scene,view){
  const reflection=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false,
    minFilter:T.LinearMipmapLinearFilter,generateMipmaps:true})
  const mirror=camera.clone(),dir=new T.Vector3(),screen=new T.Vector2()
  ground.material.roughness=.61
  ground.material.onBeforeCompile=shader=>{
    shader.uniforms.reflectionMap={value:reflection.texture}
    shader.uniforms.roadScreen={value:screen}
    shader.vertexShader='varying vec3 road;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nroad=(modelMatrix*vec4(position,1.)).xyz;')
    shader.fragmentShader='varying vec3 road;uniform sampler2D reflectionMap;uniform vec2 roadScreen;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      float grit=fract(sin(dot(floor(road.xz*830.),vec2(17.3,93.1)))*4781.);
      float wet=smoothstep(.04,.76,sin(road.x*10.+sin(road.z*25.))+sin(road.z*26.+road.x*3.)+.45*grit);
      vec2 uv=gl_FragCoord.xy/roadScreen;
      uv.y=1.-uv.y;
      uv+=vec2(.002,.006)*(grit-.5)*(1.3-wet);
      float lod=mix(2.5,.4,wet);
      vec3 mirror=textureLod(reflectionMap,uv,lod).rgb;
      float grazing=pow(1.-max(0.,dot(normalize(cameraPosition-road),vec3(0,1,0))),3.);
      vec2 car=abs(road.xz-.5);
      float contact=length((car-vec2(.245,.153))*vec2(13.,20.));
      float chassis=length(max(car-vec2(.277,.109),vec2(0)));
      float occlusion=(1.-.84*exp(-contact*contact))*(.25+.75*smoothstep(0.,.122,chassis));
      outgoingLight=(outgoingLight*(.9+.2*grit)+mirror*(.33+wet*1.05)*(.43+grazing))*occlusion;
      #include <opaque_fragment>`)
  }
  return ()=>{
    renderer.getDrawingBufferSize(screen)
    reflection.setSize(Math.ceil(screen.x/3),Math.ceil(screen.y/3))
    mirror.copy(camera)
    mirror.position.y*=-1
    camera.getWorldDirection(dir)
    dir.y*=-1
    mirror.lookAt(dir.add(mirror.position))
    ground.visible=false
    renderer.setRenderTarget(reflection)
    try{view.render(scene,mirror)}finally{
      renderer.setRenderTarget(null)
      ground.visible=true
    }
  }
}

export function flakes(scene,rand,sites){
  const count=240
  const sparks=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({toneMapped:false}),count)
  const dummy=new T.Object3D(),color=new T.Color()
  sparks.frustumCulled=false
  const seeds=Array.from({length:count},()=>({
    p:sites[Math.floor(rand()*sites.length)],phase:rand(),speed:.6+rand(),size:.00055+rand()**4*.002
  }))
  scene.add(sparks)
  return time=>{
    for(let i=0;i<count;i++){
      const {p,phase,speed,size}=seeds[i]
      const age=(time*speed*.57+phase)%1,a=age*10+i
      const scale=(p.power>0&&time>age?size*(1-age):0)
      dummy.position.set(p.center[0]+age*(.018+.19*Math.sin(i))+.026*Math.cos(a),
        p.center[1]+age*.74,p.center[2]+age*.19*Math.sin(i*4)+.04*Math.sin(a))
      dummy.rotation.set(i,age*18,.52*Math.sin(a))
      dummy.scale.set(scale,scale*3.1,scale)
      dummy.updateMatrix()
      sparks.setMatrixAt(i,dummy.matrix)
      sparks.setColorAt(i,color.setRGB(2.7,.32*(1-age),.016))
    }
    sparks.instanceMatrix.needsUpdate=true
    sparks.instanceColor.needsUpdate=true
  }
}
