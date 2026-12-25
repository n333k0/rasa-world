function railFrames(canvas) {
 const ctx=canvas.getContext('2d'),cache=new Map();let current=0
 function load(k){if(!cache.has(k)){let img=new Image();img.src='m/s'+k+'.webp';cache.set(k,img.decode().then(()=>img));if(cache.size>5)cache.delete(cache.keys().next().value)}return cache.get(k)}
 return (m,t)=>{
 let n=[96,48,128,96][m],f=Math.round(Math.max(0,Math.min(1,t))*(n-1)),key=m+'-'+Math.floor(f/16),v=++current
 load(key).then(im=>{if(v!==current)return
 let w=canvas.width,h=canvas.height,s=Math.max(w/384,h/480),x=(w-384*s)/2,y=(h-480*s)/2
 ctx.drawImage(im,384*(f%4),480*(Math.floor(f/4)%4),384,480,x,y,384*s,480*s)
 if(f%16>7&&f+8<n)load(m+'-'+(1+Math.floor(f/16)))})
 }
}
