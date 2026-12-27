# 上色工具：皮膚、布料、頭髮、陰影。角色模組先設定 K 裡的膚色、臉圖等，再呼叫這裡的函式
from body import *
import body,os
from types import SimpleNamespace
K=SimpleNamespace(eye=(.0407,.7917),lidw=.0245,lidh=.0125)
ART=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../art/')
col=lambda *c:np.float32(c)[::-1]/255      # 寫 RGB，存 BGR
def sample(im,X,Y):
    n=len(X); r=-(-n//4096); pad=lambda v:np.resize(np.r_[v.astype(np.float32),np.zeros(r*4096-n,np.float32)],(r,4096)); return cv2.remap(im,pad(X),pad(Y),cv2.INTER_LINEAR).reshape(r*4096,-1)[:n]
def ao(p,n,fs,k=1.): 
    o=0
    for h,w in((.008,.5),(.02,.3),(.045,.2)): q=p+n*h; d=np.min([f(q) for f in fs],0); o=o+w*np.clip((h-d)/h,0,1)
    return np.clip(1-o*k,0,1)[:,None]
brush=lambda p,s=1:(noise(p[:,0]*60*s,p[:,1]*22*s,p[:,2]*60*s)*.6+noise(p[:,0]*190*s,p[:,1]*60*s,p[:,2]*190*s)*.4)[:,None]
line=lambda d,w:np.exp(-(d/w)**2)
def skin_arm(p,n):
    q=arm_tl(p); l=q[:,0]-UA; hp=q-np.float32([UA+FA,0,0]); c=K.SK*(.62+.24*brush(p)); red=np.zeros(len(p)); ink=np.zeros(len(p))
    for nm,_,L,r in FING:
        a=FP[nm]
        for i,wd in((1,.0011),(2,.0010)): d=np.linalg.norm(hp-a[i],axis=1); al=(hp-a[i])@norm(a[i+1]-a[i-1]); on=(d<r*1.5); ink+=on*line(al,wd)*(.55 if i==1 else .45); red+=on*line(al,.004)*.5
        red+=line(np.linalg.norm(hp-a[0]-np.float32([0,0,.006]),axis=1),.007)*.6; tip=a[3]; e=norm(a[3]-a[2]); v=hp-tip+e*.0015; al=v@e; sd=np.abs(v[:,1]-e[1]*al); nail=(q[:,2]-tip[2]>r*.28)&(np.abs(al)<.0052)&(sd<r*.62); edge=(q[:,2]-tip[2]>r*.2)&(np.abs(al)<.0062)&(sd<r*.8)&~nail; c=np.where(nail[:,None],K.SK*.92,c); ink+=edge*.55
    c=c*(1-.18*red[:,None]*[1.,.6,.1]); return c*(1-np.clip(ink,0,.8)[:,None])*(.55+.45*ao(p,n,[K.over,lambda x:forearm(arm_tl(x)-np.float32([UA,0,0]))]))
def lid(p,n): x,y=np.abs(p[:,0]),p[:,1]; c=K.SK*.80*(.92+.16*brush(p)); u=(x-K.eye[0])/.0235; yl=K.eye[1]-.0055+.004*u*u; ed=((x-K.eye[0])/K.lidw)**2+((y-K.eye[1])/K.lidh)**2; X,Y=K.art_xy(p); k=sm(.55,.95,ed)[:,None]; c=c*(1-k)+sample(K.FS,X,Y)*k; ink=line(y-yl,.0017)*sm(1.,.8,np.abs(u))+.35*line(y-K.eye[1]-.0088+.005*u*u,.0010); return c*(1-np.clip(ink,0,.93)[:,None])
def cloth(c,p,n,fold,ink,fs,seed=0,stain=.35):
    b=brush(p+seed*.37); v=c*(.72+.55*b); hi=sm(.55,.8,noise(p[:,0]*26+seed,p[:,1]*9,p[:,2]*26))[:,None]; v=v*(1+.28*hi); v=v*(1-stain*sm(.58,.78,noise(p[:,0]*15+9+seed,p[:,1]*15,p[:,2]*15))[:,None])
    sp=noise(p[:,0]*95+seed,p[:,1]*95,p[:,2]*95)*noise(p[:,0]*12,p[:,1]*12+seed,p[:,2]*12); v=v*(1-.45*sm(.50,.56,sp)[:,None]); sh=sm(.35,.9,fold)[:,None]; v=v*(1-.55*sh); cr=sm(.80,.93,fold)*.85; rim=line(fold-.42,.09)[:,None]*.30; v=v*(1+rim)
    wt=ridge(noise(p[:,0]*150+p[:,1]*260+seed,p[:,1]*30-p[:,0]*20,p[:,2]*150)); v=v*(1-.10*(wt>.8)[:,None]); return v*(1-np.clip(ink+cr,0,.92)[:,None])*(.38+.62*ao(p,n,fs))
def hair_tex(HC,W=1024,H=512):
    y,x=np.mgrid[0:H,0:W]; k=x*8//W; u=(x*8/W)%1; v=y/H; s=noise(u*15+k*7,v*2.+k,1.)*.6+noise(u*38+k*5,v*3+k,5.)*.4; e=np.minimum(u,1-u); c=np.float32(HC)[None,None]*(.45+.95*s)[...,None]; warm=sm(.6,.75,noise(u*9+k*3,v*1.4+k*2,8.))[...,None]; c=c*(1+warm*np.float32([.12,.28,.5])); gl=(np.exp(-((v-.36-.05*np.sin(u*9+k))/.11)**2)*sm(.45,.7,s))[...,None]; c=c+gl*np.float32([.13,.14,.17]); c*=(1-.6*sm(.86,.97,ridge(noise(u*13+k*11,v*1.6,3.))))[...,None]; c*=(.18+.82*sm(.02,.10,e))[...,None]; c*=(.55+.45*sm(0,.25,v))[...,None]; return np.clip(c,0,1).astype(np.float32)
