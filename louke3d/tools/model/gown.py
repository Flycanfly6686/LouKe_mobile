# 女裝角色共用的形體：交領衫、袖、裙、腰帶、頭、頭髮。每個角色先 gown.setup(...) 再 from gown import *
import body
from sculpt import *
from face import head_loft,face_dz,G,neck as neck_,collar
from types import SimpleNamespace
import cv2
from scipy.interpolate import PchipInterpolator
from scipy.ndimage import maximum_filter1d,gaussian_filter1d
S=None
DEF=dict(ex=.0345,wx=1.,hw=((.70,1.2),(.735,1.15),(.7505,1.1),(.79,1.06),(.865,1.04),(.95,1.)),nose=1.,cheek=1.,neck=(.0335,.0375),ears=False,plump=0.,
 sh=(.118,.600,-.014),ua=.222,fa=.200,slim=.86,
 body=[(.668,.044,.014,-.070),(.650,.055,.024,-.078),(.628,.078,.040,-.083),(.605,.098,.053,-.086),(.57,.110,.072,-.087),(.53,.113,.0855,-.083),(.49,.110,.083,-.078),(.44,.101,.071,-.072),(.39,.096,.064,-.069),(.34,.097,.063,-.070),(.28,.106,.067,-.078),(.24,.112,.07,-.082)],
 skirt=[(.40,.097,.066,-.071),(.36,.101,.069,-.075),(.32,.107,.075,-.081),(.25,.126,.092,-.099),(.10,.161,.122,-.130),(-.10,.196,.152,-.160),(-.35,.230,.184,-.192),(-.60,.258,.212,-.218)],
 ytop=.365,hem=-.588,rag=.02,pleat=1.,npl=19,over=None,fs=2.3,jhem=None,jrag=.01,
 rs=(.012,.034,.0445,.046,.0455,.045),ds=(0,.0,.018,.044,.075),le=.74,cuff=(.022,.0042),
 XR=[(.675,.044),(.655,.042),(.59,-.012),(.36,-.105)],XL=[(.675,.044),(.655,.042),(.59,.012)],lw=.034,iw=0.,yv=.55,
 bust=None,bands=(),tails=(),knot=None,boot=None,FW=[(.70,.0600),(.76,.0615),(.81,.0610),(.85,.0510),(.868,.036),(.882,.012),(.892,-.02)],capvol=.0145,capside=1.,part=True,caplo=.728,male=0.,lm=None,ft=1.,trs=None)
HJ,KJ,AJ=np.float32([.054,.15,-.006]),np.float32([.058,-.20,.004]),np.float32([.058,-.535,-.014])
def lm_fy(m):   # 由原畫五官位置推出臉上各高度；m：眼、鼻尖、鼻底、嘴、下巴的 px
    e=np.mean(np.float32(m['eyes']),0); c=np.float32(m['chin']); L=np.linalg.norm(c-e); a=(c-e)/L; h=lambda k:float(.8137-.1082*((np.float32(m[k])-e)@a)/L); return ([.60,.7055,h('mouth'),h('base'),h('tip'),.8137,1.],[.60,.7055,.7446,.7600,.7690,.8137,1.])
def setup(**k):
    global S,HEAD,BODY,SK_,LE,SHX; S=SimpleNamespace(**{**DEF,**k}); S.fy=lm_fy(S.lm) if S.lm else None; body.set_arm(S.sh,S.ua,S.fa,S.slim); H0=head_loft(S.hw); HEAD=lambda p,off=0:mix(H0(p,off),ell(p,(0,.85,-.0155),(.0745*float(np.interp(.89,*zip(*S.hw))),.0965,.0915)),sm(.872,.897,p[...,1])); body.set_head(HEAD,(0,.82,-.015)); globals().update({a:b for a,b in vars(body).items() if a[:2]!='__'})
    S.body=[(y,w,a+.011*float(sm(.62,.665,y)),b+.011*float(sm(.62,.665,y))) for y,w,a,b in S.body]
    BODY=with_bust(Loft(S.body,n=2.3,zc=-.008),S.bust); SK_=Loft(S.skirt,n=2.15,zc=-.002); LE=UA+FA*S.le; return S
def with_bust(L,b):   # 胸部的起伏：b＝(左右間距, 高度, 最前緣 z, 半徑)；衣料在兩側之間順過去，往下收回腰間
    if b is None: return L
    dx,y0,zf,r=b; c=zf-r*1.15; return lambda p:smin(L(p),smin(ell(p,(dx,y0,c),(r,r*1.06,r*1.15)),ell(p,(-dx,y0,c),(r,r*1.06,r*1.15)),.040),.034)
tab=lambda T,y:np.interp(y,*map(list,zip(*sorted(T)))).astype(np.float32)
# ---- 頭與頸 ----
def EAR(p):
    q=np.stack([np.abs(p[...,0])-.0685*float(np.interp(.79,*zip(*S.hw))),p[...,1]-.786,p[...,2]+.020],-1)/.86; c,s=np.cos(.45),np.sin(.45); a=np.stack([q[...,0]*c+q[...,2]*s,q[...,1]-.25*q[...,2],-q[...,0]*s+q[...,2]*c],-1)
    return smax(smin(ell(a,(.004,0,0),(.0085,.0275,.0165)),ell(a,(.002,-.022,.004),(.006,.009,.008)),.006),-ell(a,(.0125,.003,.002),(.0085,.0185,.0095)),.004)*.86
def skull(p): return HEAD(p,face_dz(p,S.ex*S.wx,S.nose,S.cheek,S.fy,S.male))
def head(p):
    x,y,z=p[...,0],p[...,1],p[...,2]; d=skull(p); r0,r1=S.neck
    if S.plump: d=smin(d,np.minimum(ell(p,(.036,.757,.026),(.030,.026,.036)),ell(p,(-.036,.757,.026),(.030,.026,.036)))+.004*(1-S.plump),.022)
    d=smax(d,((.7055-y)+np.clip(.05-z,0,.2)*.56+np.abs(x)*.12)*.86,.013); neck=neck_(p,r0,r1)
    if S.plump: neck=smin(neck,ell(p,(0,.712,.016),(.044,.018,.038)),.024)
    neck=smin(neck,ell(p,(0,.545,-.012),(.104,.105,.062)),.032); col=np.minimum(seg(p,(.012,.632,.026),(.088,.640,.0),.0058),seg(p,(-.012,.632,.026),(-.088,.640,.0),.0058)); neck=smin(neck,col,.012); d=smin(d,neck,.010); return smin(d,EAR(p),.005) if S.ears else d
# ---- 衫 ----
def torso0(p): a,b,c=S.sh; x=a-.012; return smin(BODY(p),np.minimum(seg(p,(.02,b+.040,-.026),(x,b+.006,c),.031,.037),seg(p,(-.02,b+.040,-.026),(-x,b+.006,c),.031,.037)),.028)
DROP=lambda l:np.interp(l,[-.1,.06,UA-.03,UA+.05,max(LE,UA+.06)],S.ds).astype(np.float32)
def sl_shape(q,off=0.):
    l,s,h=q[...,0],q[...,1],q[...,2]; r=np.interp(l,[-.08,-.045,0,.07,min(UA,LE-.03),LE],S.rs).astype(np.float32)+off; dr=DROP(l); hh=np.clip(h,-dr,0); w=1-.28*np.clip(-h/.14,0,1); return np.hypot(s/w,h-hh)*np.minimum(w,1)-r
def folds_arm(p):
    q=arm_tl(p); l,s,h=q[...,0],q[...,1],q[...,2]; sg=np.sign(p[...,0])*3; f1=ridge(noise(l*22+h*16+sg,h*9+s*6,sg+1.))**2.6*sm(.10,.2,l); f2=ridge(noise(l*36+np.sin(h*30),s*14+sg,h*10))**3*np.exp(-((l-UA*.95)/.06)**2); f3=ridge(noise(l*8+sg,h*30+l*20,s*12))**3*.8*sm(.0,.08,l); return np.clip(np.maximum(np.maximum(f1*.9,f2),f3),0,1)
def sleeve0(p): q=arm_tl(p); l=q[...,0]; return np.maximum(np.maximum(sl_shape(q),-.08-l),l-LE)*.92
cloth0=lambda p:smin(torso0(p),sleeve0(p),.03)
def folds_body(p):
    x,y,z=p[...,0],p[...,1],p[...,2]; a=ridge(noise(x*16+y*14+S.fs,y*6,z*11))**3*sm(.64,.56,y)*.85
    if S.jhem is not None: a=np.maximum(a*sm(.40,.50,y),(.5+.5*np.cos(ang(p)*13+noise(x*7,y*3,z*7)*5))**3*sm(.50,.36,y)*.8)
    return np.clip(a,0,1)
_LG={}
def sdf2(key,T,p,sg):   # 衣襟邊線（先圓滑）的二維有號距離，查表
    x,y=p[...,0]*sg,p[...,1]
    if key not in _LG:
        ys,xs=zip(*sorted(T)); yy=np.linspace(-.1,.75,1701); f=PchipInterpolator(np.r_[ys[0]-1e-3,ys,.80],np.r_[xs[0],np.array(xs),xs[-1]])(np.clip(yy,ys[0],.80)); f=gaussian_filter1d(f,14,mode='nearest'); X=np.arange(-.30,.30,.0005); M=(X[None]>f[:,None]).astype(np.uint8); a,b=[cv2.distanceTransform(m,cv2.DIST_L2,5) for m in(M,1-M)]; _LG[key]=((a-b)*.0005).astype(np.float32)
    sh=x.shape; X,Y=((x+.30)/.0005).ravel(),((y+.1)/.0005).ravel(); n=len(X); r=-(-n//4096); pad=lambda v:np.r_[v,np.zeros(r*4096-n,np.float32)].reshape(r,4096).astype(np.float32); return cv2.remap(_LG[key],pad(X),pad(Y),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE).ravel()[:n].reshape(sh)
def lap(p):   # 到右衽斜襟、內襟內緣的有號距離（正＝衣料側）
    return sdf2('R',S.XR,p,1),sdf2('L',S.XL,p,-1)
JHEM=lambda p:S.jhem+S.jrag*(edge(ang(p),5.,3.5)-.5)*2
def strips(p,b):
    r,l=lap(p); y=p[...,1]; yv=min(v[0] for v in S.XL); tie=min(v[0] for v in S.XR); w=S.lw/2; R=smax(np.abs(r-w)-w,np.abs(b-.0045)-.0045,.002); R=np.maximum(R,tie-y); L=smax(np.abs(l-w)-w,np.abs(b-.002)-.0042,.002); L=np.maximum(L,yv-.03-y); d=np.minimum(R,L)
    if S.iw: i=S.iw; R=smax(np.abs(r+i/2)-i/2-.002,np.abs(b-.000)-.0040,.002); L=smax(np.abs(l+i/2)-i/2-.002,np.abs(b+.0015)-.0040,.002); d=np.minimum(d,np.maximum(np.minimum(R,L),yv-.02-y))
    return np.maximum(d,np.minimum(-(p[...,2]+.035),.634-y))
def shirt(p):
    s0,b=sleeve0(p),cloth0(p); y=p[...,1]; f=np.maximum(folds_body(p)*sm(-.02,.03,s0),folds_arm(p)*sm(.03,-.01,s0)); d=b+.0045*f-.0018; q=arm_tl(p); l=q[...,0]
    if S.cuff: w,t=S.cuff; d=np.minimum(d,smax(np.abs(sl_shape(q,.0012))-t,np.abs(l-(LE-w))-w-.002,.003))
    d=np.maximum(d,-np.maximum(sl_shape(q,-.0065),LE-.13-l)); r,ll=lap(p); hole=np.maximum(np.maximum(r,ll)+S.iw,-(p[...,2]+.045)); d=np.minimum(smax(d,-smax(hole,S.yv-.05-y,.004),.003),np.where(np.abs(p[...,0])<.2,strips(p,b),9.)); d=smax(d,-collar(p,.0400+S.neck[0]-.0335),.004)
    if S.jhem is None: return np.maximum(d,np.minimum(S.ytop-.045-y,s0-.012))
    d=np.maximum(d,np.minimum(JHEM(p)-y,s0-.012)); return np.maximum(d,-np.maximum(BODY(p)+.009,y-S.jhem-.09))
# ---- 裙 ----
ang=lambda p:np.arctan2(p[...,0],p[...,2]+.002)
def pleats(p): a,y=ang(p),p[...,1]; k=noise(a*2.1+3,y*1.3,4.)*2.6; f=.5+.5*np.cos(a*S.npl+k+np.sin(y*3+a*2)*.5); g=ridge(noise(a*5.5+7,y*1.5,9.))**2; return np.clip(f**2.2*.75+g*.5,0,1)*sm(S.ytop+.02,S.ytop-.07,y)
def edge(a,s,k): n1=noise(np.cos(a)*k+s,np.sin(a)*k+s,s); n2=noise(np.cos(a)*k*3.7+s,np.sin(a)*k*3.7,s+2); return n1*.7+np.abs(n2*2-1)*.3
HEM=lambda p:S.hem+S.rag*2*np.clip(edge(ang(p),3.,3.2)-.5,0,1)
def OVER(p): a,b,j=S.over; return mix(a,b,sm(.15,1.35,np.abs(ang(p))))+j*(edge(ang(p),8.,4.2)-.5)
def skirt0(p): return SK_(p)+(.003+.0105*S.pleat*sm(S.ytop,-.3,p[...,1]))*(pleats(p)-.35)
def skirt(p):
    y=p[...,1]; b=skirt0(p); d=np.maximum(np.maximum(b,HEM(p)-y),y-S.ytop); q=np.stack([p[...,0],np.maximum(y,-.56),p[...,2]],-1); d=np.maximum(d,-np.maximum(np.where(y<-.55,SK_(q)+.0085,b+.0085),y-S.ytop+.15))   # 裙底要挖通，不留薄片
    if S.over: o=smax(np.abs(b-.0078)-.0044,OVER(p)-y,.002); d=np.minimum(d,np.maximum(o,y-S.ytop+.01))
    return d*.85
# ---- 腰帶、結與飄帶 ----
base=lambda p:smin(BODY(p),np.maximum(SK_(p),p[...,1]-S.ytop),.008) if S.jhem is None else BODY(p)
def onsurf(pts,off=.004,sz=1):
    f=lambda q:np.minimum(BODY(q) if S.jhem is None else np.maximum(BODY(q),S.jhem-q[...,1]),SK_(q)); out=[]
    for x,y in pts: z=np.linspace(0,.34,341); d=f(np.stack([np.full(341,x),np.full(341,y),z*sz],-1).astype(np.float32)); out.append((x,y,sz*z[len(z)-1-np.argmax(d[::-1]<off)]))
    return smooth_pts(out,40)
def proj(P,f,off):   # 把曲線貼到曲面外 off 處
    P=np.float32(P).copy()
    for _ in range(12):
        h=1e-3; g=norm(np.stack([f(P+h*e)-f(P-h*e) for e in np.eye(3,dtype=np.float32)],-1)); P=P-g*(f(P)-off)[:,None]*.8
    return np.stack([gaussian_filter1d(P[:,i],1.2,mode='nearest') for i in range(3)],1).astype(np.float32)
def tsurf(p):   # 飄帶貼著的外層表面
    if S.jhem is None: return np.minimum(BODY(p),skirt0(p)-(.012 if S.over else 0.))
    return np.where(p[...,1]<S.jhem,skirt0(p),torso0(p))
def prep_belt():
    global RB,KNP; RB=[(proj(onsurf(c),tsurf,.013),w) for c,w in S.tails]; KNP=None
    if S.knot: x,y=S.knot; KNP=np.float32([x,y,onsurf([(x,y),(x,y-.01),(x,y-.02)],.001)[0][2]+.010])
def bow_(p,k=1.):   # 蝴蝶結：中間的結＋兩片
    c=KNP; h=2e-3; g=norm(np.float32([float(base(c+np.float32([h,0,0]))-base(c-np.float32([h,0,0]))),0,float(base(c+np.float32([0,0,h]))-base(c-np.float32([0,0,h])))])); q=p-c; q=np.stack([q[...,0]*g[2]-q[...,2]*g[0],q[...,1],q@g],-1); p=q+c; a=ell(p,c,(.011*k,.013*k,.010*k)); w=np.abs(q[...,0])/k; yy=q[...,1]/k+.28*w-.004*np.sign(q[...,0]); hh=.0035+.36*w; f=smax(smax(np.abs(yy)-hh,w-.040-.004*np.cos(yy*160),.004),np.abs(q[...,2]/k-.002)-.0052+.0022*(.5+.5*np.cos(yy/np.maximum(hh,.003)*6)),.004)*k*.8; return smin(a,f,.003)
def belt(p):
    y,x=p[...,1],p[...,0]; b=base(p); d=np.full(p.shape[:-1],9.,np.float32)
    for yc,h,off,th,_,sl in S.bands: d=np.minimum(d,smax(np.abs(b-off)-th+.0012*ridge(noise(x*30,y*50,p[...,2]*30))**2,np.abs(y-yc-sl*x)-h,.003))
    if KNP is not None: d=np.minimum(d,bow_(p,getattr(S,'bowk',1.)))
    s=tsurf(p)
    for cv,ww in RB: dc,u=curve(p,cv); d=np.minimum(d,smax(smax(dc-ww-.0025*np.sin(u*17),np.abs(s-.0140-.002*np.sin(u*23))-.0034,.002),cv[-1][1]+.010*np.sin(x*260)-y,.001))
    return d*.9
# ---- 腿與鞋 ----
ax=lambda p:np.stack([np.abs(p[...,0]),p[...,1],p[...,2]],-1)
def legs(p): q=ax(p); return smin(smin(seg(q,HJ,KJ,.056,.034),seg(q,KJ,AJ,.034,.025),.02),ell(p,(0,.175,-.008),(.108,.08,.078)),.03)
def folds_leg(p): q=ax(p); y=q[...,1]; a=np.arctan2(q[...,0]-.058,q[...,2]); s=np.sign(p[...,0])*2; f=ridge(noise(y*30+np.sin(a+s)*1.6,np.cos(a)*1.2+s,np.sin(a)))**3; v=ridge(noise(a*2.2+s,y*4,9.))**4; return np.clip(f*(np.exp(-((y+.2)/.07)**2)*.8+sm(S.trs[3]+.13,S.trs[3]+.03,y)*getattr(S,'tf',1.))+v*.7*sm(-.42,-.25,y),0,1)
LHEM=lambda p:S.trs[3]+S.trs[4]*(edge(ang(ax(p)-np.float32([.058,0,0])),4.,3.)-.5)*2
def trousers(p):   # 長褲：trs＝(大腿, 膝, 褲腳半徑, 褲腳高度, 破邊)
    q=ax(p); a,b,c,h,_=S.trs; B=KJ+(AJ-KJ)*((KJ[1]-h)/(KJ[1]-AJ[1])); d=smin(seg(q,HJ,KJ,a,b),seg(q,KJ,B-np.float32([0,.05,0]),b,c),.03); d=smin(d,ell(p,(0,.175,-.008),(.052+a,.085,.028+a*.85)),.03)+.005*folds_leg(p)-.002; in_=np.maximum(d+.006,q[...,1]-h-.07); return np.maximum(np.maximum(d,LHEM(p)-q[...,1]),-in_)
def boots(p):
    if S.ft!=1: o=np.float32([.058,-.5965,-.012]); q=np.where(p[...,:1]<0,-1.,1.)*np.float32([1,0,0])+np.float32([0,1,1]); return boots_((np.float32((p*q-o)/S.ft)+o)*q)*S.ft
    return boots_(p)
def boots_(p):
    f=np.stack([np.abs(p[...,0])-.058-.06*np.clip(p[...,2],0,.2),p[...,1],p[...,2]],-1); sh=smin(seg(f,(0,-.566,-.034),(0,-.572,.04),.0255,.0265),seg(f,(0,-.572,.04),(0,-.571,.088),.0255,.0165),.02)
    if S.boot is None: return smax(smax(sh,-.5965-p[...,1],.004),-ell(f,(0,-.545,-.014),(.0215,.022,.036)),.004)
    q=ax(p); r=np.interp(q[...,1],[-.55,-.48,-.38,S.boot],[.030,.030,.040,.044]).astype(np.float32); ctr=KJ+(AJ-KJ)*((KJ[1]-q[...,1])/(KJ[1]-AJ[1]))[...,None]; sf=np.maximum(np.maximum(np.hypot(q[...,0]-ctr[...,0],q[...,2]-ctr[...,2]+.004)-r-.002*ridge(noise(q[...,0]*20,q[...,1]*34,q[...,2]*20))**2,q[...,1]-S.boot),-.56-q[...,1]); d=smin(sh,sf,.012); return smax(d,-.5965-p[...,1],.004)
# ---- 頭髮 ----
FW_=lambda y:tab(S.FW,y)
def cap(p):   # 貼頭皮的髮底
    x,y,z=p[...,0],p[...,1],p[...,2]; h=HEAD(p); a=np.arctan2(np.abs(x),z+.03); f=ridge(noise(a*3+y*26,np.sign(x)*2,z*12)); val=np.minimum(np.maximum(np.abs(x)-FW_(y),(-z-.004)*1.),y-S.caplo); vol=S.capvol+.008*S.capside*sm(.03,.07,np.abs(x))*sm(.74,.80,y)*sm(.90,.84,y); g=.007*np.exp(-(x/.0035)**2)*(z>0)*S.part; d=smax(h-vol+.0026*f**2+g,np.where(y>.85,ell(p,(0,.85,-.016),(.095,.1045,.115)),-9.),.012); d=smax(d,-val,.007)
    if S.ears: d=smax(d,-ell(ax(p),(.0685*float(np.interp(.79,*zip(*S.hw))),.785,-.011),(.030,.031,.0185)),.005)
    return d
def coil(CO,k=20.,m=5):   # 盤髮：(折線, 半徑) 的扭索；回傳 SDF 與上色用紋路
    def g(p,full=False):
        d=None;B=None
        for c,r in CO:
            dc,t=curve(p,c); i=np.linspace(0,1,len(c)); tw=np.arctan2(p[...,1]-np.interp(t,i,c[:,1]),p[...,2]-np.interp(t,i,c[:,2])); gr=(.5+.5*np.cos(tw*m+t*k))**4; e=dc-r*(.62+.38*np.sin(np.pi*np.clip(t,.04,.96))**.6)+.0036*gr; d=e if d is None else smin(d,e,.004)
            if full: q=np.stack([dc-r,gr,.5+.5*np.sin(tw*17+t*68)]); B=q if B is None else np.where(q[0]<B[0],q,B)
        return B if full else d
    return g
def strand(P,w,thick=.30,n=22,c=(0,.75,-.02),end=1.,root=.10):   # 自由懸垂的髮束：扁錐
    P=smooth_pts(P,n); t=np.linspace(0,1,n); T=norm(np.gradient(P,axis=0)); ctr=np.stack([np.zeros(n)+c[0],P[:,1],np.full(n,c[2])],-1); U=norm(P-ctr); U=norm(U-(U*T).sum(1,keepdims=True)*T); Sd=np.cross(T,U); W=w*np.clip((t+root)*4,0,1)*np.sqrt(np.clip(1-t**(3*end),0,1))+.0004; A=np.radians([180,128,90,52,0,-60,-120]); m=len(A); V=[];uv=[]
    for i in range(n):
        for k,q in enumerate(A): V.append(P[i]+Sd[i]*np.cos(q)*W[i]*.5+U[i]*np.sin(q)*W[i]*thick*(1 if q>0 else .5)); uv.append((k/6,t[i]))
    F=[]
    for i in range(n-1):
        for k in range(m): x,y=i*m+k,i*m+(k+1)%m; F+=[(x,y,x+m),(y,y+m,x+m)]
    return np.float32(V),np.int32(F),np.float32(uv)
def front(x,y,off=.005):
    z=np.linspace(-.04,.19,231).astype(np.float32); q=np.stack([np.full(231,x),np.full(231,y),z],-1).astype(np.float32); d=np.minimum(np.minimum(head(q),torso0(q)-.008),HEAD(q)-.004+9*(y<.72)); i=np.flatnonzero(d<off); return float(z[i[-1]]) if len(i) else -.0
def hang(xy,off=.005): pts=smooth_pts([(a,b,0) for a,b in xy],14)[:,:2]; z=np.array([front(x,y,off) for x,y in pts]); z=gaussian_filter1d(maximum_filter1d(z,3,mode='nearest'),1.1,mode='nearest'); return np.column_stack([pts,z])
def braid(P,r,turns,n=70,w=1.25):   # 三股辮：回傳三束
    P=smooth_pts(P,n); t=np.linspace(0,1,n); T=norm(np.gradient(P,axis=0)); U=norm(np.float32([[.25*np.sign(P[0][0]),0,1]])-(T@np.float32([.25*np.sign(P[0][0]),0,1]))[:,None]*T); Sd=np.cross(T,U); out=[]; rr=r*np.interp(t,[0,.1,.8,1],[.8,1,.8,.55])
    for i in range(3): a=2*np.pi*(t*turns+i/3); out.append(P+Sd*(np.sin(a)*rr)[:,None]+U*(np.sin(2*a)*rr*.42)[:,None])
    return out,rr*w
def rope(P,W,n):   # 圓一點、不收尖的髮束（辮子用）
    v,f,u=strand(P,1.,.55,n,root=9.,end=60.); c=v.reshape(n,7,3); m=smooth_pts(P,n)[:,None]; w=np.interp(np.linspace(0,1,n),np.linspace(0,1,len(W)),W)[:,None,None]; return (m+(c-m)*w).reshape(-1,3).astype(np.float32),f,u
def hairline(y,s=1,dx=.004): t,h=find(float(FW_(y))+dx,y); return s*t,h   # 髮際線上的點（方位角、仰角）
def ringbun(c,R,r,tilt=0.,h=.72,j=9,m=4):   # 盤成一圈的髮髻；回傳 SDF 與紋路函式
    ct,st=np.cos(tilt),np.sin(tilt); c=np.float32(c)
    def g(p,full=False):
        q=p-c; y=(q[...,1]*ct+q[...,2]*st)/h; z=-q[...,1]*st+q[...,2]*ct; x=q[...,0]; a=np.arctan2(x,z); rr=np.hypot(x,z*1.06)-R; yy=y-.10*r*np.cos(a); tw=np.arctan2(yy,rr); gr=(.5+.5*np.cos(m*tw+j*a+1.2*np.sin(a*2)))**5; d=np.hypot(rr,yy)-r*(1+.07*np.cos(a*3+1)); e=smin(d+.0046*gr,ell(q,(0,h*r*.12,0),(R*.9,r*h*.95,R*.85)),.006)*h
        return np.stack([d,gr,.5+.5*np.sin(tw*13+a*24)]) if full else e
    return g,lambda p:g(p,True)
class Hair:
    def __init__(s,seed=5): s.r=np.random.default_rng(seed); s.L=[]; s.T=[]
    def J(s,k): return s.r.uniform(-k,k)
    def add(s,m,chain=None,t=(0,.3,.7),rng=(0,1)): s.L.append(m); s.T.append((chain,t,rng)); return s
    def build(s,flip=()):
        V=[];F=[];U=[];Kc=[];o=0;W={}
        n=sum(len(v[0]) for v in s.L)
        for i,((v,f,u),(ch,t,rg)) in enumerate(zip(s.L,s.T)):
            fn=vnormals(v,f); c=v.reshape(-1,7,3).mean(1).repeat(7,0)
            if ((v-c)*fn).sum(1).mean()<0: f=f[:,::-1]
            V.append(v);F.append(f+o);U.append(u);Kc.append(np.full(len(v),i%8)); tt=rg[0]+(rg[1]-rg[0])*u[:,1]
            if ch:
                a=sm(t[0],t[1],tt); b=sm(t[1],t[2],tt) if len(ch)>1 else 0*a; sl=slice(o,o+len(v)); W.setdefault(ch[0],np.zeros(n,np.float32))[sl]=a-b
                if len(ch)>1: W.setdefault(ch[1],np.zeros(n,np.float32))[sl]=b
            o+=len(v)
        V,F,U,Kc=map(np.concatenate,(V,F,U,Kc)); W['head']=1-sum(W.values()) if W else np.ones(n,np.float32); s.W=W; return V.astype(np.float32),F.astype(np.int32),vnormals(V,F),np.stack([(Kc+.04+U[:,0]*.92)/8,U[:,1]*.98+.01],-1).astype(np.float32)
def std_parts(bound=.46,**x):
    R=dict(head=(head,(-.12,.44,-.13),(.12,.96,.11),.0020,26000),shirt=(shirt,(-bound,.13 if S.jhem is None else S.jhem-.03,-.21),(bound,.69,.21),.0029,44000),skirt=(skirt,(-.36,-.62,-.32),(.36,S.ytop+.03,.32),.0046,44000),belt=(belt,(-.24,-.36,-.22),(.24,.58,.32),.0027,18000),legs=(legs,(-.13,-.60,-.10),(.13,.27,.09),.005,4000),boots=(boots,(-.12,-.605,-.085-.05*(S.ft-1)),(.12,(S.boot or -.53)+.02,.12+.1*(S.ft-1)),.0024,8000),cap=(cap,(-.12,.70,-.14),(.12,.98,.11),.0026,10000),trousers=(trousers,(-.15,S.trs[3]-.03,-.13),(.15,.27,.12),.0036,16000) if S.trs else None); R.update(x); return {k:v for k,v in R.items() if v}
