# 雲道長：蓮花冠束髮、青灰寬袖道袍、頸上硃砂印、腰間符牌銅鈴；道具是拂塵與符紙
import man,gown; from sculpt import *; from man import comb,bx,script
gown.setup(ex=.0362,hw=((.70,1.10),(.735,1.08),(.7505,1.06),(.79,1.03),(.8137,1.0),(.865,1.),(.95,1.)),sh=(.119,.600,-.014),ua=.224,fa=.203,slim=.86,neck=(.0325,.0365),
 lm=dict(eyes=((467,331),(577,331)),tip=(520,393),base=(521,407),mouthR=(484,428),mouth=(522,433),mouthL=(560,428),chin=(522,490)),
 bust=(.045,.516,.1120,.0525),ytop=.375,hem=-.590,rag=.01,npl=15,pleat=.8,rs=(.012,.034,.0455,.050,.056,.062),ds=(0,.0,.026,.090,.165),le=.84,cuff=(.016,.0040),
 XR=[(.675,.047),(.655,.046),(.560,-.022),(.375,-.104)],XL=[(.675,.047),(.655,.046),(.560,.022)],lw=.036,iw=.010,yv=.560,
 bands=((.372,.034,.0085,.0052,'B1',0),(.366,.0085,.0125,.0040,'tie',.06)),knot=(-.040,.366),tails=(([(-.042,.362),(-.050,.26),(-.056,.14),(-.060,.02),(-.062,-.10)],.0120),([(-.034,.360),(-.036,.27),(-.038,.18),(-.040,.10)],.0105)),bowk=.8,
 FW=[(.70,.0600),(.76,.0625),(.81,.0620),(.845,.0560),(.865,.046),(.880,.030),(.889,.010),(.894,-.02)],caplo=.726,capvol=.0095,capside=.2,part=False)
from gown import *; from body import _HP,_th,_ph
gown.prep_belt(); from gown import RB,KNP
bun,bung=ringbun((0,.994,-.022),.0165,.0200,-.10,h=1.05)
CRC=np.float32([0,.962,-.020])
def petals():
    L=[]
    for n,r,tl,h,w,o in((9,.0345,.62,.031,.0165,0.),(8,.0330,.26,.041,.0150,.5)):
        for k in range(n): a=2*np.pi*(k+o)/n; out=np.float32([np.sin(a),0,np.cos(a)]); up=norm(out*np.sin(tl)+np.float32([0,np.cos(tl),0])); L.append((CRC+out*r+up*h*.55,np.cross(up,norm(out*np.cos(tl)-np.float32([0,np.sin(tl),0]))),up,norm(out*np.cos(tl)-np.float32([0,np.sin(tl),0])),h,w))
    return L
PET=petals()
def crown(p):   # 銀蓮花冠與簪
    r=np.hypot(p[...,0],p[...,2]-CRC[2]); d=np.maximum(np.abs(r-.0335)-.0032,np.abs(p[...,1]-CRC[1]+.004)-.0080)
    for c,X,U,O,h,w in PET: q=p-c; u=(q@U)/h; x_=q@X; W=w*np.sqrt(np.clip(1-np.clip(np.abs(u),0,1)**2.2,0,1))*np.clip(1.15-.55*u,0,1.2); d=np.minimum(d,smax(smax(np.abs(x_)-W,np.abs(q@O-.010*u*u-6*x_*x_)-.0015,.0012),(np.abs(u)-1)*h,.001)*.8)
    pin=np.minimum(seg(p,(-.098,.966,-.018),(.098,.966,-.018),.0021),seg(p,(-.108,.966,-.018),(-.090,.966,-.018),.0045,.0030))
    for k in range(5): a=k*1.2566+.3; pin=np.minimum(pin,ell(p,(-.110,.966+.0085*np.sin(a),-.018+.0085*np.cos(a)),(.0035,.0062,.0062)))
    return np.minimum(d,pin)
CHX=float(onsurf([(.052,.33),(.052,.32),(.052,.31)],.0)[0][2])
def charm(p):   # 腰間的符牌與銅鈴
    sk=tsurf(p); x,y=p[...,0],p[...,1]; pp=smax(np.maximum(np.abs(x-.036)-.0205,np.abs(y-.243)-.050),np.abs(sk-.0125-.001*np.sin(y*90))-.0014,.001); d=pp
    for c in CORD: dc,_=curve(p,c); d=np.minimum(d,dc-.0019)
    for b in BELL: q=p-b; a=np.linalg.norm(q,axis=-1); e=np.abs(a-.0118)-.0016; e=np.maximum(e,-np.maximum(np.abs(q[...,0])-.0016,q[...,1]+.002)); d=np.minimum(d,np.minimum(np.minimum(e,np.maximum(np.abs(q[...,1])-.0014,np.abs(a-.0128)-.0020)),np.minimum(a-.0050,np.linalg.norm(q-np.float32([0,.0140,0]),axis=-1)-.0034)))
    return d*.85
CORD=[proj(onsurf(c),tsurf,.0135) for c in([(.036,.350),(.037,.32),(.036,.292)],[(.060,.350),(.066,.31),(.070,.275)],[(.054,.350),(.060,.30),(.062,.245),(.063,.215)],[(.068,.27),(.074,.20),(.072,.14)])]
BELL=[CORD[1][-1]+np.float32([0,-.012,.012]),CORD[2][-1]+np.float32([0,-.010,.012]),CORD[1][len(CORD[1])//2]+np.float32([.012,0,.010])]
def hair():
    global HW; H=Hair(71); J=H.J; comb(H,(np.pi,1.40),.0245,.90,.0190,.0140)
    for s in(1,-1):
        for k in range(4): H.add(strand(hang([(s*(.010+.008*k),.892-.004*k),(s*(.040+.005*k),.868-.004*k),(s*(.0585+.002*k),.830),(s*(.0650+.0016*k),.785),(s*(.0655+.002*k),.735-.010*k)],.010),.0105,.32,24))
        H.add(strand(hang([(s*.052,.850),(s*.062,.80),(s*.0625,.75),(s*.057+J(.002),.700),(s*.060,.668)],.013),.0085,.36,24),('hairL' if s>0 else 'hairR',),(.45,.8)); H.add(strand(hang([(s*.060,.830),(s*.068,.78),(s*.066,.73),(s*.064,.685)],.010),.0055,.36,22))
    o=H.build(); HW=H.W; return o
PARTS=std_parts(.45,crown=(crown,(-.12,.925,-.075),(.105,1.02,.04),.0014,16000),charm=(charm,(.01,.12,.04),(.10,.36,.17),.0015,14000),bun=(bun,(-.065,.92,-.085),(.065,1.045,.045),.0021,8000)); PARTS['shirt']=(shirt,(-.46,.02,-.22),(.46,.69,.22),.0031,48000)
ARM0=-.01
# ---------- 上色 ----------
import gown_paint as GP, gown_wear as GW
from gown_paint import *
from posekit import *
def extra(n,p,nn):
    x,y,z=p.T
    if n=='head':   # 頸側硃砂印
        c=GP.skin_head(p,nn); s_=x<-.008; X=(np.arctan2(x,z+.010)+.62)*.034; Y=y-.689; st=[(-.006,.012,.006,.012),(-.006,.012,-.006,.004),(.006,.012,.006,.004),(-.006,.004,.006,.004),(0,.016,0,-.002),(-.009,-.002,.009,-.002),(-.005,-.002,-.007,-.014),(.004,-.002,.003,-.015),(.008,-.004,.009,-.013)]; d=9.
        for a,b,e,f in st: v=np.float32([e-a,f-b]); t=np.clip(((X-a)*v[0]+(Y-b)*v[1])/(v@v),0,1); d=np.minimum(d,np.hypot(X-a-t*v[0],Y-b-t*v[1]))
        k=(line(d,.0017)*s_*.92)[:,None]; return c*(1-k)+col(150,44,36)*k
    if n=='crown': g=noise(x*70,y*70,z*70); return col(176,178,172)*(.50+.75*g[:,None])*(1-.45*ridge(noise(x*90,y*25,z*90))[:,None]**5)*(.25+.75*ao(p,nn,[crown,bun]))
    if n=='charm':
        ppr=(np.abs(x-.036)<.0208)&(np.abs(y-.243)<.0505)&(np.abs(tsurf(p)-.0125)<.0032); c=np.where(ppr[:,None],col(196,164,92)*(.8+.3*noise(x*60,y*60,1.)[:,None]),col(112,48,42)*(.6+.6*noise(y*200,x*50,1.)[:,None])); bl=np.min([np.linalg.norm(p-b,axis=1) for b in BELL],0)<.0185; c=np.where(bl[:,None],col(158,156,146)*(.5+.7*noise(x*90,y*90,z*90)[:,None]),c); s,_,_=script((x-.036)/1.9,(y-.2145)/1.9,3.,.05,.0155,5,.0009); return c*(1-(ppr*s*.9*(np.abs(y-.243)<.044))[:,None]*np.float32([.85,.85,.25]))*(1-.5*(ppr*line(np.maximum(np.abs(x-.036)-.0205,np.abs(y-.243)-.05)+.003,.0008))[:,None])*(.4+.6*ao(p,nn,[charm,skirt]))
GP.setup(globals(),dict(img='yun_r.webp',keep=True,skin=(190,168,154),fade=(.0600,.0880),mix_=.30),
 dict(shirt=(88,99,98),collar=(72,81,81),inner=(150,148,142),cuff=(80,90,90),B1=(104,102,96),tie=(94,92,87),skirt=(83,94,93),skirt2=(96,107,105),skirt3=(70,80,80),legs=(88,92,92),boots=(52,58,60),blush=.5,stain=.25),extra,hc=(29,30,34),dens=dict(crown=1.6,charm=1.7,skirt=.72),patches=())
# ---------- 拂塵、符紙、動作 ----------
def own(name,p,put):
    if name=='charm': GW.cloth_w(p,put); return True
GW.setup(globals(),hair=(('hairL','head',HF:=np.float32([.063,.735,.024]),'front'),('hairR','head',HF*np.float32([-1,1,1]),'front')),head=('crown',),props=('whisk','whiskt','talis','stool'),own=own,dz=.0,nod=1,tilt=0,A=.165,B=.215)
S0=.97
def hndl(p): y=p[...,1]; r=np.interp(y,[-.10,-.09,.20,.225,.245,.262],[.0058,.0068,.0062,.0085,.0130,.0125]).astype(np.float32); return smax(np.hypot(p[...,0],p[...,2])-r-.0007*np.cos(y*330)*(y<.19),np.maximum(-.104-y,y-.264),.002)
TLC=smooth_pts([(0,0,0),(0,.028,.010),(0,.048,.045),(0,.035,.090),(0,-.045,.122),(0,-.160,.134),(0,-.290,.128),(0,-.390,.116)],34)
def tail(p):   # 拂塵的白毛
    dc,u=curve(p,TLC); i=np.linspace(0,1,34); cy,cz=np.interp(u,i,TLC[:,1]),np.interp(u,i,TLC[:,2]); T=np.gradient(TLC,axis=0); ty,tz=np.interp(u,i,T[:,1]),np.interp(u,i,T[:,2]); L=np.maximum(np.hypot(ty,tz),1e-6); s=((p[...,1]-cy)*(-tz)+(p[...,2]-cz)*ty)/L; a=np.arctan2(p[...,0],s); r=np.interp(u,[0,.10,.35,.65,.88,1],[.0100,.0145,.0270,.0330,.0260,.0060]).astype(np.float32); f=.5+.5*np.cos(a*13+noise(a*2,u*3,1.)*6+u*3); return np.maximum(np.hypot(p[...,0]*.85,s)-r*(1-.30*f**2)-.004*noise(a*4,u*7,2.)+.002,dc-r*1.25-.003)*.8
def tal(p): x,y,z=p[...,0],p[...,1],p[...,2]; return np.maximum(np.abs(z-.9*x*x-.004*np.sin(y*22))-.0011,np.maximum(np.abs(x)-.031,np.abs(y-.075)-.078))*.9
def props():
    def pt(n,p,nn,f):
        x,y,z=p.T
        if n=='hndl': return np.where((y>.21)[:,None],col(112,96,74),col(84,66,52))*(.6+.6*noise(x*60,y*20,z*60)[:,None])*(1-.6*line(np.cos(y*330)+1,.10)*(y<.19))[:,None]
        if n=='tail': dc,u=curve(p,TLC); g=noise(x*230,u*7,z*60+y*10)*.6+noise(x*90,u*4,3.)*.4; return col(204,202,190)*(.42+.80*g[:,None])*(.5+.5*ao(p,nn,[f]))
        s,_,_=script(x/1.5,(y+.003)/1.5,8.,.06,.0195,6,.0010); s2=line(np.abs(x)-.0255,.0009)*(np.abs(y-.075)<.070); return col(202,170,96)*(.82+.25*noise(x*60,y*60,1.)[:,None])*(1-(np.maximum(s*(np.abs(y-.075)<.066),s2)*.9)[:,None]*np.float32([.85,.85,.25]))
    return GW.make([('hndl',hndl,(-.018,-.11,-.018),(.018,.27,.018),.0017,3000),('tail',tail,(-.05,-.41,-.03),(.05,.09,.18),.0026,14000),('tal',tal,(-.034,-.006,-.010),(.034,.158,.012),.0011,3000)],pt,['whisk','whiskt','talis'])
def moves(g):
    N=GW.basics(g); A,E,s_,mx,hm,GY,blink=N.A,N.E,N.s_,N.mx,N.hm,N.GY,N.blink
    def whisk(q,lag=(0,0),k='R',up=1.):   # 拂塵在手：柄往拇指側伸出，白毛由柄頭垂下；lag 甩動的滯後
        o,(d,n,t)=N.grip(q,k,.0,.052,.017); Y=t*up; R=np.stack([d,Y,np.cross(d,Y)],1); q['whisk']=(o,R); tip=o+Y*.258; h=A([Y[0],0,Y[2]]); L=np.linalg.norm(h); h=h/L if L>.02 else A([0,0,1.]); lean=np.arcsin(np.clip(-Y[1],-1,1))*.35; W=np.stack([np.cross([0,1.,0],h),[0,1.,0],h],1); q['whiskt']=(tip,axis_rot(A([0,0,1.]),lag[1])@axis_rot(A([1.,0,0]),lag[0])@W@rx(lean)); return q
    # 原畫姿勢：右手橫在胸前持拂塵，柄往左肩外側上斜；左手垂在身側
    def H0(b=0.): return dict(wR=(-.030,.418+b,.205),pR=(-.95,-.45,-.05),hR=((.62,-.42,.66),(-.10,.66,.74)),cR=.85,thR=.65,wL=(.205,.190+b,.050),pL=(.25,-.1,-1.),hL=((-.05,-1,.16),(.95,-.05,.25)),cL=.30,thL=.25)
    def stand(t): b=s_(t*2); q=N.idle(t); q.update(H0(.002*b)); return whisk(q,(.05*s_(t,.1),.03*s_(t*2)))
    def flick(t):   # 揮拂塵：收、甩出、回掃
        k=np.array([0,.18,.30,.48,.62,.82,1.]); r0=H0(); q=N.idle(0); q.update(r0); P=[r0['wR'],(.055,.590,.170),(-.265,.530,.260),(-.265,.530,.260),(-.075,.400,.300),(-.030,.418,.205),r0['wR']]; Hs=[r0['hR'],((.72,.35,.55),(-.30,.80,.45)),((-.55,-.10,.82),(-.45,.86,-.15)),((-.55,-.10,.82),(-.45,.86,-.15)),((.45,-.45,.75),(-.35,.72,.62)),r0['hR'],r0['hR']]; ps=[r0['pR'],(-.8,-.8,.2),(-.6,-.7,-.3),(-.6,-.7,-.3),(-.8,-.6,-.2),r0['pR'],r0['pR']]; i=int(np.clip(np.searchsorted(k,t,'right')-1,0,5)); u=(t-k[i])/(k[i+1]-k[i]); u=u*u*(3-2*u); q['wR']=mx(P[i],P[i+1],u); q['hR']=hm(Hs[i],Hs[i+1],u); q['pR']=mx(ps[i],ps[i+1],u); yw=E((0,0),(.18,14),(.30,-16),(.48,-16),(.66,4),(.9,0),(1,0))(t); q.update(hr=E3(1,yw*.4),sp=E3(1,yw*.4),ch=E3(1,yw*.6),hd=E3(1,-yw*.6)); q['wL']=mx(q['wL'],(.215,.36,.14),E((0,0),(.2,1),(.62,1),(.9,0),(1,0))(t)); lg=E((0,0),(.16,.25),(.25,-.9),(.36,.75),(.48,-.25),(.58,.55),(.72,-.30),(.86,.10),(1,0))(t); q['bl']=blink(t,.08,.9); return whisk(q,(.25*abs(lg),lg))
    def seal(t):   # 掐訣念咒
        a=E((0,0),(.18,1),(.84,1),(1,0))(t); v=.003*np.sin(2*np.pi*t*9)*sm(.2,.3,t)*sm(.82,.72,t); q=N.idle(t); r=dict(q); r.update(wR=(-.052,.560+v,.225),pR=(-.95,-.5,-.1),hR=((.16,.97,.16),(-.62,.02,.78)),cR=.95,thR=.8,wL=(.066,.455+v,.190),pL=(.95,-.4,-.1),hL=((-.88,.30,.32),(.05,-.80,.60)),cL=.30,thL=.5); N.lerp(q,r,a); f=q['cR']; q['xR']=dict(index=f*(1-a)+.03*a,middle=f*(1-a)+.03*a); q.update(nk=E3(4+2*a),hd=E3(1+5*a,0,0),bl=max(.95*sm(.22,.30,t)*sm(.66,.58,t),blink(t,.08,.92))); return q
    def talis(t):   # 兩指夾符，舉到眼前一指
        a=E((0,0),(.22,1),(.80,1),(1,0))(t); f=E((0,0),(.36,0),(.46,1),(.70,1),(.80,0),(1,0))(t); q=N.idle(t); c=dict(q); c.update(wR=(-.075,.470,.185),pR=(-.9,-.5,-.1),hR=((.30,.93,.20),(-.50,.0,.86)),cR=.95,thR=.8); q.update(c); r=dict(q); r['wR']=mx((-.095,.640,.215),(-.095,.585,.360),f); r['hR']=hm(((.10,.98,.10),(-.25,.02,.97)),((.10,.80,.58),(-.20,-.50,.84)),f); r['pR']=(-.85,-.6,-.1); N.lerp(q,r,a); q['cR']=.95; q['xR']=dict(index=.12,middle=.12); D,n_,T_=N.thumb('R',q['hR']); o=A(q['wR'])+D*.088-n_*.004; q['talis']=(o,np.stack([np.cross(D,n_),D,n_],1)); q.update(hr=E3(0,6*f),ch=E3(1,8*f),hd=E3(1-2*a,-6*f,0),bl=blink(t,.12,.5,.88)); return q
    def jishou(t):   # 稽首：單掌立於胸前躬身
        a=E((0,0),(.20,1),(.80,1),(1,0))(t); b=E((0,0),(.20,0),(.40,1),(.60,1),(.82,0),(1,0))(t); q=N.idle(0); r=dict(q); r.update(wL=(.018,.520-.03*b,.205+.02*b),pL=(.9,-.55,-.05),hL=((-.16,.97,.18),(.96,.18,.10)),cL=.04,thL=.15); N.lerp(q,r,a); q.update(sp=E3(8*b),ch=E3(7*b),nk=E3(4+4*b),hd=E3(1+7*b),bl=1. if .42<t<.58 else blink(t,.1,.9)); return q
    return [('idle',N.idle,5.),('walk',N.walk,1.12),('run',N.run,.70),('wave',N.wave,3.),('bow',jishou,3.6),('whisk',stand,5.),('flick',flick,3.0),('seal',seal,4.6),('talis',talis,4.6),('sit',N.sit,5.)]
