# 過路客（女）：兜帽斗篷在頸前打結、懷裡抱著包袱。pf 是中年婦人、py 是年輕女子，由 pf.py、py.py 帶入設定
import gown,cloak_who; from sculpt import *; WHO=cloak_who.WHO; YG=WHO=='py'
gown.setup(ex=.0340,male=0. if YG else .25,ears=False,nose=1. if YG else 1.08,cheek=1. if YG else 1.12,neck=(.0345,.039) if YG else (.037,.043),slim=.90 if YG else .98,
 hw=((.70,1.24),(.7215,1.21),(.735,1.17),(.7505,1.12),(.79,1.05),(.8137,1.02),(.865,1.01),(.95,1.)) if YG else ((.70,1.34),(.7215,1.31),(.735,1.26),(.7505,1.19),(.79,1.08),(.8137,1.04),(.865,1.02),(.95,1.)),sh=(.119,.600,-.014) if YG else (.127,.598,-.015),ua=.221,fa=.200,
 lm=dict(eyes=((319,520),(581,520)),tip=(450,688),base=(450,725),mouthR=(356,795),mouth=(450,784),mouthL=(545,794),chin=(450,936)),
 body=[(.670,.045,.014,-.072),(.652,.058,.024,-.081),(.628,.083,.042,-.088),(.605,.106,.057,-.093),(.57,.121,.076,-.095),(.52,.126,.088,-.093),(.47,.126,.088,-.092),(.42,.124,.085,-.090),(.36,.127,.086,-.092),(.30,.134,.092,-.098),(.24,.142,.098,-.106)],
 skirt=[(.40,.118,.080,-.084),(.36,.121,.083,-.087),(.30,.131,.091,-.096),(.22,.146,.103,-.109),(.10,.167,.121,-.128),(-.10,.194,.147,-.155),(-.35,.224,.176,-.184),(-.60,.248,.200,-.208)],
 ytop=.392,hem=-.570,rag=.030,npl=17,pleat=.85,rs=(.013,.040,.052,.058,.064,.072),ds=(0,0,.018,.040,.062),le=.86,cuff=(.022,.0052),XR=[(.675,.047),(.655,.046),(.575,-.010),(.385,-.108)],XL=[(.675,.047),(.655,.046),(.575,.010)],yv=.575,lw=.034,iw=.010,
 bands=((.368,.0190,.0085,.0052,'B1',.0),(.376,.0055,.0120,.0038,'B1',.04)),knot=(.050,.366),tails=(([(.052,.362),(.060,.28),(.064,.20),(.068,.13)],.0105),([(.044,.360),(.044,.30),(.046,.235)],.0090)),bowk=.75,
 FW=[(.70,.0640),(.78,.0660),(.82,.0640),(.845,.055),(.862,.040),(.876,.020),(.886,.004),(.893,-.02)],caplo=.735,capvol=.0100,part=False)
from gown import *
gown.prep_belt(); from gown import RB,KNP
TOR=Loft([(.560,.165,.120,-.128),(.600,.146,.100,-.118),(.640,.112,.076,-.106),(.680,.090,.066,-.098),(.720,.083,.070,-.098),(.770,.084,.080,-.102)],n=2.1,zc=-.016)
ANGH=lambda p:np.arctan2(p[...,0],p[...,2]+.02)
def hd0(p): h=smin(HEAD(p)-.0215,ell(p,(0,.915,-.018),(.066,.070,.092)),.03); y=p[...,1]; return smin(smin(h,TOR(p),.030),np.where(y<.70,cloth0(p)-.0125,9.),.026)
def opn(p): return (np.hypot(p[...,0]/.0600,(p[...,1]-.790)/np.where(p[...,1]>.790,.0820,.0900))-1)*.058   # 臉露出來的開口
def fold(p): x,y,z=p[...,0],p[...,1],p[...,2]; a=ANGH(p); lo=ridge(noise(a*3.4+2,y*7+np.abs(a)*2.2,2.))**2*sm(.80,.70,y); hi=ridge(noise(a*1.4+5,(y-.80)*15+np.cos(a)*2,6.))**3*sm(.74,.86,y); rm=np.exp(-((opn(p)-.016)/.010)**2)*(z>0)*.8; return np.clip(np.maximum(lo,hi*.8),0,1)*(1-.5*rm)
def hood(p):
    x,y,z=p[...,0],p[...,1],p[...,2]; a=ANGH(p); u=hd0(p); f=fold(p); d=np.abs(u+.0010+.0065*f)-.0068; d=smax(d,-np.where(z>.0,opn(p),9.),.003); d=smin(d,smax(np.hypot(u,opn(p)-.004)-.0070,-z,.003),.003); r=np.hypot(x*.92,(z+.018)*1.05)-(.158+.012*np.cos(a*6+1)+.014*(noise(a*4,1.,1.)-.5)); return smax(d,np.where(y<.72,np.maximum(r,.548+.020*np.abs(x)*6-y),-9.),.004)*.85
KN=np.float32([0,.632,0]); KN[2]=float(np.linspace(.02,.25,461)[np.argmax(hd0(np.stack([0*np.ones(461),np.full(461,.632),np.linspace(.02,.25,461)],-1).astype(np.float32))>.004)])
def _hz(x,y,off): z=np.linspace(.0,.25,501); return float(z[500-np.argmax(np.minimum(hd0(q:=np.stack([np.full(501,x),np.full(501,y),z],-1).astype(np.float32)),cloth0(q))[::-1]<off)])
def _t(P): return smooth_pts([KN]+[(x,y,_hz(x,y,.010)+.004) for x,y in P],16)
TL=[_t([(.020,.600),(.038,.560),(.046,.515)]),_t([(-.016,.602),(-.028,.565),(-.030,.532)])]
def knot_(p):
    d=ell(p,KN+np.float32([0,0,.004]),(.0165,.0150,.0130)); d=smin(d,seg(p,KN+np.float32([-.030,.022,-.004]),KN+np.float32([.012,-.004,.006]),.0115,.0100),.004); d=smin(d,seg(p,KN+np.float32([.030,.022,-.004]),KN+np.float32([-.012,-.004,.006]),.0115,.0100),.004)
    for c in TL: dc,u=curve(p,c); w=np.interp(u,[0,.3,1],[.008,.0165,.0190]); d=np.minimum(d,smax(smax(dc-w,np.abs(p[...,2]-np.interp(p[...,1],c[::-1,1],c[::-1,2])-.003*np.sin(p[...,0]*150))-.0030,.001),c[-1][1]+.008*np.sin(p[...,0]*240)-p[...,1],.001)*.85)
    return d
def hair():
    global HW; H=Hair(37); J=H.J
    for s in(1,-1):
        for k in range(5): H.add(strand(hang([(s*(.004+.006*k),.888-.003*k),(s*(.030+.004*k),.872-.004*k),(s*(.048+.002*k),.842),(s*(.0555+.001*k),.805-.006*k),(s*(.057+.001*k)+J(.001),.768-.010*k)],.0055),.0088-.0006*k,.30,20))
    o=H.build(); HW=H.W; return o
PARTS=std_parts(.45,hood=(hood,(-.20,.53,-.175),(.20,1.01,.155),.0027,30000),knot=(knot_,(-.07,.49,.02),(.07,.68,.17),.0018,5000)); PARTS['skirt']=(skirt,(-.36,-.62,-.32),(.36,S.ytop+.03,.32),.0040,46000)
ARM0=-.01
# ---------- 上色 ----------
import gown_paint as GP, gown_wear as GW
from gown_paint import *
from posekit import *
HD=(76,78,78) if YG else (68,66,64)
def extra(n,p,nn):
    x,y,z=p.T
    if n=='hood': ins=hd0(p)<-.0045; v=cloth(col(*HD),p,nn,fold(p),line(opn(p)-.0125,.0011)*(z>0)*.7,[hood,head],42,.34); wt=ridge(noise(ANGH(p)*7,y*3.2,4.))>.972; return v*np.where(ins,.45,1.)[:,None]*(1+.7*(wt&~ins)[:,None]*np.float32([1.1,1.,.85]))
    if n=='knot': return cloth(col(*HD)*.92,p,nn,ridge(noise(x*60,y*20,3.))**3*.8,0*x,[knot_,hood],43,.3)
GP.setup(globals(),dict(img=WHO+'_r.webp',keep=True,skin=(190,156,134) if YG else (164,130,108),fade=(.0610,.0880) if YG else (.0640,.0920),mix_=.32),
 dict(shirt=(88,92,92) if YG else (80,76,72),collar=(70,73,74) if YG else (62,59,56),inner=(122,118,108),cuff=(74,77,78) if YG else (66,63,60),B1=(64,62,58),tie=(64,62,58),skirt=(82,85,85) if YG else (74,70,66),skirt2=(97,99,97) if YG else (88,83,77),skirt3=(66,69,70) if YG else (58,55,52),legs=(70,68,64),boots=(48,45,43),blush=.6 if YG else .3,stain=.40),extra,hc=(30,30,33) if YG else (44,42,42),dens=dict(skirt=.75,hood=1.0,knot=1.2),
 patches=(('sleeve',1,.16,.0,.026,.028,.2,(66,64,62)),('skirt',1,-.085,-.20,.034,.038,.08,(66,64,62)),('skirt',-1,.05,-.10,.034,.034,-.1,(96,94,88))))
# ---------- 骨頭、包袱、動作 ----------
def own(name,p,put):
    if name=='hood': x,y,z=p.T; k=sm(.690,.752,y-.25*np.clip(z,0,.1)); GW.torso_w(p,lambda b,v:put(b,v*(1-k))); put('head',k); return True
    if name=='knot': put('chest',.6); put('neck',.4); return True
GW.setup(globals(),props=('bag','stool'),own=own,wide=False,dz=.012,nod=4,tilt=1,A=.150 if YG else .140,B=.205,hw_=.01)
S0=1.0 if YG else 1.02; STOOP=2 if YG else 5
def bag(p):   # 包袱：原點在中央，結在上面
    a=np.arctan2(p[...,0],p[...,2]); y=p[...,1]; fo=(.5+.5*np.cos(a*9+noise(a*2,y*9,1.)*4))**2*sm(-.02,.075,y); b=smin(ell(p,(0,-.010,0),(.088,.076,.068)),ell(p,(0,-.034,.002),(.094,.054,.070)),.03)-.003*noise(p[...,0]*24,y*24,p[...,2]*24)+.0085*fo; r=np.hypot(p[...,0],p[...,2]*1.1); nk=np.interp(y,[.040,.072,.088,.126],[.054,.021,.017,.046]).astype(np.float32); b=smin(b,np.maximum(r-nk+.004*fo,np.maximum(.03-y,y-.090)),.010); tp=np.maximum(np.maximum(np.abs(r-nk-.007*np.cos(a*5+y*40))-.0030,.066-y),y-.126-.011*np.cos(a*4)); return np.minimum(np.minimum(b,tp),np.maximum(np.abs(r-.0210)-.0055,np.abs(y-.082)-.0075))*.85
def props():
    def pt(n,p,nn,f): a=np.arctan2(p[:,0],p[:,2]); y=p[:,1]; rp=(np.abs(y-.082)<.0090)&(np.hypot(p[:,0],p[:,2])<.032); fo=(.5+.5*np.cos(a*9+noise(a*2,y*9,1.)*4))**2*sm(-.02,.075,y); v=cloth(np.where(rp[:,None],col(124,106,72),col(118,108,90) if YG else col(104,92,78)),p,nn,np.where(rp,0,fo*.9+ridge(noise(p[:,0]*16,y*16,p[:,2]*16))**4*.5),0*y,[bag],52,.36); return GP.patch(v,p,a*.08,y,~rp,3.1,(.6*.08,-.030,.026,.024,.15,(88,82,74)))
    return GW.make([('bag',bag,(-.105,-.100,-.085),(.105,.150,.085),.0024,14000)],pt,['bag'])
def moves(g):
    N=GW.basics(g); A,E,s_,mx,hm,GY,blink=N.A,N.E,N.s_,N.mx,N.hm,N.GY,N.blink; zf=float(front(.0,.42,0.))
    def hug(q,b=0.,o=(0,0,0),r=(0,0,0)):   # 右手按著結、左臂托在底下（原畫姿勢）
        O=A([.042,.420+b,zf+.074])+A(o); R=E3(4,12,-6)@E3(*r); q['bag']=(O,R); at=lambda *v:O+R@A(v,float); d=lambda *v:R@A(v,float)
        q.update(wR=at(-.066,.080,.054),pR=(-.92,-.52,-.10),hR=(d(.92,-.06,-.02),d(-.10,.52,.85)),cR=.46,thR=.35,wL=at(.044,-.082,.072),pL=(.90,-.60,-.20),hL=(d(-.97,.04,-.06),d(.02,-.55,.83)),cL=.26,thL=.2); return q
    def idle(t): return hug(N.idle(t),.0018*s_(t*2))
    def walk(t): return hug(N.walk(t),.004*np.cos(4*np.pi*t),(0,0,0),(0,0,1.5*s_(t)))
    def bow(t): b=E((0,0),(.22,0),(.44,1),(.60,1),(.84,0),(1,0))(t); q=N.idle(0); q.update(hp=(0,-.004-.045*b,-.02*b),hr=E3(4*b),sp=E3(7*b),ch=E3(6*b),nk=E3(4+8*b),hd=E3(4+10*b,0,2),bl=1. if .42<t<.60 else blink(t,.08,.92),aR=(-.050,GY+.010*b,-.018-.050*b),tR=14*b,oR=-12*b); return hug(q,-.050*b,(0,0,.028*b),(8*b,0,0))
    def cold(t):   # 縮起肩膀發抖
        a=E((0,0),(.14,1),(.88,1),(1,0))(t); j=np.sin(2*np.pi*t*26)*sm(.16,.24,t)*sm(.86,.78,t)*(.5+.5*np.sin(2*np.pi*t*3)); q=N.idle(t); q.update(sp=E3(5*a,0,.4*j),ch=E3(7*a,0,.6*j),nk=E3(4+5*a),hd=E3(4+5*a,-4*a,2+.8*j),bl=1. if .40<t<.52 else blink(t,.1,.7,.92)); return hug(q,.012*a+.0012*j,(-.006*a,0,-.014*a))
    def look(t):   # 抱緊包袱，左右張望
        k=N.K((0,0),(.12,1),(.34,1),(.50,-1),(.74,-1),(.90,0))(t); q=N.idle(t); q.update(hr=E3(0,5*k),sp=E3(3,5*k),ch=E3(3,8*k),nk=E3(3,9*k),hd=E3(1,17*k,-2*k),bl=blink(t,.05,.42,.83)); return hug(q,.006,(.010*k,0,-.006))
    def sit(t):   # 坐著，包袱擱在膝上
        b=s_(t*2); q=N.sit(t); q['aL']=(.066,GY,.290); q=hug(q,.0015*b,(-.030,-.340,.075)); q['pR']=(-.92,-.30,-.4); q['pL']=(.92,-.30,-.4); return q
    return [('idle',idle,5.),('walk',walk,1.14),('bow',bow,3.8),('cold',cold,4.4),('look2',look,5.),('cry',N.cry,4.6),('sit',sit,5.)]
