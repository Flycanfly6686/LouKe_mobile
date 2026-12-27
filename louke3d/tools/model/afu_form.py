# 阿福的形體：全部用距離函數雕成。單位：立繪高度＝1，x 向角色左手邊（畫面右），y 向上，z 向前；立繪下緣 y=0，地面 y=-.6
from sculpt import *
G=lambda x,y,cx,cy,sx,sy:np.exp(-((x-cx)/sx)**2-((y-cy)/sy)**2)
# ---- 頭 ----
HEAD=Loft([(.929,.012,.0,-.03),(.918,.04,.034,-.062),(.90,.058,.058,-.087),(.875,.0705,.0745,-.104),(.845,.0765,.0835,-.113),(.815,.078,.0855,-.116),(.79,.0768,.0815,-.113),(.765,.0745,.082,-.104),(.7425,.0685,.0835,-.092),(.725,.060,.0835,-.08),(.708,.0495,.0805,-.07),(.693,.0385,.0785,-.06),(.6785,.026,.071,-.05),(.668,.012,.055,-.04)],n=2.25,zc=-.012)
def face_dz(p):   # 五官：在正面深度上加減
    x,y=np.abs(p[...,0]),p[...,1]; cut=sm(.7385,.7465,y)
    d=.0150*G(x,y,0,.7535,.0115,.0115)*cut+.0085*G(x,y,0,.775,.0085,.021)+.0075*G(x,y,.0105,.7490,.0065,.0065)*sm(.7385,.744,y)-.004*G(x,y,.0062,.7415,.0035,.0025)
    d+=-.0115*G(x,y,.0405,.7935,.021,.0115)+.0085*G(x,y,.041,.7915,.0155,.0085)+.0035*G(x,y,.04,.8145,.026,.007)-.004*G(x,y,0,.797,.012,.01)
    d+=.0055*G(x,y,.047,.757,.02,.014)+.0035*G(x,y,0,.727,.034,.018)+.0014*G(x,y,0,.7358,.026,.0032)+.0026*G(x,y,0,.7135,.02,.005)-.0016*G(x,y,0,.727,.026,.0042)-.003*G(x,y,.0385,.7315,.0045,.005)-.0022*G(x,y,0,.7045,.018,.0045)+.0035*G(x,y,0,.690,.016,.010)
    return d
EAR=lambda p:_ear(p)
def _ear(p):
    q=np.stack([np.abs(p[...,0])-.0775,p[...,1]-.768,p[...,2]+.022],-1); c,s=np.cos(.45),np.sin(.45); a=np.stack([q[...,0]*c+q[...,2]*s*1.,q[...,1]-.25*q[...,2],-q[...,0]*s+q[...,2]*c],-1)
    e=ell(a,(.004,0,0),(.0085,.0275,.0165)); h=ell(a,(.0125,.003,.002),(.0085,.0185,.0095)); lobe=ell(a,(.002,-.022,.004),(.006,.009,.008)); return smax(smin(e,lobe,.006),-h,.004)
def skull(p,dz=True): return HEAD(p,face_dz(p) if dz else 0)
def head(p):
    x,y,z=p[...,0],p[...,1],p[...,2]; d=skull(p); jaw=(.679-y)+np.clip(.055-z,0,.2)*.56+(np.abs(x)*.12); d=smax(d,jaw*.86,.014)
    neck=seg(p,(0,.735,-.038),(0,.60,-.03),.0425,.048); sc=np.minimum(seg(p*[1,1,1],(.034,.70,-.035),(.013,.603,.012),.012),seg(p,(-.034,.70,-.035),(-.013,.603,.012),.012)); neck=smin(neck,sc,.016); neck=smin(neck,ell(p,(0,.70,.0),(.012,.01,.014)),.02)
    chest=ell(p,(0,.535,-.012),(.118,.092,.07)); neck=smin(neck,chest,.035); col=np.minimum(seg(p,(.014,.606,.028),(.10,.617,.0),.007),seg(p,(-.014,.606,.028),(-.10,.617,.0),.007)); neck=smin(neck,col,.014)
    return smin(smin(d,neck,.010),_ear(p),.005)
# ---- 手臂（局部座標：l 沿手臂、s 往拇指側＝前、h 手背側）----
SH=np.float32([.132,.602,-.012]); AD=norm(np.float32([.70,-.714,0.])); UA,FA=.232,.205; EL=SH+AD*UA; WR=EL+AD*FA; HN=np.float32([.714,.70,0.])
FING=[('index',.0165,.0455,.0074),('middle',.0055,.0510,.0076),('ring',-.0057,.0465,.0073),('pinky',-.0163,.0375,.0064)]
def finger_pts(s0,L,spread):
    P=[np.float32([.0495-abs(s0-.004)*.3,s0,.0015])]; a=-.10
    for k,b in((.46,-.13),(.30,-.2),(.24,-.16)): d=np.float32([np.cos(a),spread,np.sin(a)]); P.append(P[-1]+d*L*k*1.06); a+=b
    return P
FP={n:finger_pts(s,L,s*3.2) for n,s,L,r in FING}; TH=[np.float32(v) for v in((.008,.014,-.003),(.030,.0335,-.008),(.0475,.0415,-.012),(.0625,.0455,-.0155))]
def hand(p):      # 原點在手腕
    l,s,h=p[...,0],p[...,1],p[...,2]; w=.0135+.0065*sm(-.005,.035,l)-.002*sm(.04,.056,l); q=np.stack([np.abs(l-.022)-.0225+np.abs(s+.002)**2*14,np.abs(s)-w,np.abs(h)-.0035],-1); palm=np.linalg.norm(np.maximum(q,0),axis=-1)+np.minimum(q.max(-1),0)-.0095
    palm=smin(palm,ell(p,(.021,.0155,-.008),(.021,.011,.009)),.008); palm=smin(palm,ell(p,(.022,-.0155,-.007),(.022,.009,.008)),.008); fs=None
    for n,_,L,r in FING:
        a=FP[n]; f=smin(smin(seg(p,a[0],a[1],r*1.08,r*.98),seg(p,a[1],a[2],r*.98,r*.92),.002),seg(p,a[2],a[3],r*.92,r*.78),.002); f=smin(f,np.linalg.norm(p-a[1]-[0,0,.0008],axis=-1)-r*.985,.002); fs=f if fs is None else np.minimum(fs,f)
        palm=smin(palm,np.linalg.norm(p-a[0]-np.float32([0,0,.0035]),axis=-1)-.0062,.006)
    t=smin(smin(seg(p,TH[0],TH[1],.0115,.0092),seg(p,TH[1],TH[2],.0090,.0083),.003),seg(p,TH[2],TH[3],.0084,.0066),.002)
    return smin(smin(palm,fs,.007),t,.009)
def forearm(p):   # 原點在手肘
    q=p*np.float32([1,1,1.12]); d=smin(seg(q,(-.02,0,0),(.07,.002,.0),.030,.0315),seg(q,(.07,.002,0),(.20,0,0),.0315,.0195),.02); d=smin(d,np.linalg.norm(p-np.float32([.192,-.012,.010]),axis=-1)-.0075,.012); return smin(d,hand(p-np.float32([FA,0,0])),.014)
def to_arm(p,o): q=p-o; return np.stack([q@AD,q[...,2],q@HN],-1)
def from_arm(q,o): return o+q[...,:1]*AD+q[...,1:2]*np.float32([0,0,1])+q[...,2:]*HN
# ---- 衣服 ----
BODY=Loft([(.665,.052,.018,-.075),(.645,.062,.03,-.084),(.62,.088,.045,-.09),(.595,.112,.058,-.093),(.56,.126,.071,-.095),(.51,.1285,.079,-.093),(.45,.1235,.0785,-.084),(.39,.1185,.075,-.077),(.335,.1165,.0725,-.075),(.285,.1165,.0725,-.076),(.24,.128,.081,-.088),(.18,.150,.094,-.102),(.11,.170,.104,-.112),(.045,.186,.112,-.12),(.0,.196,.117,-.125)],n=2.35,zc=-.008)
def folds_body(p):   # 摺痕：回傳 0..1，越接近 1 是越深的摺
    x,y,z=p[...,0],p[...,1],p[...,2]; a=np.arctan2(x,z+.008); up=ridge(noise(x*17+y*9+3,y*5,z*13))**3*sm(.52,.33,y)*sm(.30,.33,y); dia=ridge(noise(np.abs(x)*9-y*16+7,y*5+x*3,z*6+20))**5*sm(.33,.42,y)*.8*sm(.62,.56,y)
    low=ridge(noise(a*4.6+11,y*2.2+a*.4,5.5))**2.2*sm(.27,.16,y); return np.clip(np.maximum(np.maximum(up,dia),low),0,1)
HEM=lambda p:.052+.012*(noise(np.arctan2(p[...,0],p[...,2])*5,3.3,1.)-.5)+.02*(ridge(noise(np.arctan2(p[...,0],p[...,2])*9,1.3,1.))>.9)
def arm_tl(p): q=np.stack([np.abs(p[...,0]),p[...,1],p[...,2]],-1); return to_arm(q,SH)
def folds_arm(p):
    q=arm_tl(p); l=q[...,0]; a=np.arctan2(q[...,2],q[...,1]); s=np.sign(p[...,0])*3; n1=ridge(noise(l*34+np.sin(a+s)*1.7,np.cos(a)*1.3+s,np.sin(a)*1.3))**3; k=np.exp(-((l-UA)/.055)**2)+.55*np.exp(-((l-.05)/.05)**2)+.75*sm(.25,.30,l); return np.clip(n1*k,0,1)
CUFF=UA+.085
def torso0(p): d=BODY(p); t=np.minimum(seg(p,(.02,.632,-.036),(.12,.606,-.014),.036,.042),seg(p,(-.02,.632,-.036),(-.12,.606,-.014),.036,.042)); return smin(d,t,.03)
def sleeve0(p):
    q=arm_tl(p); l=q[...,0]; r=np.interp(l,[-.09,-.05,0,.06,.15,UA,UA+.05,CUFF],[.012,.036,.0485,.0495,.0445,.0465,.050,.049]).astype(np.float32); rr=np.sqrt(q[...,1]**2+(q[...,2]*1.04)**2); return np.maximum(np.maximum(rr-r,(-.09-l)),l-CUFF)
def cloth0(p): return smin(torso0(p),sleeve0(p),.036)
_L=lambda pts:np.float32(pts)
def lapel_curve(side):  # 衣襟：後領 → 肩頸 → 胸前；上層一路斜到腰
    P=[(0,.668,-.082),(.034,.668,-.07),(.055,.660,-.036),(.052,.640,.006),(.040,.606,.044),(.018,.556,.067),(-.012,.497,.076),(-.046,.42,.075),(-.078,.335,.066)] if side>0 else [(0,.668,-.082),(-.034,.668,-.07),(-.055,.660,-.036),(-.052,.640,.006),(-.040,.606,.044),(-.020,.556,.067),(.0,.512,.075)]
    return smooth_pts(P,30)
LC=lapel_curve(1),lapel_curve(-1)
def vneck(p):  # 領口露出胸口的範圍（正值＝挖掉）
    x,y=p[...,0],p[...,1]; r=np.interp(y,[.497,.556,.606,.64,.67],[-.012,.018,.040,.052,.055]); l=np.interp(y,[.497,.556,.606,.64,.67],[.0,-.020,-.040,-.052,-.055]); return np.minimum(np.minimum(r-x,x-l),np.minimum((y-.505),(p[...,2]+.05)*.6))
def jacket(p):
    b=cloth0(p); f=np.maximum(folds_body(p)*sm(-.03,.03,sleeve0(p)),folds_arm(p)*sm(.03,-.01,sleeve0(p))); d=b+.0052*f-.002
    q=arm_tl(p); rr=np.sqrt(q[...,1]**2+q[...,2]**2); l=q[...,0]; roll=np.minimum(np.hypot(rr-.0465,l-(CUFF-.012))-.0095,np.hypot(rr-.0465,l-(CUFF-.029))-.0095); roll=np.minimum(roll,np.maximum(np.abs(rr-.047)-.0075,np.abs(l-(CUFF-.02))-.012)); d=smin(d,roll,.004); d=np.maximum(d,-np.maximum(rr-.0385,CUFF-.05-l))
    c=lapel_and(p,b); d=np.minimum(d,c); d=smax(d,vneck(p)-.012,.003)
    ne=seg(p,(0,.74,-.034),(0,.575,-.028),.0465,.054); d=smax(d,-ne*1.,.004); hem=HEM(p)-p[...,1]; d=np.maximum(d,hem); ins=BODY(p)+.017; return np.maximum(d,-smax(ins,p[...,1]-.17,.02))
def lapel_and(p,b):
    o=None
    for n,c in enumerate(LC): dc,_=curve(p,c); t=smax(dc-.0165,np.abs(b-.0035)-(.0055 if n==0 else .0035),.003); o=t if o is None else np.minimum(o,t)
    return o
def belt(p):
    b=BODY(p); y=p[...,1]; x=p[...,0]; yy=y+.012*np.sin(np.arctan2(x,p[...,2])*1.)*.4; k=.0022*np.cos((yy-.287)/.0118*np.pi*1.)+.0015*noise(x*30,y*60,p[...,2]*30); d=smax(np.abs(b-.004)-.0085-k,np.abs(yy-.287)-.034,.005)
    kn=smin(ell(p,(.034,.281,.088),(.017,.02,.013)),ell(p,(.05,.29,.082),(.016,.011,.01)),.006); tb=smin(BODY(p),kn+.012,.02)
    for c,w,e in(([(.036,.278,.09),(.024,.22,.092),(.014,.15,.103),(.012,.118,.108)],.0135,.122),([(.038,.276,.09),(.05,.215,.09),(.062,.15,.10),(.064,.105,.106)],.0145,.108)): dc,_=curve(p,smooth_pts(c,12)); t=smax(smax(dc-w,np.abs(tb-.008)-.0042,.003),e+.01*(noise(x*140,1.,1.)-.5)-y,.002); d=np.minimum(d,t)
    return smin(d,kn,.004)
TW=smooth_pts([(-.092,.395,.082),(-.094,.46,.083),(-.092,.54,.074),(-.082,.612,.043),(-.071,.648,-.01),(-.045,.665,-.066),(0,.672,-.088),(.045,.665,-.066),(.071,.648,-.01),(.082,.612,.043),(.093,.54,.074),(.096,.45,.082),(.097,.365,.08)],60)
for _ in range(6): _d=cloth0(TW); TW=(TW-(_d-.013)[:,None]*grad(cloth0,TW)).astype(np.float32)
def towel(p):
    b=cloth0(p); dc,t=curve(p,TW); x,y=p[...,0],p[...,1]; w=.030+.008*sm(.55,.4,y); f=ridge(noise(x*60+y*4,y*6,p[...,2]*30)); end=np.where(x<0,.40,.372)+.014*(noise(x*120,2.,2.)-.5)
    return smax(smax(dc-w,np.abs(b-.0145)-.0062+.0035*f**2,.004),end-y,.003)
# ---- 下身 ----
HJ,KJ,AJ=np.float32([.066,.15,-.006]),np.float32([.074,-.20,.004]),np.float32([.077,-.535,-.014])
ax=lambda p:np.stack([np.abs(p[...,0]),p[...,1],p[...,2]],-1)
def folds_leg(p): q=ax(p); y=q[...,1]; a=np.arctan2(q[...,0]-.075,q[...,2]); s=np.sign(p[...,0])*2; f=ridge(noise(y*30+np.sin(a+s)*1.6,np.cos(a)*1.2+s,np.sin(a)))**3; v=ridge(noise(a*2.2+s,y*4,9.))**4; return np.clip(f*(np.exp(-((y+.2)/.06)**2)*.8+sm(-.27,-.33,y))+v*.7*sm(-.33,-.25,y),0,1)
CF=-.35
def trousers(p):
    q=ax(p); d=smin(seg(q,HJ,KJ,.074,.055),seg(q,KJ,(.076,-.33,-.002),.055,.061),.03); d=np.maximum(d,CF-q[...,1]+.0); d=smin(d,np.linalg.norm((q-np.float32([.076,CF+.022,-.003]))*np.float32([1,1.7,1]),axis=-1)*.75-.050,.02); pel=ell(p,(0,.175,-.008),(.128,.085,.088)); d=smin(d,pel,.03); return d+.005*folds_leg(p)-.002
def boots(p):
    q=ax(p); y=q[...,1]; c=np.interp(y,[-.56,-.52,-.45,CF+.03],[.037,.0345,.041,.049]).astype(np.float32); cx=np.interp(y,[-.54,CF],[.077,.076]); cz=np.interp(y,[-.54,-.44,CF],[-.014,-.014,-.004]); w=y+.10*(q[...,0]-cx)*.6; wr=.0016*np.abs(np.sin(w/.0185*np.pi)); leg=np.maximum(np.hypot(q[...,0]-cx,(q[...,2]-cz)*.94)-c-wr,np.maximum(y-(CF+.05),-.575-y))*.9
    f=np.stack([q[...,0]-.078-.10*np.clip(q[...,2],0,.2),y,q[...,2]],-1); sh=smin(seg(f,(0,-.562,-.032),(0,-.570,.05),.0335,.0335),seg(f,(0,-.570,.05),(0,-.576,.088),.0335,.0245),.02); sh=smax(sh,-.592-y,.004); sole=smax(smin(seg(f*[1,0,1],(0,0,-.032),(0,0,.05),.036,.0365),seg(f*[1,0,1],(0,0,.05),(0,0,.09),.0365,.027),.012),np.abs(y+.594)-.0062,.003); return np.minimum(np.minimum(smin(leg,sh,.008),sole),9)
# ---- 頭髮底 ----
def hairline(p):  # 正值＝頭髮範圍內
    x,y,z=np.abs(p[...,0]),p[...,1],p[...,2]; h=np.interp(z,[-.12,-.06,-.035,-.02,.012,.03,.06,.1],[.70,.705,.735,.79,.79,.80,.845,.878]); return y-h
BUN=np.float32([.012,.957,-.028])
def bun(p): q=p-BUN; a=np.arctan2(q[...,1],q[...,0]); f=ridge(noise(q[...,1]*70+q[...,0]*45,q[...,2]*25+a,3.)); return smin(ell(p,BUN,(.041,.030,.038))+.0032*f**2,ell(p,BUN+[.004,-.024,.002],(.026,.014,.026)),.01)
def cap(p): h=HEAD(p); f=ridge(noise(np.arctan2(p[...,0],p[...,2]+.02)*7,p[...,1]*7,p[...,2]*9)); return smax(h-.017+.003*f**2,-hairline(p),.008)

C0=np.float32([0,.80,-.015])
def on_head(th,ph,off):   # 方位角/仰角 → 頭皮外 off 處的點
    th,ph,off=np.broadcast_arrays(*[np.float32(v) for v in(th,ph,off)]); D=np.stack([np.sin(th)*np.cos(ph),np.sin(ph),np.cos(th)*np.cos(ph)],-1); a=np.full(th.shape,.02,np.float32); b=np.full(th.shape,.24,np.float32)
    for _ in range(18): m=(a+b)/2; g=HEAD(C0+D*m[...,None])<off; a=np.where(g,m,a); b=np.where(g,b,m)
    return C0+D*a[...,None]
_th,_ph=np.meshgrid(np.radians(np.arange(-180,180,2.)),np.radians(np.arange(-55,88,1.5)),indexing='ij'); _HP=on_head(_th,_ph,.018)
def find(X,Y,back=False): m=np.hypot(_HP[...,0]-X,_HP[...,1]-Y)+np.where((np.cos(_th)<-.35)!=back,1,0); i=np.unravel_index(m.argmin(),m.shape); return _th[i],_ph[i]
def lock(a,b,w,off=(.016,.03,.022),twist=0,n=13,thick=.34):   # 一束頭髮：從 a 到 b 的扁錐
    t=np.linspace(0,1,n); e=t**.9; dt=(b[0]-a[0]+np.pi)%(2*np.pi)-np.pi; th=a[0]+dt*(e**1.15+twist*np.sin(np.pi*t)); ph=a[1]+(b[1]-a[1])*e; o=off[0]*(1-t)**2+2*off[1]*t*(1-t)+off[2]*t**2; P=on_head(th,ph,o); T=norm(np.gradient(P,axis=0)); U=norm(P-C0); U=norm(U-(U*T).sum(1,keepdims=True)*T); Sd=np.cross(T,U); W=w*np.clip(np.minimum((t+.12)*3.2,1),0,1)*np.sqrt(np.clip(1-t**2.6,0,1))+.0004
    A=np.radians([180,128,90,52,0,-60,-120]); V=[];uv=[]
    for i in range(n):
        for k,q in enumerate(A): V.append(P[i]+Sd[i]*np.cos(q)*W[i]*.5+U[i]*np.sin(q)*W[i]*thick*(1 if q>0 else .4)); uv.append((k/6,t[i]))
    m=len(A); F=[]
    for i in range(n-1):
        for k in range(m): x,y=i*m+k,i*m+(k+1)%m; F+=[(x,y,x+m),(y,y+m,x+m)]
    return np.float32(V),np.int32(F),np.float32(uv)
def hair():
    r=np.random.default_rng(3); L=[]; J=lambda s:r.uniform(-s,s); root=find(-.018,.912)
    for X,Y,w,lift in [(-.092,.79,.036,.034),(-.088,.768,.034,.031),(-.070,.765,.030,.028),(-.058,.808,.030,.027),(-.040,.832,.028,.026),(-.016,.842,.024,.026),(.004,.818,.026,.028),(.0215,.799,.024,.029),(.034,.826,.028,.029),(.050,.812,.030,.030),(.070,.79,.032,.032),(.078,.768,.032,.033),(.090,.79,.036,.036),(-.0815,.80,.040,.036),(-.080,.768,.026,.03),(-.079,.752,.020,.030),(.0815,.80,.040,.036),(.080,.770,.026,.03),(.079,.755,.020,.030),(-.074,.82,.040,.028),(.074,.82,.040,.028),(-.070,.845,.040,.026),(.070,.845,.040,.026)]:
        b=find(X,Y); a=(root[0]+np.clip(X*4,-.45,.6)+J(.06),root[1]+J(.05)+.05); L.append(lock(a,b,w,(.014,lift+.004,.0215+J(.003)),twist=J(.08)))
    for ring,(ph0,Y0,Y1,w,of,n) in enumerate([(1.02,.750,.698,.036,(.016,.026,.026),19),(1.12,.782,.735,.038,(.018,.032,.030),16),(1.2,.828,.785,.040,(.019,.034,.033),13)]):   # 兩側與後腦三層
        for k in range(n):
            th=np.radians(62+236*(k+.5*(ring%2)+.25)/n)+J(.06); c=np.cos(th); Yk=mix(Y0,Y1,max(0,-c))+J(.012); cand=np.abs(_HP[...,1]-Yk)+np.abs((_th-th+np.pi)%(2*np.pi)-np.pi)*.05; i=np.unravel_index(cand.argmin(),cand.shape); L.append(lock((th*1+J(.1),ph0+J(.06)),(th+J(.12),_ph[i]),w*r.uniform(.85,1.1),(of[0],of[1]+J(.003),of[2]+J(.006)),twist=J(.1)))
    for X,Y,s in((-.10,.835,1),(.104,.842,1),(.10,.80,1)): th=np.radians(98 if X>0 else -98)+J(.2); L.append(lock((th*.8,1.05),(th,float(np.arcsin(np.clip((Y-.80)/.11,-1,1)))),.022,(.02,.036,.058)))
    V=[];F=[];U=[];K=[];o=0
    for i,(v,f,u) in enumerate(L): V.append(v);F.append(f+o);U.append(u);K.append(np.full(len(v),i%8));o+=len(v)
    V,F,U,K=map(np.concatenate,(V,F,U,K))
    for m in range(6):                                                # 髮髻旁翹起的短髮
        a=[2.6,-.2,.5,1.9,3.4,5.][m]; d=np.float32([np.cos(a),abs(np.sin(a))*.5+.1,np.sin(a)*.4]); P=np.stack([BUN+[0,-.018,0]+d*(.024+.052*t)+np.float32([0,-.022*t*t,0]) for t in np.linspace(0,1,7)]); sd=norm(np.cross(d,[0,1,.2])); vs=[];us=[]
        for i,p in enumerate(P): wd=.016*np.sqrt(1-(i/6)**2)+.0005; [vs.append(p+sd*np.cos(q)*wd*.5+np.float32([0,np.sin(q)*wd*.25,0])) or us.append((j/5,i/6)) for j,q in enumerate(np.radians([180,120,60,0,-60,-120]))]
        f=[(i*6+j,i*6+(j+1)%6,i*6+6+j) for i in range(6) for j in range(6)]+[(i*6+(j+1)%6,i*6+6+(j+1)%6,i*6+6+j) for i in range(6) for j in range(6)]; F=np.vstack([F,np.int32(f)+len(V)]); V=np.vstack([V,np.float32(vs)]); U=np.vstack([U,np.float32(us)]); K=np.r_[K,np.full(len(vs),m)]
    N=vnormals(V,F); 
    if ((V-C0)*N).sum(1).mean()<0: F=F[:,::-1].copy(); N=-N
    U=np.stack([(K+.04+U[:,0]*.92)/8,U[:,1]*.98+.01],-1); return V.astype(np.float32),F,N,U.astype(np.float32)
