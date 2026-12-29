# 過路客的臉：原畫把男客和婦人的眼睛藏在陰影裡，這裡從別的角色借眉眼，擺正後跟原畫的下半張臉合成
# → tools/art/{pm,pf,py}_r.webp（真臉）、_f.webp（畫皮）。全部放在同一個標準位置，LM 是五官的像素位置。用法：python passer_face.py
import cv2,numpy as np,os,sys; from scipy.interpolate import RBFInterpolator
H_=os.path.dirname(os.path.abspath(__file__)); ART=H_+'/../art/'; SRC=H_+'/../../../assets/fig_passer_'; U=2.6e-4; W,H=900,1000
px=lambda X,Y:(450+X/U,520+(.8137-Y)/U); T0=dict(e=.0340,tip=.7700,base=.7605,mouth=.7450,chin=.7055)
def warp(im,L):   # L：雙眼、鼻尖、鼻底、嘴角、嘴中央、嘴角、下巴 → 標準位置；嘴角照原本的寬度走
    L=np.float64(L); e0=(L[0]+L[1])/2; ax=(L[7]-e0)/np.linalg.norm(L[7]-e0); s=np.array([ax[1],-ax[0]]); s=s if s@(L[1]-L[0])>0 else -s; k=2*T0['e']/np.linalg.norm(L[1]-L[0]); k0=(.8137-T0['chin'])/np.linalg.norm(L[7]-e0); c=lambda q:(float((q-L[5])@s)*k,T0['mouth']-float((q-L[5])@ax)*k0); C=np.float64([(-T0['e'],.8137),(T0['e'],.8137),(0,T0['tip']),(0,T0['base']),c(L[4]),(0,T0['mouth']),c(L[6]),(0,T0['chin'])])
    f=RBFInterpolator(C*100,L,kernel='thin_plate_spline',smoothing=.03); gx,gy=np.meshgrid(np.arange(0,W+1,20),np.arange(0,H+1,20)); q=f(np.stack([(gx.ravel()-450)*U,.8137-(gy.ravel()-520)*U],1)*100).reshape(gx.shape+(2,)).astype(np.float32); y,x=np.mgrid[0:H,0:W].astype(np.float32); m=cv2.remap(q,x/20,y/20,cv2.INTER_CUBIC); return cv2.remap(im,m[...,0],m[...,1],cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE),[px(*v) for v in C]
def grey(p,g=1.):
    i=cv2.imread(p,-1); a=i[...,3:]/255. if i.shape[2]==4 else 1.; v=(i[...,:3].astype(np.float32)*a+40*(1-a)).max(-1) if g<0 else i[...,:3].astype(np.float32)@np.float32([.2,.6,.2]); return v
def art(k,fake):   # 過路客原畫 → 放大、去網點
    v=grey(f'{SRC}{k}{"_fake" if fake else ""}.png',-1. if fake else 1.); v=np.clip(v*(1.35 if fake else 1.5),0,255); v=255*(v/255)**.75*.95; v=cv2.bilateralFilter(v.astype(np.uint8),5,24,2); v=cv2.resize(v,None,fx=3.2,fy=3.2,interpolation=cv2.INTER_CUBIC); return cv2.bilateralFilter(v,9,24,5).astype(np.float32)
R=dict(m=((555,310),(710,310),(630,395),(631,414),(575,473),(632,467),(690,473),(637,557)),f=((392,296),(524,296),(459,355),(459,383),(407,437),(459,430),(510,437),(458,507)),fy=((387,311),(533,309),(457,382),(457,403),(409,453),(457,450),(508,453),(457,525)))
F=dict(m=((655,234),(823,284),(707,367),(702,384),(600,367),(682,413),(753,447),(660,527)),f=((392,296),(524,296),(458,375),(458,392),(375,412),(458,440),(543,408),(458,522)),fy=((388,317),(527,315),(458,395),(458,412),(372,425),(458,452),(545,420),(458,538)))
DR=dict(zhou=((519,291),(661,293),(597,360),(590,387),(526,441),(588,438),(648,442),(588,537)),mother=((395,281),(523,277),(441,352),(447,374),(426,420),(458,415),(507,419),(456,491)),wang=((452,314),(590,314),(523,406),(523,421),(486,449),(523,447),(562,449),(523,510)))
DF=dict(zhou=((517,292),(658,293),(590,360),(588,388),(500,408),(588,428),(672,408),(590,545)),mother=((387.5,280),(525,276),(443,352),(449,378),(413.5,421),(461,420),(509.5,421),(465,492)),wang=((462,350.5),(599,350.5),(532,431.5),(532,446.5),(452,444),(530.5,478),(615.5,441.5),(530.5,556.5)))
DON=dict(m='zhou',f='mother',fy='wang'); OUT=dict(m='pm',f='pf',fy='py'); LM={}
def make(k,fake):
    a,L=warp(art(k,fake),(F if fake else R)[k]); d=DON[k]; b,_=warp(grey(f'{ART}{d}_{"f" if fake else "r"}.webp'),(DF if fake else DR)[d]); y,x=np.mgrid[0:H,0:W]; X=(x-450)*U; Y=.8137-(y-520)*U; ov=lambda cy,rx,ry:np.hypot(X/rx,(Y-cy)/ry)<1; ma=np.percentile(a[ov(.755,.040,.030)],75); mb=np.percentile(b[ov(.790,.045,.030)],70); b=np.clip(b*ma/max(mb,1),0,255); own=k=='fy' and fake
    if k=='m' and not fake:   # 借來的臉上的痣、疤塗掉
        q=np.zeros(b.shape,np.uint8); [cv2.circle(q,c,r,255,-1) for c,r in(((636,638),26),((580,656),20),((257,632),22),((302,636),26))]; b=cv2.inpaint(b.clip(0,255).astype(np.uint8),q,7,cv2.INPAINT_TELEA).astype(np.float32)
    if k=='fy' and not fake:   # 眉頭往上、眉尾往下：擔心的樣子
        g=np.exp(-((y-463)/26.)**2)*np.clip((np.abs(x-450)-20)/20.,0,1); dy=g*(15-32*np.clip((np.abs(x-450)-45)/150.,0,1)); b=cv2.remap(b.astype(np.float32),x.astype(np.float32),(y+dy).astype(np.float32),cv2.INTER_LINEAR)
    t=np.clip((Y-(.7760+.006*np.cos(X*60)-.010*np.exp(-(X/.014)**2)*0))/.012,0,1); t=t*t*(3-2*t); t=np.where(np.abs(X)<.013,np.clip((Y-.786)/.010,0,1),t); t=cv2.GaussianBlur(t.astype(np.float32),(0,0),7); v=a if own else a*(1-t)+b*t
    if own: v=np.where((Y>.79)&(v<115),v*1.0,v)
    sk=np.full_like(v,ma*.96); f=ov(.812,.072,.112); f=cv2.GaussianBlur(f.astype(np.float32),(0,0),10); v=v*f+sk*(1-f); cv2.imwrite(f'{ART}{OUT[k]}_{"f" if fake else "r"}.webp',np.dstack([v.clip(0,255).astype(np.uint8)]*3+[np.full(v.shape,255,np.uint8)]),[cv2.IMWRITE_WEBP_QUALITY,92]); return v,L
if __name__=='__main__':
    I=[]
    for fake in(0,1):
        for k in('m','f','fy'): v,L=make(k,fake); print(OUT[k],'畫皮' if fake else '真臉',tuple((round(p[0]),round(p[1])) for p in L)); I.append(v[60:960,150:750])
    if len(sys.argv)>1: cv2.imwrite(sys.argv[1],np.vstack([np.hstack(I[:3]),np.hstack(I[3:])]))
