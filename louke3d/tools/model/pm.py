# 過路客（男）：壓低的斗笠、破袖短打、斜背的小包袱
import man,gown; from sculpt import *
man.setup(w=1.03,d=.98,ex=.0340,hw=((.70,1.26),(.7215,1.25),(.735,1.21),(.7505,1.15),(.79,1.05),(.8137,1.01),(.865,1.),(.95,1.)),neck=(.0445,.051),nose=1.16,cheek=1.,slim=1.14,male=1.05,
 lm=dict(eyes=((319,520),(581,520)),tip=(450,688),base=(450,725),mouthR=(354,793),mouth=(450,784),mouthL=(548,796),chin=(450,936)),
 rs=(.014,.045,.057,.062,.066,.074),ds=(0,0,.016,.036,.060),le=.50,cuff=None,hem=-.18,rag=.10,npl=12,pleat=.7,XR=[(.675,.056),(.655,.056),(.500,-.034),(.375,-.115)],XL=[(.675,.056),(.655,.056),(.500,.034)],yv=.500,lw=.044,iw=.012,
 bands=((.366,.0230,.0085,.0055,'B1',.02),(.380,.0060,.0120,.0040,'B1',-.05)),knot=(-.078,.364),tails=(([(-.080,.360),(-.088,.28),(-.092,.19),(-.096,.12)],.0120),([(-.072,.358),(-.072,.29),(-.074,.225)],.0100)),bowk=.8,trs=(.074,.060,.044,-.44,.030),ft=1.16)
from gown import *; from man import *
gown.prep_belt(); from gown import RB,KNP
HC0=np.float32([0,-.004,-.016]); HT=np.radians(-4.); RIM=.215; HY=PchipInterpolator([0,.014,.040,.080,.120,.165,.215,.34],[1.020,1.006,.982,.950,.922,.893,.858,.80])
def hq(p): q=p-HC0; y,z=q[...,1]-.9,q[...,2]; return np.stack([q[...,0],y*np.cos(HT)+z*np.sin(HT)+.9,-y*np.sin(HT)+z*np.cos(HT)],-1)
WV=lambda a,r:np.cos(a*30+np.pi*np.floor(r/.0145))*np.cos(r/.0145*np.pi*2)   # 竹片一上一下
def hat(p):
    q=hq(p); r=np.hypot(q[...,0],q[...,2]); a=np.arctan2(q[...,0],q[...,2]); y=HY(np.minimum(r,.34)).astype(np.float32); d=smax(np.abs(q[...,1]-y)*.84-.0046-.0014*WV(a,r)*sm(.02,.06,r),r-RIM,.003); rim=np.hypot(r-RIM+.002,q[...,1]-HY(RIM))-.0072-.0010*np.cos(a*50); bd=np.hypot(r-.070,q[...,1]-HY(.070)-.003)-.0052; return np.minimum(np.minimum(np.minimum(d,rim),bd),ell(q,(0,1.022,0),(.0120,.0150,.0120)))*.8
CRD=[smooth_pts([(s*.076,.836,.004),(s*.0735,.790,.018),(s*.066,.745,.034),(s*.040,.708,.050),(s*.008,.690,.052)],20) for s in(1,-1)]
def cord(p): d=np.minimum(*[curve(p,c)[0] for c in CRD])-.0032; return np.minimum(d,np.minimum(ell(p,(0,.690,.053),(.008,.007,.006)),np.minimum(seg(p,(.002,.690,.054),(.010,.655,.062),.0028),seg(p,(-.002,.690,.054),(-.012,.662,.062),.0028))))
STP=smooth_pts([(.070,.662,-.050),(.082,.655,.000),(.072,.605,.075),(.020,.520,.105),(-.050,.430,.095),(-.112,.385,.040),(-.128,.380,-.020)],34); STP=proj(STP,torso0,.0085); BC=np.float32([.086,.505,front(.086,.505,.0)+.040])
def bagq(p): q=p-BC; a=np.arctan2(q[...,0],q[...,2]); return q,a,q[...,1]
def bag_(p):
    q,a,y=bagq(p); fo=(.5+.5*np.cos(a*8+noise(a*2,y*9,1.)*4))**2*sm(-.02,.055,y); b=smin(ell(q,(0,-.018,0),(.056,.060,.044)),ell(q,(0,-.034,.002),(.060,.044,.046)),.02)-.002*noise(q[...,0]*30,y*30,q[...,2]*30)+.006*fo; r=np.hypot(q[...,0],q[...,2]*1.1); nk=np.interp(y,[.028,.050,.062,.090],[.036,.015,.012,.034]).astype(np.float32); b=smin(b,np.maximum(r-nk+.003*fo,np.maximum(.02-y,y-.064)),.008); tp=np.maximum(np.maximum(np.abs(r-nk-.005*np.cos(a*6+y*50))-.0026,.046-y),y-.092-.008*np.cos(a*5)); return np.minimum(np.minimum(b,tp),np.maximum(np.abs(r-.0155)-.0045,np.abs(y-.058)-.0060))
def gear(p): dc,_=curve(p,STP); st=smax(dc-.0098,np.abs(torso0(p)-.0100-.001*np.cos(dc*900))-.0030,.002); return np.minimum(st,bag_(p))*.85
def hair():
    global HW; H=Hair(43); J=H.J; comb(H,(np.pi,.62),.024,.92,.015,.011)
    for s in(1,-1):
        for k in range(4): H.add(strand_on([(s*(.060+.0015*k),.846-.010*k),(s*(.0635+.001*k),.820-.010*k),(s*(.0628+.0015*k)+J(.001),.794-.010*k)],.0088,.006,14))
    o=H.build(); HW=H.W; V=o[0]; q=hq(V); r=np.hypot(q[:,0],q[:,2]); lim=HY(np.minimum(r+.012,.33))-.012; e=q[:,1]-lim; m=(e>0)&(r<.2); k=np.clip((e+.022)/.020,0,1)*(r<.2); f=1-k*(1-np.minimum(1,(.066+.35*np.maximum(r-.066,0))/np.maximum(r,1e-4))); V[:,0]=HC0[0]+(V[:,0]-HC0[0])*f; V[:,2]=HC0[2]+(V[:,2]-HC0[2])*f; V[m,1]-=(e-.003*np.tanh(e/.012))[m]; return o
_sh=shirt
def shirt(p):   # 袖口撕成一條一條
    q=arm_tl(p); a=np.arctan2(q[...,1],q[...,2]); e=.5*np.abs(((a*7/(2*np.pi))%1)-.5)*2+.5*noise(a*5,1.,np.sign(p[...,0])*3.); return np.maximum(_sh(p),np.where(sleeve0(p)<torso0(p)+.02,q[...,0]-(LE-.075*e),-9.))
PARTS=std_parts(.46,hat=(hat,(-.25,.82,-.26),(.25,1.05,.23),.0027,22000),cord=(cord,(-.09,.64,-.01),(.09,.85,.08),.0016,3000),gear=(gear,(-.15,.35,-.08),(.17,.68,.21),.0024,16000)); PARTS['shirt']=(shirt,(-.47,.10,-.22),(.47,.69,.22),.0030,42000); PARTS['skirt']=(skirt,(-.36,-.30,-.32),(.36,S.ytop+.03,.32),.0040,34000)
ARM0=-.03
# ---------- 上色 ----------
import gown_paint as GP, gown_wear as GW
from gown_paint import *
from posekit import *
def extra(n,p,nn):
    x,y,z=p.T
    if n=='hat': q=hq(p); r=np.hypot(q[:,0],q[:,2]); a=np.arctan2(q[:,0],q[:,2]); w=WV(a,r); g=noise(a*40,r*60,1.); rim=(np.abs(r-RIM)<.010)|(np.abs(r-.070)<.0068); c=col(146,124,82)*(.40+.38*(w>0)+.55*g)[:,None]*(1-.55*line(w,.16)*sm(.02,.06,r))[:,None]*(1-.35*sm(.60,.75,noise(x*18,z*18,3.)))[:,None]; c=np.where(rim[:,None],col(124,98,60)*(.5+.6*np.cos(a*25)[:,None]**2),c); return c*np.where(nn[:,1]<-.1,.38,1.)[:,None]*(.45+.55*ao(p,nn,[hat,cap,head]))
    if n=='cord': return col(120,104,74)*(.5+.6*np.cos(y*500)[:,None]**2)*(.45+.55*ao(p,nn,[head,cord]))
    if n=='gear': q,a,Y=bagq(p); b=bag_(p)<.0016; rp=b&(np.abs(Y-.058)<.0072)&(np.hypot(q[:,0],q[:,2])<.024); f=np.where(b,(.5+.5*np.cos(a*8+noise(a*2,Y*9,1.)*4))**2*sm(-.02,.055,Y)*.9+ridge(noise(q[:,0]*18,Y*18,q[:,2]*18))**4*.5,0); c=np.where(b[:,None],col(112,102,84),col(84,72,58)); c=np.where(rp[:,None],col(130,110,74),c); return cloth(c,p,nn,f,(~b)*line(curve(p,STP)[0]-.0088,.0012)*.8,[gear,shirt],51,.34)
GP.setup(globals(),dict(img='pm_r.webp',keep=True,skin=(158,124,98),fade=(.0670,.0960),mix_=.30),
 dict(shirt=(88,86,80),collar=(70,68,64),inner=(112,106,96),B1=(66,62,56),tie=(66,62,56),skirt=(82,80,74),skirt2=(96,93,86),skirt3=(66,64,60),trousers=(70,68,64),legs=(150,118,92),boots=(54,50,46),blush=.3,stain=.42),extra,hc=(32,31,32),dens=dict(hat=.80,trousers=.8,skirt=.85,gear=1.2,cord=1.2),
 patches=(('body',-1,.05,.46,.034,.036,.1,(72,70,66)),('sleeve',-1,.10,.0,.026,.028,.2,(100,97,90)),('skirt',1,.085,.10,.030,.034,.1,(68,66,62)),('skirt',-1,-.06,.12,.034,.030,.1,(98,95,88))))
# ---------- 骨頭、動作 ----------
def own(name,p,put):
    if name=='trousers': GW.legs_w(p,put); return True
    if name=='cord': put('head',1); return True
    if name=='gear': b=bag_(p)<.004; GW.torso_w(p,lambda k,v:put(k,v*~b)); put('chest',b*1.); return True
GW.setup(globals(),lap=-.028,head=('hat',),own=own,wide=False,arms='down',dz=.0,stance=.068,hw_=.020,nod=1,tilt=0,A=.175,B=.23)
S0=1.06; STOOP=3
def props(): return GW.make([],lambda *a:None,[])
def moves(g):
    N=man.basics(g); A,E,s_,mx,hm,GY,blink=N.A,N.E,N.s_,N.mx,N.hm,N.GY,N.blink
    def tip(t):   # 扶斗笠致意
        a=E((0,0),(.24,1),(.74,1),(1,0))(t); n=E((0,0),(.26,0),(.42,1),(.58,1),(.74,0),(1,0))(t); q=N.idle(t); q['wR']=mx(q['wR'],(-.160,.806-.010*n,.232+.022*n),a)+A([-.12,-.05,.10])*4*a*(1-a)*.6; q['pR']=mx(q['pR'],(-.85,-.6,-.05),a); q['hR']=hm(q['hR'],((.34,.52,-.60),(-.62,.10,.55)),a); q['cR']=q['cR']*(1-a)+.42*a; q['thR']=.25+.3*a; q.update(sp=E3(5*n),ch=E3(3*n),nk=E3(4),hd=E3(1-3*n,-4*a,-2*a),bl=blink(t,.1,.9)); return q
    def gong(t): b=E((0,0),(.18,0),(.40,1),(.60,1),(.82,0),(1,0))(t); q=N.gong(t); q.update(hr=E3(5*b),sp=E3(8*b),ch=E3(6*b),nk=E3(4-4*b),hd=E3(2-9*b),bl=blink(t,.10,.90)); return q
    def cold(t):   # 兩手搓一搓、呵一口氣
        a=E((0,0),(.16,1),(.86,1),(1,0))(t); r=np.sin(2*np.pi*t*9)*sm(.16,.24,t)*sm(.86,.78,t); h=E((0,0),(.42,0),(.52,1),(.70,1),(.80,0),(1,0))(t); q=N.idle(t); k=dict(q); k.update(wL=(.040,.470+.070*h+.010*r,.235-.03*h),wR=(-.040,.468+.070*h-.010*r,.240-.03*h),pL=(.95,-.40,-.1),pR=(-.95,-.40,-.1),hL=((-.62,.62,.45),(.70,.45,.50)),hR=((.62,.62,.45),(-.70,.45,.50)),cL=.18,cR=.18,thL=.2,thR=.2); N.lerp(q,k,a); q.update(sp=E3(4*a),ch=E3(6*a+.5*r),nk=E3(4+4*h),hd=E3(2+7*h),bl=max(.5*h,blink(t,.1,.36,.92))); return q
    def look(t):   # 不安地四下張望
        k=N.K((0,0),(.12,1),(.34,1),(.50,-1),(.74,-1),(.90,0))(t); q=N.idle(t); q.update(hr=E3(0,5*k),sp=E3(2,5*k),ch=E3(1,8*k),nk=E3(2,10*k),hd=E3(-1,22*k,-2*k),bl=blink(t,.05,.42,.83)); q['wR']=(-.010,.415,.180); q['pR']=(-.9,-.5,-.2); q['hR']=((.86,.38,.10),(-.10,.30,.95)); q['cR']=.55; return q
    return [('idle',N.idle,5.),('walk',N.walk,1.12),('run',N.run,.70),('bow',gong,3.6),('tip',tip,3.4),('cold',cold,4.6),('look2',look,5.),('sit',N.sit,5.)]
