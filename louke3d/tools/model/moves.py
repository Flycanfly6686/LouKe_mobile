# 動作：每個動作是「時間 0..1 → 姿勢」的函式
# 用法：python moves.py 角色 暫存.pkl 輸出.glb
from rig import *
def K(*k):   # 週期性平滑關鍵值
    t=[a for a,_ in k]+[1+k[0][0]]; v=np.array([np.asarray(b,float) for _,b in k]+[np.asarray(k[0][1],float)]); f=CubicSpline(t,v,bc_type='periodic'); return lambda x:f((x-t[0])%1+t[0])
def E(*k):   # 一段段緩入緩出（不會超出關鍵值）
    t=np.array([a for a,_ in k]); v=np.array([np.asarray(b,float) for _,b in k])
    def f(x): i=int(np.clip(np.searchsorted(t,x,'right')-1,0,len(t)-2)); u=np.clip((x-t[i])/(t[i+1]-t[i]),0,1); u=u*u*(3-2*u); return v[i]*(1-u)+v[i+1]*u
    return f
s_=lambda x,p=0:np.sin(2*np.pi*(x+p)); GY=float(AJ[1]); blink=lambda t,*c:max([np.clip(1-abs(t-x)/.022,0,1)**.5 for x in c]+[0])
stand=lambda dx=0,dz=0:dict(aL=(.088+dx,GY,-.02+dz),aR=(-.092-dx,GY,-.02-dz),yL=12,yR=14)
down=lambda s,sw=0,out=.17,b=.25:dict(zip(('u'+s,'f'+s),((out*(1 if s=='L' else -1),-1,sw),((out*.25)*(1 if s=='L' else -1),-1,sw+b))))
def idle(t):
    b=s_(t*2); w=s_(t); q=dict(hp=(.010*w,-.006+.0015*b,0),hr=E3(0,1.5*w,-1.2*w),sp=E3(1+.6*b,0,1.*w),ch=E3(-1-1.*b,0,.6*w),nk=E3(3,0,0),hd=E3(-2+.6*b,7*K((0,0),(.2,.1),(.35,1.),(.55,.9),(.7,-.5),(.85,-.3))(t),1.5*w),bl=blink(t,.12,.47,.50,.80)); q.update(stand()); q.update(down('L',.03+.012*b)); q.update(down('R',.03+.012*b)); q.update(cL=.42,cR=.38,kL=E3(0,0,.8*b),kR=E3(0,0,-.8*b)); return q
def foot(p,A,st,lift,strike=-16,push=38):   # 步態：著地 0..st、擺動 st..1
    p%=1
    if p<st: u=p/st; z=A*(1-2*u); h=0; tp=strike*(1-sm(0,.16,u))+push*sm(.60,1,u)
    else: u=(p-st)/(1-st); z=-A+2*A*(u*u*(3-2*u)*.75+u*.25); h=lift*np.sin(np.pi*u)**1.1; tp=push*(1-sm(0,.45,u))+strike*sm(.5,1,u)
    return z,h+max(0,np.sin(np.radians(tp)))*.095,tp,(-push*.75*sm(.7,1,p/st) if p<st else -push*.75*(1-sm(0,.2,(p-st)/(1-st))))
def gait(t,A,st,lift,lean,arm,bob,drop,el,push=38,arms=True):
    q={}
    for k,s,o in(('L',1,0),('R',-1,.5)): z,h,tp,to=foot(t+o,A,st,lift,push=push); q['a'+k]=(s*.062,GY+h,z-.01); q['t'+k]=tp; q['o'+k]=to; q['y'+k]=5
    c=s_(t,.25); q.update(hp=(.010*s_(t,0),-drop+bob*np.cos(4*np.pi*(t-.02-.12)),0),hr=E3(lean*.35,7*c,-2.5*s_(t,0)),sp=E3(lean*.35,-5*c,1.5*s_(t,0)),ch=E3(lean*.3,-8*c,0),nk=E3(-lean*.3,3*c,0),hd=E3(-lean*.4,3.*c,0),bl=blink(t,.4))
    if arms:
        for k,s,o in(('L',1,-1),('R',-1,1)): g=o*c*arm; q['u'+k]=(s*.17,-1,g*.95+(-.10 if el>.6 else 0)); q['f'+k]=(-s*.04-(s*.22 if el>.6 else 0),-1+el*.95+max(0,g)*.25,g*.9+el+max(0,g)*.35); q['c'+k]=.45 if el<.6 else .95
    return q
walk=lambda t:gait(t,.205,.60,.045,4,.42,.012,.026,.22)
run=lambda t:gait(t,.30,.36,.15,15,.85,-.026,.045,.95,push=55)
def wave(t):
    a=E((0,0),(.14,1),(.86,1),(1,0))(t); w=np.sin(2*np.pi*t*5)*sm(.12,.2,t)*sm(.88,.8,t); q=idle(t); q.update(hr=E3(0,0,2*a),hp=(.012*a,-.006,0),ch=E3(-2,-6*a,4*a),hd=E3(-2,-4*a,-7*a),bl=blink(t,.3,.68)); u=np.array([-.17,-1,.03])*(1-a)+np.array([-.92,.18,.22])*a; f=np.array([-.04,-1,.28])*(1-a)+np.array([-.10-.36*w,1,.22])*a; f=f+np.array([-.7,0,.45])*4*a*(1-a); q.update(uR=u,fR=f,cR=.38*(1-a)+.04*a,kR=E3(0,0,-12*a))
    return q
def bow(t):   # 拱手作揖
    a=E((0,0),(.18,1),(.80,1),(1,0))(t); b=E((0,0),(.20,0),(.42,1),(.58,1),(.78,0),(1,0))(t); q=idle(0); q.update(bl=1. if .40<t<.60 else blink(t,.1),hp=(0,-.006-.01*b,-.055*b),hr=E3(20*b),sp=E3(16*b),ch=E3(13*b),nk=E3(3+9*b),hd=E3(-2+9*b)); C=E3(49*b); O=np.array([0,.20,-.008])+q['hp']; F=lambda v:O+C@(np.array(v,float)-[0,.20,-.008])
    r=solve(idle(0)); 
    for k,s in(('L',1),('R',-1)): w0=r[4][BI['hand'+k]]; w1=F((s*.050,.50,.205)); m=w0*(1-a)+w1*a+np.array([s*.07,0,.09])*4*a*(1-a)*.6; q.pop('u'+k); q.pop('f'+k); q['w'+k]=m; q['p'+k]=(s*.9,-.55,-.15); hd=np.array([-s*.72,.42,.35]) if s>0 else np.array([.62,.48,.42]); R0=r[3][BI['hand'+k]]; d0=R0@MX(AD,s); n0=R0@MX(HN,s); n1=C@np.array([s*.25,.1,.95]); q['h'+k]=(d0*(1-a)+C@hd*a,n0*(1-a)+n1*a); q['c'+k]=.4*(1-a)+(.35 if s>0 else .95)*a
    return q
def carry(t):
    q=gait(t,.185,.62,.04,1,0,.009,.024,.2,arms=False); q['ch']=E3(-3,-3*s_(t,.25),0); y=.405+.005*np.cos(4*np.pi*t); q['tray']=((0,y+.022,.275),E3(1.2*s_(t*2),0,1.5*s_(t)))
    for k,s in(('L',1),('R',-1)): q['w'+k]=(s*.118,y-.008,.175); q['p'+k]=(s*.55,-.8,-.35); q['h'+k]=((-s*.30,.05,1),(0,-1,.05)); q['c'+k]=.08; q['th'+k]=.3
    return q
def sweep(t):
    a=np.sin(2*np.pi*t); c=np.cos(2*np.pi*t); q=dict(hp=(.018*a,-.035,-.01),hr=E3(9,9*a,0),sp=E3(9,9*a,0),ch=E3(8,8*a,0),nk=E3(6,-6*a,0),hd=E3(9,-8*a,0),bl=blink(t,.5)); q.update(stand(.02,.05)); top=np.array([-.03+.035*a,.545,.17]); bot=np.array([.05+.235*a,-.585+.05*max(0,c)**2,.36+.03*c]); d=top-bot; L=np.linalg.norm(d); d=d/L; x=np.cross(d,[0,0,1.]); x/=np.linalg.norm(x); Rb=np.stack([x,d,np.cross(x,d)],1)@ry(.5*a); o=bot+d*.27; q['broom']=(o,Rb)
    for k,s,l in(('R',-1,.70),('L',1,.44)): g=o+d*l; hd=np.array([-s*.75,-.05,.62]); hd=hd-d*(hd@d); hd/=np.linalg.norm(hd); nb=np.cross(hd,d)*(-s); nb=nb if nb@np.array([s*.6,0,.8])>0 else -nb; q['w'+k]=g-hd*.050+nb*.020; q['p'+k]=(s*.8,-.7,-.2); q['h'+k]=(hd,nb); q['c'+k]=1.0; q['th'+k]=.9
    return q
def sit(t):
    b=s_(t*2); w=s_(t); h=.425-.6; q=dict(hp=(0,h+.088-.20+.018,-.02),hr=E3(-4),sp=E3(4+.8*b),ch=E3(3-1.2*b,0,0),nk=E3(3),hd=E3(-1+.8*b,9*w,2*w),bl=blink(t,.2,.62,.66),aL=(.098,GY,.262),aR=(-.10,GY,.245),yL=10,yR=12,stool=((0,-.6,-.012),np.eye(3)))
    for k,s in(('L',1),('R',-1)): q['w'+k]=(s*.112,-.072+.0015*b,.165); q['p'+k]=(s*.9,-.1,-.6); q['h'+k]=((-s*.10,-.12,1),(s*.12,1,.1)); q['c'+k]=.30
    return q
def fight(t):
    pr=E((0,0),(.08,-.25),(.15,1),(.21,1),(.31,0),(1,0))(t); pl=E((0,0),(.27,0),(.32,-.25),(.39,1),(.45,1),(.55,0),(1,0))(t); kk=E((0,0),(.57,0),(.66,.55),(.73,1),(.78,1),(.88,.3),(.97,0),(1,0))(t); n=s_(t*4)*(1-kk); tw=26*pr-26*pl
    q=dict(hp=(.02*kk+.0,-.050+.006*n+.03*kk,.035*pr+.03*pl-.03*kk),hr=E3(4-9*kk,18+tw*.45-30*kk,0),sp=E3(4-7*kk,tw*.35,0),ch=E3(4,tw*.45,0),nk=E3(0,-6-tw*.4,0),hd=E3(-3,-8-tw*.5+22*kk,0),bl=0,aL=(.085,GY,.125),yL=2,yR=32,tR=0,kR=E3(0,14*max(pr,0),0),kL=E3(0,-14*max(pl,0),0)); f0=np.array([-.10,GY,-.15]); k1=np.array([-.05,.02,.10]); k2=np.array([-.02,.23,.62]); u=kk; q['aR']=f0*(1-u)**2+2*u*(1-u)*k1*1.0+k2*u*u if u>0 else f0; q['tR']=-38*sm(.4,.9,u)+30*4*u*(1-u)*(u<.5); q['yR']=32*(1-u)
    gR=np.array([-.065,.555,.165]); gL=np.array([.075,.565,.215]); xR=np.array([.0,.575,.60]); xL=np.array([.02,.58,.56]); q['wR']=gR+(xR-gR)*pr; q['wL']=gL+(xL-gL)*pl
    for k,s,p in(('L',1,pl),('R',-1,pr)): e=np.clip(p,0,1); q['p'+k]=(s*.55,-.8,-.1); q['h'+k]=(np.array([-s*.25,.75,.55])*(1-e)+np.array([0,.02,1.])*e,np.array([s*.75,-.1,.6])*(1-e)+np.array([s*.15,1,0.])*e); q['c'+k]=1.05; q['th'+k]=1.
    return q
def jump(t):
    c=E((0,0),(.22,1),(.34,0),(.66,0),(.76,.85),(1,0))(t); u=np.clip((t-.34)/.32,0,1); air=4*u*(1-u); h=.30*air; ar=E((0,0),(.20,-.6),(.50,1),(.58,1),(.88,0),(1,0))(t); q=dict(hp=(0,-.006-.15*c+h,-.045*c),hr=E3(20*c),sp=E3(12*c-4*air),ch=E3(6*c-5*air),nk=E3(-10*c),hd=E3(-14*c-4*air),bl=blink(t,.2,.78)); lg=.12*air
    for k,s in(('L',1),('R',-1)): q['a'+k]=(s*.088,GY+h+(.10 if s>0 else .04)*air+(0 if u in(0,1) else .035),-.02-(.10 if s>0 else -.02)*air); q['t'+k]=34*air**.5 if 0<u<1 else 0; q['y'+k]=10; m=max(ar,0); q['u'+k]=(s*(.17+.65*m+2.4*m*(1-m)),-1+1.75*m,.03+.7*min(ar,0)+.15*m); q['f'+k]=(s*(.04+.60*m+2.4*m*(1-m)),-1+1.85*m,.28+.12*m); q['c'+k]=.4-.3*m
    return q
MOVES=[('idle',idle,5.),('walk',walk,1.02),('run',run,.62),('wave',wave,2.8),('bow',bow,3.6),('carry',carry,1.1),('sweep',sweep,1.9),('sit',sit,5.),('fight',fight,2.6),('jump',jump,1.35)]
if WEAR: MOVES=WEAR.moves(globals())
def clip(f,L):   # 整段動作逐格求解，再加上裙襬、頭髮的物理
    n=max(8,round(L*30)); fs=[list(solve(f(k/n))) for k in range(n+1)]
    if WEAR: WEAR.simulate(fs,L/n,BI,PAR,BP)
    return fs
def skinned(P,N,J,W,R,X,Sc):  # 預覽用：線性混合蒙皮
    A=R*Sc[:,None,None]; o=np.zeros_like(P,float); nn=np.zeros_like(P,float)
    for k in range(4): j=J[:,k]; w=W[:,k:k+1]; o+=w*(np.einsum('nij,nj->ni',A[j],P-BP[j])+X[j]); nn+=w*np.einsum('nij,nj->ni',R[j],N)
    return o.astype(np.float32),norm(nn).astype(np.float32)
def assemble(pk):
    D=pickle.load(open(pk,'rb')); G=[]
    for g in('skin','cloth'):
        nm,P,F,N,uv,vp,img=D[g]; W=np.zeros((len(P),len(BN)),np.float32)
        for i,k in enumerate(nm): m=vp==i; W[m]=weights(k,P[m])
        G.append((g,big(P,W),F,N,uv,*top4(W),img))
    V_,F,N,U,T=D['hair']; W=weights('hair',V_); G.append(('hair',big(V_,W),F,N,U,*top4(W),T)); (P,F,N,uv,vp,img),own=props(); W=np.zeros((len(P),len(BN)),np.float32)
    for i,k in enumerate(own): m=vp==i; W[m]=weights(k,P[m])
    off=np.float32([[0,0,0]]); sb=np.isin(vp,[i for i,k in enumerate(own) if k=='stool']); P=P.copy(); P[sb]+=V(0,-.6,0); G.append(('props',P,F,N,uv,*top4(W),img)); return G
def export(G,out):
    g=Glb(); g.j['nodes']=[dict(name=CHAR,children=[1])]; par=np.array(PAR); T=(BP-np.where(par[:,None]>=0,BP[par],0)).astype(np.float32); sh=np.float32([0,.6,0]); T[0]=(BP[0]+sh)
    for i,n in enumerate(BN): t=T[i]-(V(0,0,.014) if n[:3]=='lid' else 0); d=dict(name=n,translation=(t*S0).tolist(),**(dict(scale=[.0001]*3) if n in PROPB else {})); c=[j+1 for j in range(len(BN)) if PAR[j]==i]; g.j['nodes'].append({**d,**({'children':c} if c else {})})
    ibm=np.stack([np.eye(4,dtype=np.float32)]*len(BN)); ibm[:,3,:3]=-(BP+sh)*S0; g.j['skins'].append(dict(joints=[i+1 for i in range(len(BN))],skeleton=1,inverseBindMatrices=g.acc(ibm.reshape(-1,16))))
    pr=[g.prim((P+sh)*S0,F,N,uv,g.mat(n,img,.82 if n!='hair' else .6,n=='hair'),J,W) for n,P,F,N,uv,J,W,img in G]; g.j['meshes'].append(dict(name=CHAR,primitives=pr)); g.j['nodes'].append(dict(name=CHAR+'_mesh',mesh=0,skin=0)); g.j['scenes'][0]['nodes']=[0,len(g.j['nodes'])-1]
    for nm,f,L in MOVES:
        n=max(8,round(L*30)); ts=np.linspace(0,L,n+1,dtype=np.float32); Q=[];TT=[];SS=[]
        for loc,Tq,Sc,_,_ in clip(f,L): Q.append(qmat(loc)); TT.append(Tq); SS.append(Sc)
        Q=np.stack(Q); TT=np.stack(TT).astype(np.float32); SS=np.stack(SS).astype(np.float32); sg=np.sign((Q[1:]*Q[:-1]).sum(-1)); sg[sg==0]=1; Q[1:]*=np.cumprod(sg,0)[...,None].astype(np.float32); ta=g.acc(ts,mm=True); one=g.acc(ts[[0,-1]],mm=True); sa=[];ch=[]
        def tr(i,path,v):
            c=np.abs(v-v[:1]).max()<1e-5; sa.append(dict(input=one if c else ta,output=g.acc(np.ascontiguousarray(v[[0,-1]] if c else v)),interpolation='LINEAR')); ch.append(dict(sampler=len(sa)-1,target=dict(node=i+1,path=path)))
        for i,b in enumerate(BN):
            if i: tr(i,'rotation',Q[:,i])
            if b in('hips','lidL','lidR')+tuple(PROPB) or b[:2]=='sk': tr(i,'translation',TT[:,i]*S0)
            if b in PROPB: tr(i,'scale',np.repeat(SS[:,i,None],3,1))
        g.j['animations'].append(dict(name=nm,samplers=sa,channels=ch))
    g.save(out)
if __name__=='__main__': G=assemble(sys.argv[2]); export(G,sys.argv[3]); print('面數',sum(len(x[2]) for x in G),'骨頭',len(BN),'檔案 MB',round(os.path.getsize(sys.argv[3])/1e6,2))
