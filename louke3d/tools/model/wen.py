# 廟祝老溫：光頭、笑眼、立領斜襟長衫、寬袖、胸前一串大念珠；道具是籤筒
import man,gown; from sculpt import *; from scipy.spatial import cKDTree
man.setup(w=1.09,d=1.17,ex=.0335,hw=((.70,1.42),(.7215,1.40),(.735,1.35),(.7505,1.27),(.79,1.13),(.8137,1.10),(.865,1.11),(.95,1.12)),neck=(.0455,.052),nose=1.12,cheek=1.3,slim=1.06,male=.7,plump=.55,
 lm=dict(eyes=((541,248),(694,248)),tip=(614,331),base=(613,353),mouthR=(528,384),mouth=(614,389),mouthL=(700,382),chin=(614,485)),
 rs=(.014,.046,.058,.066,.074,.084),ds=(0,0,.024,.070,.115),le=.86,cuff=(.017,.0046),hem=-.580,rag=.006,npl=9,pleat=.5,XR=[(.675,-.003),(.650,-.004),(.625,-.022),(.590,-.070),(.540,-.128),(.48,-.170)],XL=[(.675,.0),(.655,.0),(.640,.0)],yv=.70,lw=.011,
 bands=((.374,.0125,.0066,.0040,'B1',0),),FW=[(.70,.0620),(.76,.0660),(.80,.0670),(.84,.066),(.88,.062),(.90,.055),(.93,.040)],caplo=.745,ft=1.12)
from gown import *; from man import *
gown.prep_belt(); from gown import RB,KNP
_h0=head
def squash(p): y=p[...,1]; return np.stack([p[...,0],np.where(y>.835,.835+(y-.835)*(1+.30*sm(.835,.875,y)),y),p[...,2]],-1).astype(np.float32)   # 頭頂壓低，額頭不要太高
def head(p): return smin(_h0(squash(p))*.86,ell(p,(0,.748,-.046),(.054,.060,.050)),.045)   # 沒有頭髮遮，後頸要順
def scalp(p): return ell(p,(0,.855,-.018),(.030,.030,.030))   # 光頭：髮底縮進頭裡，看不到
def hair():   # 只有後腦貼著頭皮的一點髮根
    global HW; H=Hair(17); H.add(strand([(-.012,.86,-.02),(0,.865,-.02),(.012,.86,-.02)],.004,.3,8)); o=H.build(); HW=H.W; return o
_B=[(0,.668,-.082),(.050,.664,-.058),(.078,.648,-.010),(.082,.610,.052),(.078,.560,.090),(.070,.505,.100),(.050,.455,.105),(.024,.428,.110),(0,.420,.110)]; _B=_B+[(-a,b,c) for a,b,c in _B[-2::-1]]; BC=proj(smooth_pts(_B,240),lambda q:np.minimum(cloth0(q),neck_(q,.0455,.052)-.004),.0105)
_s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(BC,axis=0),axis=1))]; NB=int(_s[-1]/.0216); BP=np.stack([np.interp(np.linspace(0,_s[-1],NB),_s,BC[:,i]) for i in range(3)],1).astype(np.float32); BT=cKDTree(BP)
def beads(p): s=p.shape[:-1]; d=BT.query(p.reshape(-1,3),workers=2)[0].reshape(s).astype(np.float32); return d-.0106
KN=[(.004,.648),(-.050,.604),(-.106,.556)]; KZ=[np.float32([x,y,front(x,y,.004)+.004]) for x,y in KN]
def trim(p):   # 立領與三顆布釦
    x,y,z=p[...,0],p[...,1],p[...,2]; n=neck_(p,.0455,.052); top=.698-.30*np.clip(z,-.02,.06)+.05*np.clip(-z,0,.1); d=smax(np.abs(n-.0085)-.0036,np.maximum(y-top,.640-.16*np.clip(z+.02,0,.09)-y),.002); d=np.maximum(d,-np.maximum(np.abs(x+.002)-.0032,.02-z))
    e=np.full(d.shape,9.,np.float32)
    for i,c in enumerate(KZ):
        a=(0,-.62,-.62)[i]; q=p-c; u,v=q[...,0]*np.cos(a)+q[...,1]*np.sin(a),-q[...,0]*np.sin(a)+q[...,1]*np.cos(a); u,v=(u,v) if i==0 else (v,u); e=np.minimum(e,np.linalg.norm(q,axis=-1)-.0070)
        for s in(1,-1): e=np.minimum(e,np.maximum(np.abs(np.hypot(u-s*.0170,v*2.0)-.0105)-.0030,np.abs(cloth0(p)-.0060)-.0050))
    return np.minimum(d,np.maximum(e,.02-z))*.85
PARTS=std_parts(.47,cap=(scalp,(-.05,.81,-.06),(.05,.90,.03),.005,400),beads=(beads,(-.12,.39,-.14),(.12,.70,.19),.0018,22000),trim=(trim,(-.16,.52,-.12),(.10,.72,.16),.0017,9000)); PARTS['skirt']=(skirt,(-.36,-.62,-.32),(.36,S.ytop+.03,.32),.0040,46000); PARTS['head']=(head,)+PARTS['head'][1:]; PARTS['shirt']=(shirt,(-.47,.02,-.24),(.47,.69,.24),.0031,46000)
ARM0=-.01
# ---------- 上色 ----------
import gown_paint as GP, gown_wear as GW
from gown_paint import *
from posekit import *
def extra(n,p,nn):
    x,y,z=p.T
    if n=='head': S.ears=0; c=GP.skin_head(p,nn); S.ears=1; e=EAR(p); return c*(1-.45*line(e-.0010,.0020)*(np.abs(x)>.055)*(HEAD(p)<.004))[:,None]
    if n=='beads': d,i=BT.query(p); g=noise(x*120,y*120,z*120+i); return col(92,60,42)*(.55+.55*g[:,None])*(1-.55*line(d-.0112,.0016))[:,None]*(.75+.5*((i*7919)%5/5))[:,None]*(.35+.65*ao(p,nn,[beads,shirt]))
    if n=='trim': return cloth(col(58,56,54),p,nn,0*x,line(neck_(p,.0455,.052)-.0125,.0010)*(y<.645)*.5,[trim,shirt,head],21,.2)
GP.setup(globals(),dict(img='wen_r.webp',keep=True,skin=(172,136,110),fade=(.0720,.1060),mix_=.30),
 dict(shirt=(84,80,74),collar=(60,57,54),cuff=(72,68,63),B1=(76,72,67),tie=(70,66,62),skirt=(80,76,70),skirt2=(92,87,80),skirt3=(68,64,60),legs=(70,66,62),boots=(46,43,42),blush=.7,stain=.34),extra,hc=(120,112,104),dens=dict(skirt=.72,beads=1.0,trim=1.4),
 patches=(('sleeve',-1,.16,-.01,.026,.026,.2,(74,70,65)),('skirt',1,.085,-.22,.030,.034,.08,(92,86,78)),('skirt',-1,.05,-.10,.032,.034,-.1,(66,62,58))))
# ---------- 骨頭、籤筒、動作 ----------
def own(name,p,put):
    if name=='beads': GW.torso_w(p,put); return True
    if name=='trim': k=sm(.600,.650,p[:,1]); put('neck',.55*k); put('chest',1-.55*k); return True
GW.setup(globals(),props=('tube','stool'),own=own,arms='down',lap=-.020,dz=.020,stance=.068,hw_=.026,nod=2,tilt=0,A=.150,B=.205)
S0=1.05; STOOP=4
ST_=[(.0215*np.sqrt((i+.5)/13)*np.cos(i*2.4),.0215*np.sqrt((i+.5)/13)*np.sin(i*2.4),.052+.030*((i*37)%11)/11,i*1.9) for i in range(13)]
def tube(p):   # 籤筒：竹筒，插著長短不一的竹籤；原點在筒身中央
    x,y,z=p[...,0],p[...,1],p[...,2]; r=np.hypot(x,z); d=np.maximum(np.maximum(r-.0355,-.105-y),y-.075); d=np.maximum(d,-np.maximum(r-.0305,-.02-y)); d=np.minimum(d,np.maximum(np.abs(r-.0365)-.0022,np.min([np.abs(y-k)-.0050 for k in(-.092,.060)],0)))
    for cx,cz,h,a in ST_: q=np.stack([(x-cx*(1+4*np.clip(y,0,.2)))*np.cos(a)+(z-cz*(1+4*np.clip(y,0,.2)))*np.sin(a),-(x-cx*(1+4*np.clip(y,0,.2)))*np.sin(a)+(z-cz*(1+4*np.clip(y,0,.2)))*np.cos(a)],-1); d=np.minimum(d,np.maximum(np.maximum(np.abs(q[...,0])-.0058,np.abs(q[...,1])-.0016),np.abs(y-.02-h/2)-.045-h/2-.02))
    return d*.85
def props():
    def pt(n,p,nn,f):
        x,y,z=p.T; r=np.hypot(x,z); st=(y>.0765)|((r<.0295)&(y>-.02)); a=np.arctan2(x,z); b=col(134,112,72)*(.55+.6*noise(a*9,y*8,1.)[:,None])*(1-.5*line(np.min([np.abs(np.abs(y-k)-.0050) for k in(-.092,.060)],0),.0013))[:,None]; s,c,_=script(a*.036,y,1.,.0600,.026,4,.0013); b=b*(1-.75*(s*(np.abs(c)<1)*(np.abs(y+.015)<.052)*(r>.034))[:,None]); k=col(176,152,104)*(.6+.5*noise(x*90,y*16,z*90)[:,None]); k=np.where((y>.118)[:,None],col(150,52,40)*(.7+.4*noise(x*90,y*50,z*90)[:,None]),k); return np.where(st[:,None],k,b)*(.35+.65*ao(p,nn,[f]))
    return GW.make([('tube',tube,(-.044,-.11,-.044),(.044,.185,.044),.0018,13000)],pt,['tube'])
def moves(g):
    N=man.basics(g); A,E,s_,mx,hm,GY,blink=N.A,N.E,N.s_,N.mx,N.hm,N.GY,N.blink
    def basis(d,f=(0,0,1)): d=A(d,float); d=d/np.linalg.norm(d); z=A(f,float); z=z-d*(z@d); z=z/np.linalg.norm(z); return np.stack([np.cross(d,z),d,z],1)
    def hold(q,c=(.010,.400,.262),d=(.42,.84,.34),b=0.):   # 雙手斜捧籤筒（原畫姿勢）：右手托底、左手扶上半截
        c=A(c,float)+[0,b,0]; R=basis(d); u=R[:,1]; q['tube']=(c,R); lo,hi=c-u*.062,c+u*.018
        q['wR']=lo+A([-.078,-.022,-.040]); q['pR']=(-.85,-.50,-.25); q['hR']=((.86,.10,.50),(-.40,-.35,.84)); q['cR']=.62; q['thR']=.35
        q['wL']=hi+A([.082,-.018,-.026]); q['pL']=(.85,-.50,-.25); q['hL']=((-.90,.16,.40),(.36,.02,.93)); q['cL']=.66; q['thL']=.40; return q
    def idle(t): return hold(N.idle(t),b=.002*s_(t*2))
    def walk(t): q=N.walk(t); return hold(q,b=.004*np.cos(4*np.pi*t))
    def shake(t):   # 搖籤：籤筒前傾、上下抖，最後往前一送
        a=E((0,0),(.10,1),(.80,1),(1,0))(t); j=np.sin(2*np.pi*t*13)*sm(.10,.18,t)*sm(.80,.72,t); f=E((0,0),(.70,0),(.78,1),(.86,1),(1,0))(t); q=N.idle(t); hold(q,(.010+.0*a,.400+.075*a+.012*j,.262+.030*a+.03*f),(.42-.30*a,.84-.18*a-.2*f,.34+.42*a+.2*f)); q.update(hd=E3(5*a+1.2*j+4*f),nk=E3(5),ch=E3(2*a+.6*j),bl=1. if .22<t<.66 else blink(t,.08,.92)); return q
    def pray(t):   # 合掌低頭念禱
        a=E((0,0),(.15,1),(.85,1),(1,0))(t); b=E((0,0),(.2,0),(.36,1),(.46,.2),(.62,1),(.74,0),(1,0))(t); q=N.idle(t); r=dict(q); r.update(wL=(.030,.500-.015*b,.215+.02*b),wR=(-.030,.500-.015*b,.215+.02*b),pL=(.95,-.45,-.1),pR=(-.95,-.45,-.1),hL=((-.10,.93,.34),(.99,.10,.02)),hR=((.10,.93,.34),(-.99,.10,.02)),cL=.05,cR=.05,thL=.1,thR=.1); N.lerp(q,r,a); q.update(sp=E3(2+7*b),ch=E3(2+6*b),nk=E3(4+6*b),hd=E3(3+9*b),bl=1. if .20<t<.80 else blink(t,.1,.93)); return q
    def laugh(t):   # 笑呵呵
        a=E((0,0),(.14,1),(.84,1),(1,0))(t); j=np.sin(2*np.pi*t*8)*sm(.12,.22,t)*sm(.86,.76,t); q=idle(t); q.update(sp=E3(-3*a+.7*j),ch=E3(-4*a+1.2*j),nk=E3(4-2*a),hd=E3(2-8*a+1.3*j,4*a,4*a),bl=1. if .20<t<.80 else blink(t,.92)); return q
    return [('idle',idle,5.4),('walk',walk,1.3),('wave',N.wave,3.),('bow',N.gong,3.8),('shake',shake,4.2),('pray',pray,5.4),('laugh2',laugh,3.8),('sit',N.sit,5.)]
