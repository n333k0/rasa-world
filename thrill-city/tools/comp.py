import cv2, numpy as np
m=cv2.imread('/private/tmp/claude-501/s/995416793067/scratchpad/letters.png',0)>0
m=m.astype(np.uint8)
m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((3,3),np.uint8))
n,lab,st,cen=cv2.connectedComponentsWithStats(m)
out=np.zeros((*m.shape,3),np.uint8)
rng=np.random.default_rng(1)
for i in range(1,n):
  x,y,w,h,a=st[i]
  if a<60: continue
  out[lab==i]=rng.integers(80,255,3)
  print(i,x,y,w,h,a)
  cv2.putText(out,str(i),(x,y+10),0,0.4,(255,255,255),1)
cv2.imwrite('/private/tmp/claude-501/s/995416793067/scratchpad/comp.png',out)
