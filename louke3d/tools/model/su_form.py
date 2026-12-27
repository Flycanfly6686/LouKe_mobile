# 蘇姑娘的形體：齊胸襦裙、大袖衫、盤髻、長髮。單位同阿福：立繪高度＝1，立繪下緣 y=0，地面 y=-.6
import body
from sculpt import *
body.set_arm((.118,.600,-.014),.222,.200,.86)
from body import *
PX=lambda x,y:((x-427)/1664,1-y/1664)
G=lambda x,y,cx,cy,sx,sy:np.exp(-((x-cx)/sx)**2-((y-cy)/sy)**2)
# ---- 頭 ----
HEAD=Loft([(.944,.012,0,-.03),(.934,.036,.032,-.058),(.917,.052,.054,-.08),(.893,.063,.0695,-.096),(.865,.0685,.077,-.105),(.838,.070,.0785,-.108),(.8137,.0685,.0755,-.105),(.79,.0655,.0755,-.096),(.768,.0595,.0765,-.084),(.7505,.0525,.0765,-.073),(.735,.0435,.074,-.063),(.7215,.0335,.072,-.054),(.709,.021,.066,-.045),(.700,.010,.051,-.036)],n=2.2,zc=-.012)
def face_dz(p):
    x,y=np.abs(p[...,0]),p[...,1]; cut=sm(.758,.7655,y)
    d=.0128*G(x,y,0,.7715,.0088,.0095)*cut+.0085*G(x,y,0,.792,.0068,.022)+.0050*G(x,y,.0082,.7675,.0052,.0055)-.0030*G(x,y,.0052,.7610,.0032,.0022)
    d+=-.0095*G(x,y,.0343,.8150,.0185,.0105)+.0072*G(x,y,.0343,.8130,.0145,.0078)+.0020*G(x,y,.034,.8330,.024,.010)-.0032*G(x,y,0,.818,.010,.009)
    d+=.0042*G(x,y,.041,.779,.018,.014)+.0024*G(x,y,0,.742,.022,.014)+.0022*G(x,y,0,.7495,.013,.0045)+.0026*G(x,y,0,.7385,.012,.0050)-.0016*G(x,y,0,.7446,.017,.0032)-.0018*G(x,y,0,.7285,.013,.005)+.0040*G(x,y,0,.7135,.012,.008); return d
EAR=lambda p:np.full(p.shape[:-1],9.,np.float32)
skull=lambda p,dz=True:HEAD(p,face_dz(p) if dz else 0)
def head(p):
    x,y,z=p[...,0],p[...,1],p[...,2]; d=skull(p); d=smax(d,((.7055-y)+np.clip(.05-z,0,.2)*.56+np.abs(x)*.12)*.86,.013)
    neck=seg(p,(0,.765,-.036),(0,.62,-.028),.0335,.0375); sc=np.minimum(seg(p,(.028,.725,-.034),(.011,.628,.012),.0095),seg(p,(-.028,.725,-.034),(-.011,.628,.012),.0095)); neck=smin(neck,sc,.016)
    chest=ell(p,(0,.545,-.012),(.108,.105,.066)); bust=np.minimum(ell(p,(.042,.520,.028),(.044,.048,.046)),ell(p,(-.042,.520,.028),(.044,.048,.046))); neck=smin(neck,smin(chest,bust,.03),.032); col=np.minimum(seg(p,(.012,.632,.026),(.088,.640,.0),.0058),seg(p,(-.012,.632,.026),(-.088,.640,.0),.0058)); neck=smin(neck,col,.012); return smin(d,neck,.010)
# ---- 衫（上身＋大袖）----
BODY=Loft([(.668,.044,.014,-.070),(.650,.055,.024,-.078),(.628,.078,.040,-.083),(.605,.098,.053,-.086),(.57,.109,.072,-.086),(.53,.111,.0855,-.082),(.49,.108,.083,-.075),(.46,.103,.075,-.068),(.44,.098,.068,-.063)],n=2.3,zc=-.008)
torso0=lambda p:smin(BODY(p),np.minimum(seg(p,(.02,.640,-.034),(.106,.606,-.014),.031,.037),seg(p,(-.02,.640,-.034),(-.106,.606,-.014),.031,.037)),.028)
LE=UA+FA*.74                                  # 袖口位置
DROP=lambda l:np.interp(l,[-.1,.06,UA-.03,UA+.05,LE],[0,.0,.020,.052,.098]).astype(np.float32)
def sl_shape(q,off=0.):                       # 袖子橫斷面：上緣貼手臂，下緣往下垂
    l,s,h=q[...,0],q[...,1],q[...,2]; r=np.interp(l,[-.08,-.045,0,.07,UA,LE],[.012,.034,.0445,.046,.0455,.044]).astype(np.float32)+off; dr=DROP(l); hh=np.clip(h,-dr,0); w=1-.28*np.clip(-h/.14,0,1); return np.hypot(s/w,h-hh)*np.minimum(w,1)-r
def folds_arm(p):
    q=arm_tl(p); l,s,h=q[...,0],q[...,1],q[...,2]; sg=np.sign(p[...,0])*3; f1=ridge(noise(l*22+h*16+sg,h*9+s*6,sg+1.))**2.6*sm(.10,.2,l); f2=ridge(noise(l*36+np.sin(h*30),s*14+sg,h*10))**3*np.exp(-((l-UA*.95)/.06)**2); f3=ridge(noise(l*8+sg,h*30+l*20,s*12))**3*.8*sm(.0,.08,l); return np.clip(np.maximum(np.maximum(f1*.9,f2),f3),0,1)
def sleeve0(p): q=arm_tl(p); l=q[...,0]; return np.maximum(np.maximum(sl_shape(q),-.08-l),l-LE)*.92
cloth0=lambda p:smin(torso0(p),sleeve0(p),.03)
folds_body=lambda p:np.clip(ridge(noise(p[...,0]*16+p[...,1]*14+5,p[...,1]*6,p[...,2]*11))**3*sm(.64,.56,p[...,1]),0,1)
VN=lambda y:np.interp(y,[.545,.56,.60,.64,.672],[.024,.028,.040,.046,.046])
def lapel(p,b): x,y,z=np.abs(p[...,0]),p[...,1],p[...,2]; w=VN(y); on=smax(np.abs(x-w-.0125)-.0135,np.abs(b-.003)-.0042,.002); return np.maximum(on,.40-y)
def shirt(p):
    s0,b=sleeve0(p),cloth0(p); f=np.maximum(folds_body(p)*sm(-.02,.03,s0),folds_arm(p)*sm(.03,-.01,s0)); d=b+.0045*f-.0018; q=arm_tl(p); l=q[...,0]; cf=smax(np.abs(sl_shape(q,.0012))-.0042,np.abs(l-(LE-.022))-.024,.003); d=np.minimum(d,cf); d=np.maximum(d,-np.maximum(sl_shape(q,-.0065),LE-.13-l))
    hole=np.maximum(np.abs(p[...,0])-VN(p[...,1]),-(p[...,2]+.045)); d=np.minimum(smax(d,-smax(hole,.50-p[...,1],.004),.003),lapel(p,b)); d=smax(d,-seg(p,(0,.78,-.034),(0,.60,-.026),.0415,.050),.004); d=np.maximum(d,np.minimum(.462-p[...,1],s0-.012)); return np.maximum(d,-np.maximum(BODY(p)+.012,p[...,1]-.50))
# ---- 裙 ----
SK_=Loft([(.560,.1145,.0915,-.0905),(.52,.1165,.0945,-.088),(.485,.1155,.093,-.084),(.44,.121,.094,-.089),(.36,.136,.103,-.102),(.25,.158,.123,-.122),(.10,.193,.154,-.150),(-.10,.228,.188,-.185),(-.35,.262,.222,-.220),(-.60,.292,.252,-.252)],n=2.1,zc=-.002)
ang=lambda p:np.arctan2(p[...,0],p[...,2]+.002)
def pleats(p): a,y=ang(p),p[...,1]; k=noise(a*2.1+3,y*1.3,4.)*2.6; f=.5+.5*np.cos(a*21+k+np.sin(y*3+a*2)*.5); g=ridge(noise(a*5.5+7,y*1.5,9.))**2; return np.clip(f**2.2*.75+g*.5,0,1)*sm(.485,.40,y)
def edge(a,s,k): n1=noise(np.cos(a)*k+s,np.sin(a)*k+s,s); n2=noise(np.cos(a)*k*3.7+s,np.sin(a)*k*3.7,s+2); return n1*.7+np.abs(n2*2-1)*.3
HEM=lambda p:-.588+.045*np.clip(edge(ang(p),3.,3.2)-.55,0,1)*2
OVER=lambda p:mix(.10,-.44,sm(.15,1.35,np.abs(ang(p)+.0)))+.36*(edge(ang(p),8.,4.2)-.5)   # 外層破布的下緣：前面短、兩側長
def skirt0(p): return SK_(p)+(.0035+.0105*sm(.45,-.3,p[...,1]))*(pleats(p)-.35)
def skirt(p):
    y=p[...,1]; b=skirt0(p); d=np.maximum(np.maximum(b,HEM(p)-y),y-.556); d=np.maximum(d,-np.maximum(b+.0085,y-.40)); o=smax(np.abs(b-.0078)-.0044,OVER(p)-y,.002); return np.minimum(d,np.maximum(o,y-.52))*.85
KN=np.float32([-.082,.519,0]); 
def onskirt(pts,off=.0):  # 把 (x,y) 投到裙面前側
    out=[]
    for x,y in pts: z=np.linspace(0,.32,321); d=SK_(np.stack([np.full(321,x),np.full(321,y),z],-1).astype(np.float32)); out.append((x,y,z[np.argmax(d>off)]))
    return smooth_pts(out,40)
RB=[(onskirt([(-.082,.515),(-.100,.42),(-.112,.28),(-.128,.10),(-.135,-.10),(-.142,-.33)],.004),.0135),(onskirt([(-.080,.515),(-.080,.42),(-.074,.30),(-.082,.15),(-.078,.02)],.004),.0115)]; KNZ=float(RB[0][0][0][2])
def band(p):
    b=SK_(p); y=p[...,1]; x=p[...,0]; w=smax(np.abs(b-.0045)-.0045+.0012*ridge(noise(x*30,y*50,p[...,2]*30))**2,np.abs(y-.5195)-.0385,.004); t=smax(np.abs(b-.0105)-.004-.0012*np.cos((y-.518)/.0045*np.pi),np.abs(y-.518-.05*x)-.0095,.002); d=np.minimum(w,t); c=(-.082,.517,KNZ+.008); k=smin(ell(p,c,(.011,.013,.010)),np.minimum(ell(p,(c[0]-.020,c[1]+.006,c[2]),(.017,.0095,.007)),ell(p,(c[0]+.020,c[1]+.004,c[2]),(.017,.0095,.007))),.004); d=np.minimum(d,k); s=skirt0(p)
    for cv,ww in RB: dc,u=curve(p,cv); d=np.minimum(d,smax(smax(dc-ww-.003*np.sin(u*17),np.abs(s-.0125-.003*np.sin(u*23))-.0028,.002),cv[-1][1]+.012*np.sin(x*260)-y,.001))
    return d*.9
# ---- 腿與鞋（裙下）----
HJ,KJ,AJ=np.float32([.054,.15,-.006]),np.float32([.058,-.20,.004]),np.float32([.058,-.535,-.014])
ax=lambda p:np.stack([np.abs(p[...,0]),p[...,1],p[...,2]],-1)
def legs(p): q=ax(p); return smin(smin(seg(q,HJ,KJ,.056,.032),seg(q,KJ,AJ,.032,.024),.02),ell(p,(0,.175,-.008),(.108,.08,.078)),.03)
def boots(p):
    f=np.stack([np.abs(p[...,0])-.058-.06*np.clip(p[...,2],0,.2),p[...,1],p[...,2]],-1); sh=smin(seg(f,(0,-.566,-.034),(0,-.572,.04),.0255,.0265),seg(f,(0,-.572,.04),(0,-.568,.094),.0255,.0115),.02); op=ell(f,(0,-.545,-.014),(.0215,.022,.036)); return smax(smax(sh,-.5965-p[...,1],.004),-op,.004)
# ---- 頭髮 ----
FW=lambda y:np.interp(y,[.70,.76,.81,.85,.868,.882,.892],[.0515,.053,.0545,.047,.034,.012,-.02]).astype(np.float32)
def cap(p):
    x,y,z=p[...,0],p[...,1],p[...,2]; h=HEAD(p); a=np.arctan2(np.abs(x),z+.03); f=ridge(noise(a*3+y*26,np.sign(x)*2,z*12)); val=np.minimum(np.maximum(np.abs(x)-FW(y),(-z-.004)*1.),y-.728); vol=.0145+.008*sm(.03,.07,np.abs(x))*sm(.74,.80,y)*sm(.90,.84,y); part=.007*np.exp(-(x/.0035)**2)*(z>0); return smax(h-vol+.0026*f**2+part,-val,.007)
CO=[(smooth_pts([(-.088,.922,.012),(-.060,.957,.026),(.0,.972,.028),(.060,.965,.020),(.094,.930,-.008)],24),.0265),(smooth_pts([(-.078,.925,-.045),(-.03,.968,-.040),(.035,.984,-.022),(.085,.965,-.012),(.098,.925,-.040)],24),.0265),(smooth_pts([(.018,.965,.0),(.055,.992,.012),(.090,.975,.004),(.080,.945,.022)],20),.017)]
def bun_g(p):   # 盤髮的紋路（上色用）
    B=None
    for c,r in CO:
        dc,t=curve(p,c); tw=np.arctan2(p[...,1]-np.interp(t,np.linspace(0,1,len(c)),c[:,1]),p[...,2]-np.interp(t,np.linspace(0,1,len(c)),c[:,2])); g=np.stack([dc-r,(.5+.5*np.cos(tw*5+t*20))**4,.5+.5*np.sin(tw*17+t*68)]); B=g if B is None else np.where(g[0]<B[0],g,B)
    return B
def bun(p):
    d=None
    for c,r in CO:
        dc,t=curve(p,c); rr=r*(.62+.38*np.sin(np.pi*np.clip(t,.04,.96))**.6); tw=np.arctan2(p[...,1]-np.interp(t,np.linspace(0,1,len(c)),c[:,1]),p[...,2]-np.interp(t,np.linspace(0,1,len(c)),c[:,2])); g=(.5+.5*np.cos(tw*5+t*20))**4; e=dc-rr+.0036*g; d=e if d is None else smin(d,e,.004)
    return smin(d,ell(p,(.005,.930,-.015),(.078,.030,.055)),.008)
def mane(p):  # 背後長髮的底層
    y=p[...,1]; w=np.interp(y,[.42,.46,.55,.66,.74,.82],[.030,.058,.066,.062,.060,.058]).astype(np.float32); zc=np.interp(y,[.42,.50,.60,.66,.72,.80],[-.093,-.096,-.103,-.096,-.082,-.080]).astype(np.float32)+.35*p[...,0]**2/.07; q=smax(np.abs(p[...,0])-w,np.abs(p[...,2]-zc)-.0125,.012); return np.maximum(np.maximum(q,.425+.03*noise(p[...,0]*60,1.,1.)-y),y-.82)
FL=[((-.060,.9385,.052),.0165),((.0735,.9250,.044),.0165)]
def flower(p,c,r):
    q=p-np.float32(c); nrm=norm(np.float32([np.sign(c[0])*.35,.25,1.])); u=norm(np.cross([0,1,0],nrm)); v=np.cross(nrm,u); a,b,h=q@u,q@v,q@nrm; t=np.arctan2(b,a); rr=np.hypot(a,b); k=np.abs(np.cos(t*2.5)); return np.minimum(np.maximum(rr-r*(.55+.5*k),np.abs(h-.35*rr*.8)-.0022),np.linalg.norm(q-nrm*.004,axis=-1)-.0038)
PIN=[((-.088,.935,.03),(-.1165,.9525,.035),.0016),((-.088,.914,.03),(-.142,.901,.03),.0017),((-.085,.900,.03),(-.140,.878,.03),.0017),((.090,.914,.02),(.150,.898,.02),.0015),((.088,.902,.02),(.134,.881,.02),.0017),((.075,.968,.01),(.115,.983,.01),.0014)]
def orn(p):
    d=np.minimum(*[flower(p,c,r) for c,r in FL])
    for a,b,r in PIN: d=np.minimum(d,seg(p,a,b,r)); d=np.minimum(d,np.linalg.norm(p-np.float32(b),axis=-1)-r*2.6)
    for i,(a,b) in enumerate(((1,.03),(2,.028),(4,.026))): e=np.float32(PIN[a][1]); d=np.minimum(d,np.minimum(seg(p,e,e-[0,b,0],.0007),ell(p,e-[0,b+.004,0],(.0026,.0055,.0026)))); d=np.minimum(d,np.linalg.norm(p-e+[0,b*.5,0],axis=-1)-.0022)
    return d
body.set_head(HEAD,(0,.82,-.015)); from body import *; from body import _HP,_th,_ph
def strand(P,w,thick=.30,n=22,c=(0,.75,-.02),end=1.):   # 自由懸垂的髮束：扁錐
    P=smooth_pts(P,n); t=np.linspace(0,1,n); T=norm(np.gradient(P,axis=0)); ctr=np.stack([np.zeros(n),P[:,1],np.full(n,c[2])],-1); U=norm(P-ctr); U=norm(U-(U*T).sum(1,keepdims=True)*T); Sd=np.cross(T,U); W=w*np.clip((t+.10)*4,0,1)*np.sqrt(np.clip(1-t**(3*end),0,1))+.0004; A=np.radians([180,128,90,52,0,-60,-120]); m=len(A); V=[];uv=[]
    for i in range(n):
        for k,q in enumerate(A): V.append(P[i]+Sd[i]*np.cos(q)*W[i]*.5+U[i]*np.sin(q)*W[i]*thick*(1 if q>0 else .5)); uv.append((k/6,t[i]))
    F=[]
    for i in range(n-1):
        for k in range(m): x,y=i*m+k,i*m+(k+1)%m; F+=[(x,y,x+m),(y,y+m,x+m)]
    return np.float32(V),np.int32(F),np.float32(uv)
def front(x,y,off=.005):   # 正面看過去 (x,y) 處，衣服與臉的最前緣
    z=np.linspace(-.04,.16,201).astype(np.float32); q=np.stack([np.full(201,x),np.full(201,y),z],-1).astype(np.float32); d=np.minimum(np.minimum(head(q),torso0(q)-.007),np.minimum(SK_(q)-.016+9*(y>.556),HEAD(q)-.004+9*(y<.72))); i=np.flatnonzero(d<off); return float(z[i[-1]]) if len(i) else -.0
def hang(px,off=.005,z0=None): pts=smooth_pts([(*PX(*q),0) for q in px],14)[:,:2]; z=np.array([front(x,y,off) for x,y in pts]); from scipy.ndimage import maximum_filter1d,gaussian_filter1d; z=gaussian_filter1d(maximum_filter1d(z,3,mode='nearest'),1.1,mode='nearest'); return np.column_stack([pts,z])
def hair():
    r=np.random.default_rng(5); J=lambda s:r.uniform(-s,s); L=[]
    for s in(1,-1):                                          # 中分往兩側梳、蓋過耳朵
        for k in range(9): a=(s*(.03+.10*k*(k>0)),1.12-.030*k+J(.02)); b=(s*(1.02+.13*k)+J(.03),-.38+.05*k+J(.05)); L.append(lock(a,b,.030+J(.003),(.0165,.026+J(.002),.0205+J(.002)),twist=.05*s*0,n=15,thick=.26))
        for k in range(5): a=(s*(.10+.2*k),1.28); b=(s*(1.2+.3*k),.42-.06*k); L.append(lock(a,b,.030,(.019,.026,.022),n=11,thick=.25))
        for k in range(8): a=(s*(1.05+.24*k)+J(.05),.52+J(.05)); b=(s*(1.22+.25*k)+J(.05),-.80+J(.06)); L.append(lock(a,b,.036,(.019,.0245,.012),n=13,thick=.24))
    for k in range(13): th=np.pi+(k-6)*.27; L.append(lock((th+J(.05),1.25),(th+J(.05),.0+J(.08)),.038,(.012,.022,.019),n=13,thick=.24))
    for px,w in [([(398,186),(352,250),(336,330),(337,410),(350,455),(318,520),(290,620),(280,700),(292,775)],.0075),([(388,190),(338,262),(326,350),(330,430),(318,520),(300,590),(304,660)],.0065),([(462,186),(478,230),(476,285)],.0042),([(384,196),(362,232),(352,276)],.0042),([(470,188),(505,262),(508,350),(497,430),(505,500),(514,570),(486,625),(480,670),(506,705)],.0070),([(476,196),(520,280),(521,380),(515,460),(530,540),(535,610),(520,650)],.0062)]: L.append(strand(hang(px),w,.38,26))
    for s in(1,-1):                                          # 耳前耳後垂到肩前的長束
        for k,(x0,x1,ye,w) in enumerate([(.0665,.060,.545,.017),(.071,.078,.60,.019),(.074,.090,.655,.018),(.070,.068,.575,.014),(.073,.084,.632,.013)]):
            X=[(x0*s,.80-.01*k),(x0*s*1.02,.74),((x0*.6+x1*.4)*s,.69),(x1*s+J(.003),.645),(x1*s*1.02+J(.006),ye)]; P=[(x,y,max(front(x,y,.006),[.030,.026,.022,.028,.03][i]-.012*k%.03*0)) for i,(x,y) in enumerate(X)]; P[0]=(P[0][0],P[0][1],.018-.012*(k%3)); P[1]=(P[1][0],P[1][1],.020-.010*(k%3)); L.append(strand(P,w,.32,22))
    for ly,(n,w,yb,oz) in enumerate([(11,.026,.425,.0),(9,.028,.47,.008),(7,.026,.53,.014)]):   # 背後長髮三層
        for k in range(n):
            u=(k+.5)/n*2-1; u+=J(.05); th=np.pi+u*1.45; p0=on_head(np.float32([th]),np.float32([.30+J(.05)]),np.float32([.007+oz*.4]))[0]; xe=.070*u+J(.006); ye=yb+.05*u*u+J(.016); zz=lambda x,y,b:b-oz+.35*x*x/.07; L.append(strand([p0,(.068*u,.765,zz(.068*u,0,-.092)+.02*abs(u)),(.066*u,.69,zz(.066*u,0,-.100)),(.070*u,.60,zz(.07*u,0,-.118)),(xe,(ye+.6)/2,zz(xe,0,-.112)),(xe*.96,ye,zz(xe,0,-.106))],w*r.uniform(.85,1.15),.26,22))
    V=[];F=[];U=[];K=[];o=0
    for i,(v,f,u) in enumerate(L): V.append(v);F.append(f+o);U.append(u);K.append(np.full(len(v),i%8));o+=len(v)
    V,F,U,K=map(np.concatenate,(V,F,U,K)); N=vnormals(V,F); o=0
    for v,f,_ in L:                                           # 每束各自檢查朝向
        n=N[o:o+len(v)]; c=v.reshape(-1,7,3).mean(1).repeat(7,0)
        if ((v-c)*n).sum(1).mean()<0: m=(F[:,0]>=o)&(F[:,0]<o+len(v)); F[m]=F[m][:,::-1]; N[o:o+len(v)]=-n
        o+=len(v)
    return V.astype(np.float32),F,N,np.stack([(K+.04+U[:,0]*.92)/8,U[:,1]*.98+.01],-1).astype(np.float32)
PARTS=dict(head=(head,(-.12,.44,-.13),(.12,.96,.11),.0020,26000),shirt=(shirt,(-.46,.13,-.12),(.46,.69,.12),.0034,38000),skirt=(skirt,(-.33,-.62,-.29),(.33,.58,.29),.0046,46000),band=(band,(-.17,-.36,-.12),(.15,.58,.30),.0030,16000),legs=(legs,(-.13,-.60,-.10),(.13,.27,.09),.005,4000),boots=(boots,(-.10,-.605,-.075),(.10,-.53,.12),.0022,7000),cap=(cap,(-.12,.70,-.14),(.12,.97,.11),.0026,10000),bun=(bun,(-.13,.88,-.10),(.14,1.02,.07),.0024,9000),mane=(mane,(-.09,.42,-.13),(.09,.84,-.04),.004,3000),orn=(orn,(-.16,.83,-.01),(.17,1.0,.08),.0012,14000))
ARM0=.012   # 前臂從手肘下方開始，其餘藏在袖子裡
