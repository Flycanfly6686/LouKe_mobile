# 陳小六的畫皮原圖取景較近（只到腰帶）：縮到與真人同比例，腰帶以下沿用真人的衣襬。
# 在 build_figures.py 之後只跑一次。用法：python align_chen_fake.py <art 資料夾>
import sys,cv2,numpy as np
from scipy import ndimage as nd
A=sys.argv[1]; r=cv2.imread(A+'/chen_r.webp',-1).astype(np.float32)/255; f=cv2.imread(A+'/chen_f.webp',-1).astype(np.float32)/255; d=cv2.imread(A+'/chen_d.png').astype(np.float32)/255
h,w=r.shape[:2]; K=.8; M=np.float32([[K,0,443-K*449],[0,K,310-K*375]]); SEAM=1262
y,x=np.mgrid[0:h,0:w].astype(np.float32)
lum=f[:,:,:3]@np.float32([.114,.587,.299]); m=r[:,:,3]>.5; c=r[m][:,:3].mean(0); c/=c@np.float32([.114,.587,.299])
F=np.dstack([lum[...,None]*c,f[:,:,3]]); F=cv2.warpAffine(F,M,(w,h),flags=cv2.INTER_AREA,borderMode=cv2.BORDER_CONSTANT)
low=r.copy(); low[:,:,:3]*=.85; low[:,:,3]*=(x<715+(y-1200)*.028)&(x>118)
k=np.clip((y-SEAM)/14+.5,0,1)[...,None]; o=F*(1-k)+low*k; o[:,:,3]=np.where(y<SEAM,F[:,:,3],low[:,:,3])
cv2.imwrite(A+'/chen_f.webp',(np.clip(o,0,1)*255).round().astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,88])
H,W=d.shape[:2]; q=W/w; M2=M.copy(); M2[:,2]*=q; g=cv2.warpAffine(d[:,:,1],M2,(W,H),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
s=int(SEAM*q); a,b=int(280*q),int(640*q); g+=d[s,a:b,2].mean()-g[s,a:b].mean(); t=np.clip((np.arange(H)-s)/40+.5,0,1)[:,None]; d[:,:,1]=g*(1-t)+d[:,:,2]*t
un=cv2.resize(np.maximum(r[:,:,3],o[:,:,3]),(W,H))>.5; e=nd.distance_transform_edt(np.vstack([un,np.repeat(un[-1:],400,0)]))[:H]; v=np.clip(e/(.13*H),0,1); d[:,:,0]=cv2.GaussianBlur(np.sqrt(1-(1-v)**2).astype(np.float32),(0,0),1.4)
cv2.imwrite(A+'/chen_d.png',(np.clip(d,0,1)*255).round().astype(np.uint8))
