# 會擺動的布與頭髮（各角色共用）：裙骨 10 欄 × 2 節、袖子朝下的滾轉、長髮擺動。先逐格算好，再存進動作
from body import *
from posekit import *
from scipy.spatial.transform import Rotation
FL=(.17,.26,.36)   # 坐低時裙襬往外攤的上限（上節、下節，弧度），其餘往上堆；第三個是堆在上節的比例
NC=10; HI=1.46; YA,YB,YC=.24,-.16,-.585; TH_=np.arange(NC)*2*np.pi/NC; DIR=np.stack([np.sin(TH_),0*TH_,np.cos(TH_)],1)
def setup(SK,wear,yc=-.585,sleeves=True,hair=(),worn=()):
    global YB,SHORT; SHORT=yc>-.30; YB=(YA+yc)/2 if SHORT else -.16
    """SK 裙面；wear 角色的 *_wear 模組字典；hair：(骨名, 父骨, 位置, 擺法)；worn：(道具, 父骨, 位移, 旋轉) 平時掛在身上的道具"""
    global SK_,YC,RAD,RINGS,BONES,HAIRB,WORN,AD,HN,SH,EL; import body; AD,HN,SH,EL=body.AD,body.HN,body.SH,body.EL; SK_,YC,HAIRB,WORN=SK,yc,hair,worn; RAD=np.array([[rad(y,k) for y in(YA,YB,YC+.01)] for k in range(NC)]); RINGS=np.stack([DIR*RAD[:,[j]]+[0,y,0] for j,y in enumerate((YA,YB,YC))],1)
    BONES=[(f'sk{k}a','hips',RINGS[k,0]) for k in range(NC)]+[(f'sk{k}b',f'sk{k}a',RINGS[k,1]) for k in range(NC)]+[(n,p,x) for n,p,x,_ in hair]
    if sleeves: BONES+=[b for s,k in((1,'L'),(-1,'R')) for b in((f'sup{k}','arm'+k,SH*np.float32([s,1,1])),(f'cuff{k}','fore'+k,EL*np.float32([s,1,1])))]
    wear.update(BONES=BONES,pose=pose,simulate=simulate)
def rad(y,k): D=DIR[k]; t=np.linspace(0,.4,801)[:,None]; P=(D*t+[0,y,0]).astype(np.float32); return float(t[np.argmax(SK_(P)>0),0])
def cloth_w(p,put,ch0=.44,ch1=.52):   # 身上所有衣料共用的權重：胸、腰、髖、裙骨
    x,y,z=p.T; ch=sm(ch0,ch1,y); hp=1-sm(.27,.42,y); bw=min(.12,(YA-YB)*.45); a=sm(.27,.13,y); b=a*sm(YB+bw,YB-bw,y); put('chest',ch); put('spine',(1-ch)*(1-hp)); put('hips',(1-ch)*hp*(1-a)); t=(np.arctan2(x,z)%(2*np.pi))/(2*np.pi/NC); i=np.floor(t).astype(int)%NC; f=sm(0,1,t-np.floor(t))
    for k in range(NC): w=np.where(i==k,1-f,0)+np.where((i+1)%NC==k,f,0); put(f'sk{k}a',w*(a-b)); put(f'sk{k}b',w*b)
def legs_w(p,put):
    x,y,z=p.T; t=sm(.215,.07,y); w=.0015+.05*sm(-.02,.16,y); sd=sm(-w,w,x); kn=sm(-.155,-.245,y); put('hips',1-t)
    for k,m in(('L',sd),('R',1-sd)): put('thigh'+k,t*m*(1-kn)); put('shin'+k,t*m*kn)
def pose(q,BI,PAR,BP,R,P,setw):   # 袖子的滾轉：不管手怎麼轉，袖底永遠朝下
    g=np.array([0,-1.,0]); Rc=R[BI['chest']]
    for s,k in((1,'L'),(-1,'R')) if 'supL' in BI else ():
        m=np.array([s,1.,1.]); ad=AD.astype(float)*m; dn=-HN.astype(float)*m; u=R[BI['arm'+k]]@ad; f=R[BI['fore'+k]]@ad
        def roll(ax,d0): t=g-ax*(g@ax); t=t+.30*d0; t=t-ax*(t@ax); return t/max(np.linalg.norm(t),1e-6)
        M=minrot(Rc@ad,u); d0=M@(Rc@dn); d1=roll(u,d0); d2=roll(f,minrot(u,f)@d1); A=np.stack([ad,dn,np.cross(ad,dn)],1)
        for b,ax,d in(('sup'+k,u,d1),('cuff'+k,f,d2)): setw(b,np.stack([ax,d,np.cross(ax,d)],1)@A.T)
    for n,p_,_ in BONES:
        if P[BI[n]] is None: setw(n,R[BI[p_]])
def spring(tg,lo,dt,w,z,hi=1.5,loops=3):   # 帶下限的彈簧，跑幾圈直到首尾一致
    N=len(tg)-1; x=tg[0].copy(); v=0*x; out=np.zeros_like(tg); sub=4; h=dt/sub
    for lp in range(loops):
        for k in range(N+1):
            out[k]=x
            if k==N: break
            for j in range(1,sub+1): e=j/sub; T=tg[k]*(1-e)+tg[k+1]*e; Lm=lo[k]*(1-e)+lo[k+1]*e; v=v+h*(w*w*(T-x)-2*z*w*v); x=x+h*v; c=x<Lm; v=np.where(c,np.maximum(v,0),v); x=np.clip(np.maximum(x,Lm),None,hi)
    d=out[N]-out[0]; r=np.linspace(0,1,N+1).reshape((-1,)+(1,)*(tg.ndim-1)); out=out-d*r**3; out[N]=out[0]; return out
yaw_of=lambda R:np.arctan2(R[0,2],R[2,2])
def simulate(fs,dt,BI,PAR,BP):
    N=len(fs); L1=np.linalg.norm(RINGS[:,1]-RINGS[:,0],axis=1); L2=np.linalg.norm(RINGS[:,2]-RINGS[:,1],axis=1); r1=np.arcsin((RAD[:,1]-RAD[:,0])/L1); r2=np.arcsin((RAD[:,2]-RAD[:,1])/L2)
    Y=np.unwrap([yaw_of(f[3][BI['hips']]) for f in fs]); om=np.gradient(Y,dt) if N>2 else 0*Y; lo1=np.zeros((N,NC)); t1=np.zeros((N,NC)); ank=np.zeros((N,NC)); A0=np.zeros((N,NC,3)); DD=np.zeros((N,NC,3))
    hv=np.gradient(np.stack([f[4][BI['hips']] for f in fs]),dt,axis=0)
    for i,f in enumerate(fs):
        R,P=f[3],f[4]; h=BI['hips']; W=ry(Y[i]); D=DIR@W.T; DD[i]=D; A=P[h]+(RINGS[:,0]-BP[h])@R[h].T; A0[i]=A; need=np.full(NC,-9.); an=np.full(NC,-9.)
        for k in 'LR':
            H,Kn,An,To=P[BI['thigh'+k]],P[BI['shin'+k]],P[BI['foot'+k]],P[BI['toe'+k]]
            for u in(.35,.6,.8,.9,1.): X=H+(Kn-H)*u; r=((X-A)*D).sum(1); dr=A[:,1]-X[1]; ds=np.hypot(r,dr); lat=np.linalg.norm((X-A)-r[:,None]*D-np.array([0,1.,0])*(X-A)[:,1:2],axis=1); th=np.arctan2(r,dr)+np.arcsin(np.clip((.088 if SHORT else .066)/ds,0,.95)); need=np.maximum(need,np.where((r>-.02)&(lat<.16),th,-9))
            for u in(.5,1.): X=Kn+(An-Kn)*u; an=np.maximum(an,((X-P[h])*D).sum(1)+.05*(1 if u<1 else 1.1))
            an=np.maximum(an,((To-P[h])*D).sum(1)+.055)
        lo1[i]=np.clip(need,0,HI); ank[i]=an
        tilt=np.arcsin(np.clip((R[h]@np.array([0,1.,0]))@D.T,-1,1)); fl=.030*np.minimum(np.abs(om[i]),7)**1.25; t1[i]=r1-.0*tilt+fl-.10*(hv[i]*D).sum(1)
    ank=ank*0-9 if SHORT else ank; H=A0[:,:,1]+.594-(0 if SHORT else .62*max(0,YC+.56)); short=np.maximum(0,np.cos(r1)*L1+np.cos(r2)*L2-H); lo1=np.maximum(lo1,np.where(short>0,np.minimum(FL[0]*sm(0,.24,short),np.arccos(np.clip(np.cos(r1)-.35*short/L1,0,1))),0))   # 坐下、蹲低時裙襬會碰地：先往外攤，剩下的往上收
    s=lambda a:a*.5+.25*(np.roll(a,1,1)+np.roll(a,-1,1)); lo1=np.maximum(lo1,s(lo1)*.92); t1=np.maximum(t1,s(np.maximum(t1,lo1))*.97); a1=spring(t1,lo1,dt,11.,.55,HI+.04)
    hx=np.array([[((A0[i,c]-fs[i][4][BI['hips']])@DD[i,c]) for c in range(NC)] for i in range(N)])+np.sin(a1)*L1; lo2=np.arcsin(np.clip((ank-hx)/L2,-.35,.98)); fold=sm(.45,1.1,a1); t2=(r2+(a1-r1)*.55)*(1-fold)+.03*fold; lo2=np.maximum(lo2,np.clip(lo1-.12,0,None) if SHORT else -.35); fold=fold*(not SHORT); t2=np.where(SHORT,np.maximum(r2,lo1),t2); lo2=np.maximum(lo2,np.minimum(FL[1]*sm(0,.24,short),np.where(short>0,np.arccos(np.clip((H-np.cos(a1)*L1)/L2,0,1)),-.35))); a2=spring(np.maximum(t2,lo2),lo2,dt,8.,.42); up=np.maximum(0,np.cos(a1)*L1+np.cos(a2)*L2-H)
    # 頭髮：後髮兩節、前側左右各一節，朝重力方向擺，但不穿進背與胸
    nh=len(HAIRB); hp=np.zeros((N,nh,2)); hi_=np.array([dict(back=.05,back2=.05,tail=.25).get(m,9.) for *_,m in HAIRB]); lw_=np.array([-.05 if m=='front' else -9. for *_,m in HAIRB]); av=np.gradient(np.gradient(np.stack([f[4][BI['head']] for f in fs]),dt,axis=0),dt,axis=0)
    for i,f in enumerate(fs):
        Rc=f[3][BI['chest']]; Rh=f[3][BI['head']]; G0=np.array([0,-1.,0])-.05*np.clip(av[i],-6,6); sw=.10*np.clip(om[i],-5,5)
        for j,(*_,m) in enumerate(HAIRB): gd=(Rh if m=='tail' else Rc).T@G0; px=np.arctan2(gd[2],-gd[1]); pz=np.arctan2(gd[0],-gd[1]); hp[i,j]=dict(back=[min(px,.02)*.9,pz*.8-sw],back2=[min(px,.03),pz-sw*1.3],front=[max(px,-.02),pz-sw],tail=[min(px*.8,.20),pz*.8-sw*1.3])[m]
    if nh: hs=spring(hp,np.full_like(hp,-1.2),dt,8.,.40); hs[:,:,0]=np.clip(hs[:,:,0],lw_,hi_)
    for i,f in enumerate(fs):
        loc,T,Sc,R,P=f
        def setw(b,Rw): j=BI[b]; pj=PAR[j]; loc[j]=R[pj].T@Rw; R[j]=Rw; P[j]=P[pj]+R[pj]@T[j]
        W=ry(Y[i])
        def lift(b,h): j=BI[b]; pj=PAR[j]; T[j]=BP[j]-BP[pj]+R[pj].T@np.array([0,h,0])
        for k in range(NC): ax_=np.cross([0,-1.,0],DD[i,k]); lift(f'sk{k}a',FL[2]*up[i,k]); setw(f'sk{k}a',axis_rot(ax_,a1[i,k]-r1[k])@W); lift(f'sk{k}b',(1-FL[2])*up[i,k]); setw(f'sk{k}b',axis_rot(ax_,a2[i,k]-r2[k])@W)
        Rc=R[BI['chest']]; Rh=R[BI['head']]; half=Rc@axis_rot(*(lambda v:(v/max(np.linalg.norm(v),1e-9),np.linalg.norm(v)*.45))(Rotation.from_matrix(Rc.T@Rh).as_rotvec()))
        hg=lambda th,tz:rx(-th)@rz(tz)
        for j,(b,_,_,m) in enumerate(HAIRB): setw(b,dict(back=half,front=half,back2=Rc,tail=Rh)[m]@hg(*hs[i,j]))
        for b,pa,o,r in WORN:
            j=BI[b]
            if Sc[j]<.01: Sc[j]=1.; Rp=R[BI[pa]]; R[j]=Rp@r; loc[j]=R[j]; P[j]=P[BI[pa]]+Rp@(np.array(o,float)-BP[BI[pa]]); T[j]=P[j]-BP[0]
