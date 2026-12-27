# 郎中（趙守拙）：包頭巾、灰鬍、捲袖破袍、背藥箱、腰間藥囊
import man,gown; from sculpt import *
man.setup(w=.95,ex=.0330,hw=((.70,1.12),(.735,1.10),(.7505,1.06),(.79,1.0),(.8137,.985),(.865,1.),(.95,1.)),neck=(.040,.046),nose=1.2,cheek=1.25,slim=1.06,
 lm=dict(eyes=((583,264),(706,264)),tip=(645,340),base=(645,362),mouthR=(605,398),mouth=(645,396),mouthL=(688,398),chin=(645,470)),
 rs=(.014,.043,.053,.056,.058,.057),ds=(0,0,.012,.018,.018),le=.30,cuff=(.026,.0095),npl=11,pleat=.65,hem=-.50,rag=.05,XR=[(.675,.054),(.655,.053),(.545,-.004),(.40,-.105)],XL=[(.675,.054),(.655,.053),(.545,.004)],yv=.545,lw=.040,
 knot=(-.072,.366),tails=(([(-.074,.362),(-.082,.28),(-.086,.20),(-.090,.13)],.0120),([(-.066,.360),(-.066,.30),(-.066,.245)],.0100)),bowk=.8,FW=[(.70,.0640),(.76,.0650),(.81,.0640),(.85,.0590),(.872,.044),(.885,.024),(.893,-.02)])
from gown import *; from man import *
gown.prep_belt(); from gown import RB,KNP
WL=lambda p:.862+.10*np.clip(-(p[...,2]-.05),-.02,.30)*-1.*.35-.10*np.clip(-(p[...,2]-.02),0,.2)   # 頭巾下緣：額前高、後腦低
TAL=[smooth_pts([(s*.074,.835,-.050),(s*.092,.812,-.054),(s*.104,.770,-.050),(s*.116+(.006 if s>0 else -.010),.728,-.044)],18) for s in(1,-1)]
def wrap(p):   # 包頭巾
    x,y,z=p[...,0],p[...,1],p[...,2]; a=np.arctan2(x,z+.02); h=smin(HEAD(p)-.0165,ell(p,(0,.905,-.030),(.074,.062,.086)),.02); f=ridge(noise(a*1.6+y*8,y*46-np.abs(a)*3,2.))**2; d=np.maximum(np.abs(h+.004)-.0060+.0040*f,WL(p)-y); d=smin(d,smax(np.abs(h-.0015)-.0050+.0026*f,np.abs(y-WL(p)-.013+.004*np.sin(a*3))-.0125,.003),.003)
    for s,c in zip((1,-1),TAL): d=smin(d,ell(p,c[0],(.011,.014,.015)),.004); dc,u=curve(p,c); w=np.interp(u,[0,.2,1],[.007,.013,.017]); d=np.minimum(d,smax(smax(dc-w,np.abs(p[...,2]-np.interp(y,c[::-1,1],c[::-1,2])-.004*np.sin(y*90+s))-.0020,.001),c[-1][1]+.010*np.sin(x*240)-y,.001)*.85)
    return d
CH=np.float32([-.02,.455,-.170]); CHH=np.float32([.092,.135,.062])   # 藥箱中心、半邊長
bx=lambda p,c,h,r=.002:np.linalg.norm(np.maximum(np.abs(p-np.float32(c))-np.float32(h),0),axis=-1)+np.minimum((np.abs(p-np.float32(c))-np.float32(h)).max(-1),0)-r
def drawers(q):   # 藥箱背面的抽屜格：回傳到格線的距離
    X=np.abs(np.abs(q[...,0])-.046)-.041; r=(q[...,1]+.135)/.0675; f=r-np.floor(r); Y=np.abs(f-.5)*.0675-.0290; return np.maximum(X,Y)
def chest(p):
    q=p-CH; d=bx(q,(0,0,0),CHH,.003); g=drawers(q); back=q[...,2]<-.03; d=np.where(back,np.maximum(d,-(np.maximum(np.abs(g)-.0016,np.abs(q[...,2]+.066)-.004))),d); k=np.stack([np.abs(q[...,0])-.046,((q[...,1]+.135)/.0675-np.floor((q[...,1]+.135)/.0675)-.5)*.0675,q[...,2]+.068],-1); d=np.minimum(d,np.where(np.abs(q[...,1])<.13,np.linalg.norm(k,axis=-1)-.0052,9.))
    c=np.abs(q)-CHH; e=np.sort(c,-1); d=np.minimum(d,np.maximum(np.max(np.abs(c+.008)-.0125,-1),-(d+.0035)));   # 角上的鐵片
    return np.minimum(d,np.maximum(np.abs(np.hypot(q[...,0]/2.2,q[...,1]-.137)-.016)-.004,np.abs(q[...,2])-.007))
STP=[proj(smooth_pts([(s*.086,.575,-.115),(s*.090,.640,-.045),(s*.094,.620,.030),(s*.106,.560,.075),(s*.112,.490,.082),(s*.128,.420,.035),(s*.112,.385,-.070)],34),torso0,.0085) for s in(1,-1)]
def straps(p):
    t=torso0(p); d=9.
    for c in STP: dc,_=curve(p,c); d=np.minimum(d,smax(dc-.0122-.0006*np.sin(p[...,1]*300),np.abs(t-.0095)-.0034,.002))
    return d*.9
PC=np.float32([.128,.262,.070])
def pouch(p): q=p-PC; a=np.arctan2(q[...,0],q[...,2]); y=q[...,1]; b=ell(q,(0,-.012,0),(.036,.040,.027))-.002*noise(q[...,0]*50,y*50,q[...,2]*50); f=np.maximum(np.hypot(q[...,0],q[...,2])-np.interp(y,[.018,.032,.055],[.022,.009,.021])-.003*np.cos(a*8),np.maximum(.010-y,y-.052)); return np.minimum(smin(b,f,.008),np.minimum(np.maximum(np.abs(np.hypot(q[...,0],q[...,2])-.0105)-.0030,np.abs(y-.033)-.0045),seg(p,PC+[0,.03,-.002],(.112,.372,.075),.0022)))*.9
def hair():
    global HW; H=Hair(31); J=H.J
    for s in(1,-1):
        for k in range(8): H.add(lock((s*(1.62+.19*k)+J(.03),.30),(s*(1.70+.18*k)+J(.05),-.46-.07*min(k,3)+J(.06)),.022+J(.003),(.012,.014,.010),n=11,thick=.3))
        for k in range(5): H.add(strand_on([(s*(.0585+.0012*k),.812-.012*k),(s*(.0605-.001*k),.790-.008*k),(s*(.057-.003*k)+J(.001),.762-.007*k)],.0060,.004,14))   # 鬢角接鬍子
    beard(H,.078,13,.050,.0110,3,tip=.42); mustache(H,6,.013,.0040,.020); o=H.build(); HW=H.W; return o
PARTS=std_parts(.44,wrap=(wrap,(-.145,.71,-.15),(.145,.985,.11),.0022,14000),chest=(chest,(-.13,.30,-.27),(.09,.63,-.11),.0025,16000),straps=(straps,(-.16,.36,-.14),(.16,.68,.12),.0024,9000),pouch=(pouch,(.08,.20,.02),(.18,.39,.12),.0020,6000))
ARM0=-.01
# ---------- 上色 ----------
import gown_paint as GP, gown_wear as GW
from gown_paint import *
from posekit import *
def extra(n,p,nn):
    x,y,z=p.T
    if n=='wrap': a=np.arctan2(x,z+.02); f=ridge(noise(a*1.6+y*8,y*46-np.abs(a)*3,2.))**2*.8; return cloth(col(104,92,83),p,nn,f,line(np.abs(y-WL(p)-.013+.004*np.sin(a*3))-.0125,.0013)*.7*(y>.80),[wrap,cap],42,.30)
    if n=='chest':
        q=p-CH; c=col(74,56,45); iron=(np.sort(np.abs(q)-CHH+.0205,-1)[:,1]>0); bk=q[:,2]<-.055; kn=bk&(np.linalg.norm(np.stack([np.abs(q[:,0])-.046,((q[:,1]+.135)/.0675-np.floor((q[:,1]+.135)/.0675)-.5)*.0675],-1),axis=1)<.0062); v=wood(c,p,nn,chest,.7)*(1-.75*(bk&~iron)*line(drawers(q),.0016))[:,None]; v=v*(1-.45*line(np.abs(q[:,2]/.031-np.round(q[:,2]/.031))*.031,.0011)*~bk)[:,None]; return np.where((iron|kn)[:,None],col(78,72,66)*(.55+.7*noise(x*90,y*90,z*90)[:,None])*(.4+.6*ao(p,nn,[chest])),v)
    if n=='straps': dc=np.min([curve(p,c)[0] for c in STP],0); return cloth(col(76,60,50),p,nn,ridge(noise(x*40,y*30,z*40))**4,line(dc-.0105,.0013)*.8+line(dc-.0070,.0008)*(np.cos(y*600)>0)*.5,[straps,shirt],43,.3)
    if n=='pouch': q=p-PC; cd=np.abs(q[:,1]-.033)<.0052; return cloth(np.where((cd|(q[:,1]>.056))[:,None],col(120,100,74),col(104,88,74)),p,nn,ridge(noise(np.arctan2(q[:,0],q[:,2])*5,q[:,1]*14,1.))**3*.7,line(np.abs(q[:,1]-.033)-.0045,.0010)*.8,[pouch,skirt],44,.3)
GP.setup(globals(),dict(img='doctor_r.webp',keep=True,skin=(156,126,104),fade=(.0660,.0960),mix_=.35),
 dict(shirt=(84,72,65),collar=(70,60,55),cuff=(94,82,74),B1=(66,56,51),tie=(66,56,51),skirt=(78,67,61),skirt2=(90,78,70),skirt3=(64,55,51),legs=(70,64,58),boots=(46,42,42),blush=.3),extra,hc=(78,74,72),dens=dict(chest=1.05,straps=1.,pouch=1.2,wrap=1.2),
 patches=(('body',1,-.078,.505,.026,.022,.1,(62,54,50)),('skirt',1,.06,.10,.030,.034,.12,(96,82,72)),('sleeve',-1,.10,.0,.030,.024,.2,(56,50,48)),('skirt',1,-.07,-.24,.030,.030,-.15,(60,52,50)),('sleeve',1,.12,.004,.026,.024,-.2,(98,84,74))))
# ---------- 骨頭、藥包與藥臼、動作 ----------
def own(name,p,put):
    if name=='straps': GW.torso_w(p,put); return True
GW.setup(globals(),wide=False,head=('wrap',),rigid=dict(chest='chest',pouch='hips'),props=('packet','mortar','pestle','stool'),own=own,arms='down',lap=-.028,dz=.0,stance=.066,hw_=.010,nod=2,tilt=0,A=.19,B=.25)
S0=1.06; STOOP=4
def pack(p): q=bx(p,(0,.030,0),(.040,.026,.030),.004)+.0015*noise(p[...,0]*60,p[...,1]*60,p[...,2]*60); s=np.minimum(np.maximum(np.abs(p[...,0])-.0024,q-.0028),np.maximum(np.abs(p[...,2])-.0024,q-.0028)); k=smin(ell(p,(0,.066,0),(.008,.006,.008)),seg(p,(0,.062,0),(0,.125,0),.0016),.003); return np.minimum(np.minimum(q,s),k)
def mort(p): r=np.hypot(p[...,0],p[...,2]); y=p[...,1]; R=np.interp(y,[0,.012,.03,.075,.095],[.036,.030,.040,.054,.058]).astype(np.float32); o=np.maximum(r-R,np.maximum(-y,y-.095)); return np.maximum(o,-np.maximum(r-R+.010,.030-y))*.8
def pest(p): return smin(seg(p,(0,.012,0),(0,.045,0),.0155,.011),seg(p,(0,.045,0),(0,.150,0),.0085,.0100),.006)
def props():
    def pt(n,p,nn,f):
        x,y,z=p.T
        if n=='pack': st=(np.abs(x)<.0030)|(np.abs(z)<.0030)|(y>.0605); return np.where(st[:,None],col(120,98,70),col(148,134,108))*(.62+.45*noise(x*50,y*50,z*50)[:,None])*(.4+.6*ao(p,nn,[f]))
        return (col(112,112,106) if n=='mort' else col(128,122,112))*(.55+.6*noise(x*70,y*70,z*70)[:,None])*(.35+.65*ao(p,nn,[f]))
    return GW.make([('pack',pack,(-.05,-.005,-.04),(.05,.13,.04),.0018,4000),('mort',mort,(-.065,-.005,-.065),(.065,.10,.065),.0022,4000),('pest',pest,(-.02,-.01,-.02),(.02,.165,.02),.0018,1500)],pt,['packet','mortar','pestle'])
def moves(g):
    N=man.basics(g); A,E,s_,mx,hm,GY,blink=N.A,N.E,N.s_,N.mx,N.hm,N.GY,N.blink
    def pain(t):   # 撫胸嘆息（原畫姿勢）
        b=s_(t*2); w=s_(t); q=N.idle(t); q.update(wR=(-.088,.462+.003*b,.150),pR=(-.9,-.5,-.15),hR=((.90,.24,.02),(-.10,.12,.98)),cR=.14,thR=.05,sp=E3(4+.8*b),ch=E3(4-b),hd=E3(7+.6*b,-5+4*w,3)); q['wL']=(.180,.215+.002*b,.110); q['pL']=(.7,-.2,-.8); q['hL']=((-.25,-.75,.60),(.70,.25,.62)); q['cL']=.16; return q
    def pulse(t):   # 坐著把脈：右手三指搭在左腕
        b=s_(t*2); q=N.seat(t,b,0); q.update(wL=(.062,.050,.300),pL=(.9,-.4,-.3),hL=((-.30,.02,.95),(.10,-1.,.05)),cL=.22,thL=.1,wR=(-.052,.110+.004*np.sin(2*np.pi*t*6),.262),pR=(-.9,-.3,-.3),hR=((.86,-.42,.32),(.32,.90,.12)),cR=.34,thR=.4,hd=E3(9+b,3+3*s_(t),-3),bl=1. if .28<t<.56 else blink(t,.1,.8)); q['xR']=dict(pinky=.75); return q
    def grind(t):   # 坐著搗藥
        q=N.seat(t,0,0); h=np.abs(np.sin(np.pi*t*7)); M=A([-.004,-.035,.262]); q['mortar']=(M,np.eye(3)); tip=M+A([.010*np.cos(2*np.pi*t*3),.024+.062*h,.010*np.sin(2*np.pi*t*3)]); q['pestle']=(tip,E3(-8,0,10)); q.update(wL=(.108,.020,.226),pL=(.95,-.2,-.5),hL=((-.62,-.12,.72),(.72,.28,.62)),cL=.55,thL=.35,hR=((.72,-.12,.66),(-.66,.10,.74)),cR=.95,thR=.8,pR=(-.95,-.1,-.4)); D,n_,T_=N.thumb('R',q['hR']); q['wR']=tip+E3(-8,0,10)@A([0,.105,0])-D*.050+n_*.020; q.update(sp=E3(6),ch=E3(5+1.5*(1-h)),hd=E3(9),bl=blink(t,.3,.75)); return q
    def give(t):   # 遞藥包
        a=E((0,0),(.22,1),(.80,1),(1,0))(t); b=s_(t*2); q=N.idle(t); r=dict(q); r.update(wR=(-.070,.415,.330),pR=(-.7,-.7,-.4),hR=((.22,.10,.97),(-.12,-.98,.10)),cR=.20,thR=.15,wL=(.080,.400,.300),pL=(.7,-.7,-.4),hL=((-.40,.10,.90),(.12,-.98,.10)),cL=.22,thL=.15); c=dict(wR=(-.060,.425,.190),pR=(-.9,-.5,-.3),hR=((.60,.05,.80),(-.10,-.98,.10)),cR=.22,thR=.2,wL=(.070,.410,.190),pL=(.9,-.5,-.3),hL=((-.72,.05,.70),(.10,-.98,.10)),cL=.22,thL=.2); q=N.idle(t); q.update(c); N.lerp(q,r,a); D,n_,_=N.thumb('R',q['hR']); q['packet']=(A(q['wR'])+D*.075-n_*.016+A([.026,.002*b,0]),E3(0,12)); q.update(sp=E3(5*a),ch=E3(4*a),hd=E3(6-4*a,2,2),bl=blink(t,.12,.5,.9)); return q
    return [('idle',N.idle,5.),('walk',N.walk,1.10),('run',N.run,.68),('wave',N.wave,3.),('bow',N.gong,3.6),('pain',pain,5.),('pulse',pulse,5.),('grind',grind,4.),('give',give,4.4),('sit',N.sit,5.)]
