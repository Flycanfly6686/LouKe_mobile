# 柳先生（柳敬山）：說書人。禿頂白鬢長鬚、寬袖長衫；道具是摺扇與醒木
import man,gown; from sculpt import *
man.setup(w=.90,d=.92,ex=.0338,hw=((.70,1.10),(.735,1.10),(.7505,1.09),(.79,1.05),(.8137,1.03),(.865,1.02),(.95,1.02)),neck=(.038,.044),nose=1.2,cheek=1.2,slim=.96,male=.8,
 lm=dict(eyes=((473,232),(592,233)),tip=(533,298),base=(533,322),mouthR=(474,346),mouth=(533,358),mouthL=(590,346),chin=(533,426)),
 rs=(.013,.041,.052,.057,.062,.068),ds=(0,0,.022,.075,.130),le=.86,cuff=(.016,.0044),hem=-.585,rag=.008,npl=11,pleat=.6,XR=[(.675,.054),(.655,.053),(.555,-.012),(.385,-.112)],XL=[(.675,.054),(.655,.053),(.555,.012)],yv=.555,lw=.044,iw=.011,
 bands=((.376,.0120,.0070,.0042,'B1',0),),knot=(.064,.376),tails=(([(.066,.374),(.072,.28),(.076,.19),(.078,.10)],.0085),([(.058,.372),(.060,.30),(.062,.23)],.0080)),bowk=.6,
 FW=[(.70,.0620),(.76,.0670),(.80,.0690),(.84,.0690),(.88,.0670),(.90,.063),(.93,.045)],caplo=.745,capvol=.0060)
from gown import *; from man import *
gown.prep_belt(); from gown import RB,KNP
def side(p): x,y,z=np.abs(p[...,0]),p[...,1],p[...,2]; return .892+.10*np.clip(-z-.03,0,.1)-y   # 禿頂：頭髮只留兩側與後腦
def scalp(p): return smax(cap(p),-side(p),.006)
def hair():
    global HW; H=Hair(91); J=H.J; lock,hl=gown.lock,gown.hairline
    for s in(1,-1):
        for k in range(17): a=.98+.133*k; H.add(lock((s*a+J(.02),.74+J(.05)-.12*(k<3)),(s*(a+.10)+J(.04),-.30-.10*min(k,4)*.8+J(.08)),.024+J(.004),(.007,.0125,.0090),n=14,thick=.26))
        for k in range(6): H.add(lock((s*(1.02+.05*k),.72-.10*k),(s*(1.28+.08*k)+J(.03),.12-.16*k+J(.04)),.017+J(.002),(.006,.013,.012+.006*(k%2)),n=12,thick=.28))
        for k in range(5): H.add(strand([(s*.066,.842-.012*k,-.004),(s*(.076+.002*k),.826-.014*k,-.016),(s*(.082+.006*(k%3))+J(.003),.800-.016*k,-.026)],.0070,.34,12))
        for k in range(4): H.add(strand_on([(s*(.0600-.001*k),.800-.014*k),(s*(.0610-.002*k),.775-.008*k),(s*(.057-.003*k)+J(.001),.748-.008*k)],.0070,.006,16))
    beard(H,.185,9,.036,.0105,2,y0=gown.S.fy[0][2]-.012,chain=('beard',),t=(.18,.55),tip=.42); mustache(H,4,.015,.0038,.042,1.3); o=H.build(); HW=H.W; return o
PARTS=std_parts(.45,cap=(scalp,(-.12,.70,-.14),(.12,.98,.11),.0024,10000)); PARTS['shirt']=(shirt,(-.46,.04,-.22),(.46,.69,.22),.0031,46000)
ARM0=-.01
# ---------- 上色 ----------
import gown_paint as GP, gown_wear as GW
from gown_paint import *
from posekit import *
GP.setup(globals(),dict(img='liu_r.webp',keep=True,skin=(174,150,126),fade=(.0680,.1000),mix_=.25),
 dict(shirt=(88,78,71),collar=(76,67,61),inner=(118,106,94),cuff=(76,67,61),B1=(70,62,57),tie=(70,62,57),skirt=(82,73,67),skirt2=(94,84,76),skirt3=(70,62,57),legs=(74,66,60),boots=(48,43,42),blush=.3),None,hc=(158,146,128),cut=.92,dens=dict(skirt=.72),
 patches=(('body',1,.085,.450,.026,.030,.05,(74,65,60)),('sleeve',-1,.09,.004,.026,.026,.25,(78,68,62)),('skirt',1,.075,-.08,.034,.038,.06,(72,63,58)),('skirt',1,-.09,-.38,.030,.034,-.1,(94,82,74)),('sleeve',1,.12,.0,.022,.024,-.2,(98,86,78))))
# ---------- 摺扇、醒木、動作 ----------
GW.setup(globals(),hair=(('beard','head',np.float32([0,.715,.062]),'front'),),props=('fan','clap','stool'),arms='down',lap=-.028,dz=-.01,stance=.064,hw_=.010,nod=2,tilt=0,A=.165,B=.215)
S0=1.05; STOOP=7
FA_=1.22
def fan_(p):   # 摺扇：支點在原點，扇面朝 +z、往 +y 展開
    x,y,z=p[...,0],p[...,1],p[...,2]; r=np.hypot(x,y); a=np.arctan2(x,y); n=20; z0=.0055*(2*np.abs(((a+FA_)/(2*FA_)*n)%1-.5)-.5)*sm(.07,.12,r); leaf_=np.maximum(np.maximum(np.abs(z-z0)-.0013,np.abs(a)*r-FA_*r),np.maximum(.095-r,r-.235)); k=((a+FA_)/(2*FA_)*n); da=(k-np.round(k))*(2*FA_)/n; rb=np.maximum(np.maximum(np.abs(da)*r-.0030,np.abs(z)-.0018),np.maximum(-r+.004,r-.105)); rb=np.maximum(rb,(np.abs(a)-FA_-.03)*r)
    g=np.minimum(seg(p,(0,-.018,0),(np.sin(FA_)*.238,np.cos(FA_)*.238,0),.0046,.0052),seg(p,(0,-.018,0),(-np.sin(FA_)*.238,np.cos(FA_)*.238,0),.0046,.0052)); return np.minimum(np.minimum(leaf_,rb),np.minimum(g,np.maximum(r-.0060,np.abs(z)-.0065)))*.85
def clap(p): return np.minimum(bx(p,(0,0,.0075),(.0165,.105,.0052),.0015),bx(p,(0,.004,-.0065),(.0165,.105,.0052),.0015))
def props():
    def pt(n,p,nn,f):
        x,y,z=p.T
        if n=='clap': return wood(col(56,43,36),p[:,[1,0,2]],nn[:,[1,0,2]],lambda q:clap(q[...,[1,0,2]]),.5)
        r=np.hypot(x,y); a=np.arctan2(x,y); pap=(r>.096)&(np.abs(a)<FA_-.012); k=(a+FA_)/(2*FA_)*20; s,c,_=script(a*.185,r-.004,2.,.185*2*FA_/10,.0150,5,.0010); s=s*(r>.118)*(r<.222)*(np.abs(c)<=4); v=col(176,160,132)*(.72+.35*noise(x*40,y*40,1.)[:,None])*(1-.42*line((k-np.round(k)),.07)[:,None])*(1-.35*sm(.6,.75,noise(x*22+5,y*22,2.))[:,None]); v=v*(1-(s*.88)[:,None])*(1-.5*(line(r-.2335,.0012)+line(r-.0965,.0014)))[:,None]; return np.where(pap[:,None],v,col(48,38,34)*(.6+.6*noise(x*60,y*60,z*60)[:,None]))*(.45+.55*ao(p,nn,[f]))
    return GW.make([('fan',fan_,(-.24,-.03,-.012),(.24,.25,.012),.0017,16000),('clap',clap,(-.022,-.11,-.016),(.022,.115,.018),.0018,1500)],pt,['fan','clap'])
def moves(g):
    N=man.basics(g); A,E,s_,mx,hm,GY,blink=N.A,N.E,N.s_,N.mx,N.hm,N.GY,N.blink
    def fan(q,k='L',up=1.):   # 手捏扇骨，扇面往拇指側展開
        o,(d,n,t)=N.grip(q,k,.030,.058,.016); Y=t*up; Z=-n if True else n; q['fan']=(o,np.stack([np.cross(Y,Z),Y,Z],1)); return q
    def clp(q): o,(d,n,t)=N.grip(q,'R',.060,.052,.022); q['clap']=(o,np.stack([np.cross(t,d),t,d],1)); return q
    LF=dict(wL=(.175,.440,.215),pL=(.7,-.7,-.3),hL=((-.55,.10,.80),(.62,-.35,.66)),cL=.70,thL=.50)
    RC=dict(wR=(-.110,.350,.190),pR=(-.85,-.45,-.3),hR=((.70,-.15,.68),(-.40,.72,.55)),cR=.85,thR=.6)
    def show(t):   # 展扇持醒木（原畫姿勢）
        b=s_(t*2); q=N.idle(t); q.update(LF,**RC); f=8*np.sin(2*np.pi*t*3)*sm(.0,.1,t)*sm(1,.9,t); q['hL']=(ry(np.radians(f))@A(q['hL'][0]),ry(np.radians(f))@A(q['hL'][1])); q['wL']=A(q['wL'])+[0,.002*b,0]; q['hd']=E3(2+.6*b,6*s_(t),2); return clp(fan(q))
    def tell(t):   # 說書：拍醒木、比劃、合掌故事收尾
        hit=E((0,0),(.05,1),(.10,1),(.135,0),(.44,0),(.50,1),(.54,1),(.575,0),(1,0))(t); w=E((0,0),(.15,0),(.26,1),(.40,1),(.48,0),(.62,0),(.72,-1),(.88,-1),(.97,0),(1,0))(t); j=np.sin(2*np.pi*t*7)*(1-hit); q=N.idle(t); q.update(LF,**RC); q['wR']=mx((-.105,.330,.225),(-.150,.560,.235),hit); q['hR']=hm(((.62,-.10,.78),(-.30,.90,.30)),((.45,.40,.80),(-.45,.80,-.20)),hit); q['wL']=A((.175,.430,.215))+A([.040*w,.060*abs(w),.035*w]); q['hL']=hm(LF['hL'],((-.10,.35,.92),(.85,-.30,.20)),max(w,0)); q['pL']=(.7,-.7,-.3); q.update(sp=E3(4-3*hit,3*w),ch=E3(3-3*hit+.5*j,6*w),nk=E3(4),hd=E3(1-5*hit+1.2*j,14*w,4*w),bl=blink(t,.14,.42,.58,.85)); return clp(fan(q))
    def stroke(t):   # 捋鬚沉吟
        a=E((0,0),(.16,1),(.86,1),(1,0))(t); u=(np.clip((t-.16)/.70,0,1)*3)%1; dn=E((0,0),(.12,0),(.72,1),(.88,.5),(1,0))(u); q=N.idle(t); r=dict(q); r.update(wR=(-.082,.612-.100*dn,.158+.014*dn),pR=(-.9,-.6,-.05),hR=((.92,.30,.05),(-.12,.28,.95)),cR=.55+.12*dn,thR=.55); N.lerp(q,r,a); q.update(nk=E3(4-2*a),hd=E3(2-6*a+3*dn*a,5*a,4*a),bl=max(.5*a,blink(t,.1,.45,.9))); return q
    def laugh(t):   # 呵呵笑
        a=E((0,0),(.14,1),(.84,1),(1,0))(t); j=np.sin(2*np.pi*t*8)*sm(.12,.22,t)*sm(.86,.76,t); q=N.idle(t); r=dict(q); r.update(wR=(-.040,.420+.006*j,.180),pR=(-.95,-.35,0),hR=((.88,.0,.25),(-.12,.10,.98)),cR=.20,thR=.1,wL=(.062,.375+.006*j,.185),pL=(.95,-.35,0),hL=((-.88,.0,.25),(.12,.10,.98)),cL=.20,thL=.1); N.lerp(q,r,a); q.update(hp=(0,-.004+.003*j*a,0),sp=E3(-3*a+j),ch=E3(-5*a+1.5*j),nk=E3(4-3*a),hd=E3(2-10*a+1.5*j,0,3*a),bl=1. if .20<t<.80 else blink(t,.92)); return q
    return [('idle',N.idle,5.),('walk',N.walk,1.25),('run',N.run,.76),('wave',N.wave,3.),('bow',N.gong,3.8),('fan',show,5.),('tell',tell,5.6),('stroke',stroke,5.),('laugh2',laugh,3.8),('sit',N.sit,5.)]
