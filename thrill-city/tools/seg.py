import cv2, numpy as np
im=cv2.imread('/private/tmp/claude-501/s/995416793067/scratchpad/logo_crop.png')
hsv=cv2.cvtColor(im,cv2.COLOR_BGR2HSV)
h,s,v=[hsv[...,i].astype(int) for i in range(3)]
b,g,r=[im[...,i].astype(int) for i in range(3)]
# letters: pink/red/magenta or white-ish (r high, r>g+..)  background cyan has b,g high r low
letters=((r>150)&(r>g+25)) | ((r>200)&(g>170)&(b>170)&(r>=b-25)) | ((r>105)&(r>g+38)&(r>b-10))
hat=((r>110)&(r>b+15)&(g>60)&(r-g<90)) & ~letters
for name,m in [('letters',letters),('hat',hat)]:
  m=(m*255).astype(np.uint8)
  cv2.imwrite(f'/private/tmp/claude-501/s/995416793067/scratchpad/{name}.png',m)
