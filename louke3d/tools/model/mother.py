# 婦人（孟二娘）：破頭巾、圓領破衫配長裙、抱著襁褓
import gown; from sculpt import *
gown.setup(ex=.0345,hw=((.70,1.12),(.735,1.10),(.7505,1.07),(.79,1.03),(.8137,1.0),(.865,1.),(.95,1.)),sh=(.115,.600,-.014),ua=.222,fa=.202,slim=.88,cheek=1.1,
 lm=dict(eyes=((395,281),(523,277)),tip=(441,352),base=(447,374),mouthR=(426,420),mouth=(458,415),mouthL=(507,419),chin=(456,491),add=((344,285,-.0640,.8137),(608,290,.0665,.8137),(368,410,-.0520,.7460),(598,418,.0540,.7440),(437,128,0,.8930)),sm=.05),
 bust=(.045,.514,.1120,.0530),ytop=.365,hem=-.560,rag=.05,npl=17,rs=(.012,.034,.0445,.047,.047,.046),ds=(0,.0,.012,.020,.020),le=.36,cuff=(.018,.0060),
 XR=[(.675,.064),(.655,.063),(.636,.056),(.618,.040),(.606,.018),(.600,.0)],XL=[(.675,.064),(.655,.063),(.636,.056),(.618,.040),(.606,.018),(.600,.0)],yv=.602,lw=.009,
 bands=((.352,.016,.0075,.0050,'B1',0),),tails=(([(.070,.352),(.076,.28),(.080,.20),(.082,.13)],.0090),),
 FW=[(.70,.0590),(.76,.0605),(.81,.0600),(.85,.0500),(.868,.036),(.882,.012),(.892,-.02)],caplo=.716,capvol=.0095,capside=.1)
from gown import *; from body import _HP,_th,_ph
gown.prep_belt(); from gown import RB,KNP
sfr=lambda p:(p[...,2]-.060)*-.880+(p[...,1]-.892)*.475   # 頭巾前緣（正＝蓋住）
TLS=[smooth_pts([(.050,.752,-.078),(.074,.728,-.088),(.088,.690,-.086),(.094,.640,-.082)],20),smooth_pts([(.044,.750,-.084),(.052,.715,-.104),(.056,.672,-.110)],20)]
def scarf(p):
    x,y,z=p[...,0],p[...,1],p[...,2]; a=np.arctan2(x,z+.02); h=smin(HEAD(p)-.0235,ell(p,(.004,.835,-.075),(.060,.075,.055)),.03); f=ridge(noise(a*2.2+3,y*9+np.abs(a)*4,2.))**2*sm(.02,.07,sfr(p)); d=smax(np.abs(h+.002+.0040*f)-.0036,-sfr(p)-.004*np.sin(a*5),.003); d=smax(d,.728-y,.004); d=np.minimum(d,smax(np.hypot(h+.001,sfr(p)-.004)-.0050,.728-y,.003)); d=smin(d,ell(p,(.046,.752,-.080),(.014,.013,.013)),.006)
    for c in TLS: dc,u=curve(p,c); w=np.interp(u,[0,.25,1],[.007,.016,.022]); d=np.minimum(d,smax(smax(dc-w,np.abs(z-np.interp(y,c[::-1,1],c[::-1,2])-.003*np.sin(x*90))-.0026,.001),c[-1][1]+.012*np.sin(x*210)-y,.001)*.85)
    return d
def hair():
    global HW; H=Hair(51); J=H.J
    for s in(1,-1):
        for k in range(9): u=k/8; H.add(strand(hang([(s*(.001+.003*k),.8955-.0010*k),(s*(.028+.0040*k),.882-.0030*k),(s*(.050+.0022*k),.850-.002*k),(s*(.0605+.0011*k),.810-.004*k),(s*(.0640+.0008*k),.765)],.0060+.0012*k),.0125,.30,22))
        H.add(strand(hang([(s*.012,.893),(s*.036,.868),(s*.047,.838),(s*.052,.80),(s*.055,.755),(s*.050,.712)],.007),.0046,.36,24)); H.add(strand([(s*.064,.80,.010),(s*.070,.76,.012),(s*.067,.715,.020),(s*.060,.672,.036)],.0080,.34,20)); H.add(strand([(s*.062,.785,.002),(s*.073,.74,.004),(s*.076,.69,.010)],.0055,.34,18))
    H.add(strand(hang([(-.002,.894),(.010,.872),(.012,.850)],.006),.0036,.34,14)); o=H.build(); HW=H.W; return o
PARTS=std_parts(.44,scarf=(scarf,(-.11,.625,-.15),(.125,.98,.09),.0023,20000))
ARM0=-.01
# ---------- 上色 ----------
import gown_paint as GP, gown_wear as GW
from gown_paint import *
from posekit import *
def extra(n,p,nn):
    x,y,z=p.T
    if n=='scarf':
        a=np.arctan2(x,z+.02); f=ridge(noise(a*2.2+3,y*9+np.abs(a)*4,2.))**2*.85*sm(.0,.05,sfr(p))*(y>.74); v=cloth(col(88,80,74),p,nn,f,line(sfr(p)-.010,.0013)*.7*(y>.74),[scarf,cap],42,.36); return GP.patch(v,p,x,z,(y>.90),3.1,(.030,-.045,.022,.018,.4,(74,66,62)))
GP.setup(globals(),dict(img='mother_r.webp',keep=True,skin=(168,150,139),fade=(.0600,.0900),mix_=.45),
 dict(shirt=(72,66,62),collar=(62,57,54),cuff=(80,73,69),B1=(54,50,48),tie=(54,50,48),skirt=(64,60,57),skirt2=(74,69,65),skirt3=(53,49,47),legs=(76,70,66),boots=(46,43,43),blush=.2,stain=.40),extra,hc=(32,30,31),dens=dict(scarf=1.1),
 patches=(('body',1,-.070,.520,.024,.026,.1,(60,54,51)),('sleeve',-1,.09,.010,.028,.024,.3,(58,52,50)),('sleeve',1,.12,.008,.026,.024,-.2,(86,78,72)),('skirt',1,.055,-.02,.034,.038,.06,(54,50,48)),('skirt',1,-.09,-.24,.032,.034,-.12,(82,76,71)),('skirt',-1,.08,-.15,.034,.036,.1,(56,51,49))))
# ---------- 骨頭、襁褓、動作 ----------
GW.setup(globals(),wide=False,head=('scarf',),props=('baby','stool'),dz=.0,nod=5,tilt=3,A=.155,B=.20)
S0=.99
B0,B1=np.float32([-.125,-.052,.004]),np.float32([.120,.052,.0])   # 襁褓：腳端、頭端
def baby(p):
    dc,u=curve(p,smooth_pts([B0,(-.03,-.030,.012),(.05,.010,.010),B1],14)); r=np.interp(u,[0,.35,.7,1],[.040,.062,.064,.052]).astype(np.float32); a=np.arctan2(p[...,2],p[...,1]-.42*p[...,0]); f=(.5+.5*np.cos(a*3+u*9+noise(u*7,a,1.)*3))**4; d=dc-r+.0055*f*sm(.0,.1,u); fc=B1+np.float32([.010,.018,.046]); d=smax(d,-(np.linalg.norm((p-fc)*np.float32([1,1.1,1]),axis=-1)-.036),.008); return np.minimum(d,smax(smax(np.abs(np.linalg.norm((p-fc)*np.float32([1,1.1,1]),axis=-1)-.038)-.0045,np.abs(dc-r)-.012,.003),0*dc-1,.001))*.9
FC=B1+np.float32([.006,.012,.026]); FT=norm(np.float32([-.10,.38,.92])); FU=norm(np.float32([.86,.48,-.10])); FX=np.cross(FU,FT); FR=np.stack([FX,FU,FT],1).astype(np.float32)   # 嬰兒的臉：右、頭頂、前
def bface(p): q=(p-FC)@FR; d=ell(q,(0,0,0),(.0315,.036,.033)); d=smin(d,ell(q,(0,-.006,.0325),(.0045,.0042,.0045)),.005); return smin(d,np.minimum(ell(q,(.015,-.012,.020),(.013,.012,.012)),ell(q,(-.015,-.012,.020),(.013,.012,.012))),.010)
def props():
    def pt(n,p,nn,f):
        x,y,z=p.T
        if n=='bface': q=(p-FC)@FR; X,Y,Z=q.T; e=line(Y-.0035+(np.abs(X)-.0135)**2*18,.0011)*(np.abs(np.abs(X)-.0135)<.0085); m=line(Y+.0170-.002*np.cos(X*200),.0010)*(np.abs(X)<.0062); br=line(Y-.0125+(np.abs(X)-.013)**2*10,.0011)*(np.abs(np.abs(X)-.013)<.007)*.4; ck=np.exp(-((np.abs(X)-.016)/.007)**2-((Y+.008)/.006)**2)[:,None]*np.float32([.22,.18,0]); return col(196,166,150)*(.86+.2*noise(x*90,y*90,z*90)[:,None])*(1-ck)*(1-np.clip(e+m*.8+br,0,.85)*(Z>.01))[:,None]*(.45+.55*ao(p,nn,[baby,bface]))
        dc,u=curve(p,smooth_pts([B0,(-.03,-.030,.012),(.05,.010,.010),B1],14)); a=np.arctan2(z,y-.42*x); f_=(.5+.5*np.cos(a*3+u*9+noise(u*7,a,1.)*3))**4; v=cloth(col(82,74,68),p,nn,f_*.85,0*x,[baby],61,.38); return GP.patch(v,p,x,y,z>.02,4.4,(.012,-.012,.022,.020,.3,(66,60,56)))
    return GW.make([('baby',baby,(-.18,-.12,-.08),(.19,.13,.09),.0026,14000),('bface',bface,(.07,-.02,-.02),(.18,.12,.08),.0016,4000)],pt,['baby','baby'])
def moves(g):
    N=GW.basics(g); A,E,s_,mx,hm,GY,blink=N.A,N.E,N.s_,N.mx,N.hm,N.GY,N.blink
    def cradle(q,b=0.,rock=0.,o=(0,0,0),r=(0,0,0)):   # 抱孩子：右手環在外側，左手托在底下
        O=A([-.004,.472+b,.158])+A(o); R=E3(*r)@E3(0,0,rock); q['baby']=(O,R); at=lambda *v:O+R@A(v,float); d=lambda *v:R@A(v,float)
        q.update(wR=at(-.055,.000,.092),pR=(-.95,-.45,-.05),hR=(d(.93,.26,-.10),d(-.05,.30,.95)),cR=.24,thR=.15,wL=at(.085,-.062,.062),pL=(.85,-.65,-.25),hL=(d(-.93,-.30,-.05),d(.10,-.62,.78)),cL=.30,thL=.2); return q
    def idle(t): return cradle(N.idle(t),.002*s_(t*2),2.5*s_(t))
    def walk(t): q=N.walk(t); return cradle(q,.004*np.cos(4*np.pi*t),2*s_(t))
    def run(t): q=N.run(t); q['ch']=E3(5,3*s_(t,.25)); return cradle(q,-.004+.010*np.cos(4*np.pi*t),2*s_(t),(0,0,.018))
    def lull(t):   # 輕搖哄睡
        w=s_(t*3); q=N.idle(t); q.update(hr=E3(0,6*w,-2*w),hp=(.016*w,-.006+.004*np.abs(w),0),sp=E3(2,2*w),ch=E3(3,3*w),nk=E3(8),hd=E3(13,9+2*w,5),bl=.55+.45*(blink(t,.3,.7))); return cradle(q,.004*np.abs(w),7*w,(.018*w,0,.004))
    def wave(t): q=N.wave(t); r=dict(q); cradle(r,0,1.5*s_(t)); a=E((0,0),(.21,1),(.79,1),(1,0))(t); q['baby']=r['baby']; q.update({k:r[k] for k in('wL','pL','hL','cL','thL')}); c=cradle(N.idle(t)); q['wR']=mx(c['wR'],(-.225,.700,.150),a)+A([-.12,0,.08])*4*a*(1-a)*.6; q['hR']=hm(c['hR'],((-.05+.40*np.sin(2*np.pi*t*4)*sm(.18,.27,t)*sm(.82,.73,t),1,.10),(-.12,.05,-1)),a); q['pR']=mx(c['pR'],(-.6,-.9,-.1),a); q['cR']=.24-.16*a; q['thR']=.15; return q
    def bow(t): b=E((0,0),(.22,0),(.44,1),(.60,1),(.84,0),(1,0))(t); q=N.idle(0); q.update(hp=(0,-.004-.050*b,-.02*b),hr=E3(4*b),sp=E3(7*b),ch=E3(6*b),nk=E3(4+8*b),hd=E3(5+10*b,0,3),bl=1. if .42<t<.60 else blink(t,.08,.92),aR=(-.05,GY+.010*b,-.018-.050*b),tR=14*b,oR=-12*b); return cradle(q,-.058*b,0,(0,0,.030*b),(8*b,0,0))
    def shield(t):   # 側身把孩子護在懷裡，發抖
        a=E((0,0),(.14,1),(.86,1),(1,0))(t); sh=np.sin(2*np.pi*t*24)*.003*a; q=N.idle(t); q.update(hp=(sh,-.004-.050*a,-.030*a),hr=E3(2*a,-26*a),sp=E3(8*a,-10*a),ch=E3(11*a,-10*a),nk=E3(4+6*a),hd=E3(5+3*a,40*a+sh*300,6*a),aR=(-.066,GY,-.018-.075*a),yR=9+16*a,tR=10*a,oR=-9*a,yL=8-20*a,bl=1. if .22<t<.38 or .60<t<.72 else blink(t,.08,.93)); y=np.radians(-34*a); W=ry(y); cradle(q,.010*a,0,(0,0,.0)); O,R=q['baby']; q['baby']=(W@O+A([0,-.030*a,-.030*a]),W@R)
        for k in 'LR': q['w'+k]=W@A(q['w'+k],float)+A([0,-.030*a,-.030*a]); q['p'+k]=W@A(q['p'+k],float); q['h'+k]=(W@A(q['h'+k][0],float),W@A(q['h'+k][1],float))
        return q
    def cry(t):   # 抱著孩子拭淚
        a=E((0,0),(.18,1),(.82,1),(1,0))(t); q=cradle(N.idle(t)); c=N.cry(t); 
        for k in('sp','ch','nk','hd','bl'): q[k]=c[k]
        w=.012*np.sin(2*np.pi*t*3)*a; q['wR']=mx(q['wR'],(-.078+w,.655,.175),a)+A([-.06,0,.07])*4*a*(1-a)*.6; q['pR']=mx(q['pR'],(-.55,-.85,.10),a); q['hR']=hm(q['hR'],((.42,.90,.06),(-.45,.10,.90)),a); q['cR']=.24+.20*a; return q
    def look(t):   # 焦急張望
        lk=N.K((0,0),(.12,1),(.36,1),(.52,-1),(.76,-1),(.90,0))(t); q=N.idle(t); q.update(hr=E3(0,6*lk),sp=E3(3,5*lk),ch=E3(2,6*lk),nk=E3(1,10*lk),hd=E3(-2,24*lk,-3*lk),bl=blink(t,.05,.44,.84)); return cradle(q,.002*s_(t*3),2*s_(t*2),(.030*lk,0,-.004*abs(lk)),(0,10*lk,0))
    def sit(t): b=s_(t*2); q=N.seat(t,b,s_(t)); q['hd']=E3(12+b,8,4); return cradle(q,-.300+.002*b,3*s_(t),(0,0,.032))
    return [('idle',idle,5.),('walk',walk,1.14),('run',run,.70),('wave',wave,3.),('bow',bow,3.8),('lull',lull,6.),('look',look,4.8),('shield',shield,4.2),('cry2',cry,4.6),('sit',sit,5.)]
