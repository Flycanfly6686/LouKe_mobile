# 石頭：小乞兒。蓬亂黑髮、立領補丁短襖、頸上掛木頭鳥哨、短褲光腳穿草鞋；道具是破碗
import man,gown; from sculpt import *
man.setup(w=.80,d=.92,ex=.0440,hw=((.70,1.26),(.7215,1.27),(.735,1.27),(.7505,1.25),(.77,1.22),(.79,1.19),(.8137,1.17),(.865,1.12),(.95,1.08)),neck=(.036,.041),nose=.92,cheek=.55,male=.0,plump=.35,tf=.3,slim=.98,sh=(.116,.596,-.016),ua=.205,fa=.180,
 lm=dict(eyes=((455,420),(650,420)),tip=(555,498),base=(555,528),mouthR=(472,551),mouth=(558,565),mouthL=(641,549),chin=(560,656)),
 rs=(.013,.040,.052,.057,.058,.056),ds=(0,0,.012,.022,.026),le=.80,cuff=(.022,.0060),hem=.060,rag=.018,npl=10,pleat=.8,XR=[(.675,.052),(.655,.050),(.585,.004),(.375,-.016)],XL=[(.675,.052),(.655,.050),(.585,.006)],yv=.585,lw=.020,iw=.010,
 bands=((.352,.0100,.0050,.0030,'B1',0),),trs=(.062,.062,.062,-.255,.030),ft=1.10,
 FW=[(.70,.0720),(.76,.0760),(.80,.0740),(.84,.0600),(.865,.040),(.880,.010),(.888,-.02)],caplo=.722,capside=.9,capvol=.0165)
from gown import *; from man import *
gown.prep_belt(); from gown import RB,KNP
CR=Loft([(.60,.074,.050,-.082),(.625,.062,.040,-.080),(.655,.056,.034,-.074),(.690,.064,.046,-.078)],n=2.1,zc=-.016)
def coll(p):   # 半敞的立領
    x,y,z=p[...,0],p[...,1],p[...,2]; a=np.arctan2(x,z+.016); top=.684-.018*np.exp(-((np.abs(a)-.45)/.4)**2)+.003*np.sin(a*7); g=.40+.6*np.clip(y-.630,0,.1)*6; d=smax(np.abs(CR(p)-.002*np.sin(a*9+y*60))-.0048,y-top,.003); d=np.maximum(d,.612-y); return smax(d,(g-np.abs(a))*.055,.004)*.85
RP=[(0,.654,-.092),(.045,.650,-.072),(.066,.636,-.030),(.060,.612,.022),(.036,.572,.060),(.006,.533,.076)]; RP=RP[::-1]+[(-x,y,z) for x,y,z in RP[1:]]; RPC=smooth_pts(proj(smooth_pts(RP,60),cloth0,.0085),60)
def cord(p): dc,u=curve(p,RPC); tw=np.arctan2(p[...,1]-np.interp(u,np.linspace(0,1,60),RPC[:,1]),p[...,2]-np.interp(u,np.linspace(0,1,60),RPC[:,2])); d=dc-.0046-.0010*np.cos(tw*2+u*150); k=ell(p,RPC[0],(.0085,.0085,.0070)); return np.minimum(d,k)*.85
BC=RPC[0]+np.float32([.006,-.034,.014])
FRG=[(-.078,.800,.036,.030),(-.066,.822,.036,.032),(-.052,.842,.032,.031),(-.036,.852,.030,.031),(-.018,.834,.026,.033),(-.004,.846,.022,.034),(.010,.858,.024,.033),(.024,.836,.026,.034),(.040,.850,.030,.032),(.054,.840,.030,.032),(.068,.818,.034,.032),(.078,.796,.036,.030),(-.082,.774,.036,.030),(.083,.770,.036,.030)]
def hair():
    global HW; H=Hair(131); J=H.J; shag(H,(.15,1.36),fringe=FRG,a0=54,messy=1.5,rings=((1.02,.758,.700,.040,(.016,.030,.034),17),(1.12,.795,.742,.042,(.018,.038,.040),15),(1.2,.845,.800,.044,(.020,.040,.044),13)))
    for s in(1,-1):
        for k in range(4): H.add(strand([(s*(.076+.001*k),.825-.012*k,.018-.012*k),(s*(.088+.002*k),.790-.012*k,.014-.012*k),(s*(.084+.006*k)+J(.004),.738-.010*k,.018-.012*k)],.0125,.34,16))
    spikes(H,[(a+H.J(.12),e,.028+.022*abs(np.sin(i*2.3))) for i,(a,e) in enumerate([(.25,1.25),(-.35,1.2),(.75,1.0),(-.8,1.0),(1.15,.75),(-1.2,.72),(1.5,.42),(-1.55,.40),(1.75,.08),(-1.8,.05),(2.1,.70),(-2.1,.70),(2.5,.35),(-2.5,.35),(3.0,1.0),(2.8,.05),(-2.8,.05),(.05,1.45),(1.9,1.1),(-1.9,1.1),(-.05,1.05)])],.034)
    o=H.build(); HW=H.W; return o
def straw(p):   # 草鞋的繩帶
    q=ax(p); f=boots(p); y=q[...,1]; z=q[...,2]; d=9.
    for a,b in((.62,-.566),(-.62,-.566),(0,-.552)): d=np.minimum(d,smax(np.abs((z-.022)*a+(y-b))-.0052,np.abs(f)-.0045,.002))
    return np.minimum(d,smax(np.abs(y+.5915)-.0075,np.abs(f+.0005)-.0048,.002))*.8
def btn(p):   # 盤扣
    d=9.
    for y in(.470,.415): x=float(np.interp(y,[.375,.585],[-.016,.004]))-.010; z=float(onsurf([(x,y),(x,y-.004),(x,y-.008)],.009)[0][2]); d=np.minimum(d,np.minimum(ell(p,(x-.012,y,z+.004),(.0062,.0050,.0050)),seg(p,(x-.008,y,z+.002),(x+.022,y+.001,z+.001),.0032)))
    return d
PARTS=std_parts(.45,coll=(coll,(-.09,.60,-.11),(.09,.70,.06),.0020,9000),cord=(cord,(-.10,.50,-.12),(.10,.69,.13),.0016,10000),btn=(btn,(-.05,.40,.05),(.03,.49,.13),.0014,2500),straw=(straw,(-.13,-.605,-.10),(.13,-.51,.14),.0022,9000))
ARM0=.03
# ---------- 上色 ----------
import gown_paint as GP, gown_wear as GW
from gown_paint import *
from posekit import *
def extra(n,p,nn):
    x,y,z=p.T
    if n in('legs','boots'): c=K.SK*(.62+.26*brush(p)); toe=(z>.055)*line(np.cos((np.abs(x)-.058)*430)-1,.10)*(n=='boots'); kn=np.exp(-((y+.205)/.022)**2)*(z>.01)*line(ridge(noise(x*50,y*60,3.))-1,.10)*.4; return c*(1-.45*sm(.55,.75,noise(x*26,y*26,z*26)))[:,None]*(1-.6*toe-kn)[:,None]*(.45+.55*ao(p,nn,[boots,trousers]))
    if n=='straw': return col(128,108,74)*(.45+.8*noise(x*160,y*60,z*160)[:,None])*(1-.6*(np.cos((x+z)*420)>.80))[:,None]*(.4+.6*ao(p,nn,[boots,straw]))
    if n=='coll': a=np.arctan2(x,z+.016); in_=CR(p)<-.001; return cloth(np.where(in_[:,None],col(64,58,48),col(96,88,72)),p,nn,(.5+.5*np.sin(a*9+y*60))**3*.6,line(CR(p)-.0,.0)*0+line(y-.672,.0012)*(~in_)*.5,[coll,head],131,.35)
    if n=='cord': dc,u=curve(p,RPC); return col(150,122,88)*(.55+.45*(.5+.5*np.cos(u*330+np.arctan2(x,z)*2))[:,None])*(.4+.6*ao(p,nn,[cord,shirt]))
    if n=='btn': return col(70,62,50)*(.6+.5*noise(x*120,y*120,z*120)[:,None])*(.4+.6*ao(p,nn,[btn,shirt]))
GP.setup(globals(),dict(img='tou_r.webp',keep=False,skin=(172,136,108),fade=(.0740,.1000),mix_=.40,oval=GP.MU('E',0,.790,.0760,.0920)[1:]),
 dict(shirt=(100,91,75),collar=(84,76,63),inner=(150,138,116),cuff=(92,84,69),B1=(82,74,61),tie=(82,74,61),skirt=(94,86,71),skirt2=(108,99,82),skirt3=(78,71,59),trousers=(78,72,62),legs=(172,136,108),boots=(172,136,108),blush=.7,stain=.30),extra,hc=(34,32,31),dens=dict(straw=1.1,trousers=1.,skirt=1.05,legs=.8,coll=1.1,cord=1.2,btn=1.6),
 patches=(('body',-1,-.075,.590,.026,.024,-.25,(70,64,53)),('body',1,.066,.400,.024,.022,.05,(72,66,55)),('body',1,.050,.520,.012,.012,.7,(44,40,36)),('sleeve',-1,.075,.006,.026,.022,.3,(68,62,52)),('sleeve',1,.085,.006,.024,.022,-.25,(68,62,52)),('sleeve',-1,.20,-.01,.024,.022,.1,(74,68,56)),('skirt',1,.085,.26,.030,.026,.1,(66,60,50)),('skirt',1,-.075,.17,.028,.026,-.1,(120,110,90)),('body',-1,-.02,.50,.034,.030,.1,(76,69,57))))
# ---------- 木鳥哨、破碗、動作 ----------
def own(name,p,put):
    if name=='trousers': GW.legs_w(p,put); return True
    if name=='straw': y,z=p[:,1],p[:,2]; toe=sm(.035,.075,z); [put('foot'+k,m*(1-toe)) or put('toe'+k,m*toe) for k,m in(('L',p[:,0]>0),('R',p[:,0]<=0))]; return True
    if name in('coll','cord'): GW.torso_w(p,put); return True
GW.setup(globals(),wide=False,worn=(('bird','chest',BC,np.eye(3)),),props=('bird','bowl','stool'),rigid=dict(btn='chest'),own=own,arms='down',lap=-.028,dz=-.02,stance=.062,hw_=.0,nod=1,tilt=2,A=.20,B=.27)
S0=.76; HEADK=1.22
def bird(p):   # 木頭鳥哨：頭朝 -x、尾朝 +x
    x,y,z=p[...,0],p[...,1],p[...,2]; d=smin(ell(p,(-.006,-.004,0),(.036,.0225,.0165)),seg(p,(-.004,-.006,0),(.030,.004,0),.0180,.0085),.012); d=smin(d,ell(p,(-.032,.018,0),(.0155,.0150,.0130)),.010); d=np.minimum(d,seg(p,(-.044,.015,0),(-.060,.011,0),.0062,.0012)); t=np.maximum(np.maximum(np.abs(y-.0045-.34*(x-.02))-.0068-.03*np.clip(x-.03,0,.1),np.abs(z)-.0070+.05*np.clip(x-.03,0,.1)),np.maximum(.02-x,x-.068)); d=smin(d,t,.004); q=np.stack([x,y,np.abs(z)],-1); w=ell(q,(.006,.000,.0150),(.0225,.0120,.0052)); d=smin(d,w,.002); d=smax(d,-(np.hypot(x-.016,y-.017)-.0042),.001); d=np.minimum(d,np.maximum(np.abs(np.hypot(x+.004,y-.024)-.0060)-.0016,np.abs(z)-.0018)); return d*.85
def bowl(p):   # 破碗：原點在碗底
    x,y,z=p[...,0],p[...,1],p[...,2]; r=np.hypot(x,z); a=np.arctan2(x,z); R=lambda y:.030+.046*np.sqrt(np.clip(y/.066,0,1.2)); rim=.066-.016*np.exp(-((a-.62)/.13)**2)-.008*np.exp(-((a-.40)/.06)**2)-.010*np.exp(-((np.abs(a)-2.75)/.10)**2)+.0012*np.sin(a*9); o=np.maximum((r-R(y))*.75,-y); d=smax(o,-(r-R(y-.006)+.0055)*.75,.002); d=smax(d,y-rim,.0015); d=np.where(y<.0075,np.maximum(o,-y),d); ft=np.maximum(np.abs(r-.027)-.0032,np.abs(y+.003)-.0045); return np.minimum(d,ft)*.8
def props():
    def pt(n,p,nn,f):
        x,y,z=p.T
        if n=='bird': ey=np.hypot(x+.0345,y-.021)<.0034; wg=np.sqrt(((x-.006)/.0225)**2+(y/.0120)**2); l=line(wg-1,.07)*(np.abs(z)>.010)+line(np.cos((y+.3*x)*900),.25)*.5*(wg<.9)*(x>.002)*(np.abs(z)>.012)+line(np.cos((y-.34*x)*1100),.25)*.5*(x>.034); return wood(col(176,136,96),p[:,[1,0,2]],nn[:,[1,0,2]],lambda q:bird(q[...,[1,0,2]]),.35)*(1-.75*np.clip(l,0,1))[:,None]*np.where(ey,.12,1.)[:,None]
        r=np.hypot(x,z); a=np.arctan2(x,z); cr=np.minimum(np.abs(a-.62-.05*np.sin(y*300)-(.05-y)*2.2),np.abs(a+1.1+.06*np.sin(y*260)+(.05-y)*1.5)); k=line(cr*r,.0009)*((y>.018)); e=(y>.045)&(np.abs(nn[:,1])>.6); return np.where(e[:,None],col(176,148,122),col(122,104,88))*(.62+.5*noise(x*40,y*60,z*40)[:,None])*(1-.8*k)[:,None]*(1-.4*sm(.6,.72,noise(x*30+7,y*30,z*30)))[:,None]*(.4+.6*ao(p,nn,[f]))
    return GW.make([('bird',bird,(-.064,-.030,-.024),(.072,.036,.024),.0011,9000),('bowl',bowl,(-.082,-.009,-.082),(.082,.070,.082),.0018,10000)],pt,['bird','bowl'])
def moves(g):
    N=man.basics(g); A,E,s_,mx,hm,GY,blink=N.A,N.E,N.s_,N.mx,N.hm,N.GY,N.blink
    def bw(q,o,R=(0,0,0)):   # 雙手捧碗：手跟著碗走
        R=E3(*R); o=A(o,float); q['bowl']=(o,R)
        for k,s in(('L',1),('R',-1)): q['w'+k]=o+R@A([s*.092,.010,-.058]); q['p'+k]=(s*.90,-.6,-.25); q['h'+k]=(R@A([-s*.16,.12,.95]),R@A([s*.92,-.34,.12])); q['c'+k]=.36; q['th'+k]=.05
        return q
    def hold(t): b=s_(t*2); q=N.idle(t); q.update(hd=E3(1+.6*b,7*s_(t),4)); return bw(q,(0,.375+.002*b,.225))
    def beg(t):   # 舉碗討吃的，仰頭看人
        a=E((0,0),(.18,1),(.82,1),(1,0))(t); j=np.sin(2*np.pi*t*5)*sm(.24,.32,t)*sm(.76,.66,t); q=N.idle(t); q.update(aL=(.062,GY+.022*a,-.010),aR=(-.062,GY+.022*a,-.018),tL=22*a,tR=22*a,oL=-22*a,oR=-22*a,hp=(0,-.002+.016*a,.010*a),sp=E3(-2*a),ch=E3(-3*a),nk=E3(4-4*a),hd=E3(1-13*a,0,5*s_(t*2)*a),bl=blink(t,.1,.3,.55,.9)); return bw(q,(0,.375+.085*a+.006*j,.225+.050*a),(10*a,0,0))
    def eat(t):   # 仰頭把碗底喝光，再抹抹嘴角笑
        a=E((0,0),(.16,1),(.62,1),(.80,0),(1,0))(t); g=E((0,0),(.18,0),(.34,1),(.56,1),(.66,0),(1,0))(t); q=N.idle(t); q.update(ch=E3(-4*g),nk=E3(4-4*a),hd=E3(1-2*a-14*g,0,3*(1-a)),bl=1. if g>.5 else blink(t,.1,.74,.92)); return bw(q,(0,.375+.312*a+.022*g,.225-.072*a-.006*g),(-34*a-26*g,0,0))
    def whistle(t):   # 吹木鳥哨
        a=E((0,0),(.16,1),(.84,1),(1,0))(t); f=(sm(.22,.28,t)*sm(.44,.40,t)+sm(.50,.55,t)*sm(.80,.74,t)); q=N.idle(t); r=dict(q); M=A([0,.752,.150]); C=N.CB if hasattr(N,'CB') else None
        r.update(wR=(-.066,.690,.178),pR=(-.85,-.7,0),hR=((.62,.60,.30),(-.55,.20,.80)),cR=.55,thR=.6,wL=(.072,.682,.174),pL=(.85,-.7,0),hL=((-.62,.62,.28),(.55,.20,.80)),cL=.55,thL=.6); N.lerp(q,r,a); up=E((0,0),(.05,0),(.18,1),(.82,1),(.95,0),(1,0))(t); o=mx(BC+A([.0,-.002,.002]),A([.004,.762,.176]),up)+A([0,0,.10])*4*up*(1-up)*.5; q['bird']=(o,E3(0,84*up,0)); q.update(ch=E3(-3*a-1.2*f),nk=E3(4-3*a),hd=E3(1-3*a-2*f,6*s_(t*2)*a,4*a),bl=max(.7*f,blink(t,.1,.47,.92))); return q
    def jump(t):   # 蹦蹦跳跳：一輪跳兩下
        u=(t*2)%1; sd=1 if t<.5 else -1; c=E((0,0),(.16,1),(.28,0),(.72,0),(.84,1),(1,0))(u); h=max(0,np.sin(np.pi*np.clip((u-.24)/.50,0,1))); up=sm(.10,.42,u)*sm(.92,.60,u); q=dict(hp=(0,-.055*c+.120*h-.004,0),hr=E3(8*c,0,3*sd*h),sp=E3(6*c-3*h),ch=E3(5*c-5*h),nk=E3(3),hd=E3(2-8*h,0,-5*sd*h),bl=blink(t,.05,.55),aL=(.062,GY+.135*h,-.010-.045*h),aR=(-.062,GY+.135*h,-.018-.045*h),tL=32*h,tR=32*h,oL=-10*h,oR=-10*h,yL=8,yR=9)
        for k,s in(('L',1),('R',-1)): q['w'+k]=mx((s*.175,.230,-.030),(s*.205,.800+.03*(s==sd),.060),up)+A([s*.085,0,.150])*4*up*(1-up); q['p'+k]=mx((s*.5,-.1,-1.),(s*.95,-.5,-.6),up); q['h'+k]=hm(((s*.10,-.98,.05),(s*.9,.1,-.1)),((s*.18,.97,.10),(-s*.10,.10,-.98)),up); q['c'+k]=.40-.25*up; q['th'+k]=.2
        return q
    def fly(t):   # 張開雙臂學鳥飛著跑
        q=N.gait(t,.235,.42,.10,9,.5,-.014,.034,.75,push=42); [q.pop(k+s,0) for k in'uf' for s in'LR']; w=s_(t,.05); f=np.sin(4*np.pi*t)
        for k,s in(('L',1),('R',-1)): q['w'+k]=(s*.385,.590+.060*f+.045*s*w,-.020); q['p'+k]=(s*.1,-.6,-.9); q['h'+k]=((s*.96,-.10+.30*f,-.12),(.0,.98,.05)); q['c'+k]=.05; q['th'+k]=.0
        q['ch']=E3(6,0,5*w); q['hd']=E3(-9,0,-6*w); return q
    def squat(t):   # 蹲在地上看螞蟻
        b=s_(t*2); pk=E((0,0),(.30,0),(.38,1),(.44,.5),(.50,1),(.58,0),(1,0))(t); q=dict(hp=(0,-.350,-.115),hr=E3(20),sp=E3(13+.6*b),ch=E3(10+3*pk),nk=E3(6),hd=E3(6+4*pk,8*s_(t),4),bl=blink(t,.15,.62,.88),aL=(.080,GY+.034,.030),aR=(-.080,GY+.034,.020),tL=22,tR=22,oL=-20,oR=-20,yL=20,yR=22,mL=(.45,.1,1.),mR=(-.45,.1,1.)); q.update(wL=(.055,-.040,.250),pL=(.9,-.3,-.2),hL=((-.92,.0,.30),(.05,.95,.25)),cL=.30,thL=.1,wR=mx((-.060,-.060,.262),(-.050,-.330,.330),pk),pR=(-.9,-.2,-.2)); q['hR']=hm(((.75,-.35,.55),(-.10,.85,.45)),((.10,-.92,.36),(-.20,.34,.90)),pk); q['cR']=.30+.5*pk; q['thR']=.3; q['xR']=dict(index=.30*(1-pk)+.05*pk); return q
    return [('idle',N.idle,5.),('walk',N.walk,.94),('run',N.run,.58),('wave',N.wave,2.6),('bow',N.gong,3.2),('hold2',hold,5.),('beg3',beg,4.),('eat',eat,4.4),('whistle',whistle,4.6),('hop',jump,1.7),('fly',fly,.66),('squat',squat,5.),('sit',N.sit,5.)]
