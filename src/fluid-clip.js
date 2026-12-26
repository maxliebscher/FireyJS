import {DataTexture,LinearFilter,PointLight,WebGLRenderTarget} from 'three'
import {pass,dt} from './fluid.js'

// All but the final tile row fill the atlas width.
function pixel(j,n,size,h){
  const z=Math.floor(j/(n*h)),cols=size/n
  return 4*((z%cols)*n+j%n+size*(Math.floor(z/cols)*h+Math.floor(j/n)%h))
}

// Offline capture. Keep temperature and soot only, stripping atlas padding.
export function bakeFluid(renderer,fire,count,stride=2){
  if(!Number.isInteger(count)||count<1||!Number.isInteger(stride)||stride<1)throw RangeError('Invalid clip length')
  const {size,n,h=n,rows=size,samples}=fire
  const frames=new Uint8Array(count*(n*n*h)*2),brightness=new Float32Array(count)
  const bytes=new Uint8Array(size*rows*4)
  const target=new WebGLRenderTarget(size,rows,{depthBuffer:false})
  const gas={value:null}
  const pack=pass({gas},`
    uniform sampler2D gas;
    out vec4 result;
    void main(){
      vec4 g=texelFetch(gas,ivec2(gl_FragCoord.xy),0);
      result=vec4(g.x*.8,g.z,0.,1.);
    }`)
  const previous=renderer.getRenderTarget()
  try{
    for(let i=0;i<count;i++){
      if(i)fire.update(stride*dt)
      gas.value=fire.texture
      pack.draw(renderer,target)
      renderer.readRenderTargetPixels(target,0,0,size,rows,bytes)
      brightness[i]=fire.light.intensity
      for(let j=0;j<(n*n*h);j++){
        const offset=(i*(n*n*h)+j)*2
        frames[offset]=bytes[pixel(j,n,size,h)]
        frames[offset+1]=bytes[pixel(j,n,size,h)+1]
      }
    }
  }finally{
    renderer.setRenderTarget(previous)
    target.dispose()
    pack.dispose()
  }
  return {size,n,h,rows,samples,frames,brightness,fps:30/stride}
}

export function playFluid({size,n,h=n,rows=size,samples,frames,brightness,fps},{loop=false}={}){
  const pixels=new Uint8Array(size*rows*4)
  const texture=new DataTexture(pixels,size,rows)
  texture.magFilter=texture.minFilter=LinearFilter
  const light=new PointLight(0xff852e,0)
  let last=-1,time=0
  function seek(t){
    time=Math.max(0,t)
    const index=Math.floor(time*fps+1e-8)
    const frame=loop?index%brightness.length:Math.min(index,brightness.length-1)
    if(frame===last)return
    last=frame
    light.intensity=brightness[frame]
    for(let j=0;j<(n*n*h);j++){
      const offset=(frame*(n*n*h)+j)*2
      pixels[pixel(j,n,size,h)]=frames[offset]
      pixels[pixel(j,n,size,h)+2]=frames[offset+1]
    }
    texture.needsUpdate=true
  }
  seek(0)
  return {size,n,h,rows,samples,texture,light,temperatureScale:1.25,seek,update(dt){seek(time+dt)},
    dispose(){texture.dispose();light.removeFromParent()}}
}
