
import sys,glob,os,cv2,numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
A,M,OUT=sys.argv[1:4]
from build_figures import depth
for f in sorted(glob.glob(A+'/hands_*.jpg')):
    k=os.path.basename(f)[6:-4]; i=cv2.imread(f)
    g=cv2.GaussianBlur(i[:,:,1],(0,0),.8); d=depth(cv2.cvtColor(cv2.GaussianBlur(g,(0,0),1),cv2.COLOR_GRAY2BGR))
    lo,hi=np.percentile(d,[2,99.7]); d=np.clip((d-lo)/(hi-lo),0,1)
    g=cv2.resize(g,(1600,900),interpolation=cv2.INTER_LANCZOS4); d=cv2.resize(d,(1600,900),interpolation=cv2.INTER_CUBIC)
    # 明暗與深度分開存，兩張都是灰階
    cv2.imwrite(f'{OUT}/h_{k}.webp',g,[cv2.IMWRITE_WEBP_QUALITY,80]); cv2.imwrite(f'{OUT}/hd_{k}.webp',cv2.resize((np.clip(d,0,1)*255).astype(np.uint8),(640,360)),[cv2.IMWRITE_WEBP_QUALITY,92])
# 每組手合成一張：每格 1600×900，最下面三排是 640×360 的深度圖（每排兩張）；第 i 格＝第 i 號手勢（1 起算）
import re
sets={}
for f in glob.glob(OUT+'/h_*.webp'):
    m=re.match(r'h_(.+)_(\d)\.webp',os.path.basename(f)); sets.setdefault(m[1],[]).append(int(m[2]))
for k,ids in sets.items():
    a=np.zeros((900*6+360*3,1600),np.uint8)
    for i in ids:
        a[(i-1)*900:i*900]=cv2.imread(f'{OUT}/h_{k}_{i}.webp',0); y=5400+(i-1)//2*360; x=(i-1)%2*640
        a[y:y+360,x:x+640]=cv2.imread(f'{OUT}/hd_{k}_{i}.webp',0)
    cv2.imwrite(f'{OUT}/hands_{k}.webp',a,[cv2.IMWRITE_WEBP_QUALITY,84])
    for i in ids: os.remove(f'{OUT}/h_{k}_{i}.webp'); os.remove(f'{OUT}/hd_{k}_{i}.webp')
