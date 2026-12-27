# 骨架、權重、道具、姿勢求解（各角色共用）。角色由指令第一個參數決定，專屬的骨頭、權重、道具寫在 角色_wear.py
import sys,importlib,importlib.util; CHAR=sys.argv[1]
ONE=not importlib.util.find_spec(CHAR+'_form')   # 女裝角色：形體、上色、動作都在同一個 角色.py
for _m in([CHAR] if ONE else [CHAR+'_form',CHAR+'_paint']): globals().update({k:v for k,v in vars(importlib.import_module(_m)).items() if k[:2]!='__'})
import pickle,os
try: WEAR=importlib.import_module(CHAR if ONE else CHAR+'_wear')
except ModuleNotFoundError: WEAR=None
PROPB=getattr(WEAR,'PROPB',('tray','broom','stool'))
from scipy.interpolate import CubicSpline
S0=getattr(WEAR,'S0',.95); HEADK=getattr(WEAR,'HEADK',1.); STOOP=getattr(WEAR,'STOOP',0.)   # 立繪單位 → 公尺（預設身高約 1.52）；頭的放大倍率；駝背角度
V=lambda *a:np.float32(a)
B={}                                        # 名稱: (父, 位置)
def bone(n,p,x): B[n]=(p,np.float32(x))
bone('root',None,(0,-.6,0)); bone('hips','root',(0,.20,-.008)); bone('spine','hips',(0,.30,-.012)); bone('chest','spine',(0,.42,-.014)); _dy,_dn=getattr(WEAR,'NECK',0.),getattr(WEAR,'NECKZ',0.); bone('neck','chest',(0,.635+_dy,-.034+_dn)); bone('head','neck',(0,.70+_dy,-.022+_dn))
MX=lambda v,s:np.float32(v)*np.float32([s,1,1])
HW=lambda q,s:MX(from_arm(np.float32(q)+np.float32([FA,0,0]),EL),s)
for s,k in((1,'L'),(-1,'R')):
    bone('clav'+k,'chest',MX((.03,.60,-.015),s)); bone('arm'+k,'clav'+k,MX(SH,s)); bone('fore'+k,'arm'+k,MX(EL,s)); bone('twist'+k,'fore'+k,MX(EL+AD*FA*.5,s)); bone('hand'+k,'fore'+k,MX(WR,s))
    for n,*_ in FING: bone(n+'1'+k,'hand'+k,HW(FP[n][0],s)); bone(n+'2'+k,n+'1'+k,HW(FP[n][1],s))
    bone('thumb1'+k,'hand'+k,HW(TH[0],s)); bone('thumb2'+k,'thumb1'+k,HW(TH[1],s))
    bone('thigh'+k,'hips',MX(HJ,s)); bone('shin'+k,'thigh'+k,MX(KJ,s)); bone('foot'+k,'shin'+k,MX(AJ,s)); bone('toe'+k,'foot'+k,MX((AJ[0]+.006,-.58,.055),s)); bone('lid'+k,'head',MX((K.eye[0],K.eye[1]+.0008,.06),s))
for b in PROPB: bone(b,'root',(0,-.6,0) if b=='stool' else (0,0,0))
for n,p,x in getattr(WEAR,'BONES',[]): bone(n,p,x)
BN=list(B); BI={n:i for i,n in enumerate(BN)}; PAR=[BI.get(B[n][0],-1) for n in BN]; BP=np.stack([B[n][1] for n in BN])
def under(n,r='head'):
    while n: 
        if n==r: return True
        n=B[n][0]
    return False
HB_=[under(n) for n in BN]; HPIV=B['head'][1].copy(); BP=np.where(np.array(HB_)[:,None],HPIV+(BP-HPIV)*HEADK,BP).astype(np.float32)
def big(P,W): return P if HEADK==1 else (P+(W[:,HB_].sum(1)*(HEADK-1))[:,None]*(P-HPIV)).astype(np.float32)   # 孩子：頭比較大
# ---------- 權重 ----------
def weights(name,p):
    n=len(p); W=np.zeros((n,len(BN)),np.float32); x,y,z=p.T; put=lambda b,v:W.__setitem__((slice(None),BI[b]),W[:,BI[b]]+v)
    if WEAR and WEAR.weights(name,p,put): return W
    if name in('hair','cap','bun'): put('head',1); return W
    if name[:3]=='lid': put(name,1); return W
    if name in PROPB: put(name,1); return W
    if name=='head': h=sm(.64,.70,y-_dy+.5*np.maximum(z,0)); c=sm(.60,.65,y-_dy); put('chest',1-c); put('neck',c*(1-h)); put('head',c*h); return W
    if name[:3]=='arm':
        k=name[3]; q=arm_tl(p); l=q[:,0]; hp=q-np.float32([UA+FA,0,0]); a=sm(UA-.03,UA+.03,l); h=sm(UA+FA-.02,UA+FA+.010,l); tw=np.clip((l-UA-.02)/(FA-.04),0,1); put('arm'+k,1-a); put('fore'+k,a*(1-h)*(1-tw)); put('twist'+k,a*(1-h)*tw); ds=[];ks=[]
        for nm in [f[0] for f in FING]+['thumb']:
            A=TH if nm=='thumb' else FP[nm]; ds.append(np.min([seg(hp,A[i],A[i+1],0) for i in range(3)],0)); u=norm(A[1]-A[0]); u2=norm(A[2]-A[1]); ks.append((sm(-.009,.007,(hp-A[0])@u) if nm!='thumb' else sm(-.004,.016,(hp-A[0])@u),sm(-.005,.005,(hp-A[1])@norm(u+u2))))
        e=np.exp(-(np.stack(ds)-np.min(ds,0))/.0014); e/=e.sum(0); f=0
        for i,nm in enumerate([f[0] for f in FING]+['thumb']): g=h*e[i]*ks[i][0]; put(nm+'2'+k,g*ks[i][1]); put(nm+'1'+k,g*(1-ks[i][1])); f=f+g
        put('hand'+k,h-f); return W
    if name in('jacket','belt','towel'):
        l=arm_tl(p)[:,0]; s0=sleeve0(p); arm=sm(-.035,.055,l)*sm(.03,-.02,s0-torso0(p)) if name=='jacket' else 0*x; side=np.where(x>0,1,0); cl=sm(.045,.115,np.abs(x))*sm(.50,.575,y)*(1-arm)*(1 if name=='jacket' else .5); r=1-arm-cl; nk=sm(.635,.675,y)*.35*r; r=r-nk; put('neck',nk)
        ch=sm(.36,.50,y); hp=1-sm(.24,.35,y); t=sm(.245,.05,y)*.82; sd=sm(-.055,.055,x); put('chest',r*ch); put('spine',r*(1-ch)*(1-hp)); put('hips',r*(1-ch)*hp*(1-t)); put('thighL',r*(1-ch)*hp*t*sd); put('thighR',r*(1-ch)*hp*t*(1-sd)); a=sm(UA-.035,UA+.035,l)
        for k,m in(('L',side),('R',1-side)): put('clav'+k,cl*m); put('arm'+k,arm*m*(1-a)); put('fore'+k,arm*m*a)
        return W
    if name=='trousers':
        t=sm(.215,.07,y); w=.0015+.06*sm(-.02,.16,y); sd=sm(-w,w,x); kn=sm(-.155,-.245,y); put('hips',1-t)
        for k,m in(('L',sd),('R',1-sd)): put('thigh'+k,t*m*(1-kn)); put('shin'+k,t*m*kn)
        return W
    if name=='boots':
        f=sm(-.505,-.555,y); toe=f*sm(.035,.075,z)
        for k,m in(('L',x>0),('R',x<=0)): put('shin'+k,m*(1-f)); put('foot'+k,m*(f-toe)); put('toe'+k,m*toe)
        return W
def top4(W): i=np.argsort(-W,1)[:,:4]; w=np.take_along_axis(W,i,1); w=w/np.maximum(w.sum(1,keepdims=True),1e-6); i[w<=0]=0; return i.astype(np.uint16),w.astype(np.float32)
# ---------- 道具 ----------
def props():
    if WEAR: return WEAR.props()
    def tray(p): r=np.hypot(p[...,0],p[...,2]*1.25); y=p[...,1]; return np.minimum(np.maximum(r-.135,np.abs(y)-.005),np.maximum(np.abs(r-.132)-.005,np.abs(y-.007)-.011))
    def pot(p): b=ell(p,(-.03,.050,-.005),(.043,.038,.043)); b=smin(b,ell(p,(-.03,.088,-.005),(.022,.008,.022)),.006); b=np.minimum(b,np.linalg.norm(p-V(-.03,.101,-.005),axis=-1)-.007); b=smin(b,seg(p,(-.065,.045,.0),(-.098,.082,.004),.010,.006),.008); c,_=curve(p,smooth_pts([(.008,.065,-.005),(.034,.072,-.005),(.036,.045,-.005),(.010,.032,-.005)],12)); return np.minimum(b,c-.0055)
    def cup(p):
        o=np.full(p.shape[:-1],9.,np.float32)
        for c in((.065,.0,.045),(.082,.0,-.025)): r=np.hypot(p[...,0]-c[0],p[...,2]-c[2]); y=p[...,1]-.0; w=.013+.007*sm(.005,.04,y); d=np.maximum(np.maximum(r-w,.004-y),y-.040); d=np.maximum(d,-np.maximum(r-w+.003,.010-y)); o=np.minimum(o,d)
        return o
    def broom(p): h=seg(p,(0,-.02,0),(0,.86,0),.0085,.0075); y=p[...,1]; w=np.interp(y,[-.27,-.02,.04],[.075,.028,.012]).astype(np.float32); a=np.arctan2(p[...,0],p[...,2]); b=np.maximum(np.hypot(p[...,0],p[...,2]*1.9)-w-.004*np.sin(a*11+y*8),np.maximum(-.27+.012*np.sin(a*17)-y,y-.045))*.7; return np.minimum(h,b)
    def stool(p): q=np.stack([np.abs(p[...,0])-.115,np.abs(p[...,1]-.425)-.012,np.abs(p[...,2]-.0)-.085],-1); t=np.linalg.norm(np.maximum(q,0),axis=-1)+np.minimum(q.max(-1),0)-.004; a=np.stack([np.abs(p[...,0]),p[...,1],np.abs(p[...,2])],-1); l=seg(a,(.085,.42,.055),(.115,.012,.085),.0135); l=np.maximum(l,-p[...,1]); b=np.minimum(seg(a,(.0,.17,.077),(.105,.17,.077),.009),seg(a,(.104,.22,0),(.104,.22,.07),.009)); return np.minimum(np.minimum(t,l),b)
    M=[('tray',tray,(-.15,-.02,-.12),(.15,.03,.12),.0032,3000),('pot',pot,(-.11,0,-.06),(.05,.12,.05),.0025,3500),('cup',cup,(.03,-.005,-.06),(.12,.05,.08),.0022,2500),('broom',broom,(-.09,-.29,-.06),(.09,.88,.06),.004,5000),('stool',stool,(-.15,-.01,-.12),(.15,.46,.12),.0045,3500)]
    wood,clay,straw=col(96,68,46),col(92,98,88),col(132,106,66)
    def pt(n,p,nn):
        g=noise(p[:,0]*14,p[:,1]*90 if n!='broom' else p[:,1]*6,p[:,2]*90)[:,None]; c={'tray':wood,'pot':clay,'cup':clay*1.15,'broom':wood,'stool':wood*.8}[n]; c=c*(.62+.6*g); f={k[0]:k[1] for k in M}[n]
        if n=='broom': a=np.arctan2(p[:,0],p[:,2]); s=(p[:,1]<.045)&(np.hypot(p[:,0],p[:,2])>.011); c=np.where(s[:,None],straw*(.45+.75*noise(a*16,p[:,1]*5,1.)[:,None])*(1-.7*(np.minimum(np.abs(p[:,1]-.01),np.abs(p[:,1]+.03))<.004))[:,None],c)
        return c*(.4+.6*ao(p,nn,[f]))
    with np.errstate(all='ignore'): return atlas([(k,*mesh(f,a,b,r,n),1.) for k,f,a,b,r,n in M],1024,pt),['tray','tray','tray','broom','stool']
# ---------- 姿勢求解 ----------
from posekit import *
def solve(q):
    """q：hp 髖位移、hr 髖旋轉、sp/ch/nk/hd 旋轉；wL/wR 手腕目標(世界)+pL/pR 手肘方向，或 uL,fL 直接給方向；hL=(指向,手背法線)；cL 手指彎曲 0..1；aL 腳踝目標、yL 腳尖外轉、tL 腳掌俯仰、oL 趾彎"""
    n=len(BN); R=[np.eye(3)]*n; P=[None]*n; loc=np.stack([np.eye(3)]*n); T=BP-np.where(np.array(PAR)[:,None]>=0,BP[np.array(PAR)],0); Sc=np.ones(n); I=np.eye(3)
    def setw(b,Rw): i=BI[b]; loc[i]=R[PAR[i]].T@Rw; R[i]=Rw; P[i]=P[PAR[i]]+R[PAR[i]]@T[i]
    P[0]=BP[0].astype(float); T=T.astype(float); T[BI['hips']]=T[BI['hips']]+np.array(q.get('hp',(0,0,0))); setw('hips',q.get('hr',I))
    for b,k in(('spine','sp'),('chest','ch'),('neck','nk'),('head','hd')): setw(b,R[PAR[BI[b]]]@E3(STOOP*dict(sp=.45,ch=.55,nk=-.30,hd=-.50)[k])@q.get(k,I))
    for s,k in((1,'L'),(-1,'R')):
        setw('clav'+k,R[BI['chest']]@q.get('k'+k,I)); i=BI['arm'+k]; A=P[PAR[i]]+R[PAR[i]]@T[i]; ad=MX(AD,s).astype(float); hn=MX(HN,s).astype(float); h0=np.cross(ad,[0,0,1.])
        if 'w'+k in q: m,e=two_bone(A,np.array(q['w'+k],float),UA,FA,np.array(q.get('p'+k,(s*.5,-.6,-.6)),float)); u,f=m-A,e-m
        else: C=R[BI['chest']]; u,f=C@np.array(q['u'+k],float),C@np.array(q['f'+k],float)
        u=u/np.linalg.norm(u); f=f/np.linalg.norm(f); h=np.cross(u,f); fb=np.cross(u,R[BI['chest']]@np.array([0,0,1.])); w=np.clip(np.linalg.norm(h)/.12,0,1); h=h/max(np.linalg.norm(h),1e-6)*w+fb/max(np.linalg.norm(fb),1e-6)*(1-w)
        setw('arm'+k,fr(u,h)@fr(ad,h0).T); setw('fore'+k,fr(f,h)@fr(ad,h0).T); Rf=R[BI['fore'+k]]
        if 'h'+k in q: hd,hb=[np.array(v,float) for v in q['h'+k]]; Rh=fr(hd,hb)@fr(ad,hn).T
        else: Rh=Rf@q.get('g'+k,I)
        rel=Rf.T@Rh; v=rel@hn; v=v-ad*(v@ad); hh=hn-ad*(hn@ad); tw=np.arctan2(np.cross(hh,v)@ad,hh@v); setw('twist'+k,Rf@axis_rot(ad,tw)); setw('hand'+k,Rh)
        c=q.get('c'+k,.18); bend=-np.cross(ad,hn)*1.   # 向掌心彎
        for j,(nm,*_) in enumerate(FING): g=q.get('x'+k,{}).get(nm,c*(1+.12*(j-1))) ; setw(nm+'1'+k,Rh@axis_rot(bend,g*1.35)); setw(nm+'2'+k,R[BI[nm+'1'+k]]@axis_rot(bend,g*1.65))
        t1=q.get('t'+'h'+k,c); up=norm(MX(from_arm(np.float32(TH[1]-TH[0]),V(0,0,0)),s)); setw('thumb1'+k,Rh@axis_rot(np.cross(up,-hn*.8+np.array([0,0,-1.])*.6),t1*.75)); setw('thumb2'+k,R[BI['thumb1'+k]]@axis_rot(np.cross(up,np.array([0,0,-1.])),t1*.8))
        i=BI['thigh'+k]; A=P[PAR[i]]+R[PAR[i]]@T[i]; an=np.array(q.get('a'+k,MX(AJ,s)),float); yw=np.radians(q.get('y'+k,8))*s; pole=np.array(q.get('m'+k,[np.sin(yw)+.02*s,0.02,np.cos(yw)]),float); kj,aj=MX(KJ,s).astype(float),MX(AJ,s).astype(float); hj=MX(HJ,s).astype(float); m,e=two_bone(A,an,np.linalg.norm(kj-hj),np.linalg.norm(aj-kj),pole); N=lambda d,p:np.cross(d,p); z=np.array([0,0,1.])
        d1,d2=(kj-hj),(aj-kj); setw('thigh'+k,fr(m-A,N(m-A,pole))@fr(d1,N(d1,z)).T); setw('shin'+k,fr(e-m,N(m-A,pole) if abs((e-m)@(m-A))>1e-9 else N(e-m,pole))@fr(d2,N(d1,z)).T); setw('foot'+k,ry(yw)@rx(np.radians(q.get('t'+k,0)))); setw('toe'+k,R[BI['foot'+k]]@rx(np.radians(q.get('o'+k,0))))
        i=BI['lid'+k]; T[i]=T[i]+np.array([0,0,.0135*0-.014*(1-q.get('bl',0))]); setw('lid'+k,R[BI['head']])
    for b in PROPB:
        i=BI[b]; pr=q.get(b)
        if pr is None: Sc[i]=.0001; setw(b,I)
        else: T[i]=np.array(pr[0],float)-BP[0]; setw(b,pr[1])
    if WEAR: WEAR.pose(q,BI,PAR,BP,R,P,setw)
    return loc,T,Sc,np.stack(R),np.stack(P)
