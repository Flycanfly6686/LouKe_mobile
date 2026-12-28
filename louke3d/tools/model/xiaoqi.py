# 小七：貨郎。頭巾、敞領補丁短打、寬腰帶、長褲布鞋；道具是一擔百貨箱和撥浪鼓
import man,gown; from sculpt import *
man.setup(w=.92,d=.90,ex=.0355,hw=((.70,1.12),(.735,1.10),(.7505,1.08),(.79,1.03),(.8137,1.0),(.865,1.),(.95,1.)),neck=(.037,.043),nose=1.04,cheek=.9,slim=.98,male=.40,sh=(.133,.598,-.017),
 lm=dict(eyes=((986,277),(1101,262)),tip=(1040,338),base=(1048,354),mouthR=(1014,370),mouth=(1056,374),mouthL=(1123,348),chin=(1066,441)),
 rs=(.013,.041,.051,.053,.057,.060),ds=(0,0,.012,.028,.046),le=.70,cuff=(.026,.0070),hem=.045,rag=.04,npl=9,pleat=.6,XR=[(.675,.056),(.655,.056),(.520,-.018),(.375,-.106)],XL=[(.675,.056),(.655,.056),(.520,.020)],yv=.520,lw=.036,
 bands=((.374,.0300,.0095,.0058,'B1',.03),(.352,.0080,.0135,.0040,'B1',-.05)),knot=(.070,.366),tails=(([(.070,.362),(.080,.27),(.084,.19),(.086,.13)],.0150),([(.064,.360),(.066,.28),(.070,.21)],.0130)),bowk=.9,trs=(.068,.060,.052,-.50,.012),ft=1.10,
 FW=[(.70,.0630),(.76,.0650),(.80,.0650),(.84,.0600),(.865,.050),(.880,.030),(.888,-.02)],caplo=.768,capside=.3)
from gown import *; from man import *
gown.prep_belt(); from gown import RB,KNP
SL=lambda p:.858-.034*sm(.4,1.9,np.abs(np.arctan2(p[...,0],p[...,2]+.02)))-.030*sm(1.8,3.0,np.abs(np.arctan2(p[...,0],p[...,2]+.02)))   # 頭巾下緣
KN=np.float32([.050,.842,-.098])
def scarf(p):   # 纏頭巾：斜繞的布摺，左後方打結垂下兩條
    x,y,z=p[...,0],p[...,1],p[...,2]; a=np.arctan2(x,z+.02); u=y*105-a*3+1.5*np.sin(a*2); w=(.5+.5*np.cos(u))**1.5; h=smin(gown.HEAD(p),ell(p,(0,.878,-.026),(.074,.084,.092)),.02)-.0165-.0056*w-.003*noise(a*4,y*30,1.); d=smax(h,SL(p)+.0022*np.sin(a*5)-y,.006); d=np.maximum(d,-np.maximum(gown.HEAD(p)-.003,-(y-.80)))
    d=smin(d,ell(p,KN,(.020,.016,.017)),.008)
    for P,ww in TL: dc,t=curve(p,P); q=np.interp(t,[0,.2,.75,1],[.010,.020,.026,.020]).astype(np.float32)*ww; i=np.clip((t*(len(P)-1)).astype(int),0,len(P)-1); r=p-P[i]; d=smin(d,smax(np.sqrt((r[...,1]*.35)**2+(r[...,2]*1.0)**2+(r[...,0]*.55)**2+1e-9)-q,np.abs(r[...,0]*.86+r[...,2]*.0-.004*np.sin(r[...,2]*160))-.0042,.003)*.7,.004)
    return d*.8
TL=[(smooth_pts([KN,(.078,.812,-.108),(.090,.765,-.102),(.094,.712,-.094)],16),1.),(smooth_pts([KN,(.066,.806,-.122),(.074,.756,-.126),(.080,.725,-.124)],14),.8)]
def hair():
    global HW; H=Hair(171); J=H.J
    for s in(1,-1):
        for k in range(5): H.add(strand([(s*(.0660+.0008*k),.838-.008*k,.020-.011*k),(s*(.0715+.001*k),.814-.008*k,.017-.011*k),(s*(.0690+.0012*k)+J(.002),.790-.007*k,.018-.011*k)],.0105,.34,16))
        for k in range(7): a=np.radians(108+11.5*k); b=lambda e,o:on_head(s*a+J(.03),e,o); H.add(strand([b(-.02,.010),b(-.18,.012),b(-.34+J(.05),.009)],.022,.32,14,root=.3))
    o=H.build(); HW=H.W; return o
from body import on_head
PARTS=std_parts(.45,scarf=(scarf,(-.115,.69,-.165),(.125,.985,.105),.0024,20000))
ARM0=.045
# ---------- 上色 ----------
import gown_paint as GP, gown_wear as GW
from gown_paint import *
from posekit import *
def extra(n,p,nn):
    x,y,z=p.T
    if n=='scarf':
        a=np.arctan2(x,z+.02); u=y*105-a*3+1.5*np.sin(a*2); f=(.5-.5*np.cos(u))**9*.74; tail=(z<-.088)&(x>.04)&(y<.83); f=np.where(tail,ridge(noise(z*90,y*10,2.))**4*.8,f); return cloth(col(74,84,82),p,nn,f,line(y-SL(p)-.003,.0016)*.6*(~tail),[scarf,head],23,.30)
MRR=lambda X,Y:sm(-.006,-.018,X)*sm(.806,.796,Y)
GP.setup(globals(),dict(img='xiaoqi_r.webp',mirror=MRR,skin=(196,164,136),fade=(.0600,.0850),mix_=0.,oval=GP.MU('E',0,.795,.0600,.0820)[1:],feat=[GP.MU(*q) for q in(('E',-.0355,.8125,.0270,.0160),('E',.0355,.8125,.0270,.0160),('B',-.064,.824,-.010,.850),('B',.010,.824,.064,.850),('B',-.018,.752,.018,.80),('E',0,.7425,.034,.0135))]),
 dict(shirt=(96,104,96),collar=(76,84,80),cuff=(86,94,88),B1=(70,66,58),tie=(70,66,58),skirt=(90,98,91),skirt2=(104,112,103),skirt3=(76,83,78),trousers=(74,76,74),legs=(160,136,112),boots=(58,54,48),blush=.5,stain=.34),extra,hc=(30,29,30),dens=dict(scarf=1.25,trousers=.85,skirt=1.0,legs=.5),
 patches=(('body',1,.092,.565,.026,.030,.25,(66,72,70)),('sleeve',1,.12,.004,.026,.028,.2,(68,74,72)),('sleeve',-1,.10,-.004,.022,.026,-.2,(108,112,100)),('skirt',1,.060,.13,.030,.030,.1,(70,76,73)),('skirt',-1,-.03,.14,.030,.030,-.1,(68,74,72)),('body',-1,-.04,.50,.034,.030,.1,(110,114,103))))
# ---------- 貨箱、撥浪鼓、動作 ----------
def own(name,p,put):
    if name=='trousers': GW.legs_w(p,put); return True
DRA,DRR=np.float32([-.128,.300,.070]),E3(16,-24,14)
GW.setup(globals(),wide=False,head=('scarf',),worn=(('drum','hips',DRA,DRR),),props=('pole','boxa','boxb','drum','stool'),own=own,arms='down',lap=-.028,dz=-.02,stance=.066,hw_=.008,nod=0,tilt=3,A=.20,B=.27)
S0=1.05; STOOP=1
bx=lambda p,c,h,r=.002:np.linalg.norm(np.maximum(np.abs(p-np.float32(c))-np.float32(h),0),axis=-1)+np.minimum((np.abs(p-np.float32(c))-np.float32(h)).max(-1),0)-r
def pole(p): z=p[...,2]; y=p[...,1]+.040*(z/.62)**2; kn=np.minimum.reduce([np.abs(z-k) for k in(-.46,-.24,.0,.22,.44)]); return np.maximum(np.hypot(p[...,0],y)-.0165-.0030*np.exp(-(kn/.007)**2),np.abs(z)-.66)*.9
RB_=np.random.default_rng(5); FACE=[(s,float(RB_.uniform(-.105,.105)),float(RB_.uniform(-.105,.095)),float(RB_.uniform(.009,.017))) for s in range(4) for _ in range(11)]
TOP=[(float(RB_.uniform(-.09,.09)),float(RB_.uniform(-.09,.09)),float(RB_.uniform(.014,.024)),float(RB_.uniform(.012,.040))) for _ in range(13)]
def box_(p):   # 百貨箱：原點在吊繩頂端，箱子中心在下方 .60；四面掛滿鈕扣、小鏡、線軸
    q=p-np.float32([0,-.60,0]); x,y,z=q[...,0],q[...,1],q[...,2]; d=bx(q,(0,0,0),(.128,.118,.128),.004); d=smax(d,-bx(q,(0,.10,0),(.116,.060,.116),.002),.002); e=np.stack([np.abs(x),y,np.abs(z)],-1); d=np.minimum(d,np.minimum(bx(e,(.128,0,.128),(.010,.126,.010)),np.minimum(bx(e,(.0,.118,.130),(.134,.010,.008)),bx(e,(.130,.118,.0),(.008,.010,.134)))))
    for s,u,v,r in FACE: a,b=((x,z),(z,-x),(-x,-z),(-z,x))[s]; d=np.minimum(d,np.minimum(np.maximum(np.hypot(a-u,y-v)-r,np.abs(b-.136)-.006),np.abs(np.hypot(np.hypot(a-u,y-v)-r,b-.140))-.0030))
    for u,v,r,h in TOP: d=np.minimum(d,np.maximum(np.hypot(x-u,z-v)-r+.004*(np.abs(y-.085-h*.5)<h*.32),np.abs(y-.085-h*.5)-h*.5))
    for u,v in((.150,.02),(.146,-.06),(-.148,.03),(-.150,-.05)): d=np.minimum(d,smin(ell(q,(u,v-.02,.10),(.022,.028,.020)),ell(q,(u,v+.012,.10),(.010,.012,.010)),.006))
    t=np.stack([np.abs(x),y,np.abs(z)],-1); return np.minimum(d,seg(t,(.118,.12,.118),(.004,.60,.004),.0034))*.85
def drum(p):   # 撥浪鼓：原點在柄頭，鼓面朝 z
    x,y,z=p[...,0],p[...,1],p[...,2]; q=y-.045; b=np.maximum(np.hypot(x,q)-.046-.004*np.cos(np.clip(np.abs(z)/.026,0,1)*np.pi*.5),np.abs(z)-.026); rim=np.hypot(np.hypot(x,q)-.047,np.abs(z)-.022)-.0045; h=seg(p,(0,0,0),(0,-.150,0),.0075,.0090); h=np.minimum(h,np.linalg.norm(p-np.float32([0,-.155,0]),axis=-1)-.0125); a=np.stack([np.abs(x),y,z],-1); return np.minimum(np.minimum(np.minimum(b,rim),h),np.minimum(seg(a,(.048,.045,0),(.070,.010,.006),.0018),np.linalg.norm(a-np.float32([.071,.006,.006]),axis=-1)-.0085))
def props():
    def pt(n,p,nn,f):
        x,y,z=p.T
        if n=='pole': kn=np.min([np.abs(z-k) for k in(-.46,-.24,.0,.22,.44)],0); return wood(col(150,132,84),p[:,[2,0,1]],nn[:,[2,0,1]],lambda q:pole(q[...,[1,2,0]]),.5)*(1-.6*(kn<.004))[:,None]
        if n=='drum': h=y<-.004; face=(np.abs(z)>.023)&(np.hypot(x,y-.045)<.042); c=np.where(h[:,None],col(104,74,46),col(132,44,34)); c=np.where(face[:,None],col(206,188,150)*(.75+.35*noise(x*60,y*60,1.)[:,None]),c); c=np.where((np.hypot(x,y-.045)<.012)[:,None]&face[:,None],col(150,40,30),c); return c*(.5+.5*ao(p,nn,[f]))
        q=p-np.float32([0,-.60,0]); X,Y,Z=q.T; g=noise(X*18,Y*70,Z*18)[:,None]; c=col(92,70,48)*(.55+.7*g); ed=(np.abs(X)>.117)&(np.abs(Z)>.117)|(np.abs(Y-.118)<.012); c=np.where(ed[:,None],col(66,50,36)*(.6+.6*g),c); out=np.maximum(np.abs(X),np.abs(Z))
        for i,(s,u,v,r) in enumerate(FACE): a,b=((X,Z),(Z,-X),(-X,-Z),(-Z,X))[s]; m=(np.hypot(a-u,Y-v)<r+.0035)&(b>.1335); k=((218,206,170),(170,190,186),(188,140,66),(196,196,186),(140,52,40))[i%5]; sh=.55+.7*sm(r,-r*.6,(a-u)+(Y-v)); c=np.where(m[:,None],col(*k)*sh[:,None]*np.where(np.hypot(a-u,Y-v)>r-.002,.62,1.)[:,None],c)
        for i,(u,v,r,h) in enumerate(TOP): m=(np.hypot(X-u,Z-v)<r+.003)&(Y>.086); k=((150,52,42),(66,104,110),(190,150,72),(120,126,116),(98,72,110),(200,190,160))[i%6]; c=np.where(m[:,None],col(*k)*(.6+.4*np.cos(Y*1300)[:,None]**2),c)
        bag=(out>.139)&(np.abs(Z-.10)<.026)&(np.abs(X)>.13); c=np.where(bag[:,None],col(136,62,50)*(.6+.6*noise(X*60,Y*60,Z*60)[:,None]),c); rp=(Y>.135); c=np.where(rp[:,None],col(150,128,88)*(.6+.5*np.cos(Y*420)[:,None]**2),c); return c*(.4+.6*ao(p,nn,[f]))
    return GW.make([('pole',pole,(-.03,-.08,-.68),(.03,.03,.68),.0042,3000),('box1',box_,(-.18,-.74,-.165),(.18,.01,.165),.0034,17000),('box2',box_,(-.18,-.74,-.165),(.18,.01,.165),.0034,17000),('drum',drum,(-.085,-.175,-.032),(.085,.100,.032),.0022,4500)],lambda n,p,nn,f:pt(n[:3] if n[:3]=='box' else n,p,nn,f),['pole','boxa','boxb','drum'])
def moves(g):
    N=man.basics(g); A,E,s_,mx,hm,GY,blink=N.A,N.E,N.s_,N.mx,N.hm,N.GY,N.blink
    def yoke(q,t,amp=1.,yw=78,roll=3):   # 扁擔橫在右肩與頸後，兩箱掛在左右（原畫姿勢）
        P=A([-.075,.662+.004*amp*np.cos(4*np.pi*t),-.046]); R_=E3(-roll,yw,0); q['pole']=(P,R_)
        for k,z_,o in(('boxa',.52,0.),('boxb',-.52,.4)): q[k]=(P+R_@A([0,-.030+.004*amp*np.cos(4*np.pi*(t-.08)),z_]),E3(2.2*amp*s_(t*2,o),yw+6*s_(t,o)*.4,1.6*amp*s_(t,o)))
        return q
    def hawk(t):   # 挑擔站著招呼客人：右手扶扁擔、左手叉腰
        q=N.idle(t); w=s_(t); yoke(q,t,.6); q['wR']=A([-.225,.600+.0015*s_(t*2),.095]); q['pR']=(-.65,-.75,.05); q['hR']=((.15,.92,-.10),(-.45,.10,.90)); q['cR']=.90; q['thR']=.6
        q['wL']=A([.150,.395,.060]); q['pL']=(1.,-.05,-.45); q['hL']=((-.55,-.62,.55),(.62,.10,.70)); q['cL']=.30; q.update(hr=E3(1,-4+1.5*w,-2.4),sp=E3(1,3,2),ch=E3(-1,3,1.6),nk=E3(3,4),hd=E3(-1,8+7*N.K((0,0),(.2,.4),(.4,-1.),(.6,-.8),(.8,.6))(t),5+1.5*w)); return q
    def haul(t):   # 挑擔走路
        q=N.gait(t,.170,.63,.032,3,0,.010,.030,.2,push=26,arms=False); b=np.cos(4*np.pi*(t-.14)); P=A([-.114,.640+.010*b,-.005]); tw=2*s_(t,.25); R_=E3(0,tw,0); q['pole']=(P,R_)
        for k,z_ in(('boxa',.60),('boxb',-.60)): o=P+R_@A([0,-.055+.010*np.cos(4*np.pi*(t-.24)),z_]); q[k]=(o,E3(5*s_(t*2,.05)*(1 if z_>0 else -.9),tw+8,3*s_(t)))
        q['hr']=E3(3,3*s_(t,.25),-2*s_(t)); q['sp']=E3(3,0,2); q['ch']=E3(2,-2*s_(t,.25),3); q['nk']=E3(2); q['hd']=E3(-3,0,-3); N.swing(q,t,.085,0.); q.update(wR=(-.128,.632+.010*b,.205),pR=(-.7,-.7,-.2),hR=((.15,.55,.82),(-.75,.50,-.25)),cR=.75,thR=.55); return q
    def shake(t):   # 搖撥浪鼓
        a=E((0,0),(.14,1),(.86,1),(1,0))(t); w=np.sin(2*np.pi*t*11)*sm(.14,.22,t)*sm(.86,.78,t); q=N.idle(t); q['wL']=mx(q['wL'],(.150,.585,.205),a)+A([.05,0,.05])*4*a*(1-a)*.6; q['pL']=mx(q['pL'],(.7,-.75,-.1),a); q['hL']=hm(q['hL'],((-.42,.62,.62),(.82,.05,.50)),a); q['cL']=q['cL']*(1-a)+.92*a; q['thL']=.25+.45*a
        if a>.25: D,n_,T_=N.thumb('L',q['hL']); k=A(q['wL'])+D*.052-n_*.017; R0=np.stack([D,T_,np.cross(D,T_)],1); q['drum']=(k+T_*.105,R0@ry(np.radians(30+46*w)))
        q.update(hd=E3(-2,-7*a+2*w,6*a),ch=E3(-1,-4*a,-2*a),bl=blink(t,.1,.4,.7,.92)); return q
    def offer(t):   # 雙手一攤，請客人看貨
        a=E((0,0),(.20,1),(.78,1),(1,0))(t); q=N.idle(t); r=dict(q); r.update(wL=(.225,.440,.215),wR=(-.225,.440,.215),pL=(.7,-.7,-.4),pR=(-.7,-.7,-.4),hL=((.42,.10,.90),(.15,-.98,.05)),hR=((-.42,.10,.90),(-.15,-.98,.05)),cL=.14,cR=.14,thL=.1,thR=.1); N.lerp(q,r,a); q.update(sp=E3(4*a),hd=E3(-2+3*a,6*s_(t)*a,6*a),bl=blink(t,.12,.5,.88)); return q
    return [('idle',N.idle,5.),('walk',N.walk,1.08),('wave',N.wave,3.),('bow',N.gong,3.4),('hawk',hawk,6.),('haul',haul,1.14),('shake',shake,3.4),('offer',offer,3.6),('sit',N.sit,5.)]
