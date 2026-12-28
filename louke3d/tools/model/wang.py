# 王嫂（梁歸娘）：木簪綰髮、右衽短衫配長裙、背補丁包袱
import gown; from sculpt import *
gown.setup(ex=.0335,hw=((.70,1.32),(.7215,1.27),(.735,1.21),(.7505,1.15),(.79,1.075),(.865,1.04),(.95,1.)),ears=True,sh=(.121,.601,-.014),ua=.220,fa=.198,slim=.90,
 body=[(.670,.044,.014,-.071),(.652,.056,.024,-.079),(.628,.080,.041,-.085),(.605,.101,.055,-.089),(.57,.115,.074,-.090),(.53,.120,.0875,-.088),(.48,.123,.091,-.090),(.42,.128,.095,-.096),(.36,.137,.101,-.103),(.30,.148,.109,-.113),(.24,.159,.119,-.124),(.18,.170,.130,-.136),(.10,.184,.143,-.150)],
 skirt=[(.40,.096,.066,-.071),(.36,.100,.069,-.075),(.30,.117,.083,-.089),(.24,.134,.097,-.103),(.18,.149,.110,-.116),(.12,.163,.123,-.129),(.0,.183,.141,-.148),(-.10,.198,.154,-.162),(-.35,.230,.184,-.191),(-.60,.256,.210,-.216)],
 bust=(.047,.518,.1150,.0540),ytop=.38,jhem=.155,jrag=.005,npl=24,rs=(.012,.035,.0465,.0495,.052,.054),ds=(0,.0,.020,.044,.060),le=.80,cuff=(.024,.0045),
 XR=[(.675,.049),(.655,.048),(.626,-.004),(.500,-.090),(.13,-.104)],XL=[(.675,.049),(.655,.048),(.626,.004)],lw=.040,yv=.626,
 knot=(-.086,.498),tails=(([(-.090,.496),(-.098,.40),(-.104,.30),(-.110,.20),(-.114,.12)],.0125),([(-.080,.494),(-.082,.42),(-.084,.36)],.0100)),bowk=1.2,
 FW=[(.70,.0660),(.80,.0665),(.833,.0635),(.853,.056),(.874,.040),(.885,.020),(.892,-.02)],caplo=.732,capvol=.0095,capside=.1)
from gown import *; from body import _HP,_th,_ph
EXY=(521,317,5.128e-4)
gown.prep_belt(); from gown import RB,KNP
STP=smooth_pts([(.070,.660,-.050),(.074,.655,.000),(.080,.600,.062),(.098,.53,.080),(.118,.46,.050),(.128,.42,-.010),(.115,.43,-.075)],30); STP=proj(STP,torso0,.0085); SKC=np.float32([.104,.552,-.141]); bagm=lambda p:(p[:,2]<-.060)&(np.linalg.norm(p-SKC,axis=1)<.20)&~((curve(p,STP)[0]<.018)&(torso0(p)<.0155))
def gear(p):   # 包袱與背帶
    t=torso0(p); dc,_=curve(p,STP); st=smax(dc-.0140,np.abs(t-.0110-.0012*np.cos(dc*900))-.0032,.002); q=p-SKC; ro=.30; c,s=np.cos(ro),np.sin(ro); q=np.stack([q[...,0]*c-q[...,1]*s,q[...,0]*s+q[...,1]*c,q[...,2]],-1); a=np.arctan2(q[...,0],q[...,2]); y=q[...,1]
    fo=(.5+.5*np.cos(a*9+noise(a*2,y*9,1.)*4))**2*sm(-.02,.09,y); b=smin(ell(q,(0,-.015,0),(.094,.100,.078)),ell(q,(0,-.050,.004),(.102,.070,.082)),.03)-.0035*noise(q[...,0]*22,y*22,q[...,2]*22)+.0085*fo
    nk=np.interp(y,[.06,.098,.118,.150,.175],[.060,.026,.020,.038,.050]); r=np.hypot(q[...,0],q[...,2]*1.1); tp=np.maximum(np.maximum(np.abs(r-nk-.006*np.cos(a*7+y*40))-.0028,.085-y),y-.168-.010*np.cos(a*5)); b=smin(b,np.maximum(r-nk+.004*fo,np.maximum(.05-y,y-.120)),.012); rp_=np.maximum(np.abs(r-.0245)-.0065,np.abs(np.abs(y-.110)-.006)-.0058); return np.minimum(np.minimum(st,np.minimum(b,np.minimum(tp,rp_))),9.)*.85
bun,bung=ringbun((0,.970,-.026),.031,.0225,-.25)
def orn(p):   # 木簪、耳墜
    d=np.minimum(seg(p,(-.104,.9560,-.010),(.106,.9590,-.026),.0042,.0030),ell(p,(-.106,.956,-.010),(.0095,.0068,.0062))); d=np.minimum(d,np.linalg.norm(p-np.float32([-.088,.9562,-.0112]),axis=-1)-.0056); q=ax(p); x0=.0685*float(np.interp(.79,*zip(*S.hw)))+.006; e=np.float32([x0,.760,-.018]); return np.minimum(d,np.minimum(np.minimum(np.linalg.norm(q-e,axis=-1)-.0036,seg(q,e,e-np.float32([0,.018,0]),.0010)),seg(q,e-np.float32([0,.016,0]),e-np.float32([0,.040,0]),.0020,.0044)))
TIE=(np.pi,1.42)
def hair():
    global HW; H=Hair(21); J=H.J
    for s in(1,-1):
        for k,y in enumerate((.8905,.8885,.885,.880,.873,.864,.853,.840,.826,.812)): H.add(lock(hairline(y,s,.002),TIE,.023+J(.002),(.0135,.0215,.0130),n=17,thick=.27,arc=.90))
        for k,(a,e) in enumerate(((.80,.0),(.90,-.12),(1.00,-.22),(1.10,-.30),(1.20,-.30),(1.32,-.10),(1.44,.05))): H.add(lock((s*a,e+J(.02)),TIE,.030,(.012,.0215,.013),n=16,thick=.25,arc=.90))
        for k in range(10): H.add(lock((s*(1.60+.165*k)+J(.02),-.24+J(.02)-.17*min(k,3)-.012*k),TIE,.030+J(.002),(.012,.022,.0125),n=15,thick=.24,arc=.88))
        H.add(strand(hang([(s*.052,.866),(s*.066,.826),(s*.071,.785),(s*.070,.745),(s*.067,.715)],.010),.0045,.36,20))
    o=H.build(); HW=H.W; return o
PARTS=std_parts(.44,gear=(gear,(-.02,.40,-.28),(.27,.77,.11),.0030,22000),orn=(orn,(-.12,.71,-.04),(.12,.975,.01),.0014,7000),bun=(bun,(-.07,.91,-.09),(.07,1.02,.04),.0022,8000))
ARM0=.012
# ---------- 上色 ----------
import gown_paint as GP, gown_wear as GW
from gown_paint import *
from posekit import *
def extra(n,p,nn):
    x,y,z=p.T
    if n=='gear':
        bag=bagm(p); q=p-SKC; ro=.30; X=q[:,0]*np.cos(ro)-q[:,1]*np.sin(ro); Y=q[:,0]*np.sin(ro)+q[:,1]*np.cos(ro); a=np.arctan2(X,q[:,2]); rp=bag&(np.abs(Y-.110)<.0135)&(np.hypot(X,q[:,2]*1.1)<.036); c=np.where(bag[:,None],col(116,102,84),col(80,68,58)); c=np.where(rp[:,None],col(126,106,72),c); f=np.where(bag&~rp,(.5+.5*np.cos(a*9+noise(a*2,Y*9,1.)*4))**2*sm(-.02,.09,Y)*.8+ridge(noise(X*14,Y*14,q[:,2]*14))**4*.5,0); dc=curve(p,STP)[0]; ink=(~bag)*line(dc-.0128,.0014)*.85+rp*line(np.abs(np.abs(Y-.110)-.006)-.0055,.0011)*.8; v=cloth(c,p,nn,f,ink,[gear,shirt],51,.32)
        v=GP.patch(v,p,a*.095,Y,bag&~rp,3.3,(-2.1*.095,-.035,.030,.026,.15,(134,118,94))); return GP.patch(v,p,a*.095,Y,bag&~rp,8.1,(2.4*.095,.0,.022,.024,-.2,(96,84,72)))
    if n=='orn': w=np.abs(p[:,1]-.956)<.02; r=ridge(noise(x*8,y*160,z*160)); return np.where(w[:,None],col(112,80,54),col(140,126,100))*(.55+.6*r[:,None])*(.4+.6*ao(p,nn,[orn,cap]))
GP.setup(globals(),dict(img='wang_r.webp',feat=[('E',452,314,40,24),('E',590,314,40,24),('B',402,264,510,298),('B',532,264,642,298),('B',487,345,560,423),('B',470,428,576,482)],oval=(524,350,128,178),skin=(196,160,138),fade=(.0610,.0880)),
 dict(shirt=(94,80,69),collar=(74,63,56),cuff=(74,63,56),tie=(66,57,52),skirt=(72,65,61),skirt2=(84,75,70),skirt3=(60,54,51),legs=(76,70,64),boots=(48,44,44),blush=1.),extra,hc=(33,32,34),dens=dict(gear=1.),
 patches=(('body',1,.058,.36,.030,.034,.08,(116,100,84)),('sleeve',1,.255,.010,.028,.022,.2,(116,98,82)),('sleeve',-1,.10,.012,.022,.024,-.15,(80,72,68)),('body',-1,-.045,.40,.036,.032,.1,(110,96,82)),('skirt',1,.075,-.22,.034,.040,.12,(98,86,76)),('skirt',1,-.12,-.42,.030,.030,-.2,(88,80,76))))
# ---------- 骨頭、家書、動作 ----------
def own(name,p,put):
    if name=='gear':
        bag=bagm(p); GW.torso_w(p,lambda b,v:put(b,v*~bag)); put('chest',bag*1.); return True
GW.setup(globals(),props=('letter','stool'),own=own,dz=0.,nod=3,tilt=1)
PH=(.068,.090)
def letter(p): x,y,z=p[...,0],p[...,1],p[...,2]; return np.maximum(np.abs(z-1.6*(x*x-.0015)-.004*np.sin(y*30))-.0011,np.maximum(np.abs(x)-PH[0],np.abs(y)-PH[1]))*.9
def script(x,y,seed=0):   # 直行的潦草字跡（不是真的字）
    c=np.round(x/.0165); u=x-c*.0165; r=np.floor(y/.0125); v=y-(r+.5)*.0125; k=c*7.3+r*3.1+seed; s=np.zeros(len(x))
    for i in range(4): a=noise(k+i*9.7,k*.7,i*2.)*6.3; o=(noise(k*1.3+i*5,1.,2.)-.5)*.008; d=np.abs((u-o)*np.sin(a)-(v+o*.7)*np.cos(a)); L=np.abs((u-o)*np.cos(a)+(v+o*.7)*np.sin(a)); s=np.maximum(s,line(d,.0008)*(L<.0045))
    return s*(np.abs(c)<=3)*(np.abs(y)<.076)*(noise(c*3.3+seed,r*.5,3.)>.22)
def props():
    def pt(n,p,nn,f): x,y,z=p.T; c=col(188,176,150)*(.82+.25*noise(x*60,y*60,1.)[:,None])*(1-.35*sm(.60,.75,noise(x*25+9,y*25,2.))[:,None]); fold=line(y-.03,.0012)+line(y+.03,.0012); return c*(1-np.clip(fold*.35+script(x,y)*(nn[:,2]>.3)*.88+line(np.abs(x)-PH[0]+.001,.0014)*.3,0,.92)[:,None])
    return GW.make([('letter',letter,(-.072,-.095,-.010),(.072,.095,.018),.0011,4000)],pt,['letter'])
def moves(g):
    N=GW.basics(g); A,E,s_,mx,hm,GY,blink=N.A,N.E,N.s_,N.mx,N.hm,N.GY,N.blink
    def read(t):
        b=s_(t*2); q=N.idle(t); o=A([.0,.505+.002*b,.250]); Rb=ry(np.pi)@rx(np.radians(-24.)); at=lambda *v:o+Rb@A(v,float); d=lambda *v:Rb@A(v,float); q['letter']=(o,Rb)
        q.update(wL=at(-.098,-.092,-.020),wR=at(.098,-.092,-.020),pL=(.8,-.6,-.1),pR=(-.8,-.6,-.1),hL=(d(.42,.88,-.10),d(-.25,.02,-.95)),hR=(d(-.42,.88,-.10),d(.25,.02,-.95)),cL=.22,cR=.22,thL=.45,thR=.45,nk=E3(7),hd=E3(9+1.2*s_(t*3),5*s_(t,.1),2),bl=blink(t,.2,.55,.58,.86)); return q
    def worry(t):   # 踮腳張望、搓手
        lk=N.K((0,0),(.12,1),(.34,1),(.50,-1),(.74,-1),(.90,0))(t); r=np.sin(2*np.pi*t*7); q=N.idle(t); q.update(hr=E3(0,7*lk),sp=E3(3,6*lk),ch=E3(2,10*lk),nk=E3(1,10*lk),hd=E3(-3,24*lk,-3*lk),hp=(.012*lk,.004,0),bl=blink(t,.05,.42,.83)); q['wL']=(.046,.462+.007*r,.165); q['wR']=(-.046,.455-.007*r,.175); q['hL']=((-.80,.35,.25),(.25,.25,.93)); q['hR']=((.80,.35,.20),(-.25,.20,.95)); q['cL']=.55; q['cR']=.50; return q
    def beg(t):   # 合掌懇求，彎身
        a=E((0,0),(.18,1),(.84,1),(1,0))(t); b=E((0,0),(.22,0),(.36,1),(.48,.35),(.60,1),(.74,.2),(.86,0),(1,0))(t); q=N.idle(t); r=dict(q); r.update(wL=(.034,.500-.02*b,.205),wR=(-.034,.500-.02*b,.205),pL=(.95,-.5,-.1),pR=(-.95,-.5,-.1),hL=((-.22,.94,.30),(.97,.24,.02)),hR=((.22,.94,.30),(-.97,.24,.02)),cL=.03,cR=.03,thL=.1,thR=.1); N.lerp(q,r,a); q.update(hp=(0,-.004-.045*b,-.02*b),sp=E3(9*b),ch=E3(9*b),nk=E3(4+2*b),hd=E3(3-6*a+8*b,0,4*a),bl=1. if .30<t<.40 else blink(t,.12,.68)); return q
    return [('idle',N.idle,5.),('walk',N.walk,1.12),('run',N.run,.70),('wave',N.wave,3.),('bow',N.bow,3.8),('read',read,5.),('worry',worry,4.8),('beg',beg,4.4),('cry',N.cry,4.6),('sit',N.sit,5.)]
