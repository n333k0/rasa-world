# Inflate the flyer's "Thrill" + "CITY" masks into rounded 3D tube meshes.
import cv2, numpy as np, json, struct
from scipy import ndimage as ndi
SP='/private/tmp/claude-501/s/995416793067/scratchpad/'
m=(cv2.imread(SP+'letters.png',0)>0).astype(np.uint8)
m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((3,3),np.uint8))
n,lab,st,_=cv2.connectedComponentsWithStats(m)
groups={'thrill':[50,55,59],'city':[62,63,64,65]}
S=4; G=5  # upscale, grid step in upscaled px
def build(ids,zscale,flat=False,smooth=3.2):
  mk=np.isin(lab,ids).astype(np.uint8)
  mk=ndi.binary_fill_holes(cv2.morphologyEx(mk,cv2.MORPH_CLOSE,np.ones((5,5),np.uint8))).astype(np.float32)
  ys,xs=np.nonzero(mk); x0,x1,y0,y1=xs.min()-4,xs.max()+5,ys.min()-4,ys.max()+5
  mk=mk[y0:y1,x0:x1]
  mk=cv2.morphologyEx(mk,cv2.MORPH_OPEN,np.ones((3,3),np.uint8)).astype(np.float32)
  f=cv2.GaussianBlur(mk,(0,0),2.6)
  f=cv2.resize(f,None,fx=S,fy=S,interpolation=cv2.INTER_CUBIC)
  M=(f>0.4).astype(np.uint8)
  # smooth every outline so the strokes read as clean drawn tubes, not a colour cut-out
  cs,hier=cv2.findContours(M,cv2.RETR_CCOMP,cv2.CHAIN_APPROX_NONE)
  M2=np.zeros_like(M)
  sig=smooth*S
  for i,c in enumerate(cs):
    pts=c[:,0,:].astype(np.float32)
    if len(pts)<12: continue
    k=int(sig*3); ker=np.exp(-0.5*(np.arange(-k,k+1)/sig)**2); ker/=ker.sum()
    ext=np.concatenate([pts[-k:],pts,pts[:k]])
    sm=np.stack([np.convolve(ext[:,0],ker,'valid'),np.convolve(ext[:,1],ker,'valid')],1)
    hole=hier[0][i][3]!=-1
    cv2.fillPoly(M2,[np.round(sm*8).astype(np.int32)],0 if hole else 1,lineType=cv2.LINE_AA,shift=3)
  # draw holes last
  M=M2
  din=ndi.distance_transform_edt(M); dout=ndi.distance_transform_edt(1-M)
  sdf=(din-dout).astype(np.float32); sdf=cv2.GaussianBlur(sdf,(0,0),1.0)
  gy,gx=np.gradient(sdf)
  Rc=float(np.percentile(din[ndi.maximum_filter(din,size=3)==din][din[ndi.maximum_filter(din,size=3)==din]>S*2],78))
  R=np.full(din.shape,Rc,np.float32)
  H,W=M.shape; gh,gw=H//G+1,W//G+1
  idx=-np.ones((gh,gw),np.int64); P=[]
  for j in range(gh):
    for i in range(gw):
      y,x=min(j*G,H-1),min(i*G,W-1)
      s=sdf[y,x]
      if s<-G*1.0: continue
      px,py=float(x),float(y)
      if s<0.6*G:
        g=np.array([gx[y,x],gy[y,x]]); nn=np.linalg.norm(g)+1e-6
        px-= g[0]/nn*s; py-=g[1]/nn*s; s=0.0
      d=max(s,0); r=max(R[y,x],1)
      z=r if flat else (np.sqrt(max(0,d*(2*r-d))) if d<r else r)
      if flat: z=min(d,r*0.55)
      idx[j,i]=len(P); P.append((px,py,z))
  P=np.array(P,np.float32)
  F=[]
  for j in range(gh-1):
    for i in range(gw-1):
      a,b,c,d=idx[j,i],idx[j,i+1],idx[j+1,i],idx[j+1,i+1]
      if a>=0 and b>=0 and c>=0: F.append((a,c,b))
      if b>=0 and c>=0 and d>=0: F.append((b,c,d))
      if a>=0 and b>=0 and d>=0 and c<0: F.append((a,d,b))
      if a>=0 and c>=0 and d>=0 and b<0: F.append((a,c,d))
  F=np.array(F,np.int64)
  # back side: mirror z, shared rim
  nv=len(P); back=P.copy(); back[:,2]*=-0.6
  allP=np.vstack([P,back]); 
  rim=P[:,2]<=1e-6
  remap=np.arange(nv)+nv; remap[rim]=np.arange(nv)[rim]
  Fb=remap[F][:,[0,2,1]]
  allF=np.vstack([F,Fb])
  # to world: crop px -> units (logo crop width 720px ~ 7.2 units), origin at logo crop center (360,330)
  out=allP.copy()
  out[:,0]=(out[:,0]/S+x0-360)/100.0
  out[:,1]=-(out[:,1]/S+y0-330)/100.0
  out[:,2]=out[:,2]/S/100.0*zscale
  used=np.unique(allF); 
  return out,allF.astype(np.uint32)
meta={}
with open('assets/logo.bin','wb') as fh:
  off=0
  for name,ids,zs,flat in [('thrill',groups['thrill'],1.25,False),('city',groups['city'],1.0,True)]:
    P,F=build(ids,zs,flat,0.9 if flat else 3.2)
    pb=P.astype(np.float32).tobytes(); fb=F.tobytes()
    meta[name]={'pos':[off,len(P)],'idx':[off+len(pb),len(F)*3]}
    fh.write(pb); fh.write(fb); off+=len(pb)+len(fb)
    print(name,len(P),len(F))
json.dump(meta,open('assets/logo.json','w'))
