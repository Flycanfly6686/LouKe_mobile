# 每個角色共用的身體零件：手臂、手指、貼著頭皮長的髮束
from sculpt import *
# ---- 手臂（局部座標：l 沿手臂、s 往拇指側＝前、h 手背側）----
AD=norm(np.float32([.70,-.714,0.])); HN=np.float32([.714,.70,0.])
def set_arm(sh,ua,fa,slim=1.):   # 每個角色設定一次：肩點、上臂長、前臂長、手與前臂的粗細
    global SH,UA,FA,EL,WR,HK,FP,TH; SH=np.float32(sh); UA,FA,HK=ua,fa,slim; EL=SH+AD*UA; WR=EL+AD*FA; k=np.float32([1,slim,slim]); FP={n:[v*k for v in q] for n,q in FP0.items()}; TH=[v*k for v in TH0]
FING=[('index',.0165,.0455,.0074),('middle',.0055,.0510,.0076),('ring',-.0057,.0465,.0073),('pinky',-.0163,.0375,.0064)]
def finger_pts(s0,L,spread):
    P=[np.float32([.0495-abs(s0-.004)*.3,s0,.0015])]; a=-.10
    for k,b in((.46,-.13),(.30,-.2),(.24,-.16)): d=np.float32([np.cos(a),spread,np.sin(a)]); P.append(P[-1]+d*L*k*1.06); a+=b
    return P
FP0={n:finger_pts(s,L,s*3.2) for n,s,L,r in FING}; TH0=[np.float32(v) for v in((.008,.014,-.003),(.030,.0335,-.008),(.0475,.0415,-.012),(.0625,.0455,-.0155))]
def hand(p): return hand0(p*np.float32([1,1/HK,1/HK]))*HK
def hand0(p):      # 原點在手腕
    l,s,h=p[...,0],p[...,1],p[...,2]; w=.0135+.0065*sm(-.005,.035,l)-.002*sm(.04,.056,l); q=np.stack([np.abs(l-.022)-.0225+np.abs(s+.002)**2*14,np.abs(s)-w,np.abs(h)-.0035],-1); palm=np.linalg.norm(np.maximum(q,0),axis=-1)+np.minimum(q.max(-1),0)-.0095
    palm=smin(palm,ell(p,(.021,.0155,-.008),(.021,.011,.009)),.008); palm=smin(palm,ell(p,(.022,-.0155,-.007),(.022,.009,.008)),.008); fs=None
    for n,_,L,r in FING:
        a=FP0[n]; f=smin(smin(seg(p,a[0],a[1],r*1.08,r*.98),seg(p,a[1],a[2],r*.98,r*.92),.002),seg(p,a[2],a[3],r*.92,r*.78),.002); f=smin(f,np.linalg.norm(p-a[1]-[0,0,.0008],axis=-1)-r*.985,.002); fs=f if fs is None else np.minimum(fs,f)
        palm=smin(palm,np.linalg.norm(p-a[0]-np.float32([0,0,.0035]),axis=-1)-.0062,.006)
    t=smin(smin(seg(p,TH0[0],TH0[1],.0115,.0092),seg(p,TH0[1],TH0[2],.0090,.0083),.003),seg(p,TH0[2],TH0[3],.0084,.0066),.002)
    return smin(smin(palm,fs,.007),t,.009)
def forearm(p):   # 原點在手肘
    P0=p; p=p*np.float32([1,1/HK,1/HK]); q=p*np.float32([1,1,1.12]); d=smin(seg(q,(-.02,0,0),(.07,.002,.0),.030,.0315),seg(q,(.07,.002,0),(.20,0,0),.0315,.0195),.02); d=smin(d,np.linalg.norm(p-np.float32([.192,-.012,.010]),axis=-1)-.0075,.012); return smin(d*HK,hand(P0-np.float32([FA,0,0])),.014*HK)
def to_arm(p,o): q=p-o; return np.stack([q@AD,q[...,2],q@HN],-1)
def from_arm(q,o): return o+q[...,:1]*AD+q[...,1:2]*np.float32([0,0,1])+q[...,2:]*HN
def arm_tl(p): q=np.stack([np.abs(p[...,0]),p[...,1],p[...,2]],-1); return to_arm(q,SH)
def set_head(head,c0):   # 頭髮貼著哪顆頭長
    global HEAD,C0,_HP; HEAD,C0=head,np.float32(c0); _HP=on_head(_th,_ph,.018)
def on_head(th,ph,off):   # 方位角/仰角 → 頭皮外 off 處的點
    th,ph,off=np.broadcast_arrays(*[np.float32(v) for v in(th,ph,off)]); D=np.stack([np.sin(th)*np.cos(ph),np.sin(ph),np.cos(th)*np.cos(ph)],-1); a=np.full(th.shape,.02,np.float32); b=np.full(th.shape,.24,np.float32)
    for _ in range(18): m=(a+b)/2; g=HEAD(C0+D*m[...,None])<off; a=np.where(g,m,a); b=np.where(g,b,m)
    return C0+D*a[...,None]
_th,_ph=np.meshgrid(np.radians(np.arange(-180,180,2.)),np.radians(np.arange(-55,88,1.5)),indexing='ij')
def find(X,Y,back=False): m=np.hypot(_HP[...,0]-X,_HP[...,1]-Y)+np.where((np.cos(_th)<-.35)!=back,1,0); i=np.unravel_index(m.argmin(),m.shape); return _th[i],_ph[i]
def lock(a,b,w,off=(.016,.03,.022),twist=0,n=13,thick=.34,arc=0):   # 一束頭髮：從 a 到 b 的扁錐
    t=np.linspace(0,1,n); e=t**.9; dt=(b[0]-a[0]+np.pi)%(2*np.pi)-np.pi; th=a[0]+dt*(e**1.15+twist*np.sin(np.pi*t)); ph=a[1]+(b[1]-a[1])*e
    if arc:   # 沿頭頂走最短弧（梳攏的頭髮），arc＝走到幾成
        u,v=[np.array([np.sin(h)*np.cos(k),np.sin(k),np.cos(h)*np.cos(k)]) for h,k in(a,b)]; g=np.arccos(np.clip(u@v,-1,1)); D=(np.sin(g*(1-e*arc))[:,None]*u+np.sin(g*e*arc)[:,None]*v)/np.sin(g); th,ph=np.arctan2(D[:,0],D[:,2]),np.arcsin(np.clip(D[:,1],-1,1))
    o=off[0]*(1-t)**2+2*off[1]*t*(1-t)+off[2]*t**2; P=on_head(th,ph,o); T=norm(np.gradient(P,axis=0)); U=norm(P-C0); U=norm(U-(U*T).sum(1,keepdims=True)*T); Sd=np.cross(T,U); W=w*np.clip(np.minimum((t+(.02 if arc else .12))*3.2,1),0,1)*np.sqrt(np.clip(1-t**2.6,0,1))+.0004
    A=np.radians([180,128,90,52,0,-60,-120]); V=[];uv=[]
    for i in range(n):
        for k,q in enumerate(A): V.append(P[i]+Sd[i]*np.cos(q)*W[i]*.5+U[i]*np.sin(q)*W[i]*thick*(1 if q>0 else .4)); uv.append((k/6,t[i]))
    m=len(A); F=[]
    for i in range(n-1):
        for k in range(m): x,y=i*m+k,i*m+(k+1)%m; F+=[(x,y,x+m),(y,y+m,x+m)]
    return np.float32(V),np.int32(F),np.float32(uv)
