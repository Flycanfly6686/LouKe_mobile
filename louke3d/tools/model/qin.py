# 秦嬸：廚娘。圓臉、灰髮髻、黑頭巾、捲袖交領衫、沾血圍裙
import gown; from sculpt import *
gown.setup(ex=.0377,hw=((.70,1.75),(.7215,1.58),(.735,1.42),(.7505,1.28),(.768,1.19),(.79,1.12),(.8137,1.07),(.865,1.05),(.95,1.04)),nose=1.12,cheek=1.35,plump=1.,ears=True,neck=(.044,.050),sh=(.152,.598,-.018),ua=.215,fa=.196,slim=1.14,
 body=[(.672,.052,.014,-.078),(.652,.068,.026,-.090),(.628,.100,.046,-.100),(.605,.128,.066,-.106),(.57,.147,.096,-.110),(.52,.154,.123,-.110),(.47,.153,.128,-.107),(.42,.152,.127,-.106),(.37,.154,.128,-.110),(.32,.160,.131,-.116),(.24,.169,.135,-.126)],
 skirt=[(.44,.150,.124,-.104),(.39,.155,.128,-.110),(.32,.164,.135,-.119),(.25,.176,.144,-.131),(.10,.200,.164,-.153),(-.10,.224,.186,-.177),(-.35,.247,.206,-.200),(-.60,.268,.226,-.22)],
 ytop=.41,hem=-.565,rag=.02,npl=23,rs=(.014,.043,.0555,.0565,.0545,.0525),ds=(0,0,.006,.012,.012),le=.20,cuff=(.022,.0080),
 XR=[(.675,.050),(.655,.048),(.612,.0),(.47,-.13)],XL=[(.675,.050),(.655,.048),(.612,.0)],lw=.034,iw=.008,yv=.612,
 bands=((.385,.028,.0195,.0050,'B1',.02),),knot=(.112,.388),tails=(([(.114,.385),(.124,.30),(.128,.21),(.132,.13)],.0115),([(.104,.383),(.108,.32),(.110,.25)],.0100)),
 FW=[(.70,.0720),(.78,.0700),(.81,.0670),(.837,.054),(.86,.036),(.88,.019),(.893,.008),(.90,-.02)],caplo=.738,capvol=.0095,capside=.1)
from gown import *; from body import _HP,_th,_ph
EXY=(594,340,5.85e-4)
gown.prep_belt(); from gown import RB,KNP
AW=lambda y:np.interp(y,[.40,.43,.50,.560,.587],[.170,.160,.126,.104,.100])
def apside(p): x,y=np.abs(p[...,0]),p[...,1]; return np.where(y>.40,(x-AW(y))*.8,(np.abs(ang(p))-1.32)*.17)   # 圍裙輪廓外為正
APB=lambda p:smin(BODY(p),np.maximum(SK_(p)-.0055-.004*sm(.30,-.2,p[...,1]),p[...,1]-S.ytop),.01)
APH=lambda p:-.235+.05*(edge(ang(p),6.,4.)-.5)
STP=[smooth_pts([(s*.088,.580,.09),(s*.074,.640,.034),(s*.064,.668,-.030),(s*.074,.630,-.088),(s*.070,.50,-.112),(s*.060,.40,-.112)],26) for s in(1,-1)]; STP=[proj(c,torso0,.0140) for c in STP]
def apron(p):
    y=p[...,1]; b=APB(p); f=(.5+.5*np.cos(ang(p)*11+noise(ang(p)*3+2,y*3,2.)*5))**2.5*sm(.38,.20,y)*.007; wr=ridge(noise(p[...,0]*15,y*11,3.))**3*.0022; o=smax(np.abs(b-.0115-.0045*sm(.44,.52,y)-f-wr)-.0028,np.maximum(np.maximum(apside(p),y-.587-.006*np.cos(p[...,0]*30)),np.maximum(APH(p)-y,-p[...,2]-.02)),.002); t=torso0(p)
    for cv in STP: dc,_=curve(p,cv); o=np.minimum(o,smax(smax(dc-.0125,np.abs(t-.0140)-.0030,.002),.36-y,.002))
    return o*.85
BO=lambda p:(lambda k:(.8885+.20*np.minimum(k,0)*1.,.9340+.16*np.minimum(k,0)))(p[...,2]-.075)
HTA=[smooth_pts([(-.082,.852,-.050),(-.108,.820,-.062),(-.116,.785,-.052),(-.124,.752,-.050)],20),smooth_pts([(-.080,.850,-.056),(-.098,.808,-.080),(-.100,.765,-.078)],20)]
def band_(p):   # 頭巾
    y=p[...,1]; lo,hi=BO(p); a=np.arctan2(p[...,0],p[...,2]+.02); f=ridge(noise(a*2.2,y*85+a*3,2.))**2; h=HEAD(p)-.0245; d=smax(np.abs(h)-.0044+.0028*f,np.maximum(lo-y,y-hi),.004); d=smin(d,ell(p,(-.083,.850,-.050),(.013,.014,.014)),.004)
    for cv in HTA: dc,u=curve(p,cv); w=np.interp(u,[0,.15,1],[.006,.012,.014]); n=norm(np.float32([.55,0,.83])); c0=np.stack([np.interp(y,cv[::-1,1],cv[::-1,0]),y,np.interp(y,cv[::-1,1],cv[::-1,2])],-1); d=np.minimum(d,smax(smax(dc-w,np.abs((p-c0)@n+.003*np.sin(y*120))-.0019,.001),cv[-1][1]-y,.001)*.85)
    return d
bun,bung=ringbun((0,.974,-.018),.034,.0235,-.10)
TIE=(np.pi,1.48)
def hair():
    global HW; H=Hair(3); J=H.J
    for s in(1,-1):
        for k,y in enumerate((.893,.888,.880,.870,.858,.846,.834,.820)): H.add(lock(hairline(y,s,.002),TIE,.025+J(.002),(.0135,.0205,.0130),n=17,thick=.27,arc=.92))
        for k,(a,e) in enumerate(((.80,.0),(.90,-.12),(1.00,-.22),(1.10,-.30),(1.20,-.30),(1.32,-.10),(1.44,.05))): H.add(lock((s*a,e+J(.02)),TIE,.030,(.012,.0215,.013),n=16,thick=.25,arc=.90))
        for k in range(10): H.add(lock((s*(1.50+.175*k)+J(.02),-.24+J(.03)-.17*min(k,3)-.012*k),TIE,.032+J(.002),(.012,.0205,.0125),n=15,thick=.24,arc=.92))
        for k in range(2): H.add(strand(hang([(s*(.052+.010*k),.852-.012*k),(s*(.069+.003*k),.815),(s*(.0765+.002*k),.775),(s*(.073+.006*k)+J(.003),.735-.012*k)],.012),.0070,.36,20))
    for k in range(4): a=k*1.7+.4; H.add(strand([(np.cos(a)*.030,.970,-.016+np.sin(a)*.03),(np.cos(a)*.052,.990,-.016+np.sin(a)*.045),(np.cos(a)*.060+J(.01),.984+J(.008),-.016+np.sin(a)*.055)],.0042,.4,10))
    o=H.build(); HW=H.W; return o
PARTS=std_parts(.45,apron=(apron,(-.23,-.28,-.14),(.23,.70,.24),.0030,26000),band=(band_,(-.145,.735,-.15),(.10,.95,.12),.0020,14000),bun=(bun,(-.075,.91,-.08),(.075,1.025,.06),.0022,8000)); PARTS['head']=(head,(-.12,.44,-.13),(.12,.96,.11),.0020,28000)
ARM0=-.03
# ---------- 上色 ----------
import gown_paint as GP, gown_wear as GW
from gown_paint import *
from posekit import *
def extra(n,p,nn):
    x,y,z=p.T
    if n=='apron':
        b=APB(p); a=ang(p); sd=apside(p); str_=(y>.40)&((np.min([curve(p,c)[0] for c in STP],0)<.0135)&(b-.0115>-.0045)&(sd>-.002)|(y>.592)); f=np.where(str_,0,np.maximum((.5+.5*np.cos(a*11+noise(a*3+2,y*3,2.)*5))**2.5*sm(.38,.20,y),ridge(noise(x*15,y*11,3.))**3*.8)); e=np.minimum(np.abs(sd+.007),np.minimum(np.abs(y-.580),np.abs(y-APH(p)-.010))); ink=(~str_)*line(e,.0012)*.7+str_*line(np.min([np.abs(curve(p,c)[0]-.0115) for c in STP],0),.0014)*.8
        v=cloth(np.where(str_[:,None],col(94,86,78),col(121,118,112)),p,nn,f,ink,[apron,shirt],41,.36); w=noise(x*16+4,y*13,2.)*.62+noise(x*47,y*41,5.)*.38; m=(~str_)*sm(.60,.72,w)*.75; m2=(~str_)*sm(.645,.70,noise(x*22+31,y*19+8,1.)*.6+noise(x*60,y*52,9.)*.4); v=v*(1-m[:,None]*np.float32([.54,.53,.48])); return v*(1-m2[:,None]*np.float32([.66,.68,.52]))
    if n=='band': a=np.arctan2(x,z+.02); f=ridge(noise(a*2.2,y*85+a*3,2.))**2*.75; lo,hi=BO(p); return cloth(col(46,46,50),p,nn,f,(line(y-lo-.004,.0011)+line(hi-y-.004,.0011))*.6,[band_,cap],42,.25)
GP.setup(globals(),dict(img='qin_r.webp',feat=[('E',586,388,131,150)],oval=(586,388,133,152),keep=True,skin=(172,134,110),fade=(.0730,.0930),mix_=.45),
 dict(shirt=(62,59,61),collar=(48,46,49),inner=(120,112,102),cuff=(78,73,71),B1=(94,86,78),tie=(94,86,78),skirt=(58,56,58),skirt2=(68,65,66),skirt3=(48,46,48),legs=(52,50,52),boots=(48,43,44),blush=1.),extra,hc=(112,110,108),cut=.84,dens=dict(skirt=.70,apron=.95),
 patches=(('sleeve',1,.12,.004,.024,.020,.15,(84,76,70)),('body',-1,-.05,.52,.030,.028,.1,(78,72,70)),('skirt',1,.09,-.40,.030,.034,.2,(82,76,72))))
# ---------- 骨頭、菜刀與蒜、動作 ----------
def own(name,p,put):
    if name=='apron': GW.torso_w(p,put); return True
GW.setup(globals(),wide=False,head=('band',),props=('cleaver','garlic','block','stool'),own=own,dz=.034,swing=1,hw_=.036,stance=.064,nod=2,tilt=0,A=.15,B=.19,seat=.004,lap=.012)
def cleav(p): x,y,z=p[...,0],p[...,1],p[...,2]; e=np.interp(x,[-.022,.066],[.0030,.0006]).astype(np.float32); return np.maximum(box_(np.stack([x-.022-.05*(y+.085)*0,y+.092,0*z],-1),(.043,.082,1.)),np.abs(z)-e)
box_=lambda q,h:np.linalg.norm(np.maximum(np.abs(q)-np.float32(h),0),axis=-1)-.0015
def clhilt(p): x,y,z=p[...,0],p[...,1],p[...,2]; r=np.interp(y,[-.012,.0,.05,.10,.112],[.0085,.0105,.0118,.0125,.0100]).astype(np.float32); return smax(np.hypot(x,z*1.25)-r,np.maximum(-.014-y,y-.112),.003)
GB=[(0,-.075,.014,.027),(.030,-.095,-.004,.026),(-.028,-.100,.004,.027),(.004,-.122,.020,.025),(.020,-.142,-.008,.026),(-.022,-.146,-.004,.024),(.002,-.172,.004,.025),(0,-.110,-.022,.026)]
def garl(p):
    d=np.full(p.shape[:-1],9.,np.float32)
    for x,y,z,r in GB: q=p-np.float32([x,y,z]); a=np.arctan2(q[...,0],q[...,2]); d=np.minimum(d,smin(ell(q,(0,-.002,0),(r,r*.86,r))-.0016*np.cos(a*8),seg(q,(0,r*.6,0),(-x*.45,r*1.7,-z*.4),r*.30,.0032),.008))
    return np.minimum(d,smin(seg(p,(0,-.07,0),(0,.012,0),.0085,.0060)-.0014*np.cos(p[...,1]*260+np.arctan2(p[...,0],p[...,2])*2),seg(p,(0,.012,0),(.012,.052,.008),.0050,.0085),.004))
def block(p): r=np.hypot(p[...,0],p[...,2]); y=p[...,1]; a=np.arctan2(p[...,0],p[...,2]); R=np.interp(y,[0,.06,.35,.50,.60],[.138,.124,.112,.118,.122]).astype(np.float32)+.0035*noise(a*4,y*5,1.)*2; return smax(r-R,np.maximum(-y,y-.60),.006)
def radish(p): d=smin(seg(p,(-.075,.622,0),(.035,.624,.004),.0165,.0225),seg(p,(.035,.624,.004),(.075,.626,.006),.0225,.017),.01); return d
def leaf(p):
    d=9.
    for a in(-.5,-.15,.25,.6): c,_=curve(p,smooth_pts([(.078,.626,.006),(.105,.642,.006+.05*np.sin(a)),(.125,.630,.006+.075*np.sin(a))],10)); d=np.minimum(d,c-.0055)
    return d
def props():
    def pt(n,p,nn,f):
        x,y,z=p.T
        if n=='cleav': return np.where((x<.052+.004*noise(y*40,1.,1.))[:,None],col(92,96,98),col(172,178,180))*(.55+.7*noise(x*70,y*40,2.)[:,None])*(1-.5*(noise(x*50+3,y*46,7.)>.64)[:,None]*np.float32([1.,.9,.6]))
        if n=='clhilt': return wood(col(88,64,46),p,nn,f)
        if n=='garl': g=(y>-.052); a=noise(x*160,y*30,z*160); return np.where(g[:,None],col(146,122,82),col(196,186,174)*(1-.30*(noise(x*30,y*16,z*30)>.58)[:,None]*np.float32([.5,1.,.7])))*(.55+.6*a[:,None])*(.35+.65*ao(p,nn,[f]))
        if n=='radish': return col(206,202,190)*(.7+.35*noise(x*160,y*30,z*30)[:,None])*(.5+.5*ao(p,nn,[f,block]))
        if n=='leaf': return col(76,96,62)*(.6+.7*noise(x*60,y*60,z*60)[:,None])
        r=np.hypot(x,z); a=np.arctan2(x,z); top=nn[:,1]>.7; g=np.where(top,.5+.5*np.cos(r*330+noise(x*20,z*20,1.)*5),noise(a*11,y*3,2.)); cut=np.max([line((x-u)*np.cos(t)+(z-v)*np.sin(t),.0011)*(np.abs(-(x-u)*np.sin(t)+(z-v)*np.cos(t))<.03) for u,v,t in((.02,.01,.3),(-.02,.02,.1),(.0,-.02,-.2),(.04,-.03,.25),(-.05,-.01,.0),(-.03,-.05,.4))],0)*top; return np.where(top[:,None],col(138,108,76),col(78,58,44))*(.55+.6*g[:,None])*(1-.6*cut[:,None])*(.4+.6*ao(p,nn,[f]))
    return GW.make([('cleav',cleav,(-.03,-.185,-.005),(.075,.0,.005),.0011,1500),('clhilt',clhilt,(-.02,-.02,-.018),(.02,.12,.018),.0017,1500),('garl',garl,(-.06,-.205,-.055),(.062,.066,.052),.0019,9000),('block',block,(-.15,-.01,-.15),(.15,.61,.15),.0050,5000),('radish',radish,(-.10,.595,-.03),(.10,.655,.035),.0026,1500),('leaf',leaf,(.06,.60,-.06),(.14,.66,.075),.0024,1500)],pt,['cleaver','cleaver','garlic','block','block','block'])
def moves(g):
    N=GW.basics(g); A,E,s_,mx,hm,GY,blink=N.A,N.E,N.s_,N.mx,N.hm,N.GY,N.blink
    def hold(q,at=.048): o,(d,n,t)=N.grip(q,'R',at,.052,.017); Y=-t; q['cleaver']=(o,np.stack([d,Y,np.cross(d,Y)],1)); return q
    HIP=dict(wL=(.198,.352,.052),pL=(1.,-.05,-.55),hL=((-.62,-.42,.66),(.62,.25,.74)),cL=.16,thL=.0)   # 左手叉腰
    def carry(t):   # 提刀拎蒜
        b=s_(t*2); w=s_(t); q=N.idle(t); q.update(wR=(-.236,.352+.002*b,.165),pR=(-.55,-.3,-.8),hR=((.10,.22,.97),(-.98,.05,.12)),cR=.92,thR=.75,wL=(.250,.360+.002*b,.120),pL=(.55,-.3,-.8),hL=((.02,-.55,.84),(.78,.50,.35)),cL=.92,thL=.7,hd=E3(2+.6*b,5*w,-2)); o,(d,n,tt)=N.grip(q,'L',0.,.055,.020); q['garlic']=(o,E3(2*s_(t,.1),14,3*s_(t*2,.2))); return hold(q)
    def chop(t):   # 剁菜
        n_=5; u=(t*n_)%1; k=int(t*n_); h=(.5-.5*np.cos(2*np.pi*min(u/.72,1)))**.8 if u<.72 else 0.; hit=np.exp(-((u-.74)/.07)**2)+np.exp(-((u+.26)/.07)**2); x=(-.045+.018*(t*n_)) if t<.9 else -.045+.018*4.5*(1-(t-.9)/.1); q=dict(hp=(0,-.030-.006*hit,-.050),hr=E3(8),sp=E3(9+1.5*hit),ch=E3(8+1.5*hit,-4*h),nk=E3(6),hd=E3(10,-3),bl=blink(t,.33,.8),aL=(.080,GY,.02),aR=(-.085,GY,-.03),yL=14,yR=16); T=.0; Z=.335
        q['block']=((0,-.6,Z),np.eye(3)); tipy=T+.100+.150*h; q.update(wR=(-.105+x*.4+.02,tipy+.012,Z-.075-.01*h),pR=(-.9,-.35,-.35),hR=((.10,-.88+.55*h,.46+.3*h),(-.93,-.05,.1)),cR=.92,thR=.75,wL=(.110+x*.3,T+.068,Z-.058),pL=(.95,-.2,-.3),hL=((-.78,-.42,.46),(.05,.80,.60)),cL=.62,thL=.35); return hold(q)
    def scold(t):   # 叉腰罵人：右手指著人
        a=E((0,0),(.12,1),(.88,1),(1,0))(t); j=np.sin(2*np.pi*t*5)*sm(.12,.2,t)*sm(.88,.8,t); q=N.idle(t); r=dict(q); r.update(HIP,wR=(-.150+.008*j,.570+.026*j,.330),pR=(-.7,-.7,-.2),hR=((.12,.14+.35*j,.98),(-.45,.88,-.10)),cR=.95,thR=.6); N.lerp(q,r,a); q['xR']=dict(index=.95*(1-a)*.36+.06*a); q.update(hr=E3(2*a,8*a),sp=E3(4*a+1.2*j*a),ch=E3(3*a+1.2*j,-10*a),nk=E3(4+2*a),hd=E3(2+3*a+3*j,-3*a,3*np.sin(2*np.pi*t*2)*a),bl=blink(t,.3,.7)); return q
    def laugh(t):   # 捧腹大笑
        a=E((0,0),(.14,1),(.84,1),(1,0))(t); j=np.sin(2*np.pi*t*9)*sm(.12,.22,t)*sm(.86,.76,t); lean=E((0,0),(.18,-1),(.48,-1),(.62,1),(.80,1),(1,0))(t); q=N.idle(t); r=dict(q); r.update(HIP,wR=(-.045,.440+.007*j,.215),pR=(-.95,-.3,0),hR=((.88,.05,.25),(-.12,.10,.98)),cR=.22,thR=.1); N.lerp(q,r,a); q.update(hp=(0,-.006-.010*a+.004*j,0),sp=E3(6*lean+1.*j),ch=E3(6*lean+1.8*j),nk=E3(4+3*lean),hd=E3(9*lean+2*j,0,4*a),bl=1. if .22<t<.80 else blink(t,.92)); return q
    def hips(t): q=N.idle(t); q.update({k:v for k,v in HIP.items()}); q.update(wR=(-.198,.352,.052),pR=(-1.,-.05,-.55),hR=((.62,-.42,.66),(-.62,.25,.74)),cR=.16,thR=.0); return q
    return [('idle',lambda t:hips(t),5.),('walk',N.walk,1.12),('run',N.run,.70),('wave',N.wave,3.),('bow',N.bow,3.8),('carry2',carry,5.),('chop',chop,3.4),('scold',scold,3.8),('laugh',laugh,3.6),('sit',N.sit,5.)]
