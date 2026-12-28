# 孟婆子：看墳的老婦。包頭巾、兩層蓑草披肩、補丁長袍、腰繩上掛滿刻名字的木牌；道具是鐵鍬、燈籠
import man,gown; from sculpt import *
man.setup(w=1.0,d=1.03,ex=.0345,hw=((.70,1.32),(.7215,1.31),(.735,1.27),(.7505,1.21),(.79,1.09),(.8137,1.05),(.865,1.03),(.95,1.02)),neck=(.042,.049),nose=1.18,cheek=1.25,slim=1.12,male=.6,
 lm=dict(eyes=((501,293),(633,293)),tip=(568,355),base=(567,381),mouthR=(517,412),mouth=(567,414),mouthL=(617,412),chin=(570,482)),
 rs=(.014,.044,.055,.060,.064,.070),ds=(0,0,.016,.038,.062),le=.78,cuff=(.026,.0064),hem=-.560,rag=.040,npl=13,pleat=.75,XR=[(.675,.055),(.655,.054),(.555,-.012),(.385,-.110)],XL=[(.675,.055),(.655,.054),(.555,.012)],yv=.555,lw=.034,iw=.010,
 bands=((.372,.0110,.0085,.0060,'B2',.0),(.350,.0090,.0100,.0058,'B2',.04),(.388,.0080,.0095,.0052,'B2',-.03)),tails=(([(-.112,.350),(-.118,.27),(-.116,.19),(-.120,.115)],.0070),([(-.102,.350),(-.104,.28),(-.106,.225)],.0060)),ft=1.10)
from gown import *; from man import *
gown.prep_belt(); from gown import RB,KNP
ANGH=lambda p:np.arctan2(p[...,0],p[...,2]+.02)
WL=lambda p:.878-.150*sm(.42,1.45,np.abs(ANGH(p)))-.05*sm(1.7,2.6,np.abs(ANGH(p)))   # 頭巾下緣：額前拱起，兩側蓋過耳朵
TAL=[smooth_pts([(.012,.905,.092),(.045,.918,.090),(.085,.922,.062),(.120,.930,.040),(.142,.922,.030)],20),smooth_pts([(.016,.898,.092),(.060,.893,.080),(.100,.872,.048),(.128,.835,.034),(.140,.800,.030)],22)]
FW2=lambda a,v:ridge(noise(a*.75+4,v*30+1.3*np.cos(a)+.35*np.sin(a*3),2.))**4*sm(.012,.035,v)   # 一圈一圈斜著纏的摺
def wrap(p):
    x,y,z=p[...,0],p[...,1],p[...,2]; a=ANGH(p); h=smin(HEAD(p)-.0185,ell(p,(0,.900,-.030),(.076,.070,.090)),.02); w=WL(p); f=FW2(a,y-w); d=np.maximum(np.abs(h+.0040)-.0092+.0036*f,w-y); d=smin(d,smax(np.abs(h-.0010)-.0056+.0028*f,np.abs(y-w-.015+.004*np.sin(a*3))-.0145,.003),.003)
    d=smin(d,ell(p,(.006,.905,.0900),(.0185,.0150,.0130)),.006); d=np.minimum(d,seg(p,(-.006,.918,.096),(.018,.890,.098),.0068))
    for c in TAL: dc,u=curve(p,c); ww=np.interp(u,[0,.25,.8,1],[.007,.0150,.0190,.012]); d=np.minimum(d,smax(smax(dc-ww-.0035*np.sin(u*31),np.abs(z-np.interp(x,c[:,0],c[:,2])-.004*np.sin(y*110))-.0028,.001),x-c[-1][0]-.006*np.sin(y*260),.001)*.8)
    return d
def hair():   # 頭巾底下露出來的幾縷白髮
    global HW; H=Hair(29); J=H.J
    for s in(1,-1):
        for k in range(7): e=J(.012); H.add(strand([(s*(.062+.0012*k),.780-.004*k,.020-.009*k),(s*(.071+.002*k)+J(.003),.750-.004*k,.022-.010*k+J(.004)),(s*(.069+.003*k)+J(.006),.722-.004*k,.026-.011*k+J(.006)),(s*(.066+.004*k)+J(.010),.692+e,.030-.011*k+J(.008))],.0050-.0004*(k%3),.22,18))
        for k in range(3): H.add(strand_on([(s*(.050+.004*k),.872-.010*k),(s*(.060+.002*k),.840-.010*k),(s*(.0625+.001*k),.800-.010*k)],.0048,.004,14))
    o=H.build(); HW=H.W; return o
def cape_uv(p): x,y,z=p[...,0],p[...,1],p[...,2]; a=np.arctan2(x,z+.025); l=arm_tl(p)[...,0]; dn=np.where(sleeve0(p)<torso0(p),np.maximum(l+.075,0)+.03,.655-y); return a,np.maximum(np.minimum(np.maximum(dn,0),.6),0),l
def spike(a,s,k,n): return np.abs(((a*n/(2*np.pi)+noise(a*3+s,s,1.)*2)%1)-.5)*2*k
def cape(p):   # 蓑草披肩：兩層，草尖參差，胸前敞開
    x,y,z=p[...,0],p[...,1],p[...,2]; a,t,l=cape_uv(p); b=smin(torso0(p),sleeve0(p),.05); th=a*66+noise(a*7,y*5,2.)*5; st=(.5+.5*np.cos(th)); g=.5+.5*np.cos(a*25+noise(a*5,1.,3.)*6)
    arm=sm(.02,-.03,sleeve0(p)-torso0(p)); lo_y=.205+.075*spike(a,1.,1.,17)+.06*noise(a*6,2.,1.); lo_l=.200-.060*spike(a*2.2+y*3,4.,1.,15)-.03*noise(a*6,y*7,4.); below=mix((lo_y-y),(l-lo_l),arm); d1=smax(np.abs(b-.021-.007*g-.004*st-.040*sm(.60,.25,y)*(1-arm))-.0064,below,.006)
    up_y=.470+.070*spike(a,7.,1.,15); up_l=.090-.055*spike(a*2.2+y*3,9.,1.,13); below2=mix((up_y-y),(l-up_l),arm); d2=smax(np.abs(b-.036-.007*g-.004*st)-.0058,below2,.005); d=np.minimum(d1,d2)
    gap=.048+.36*np.clip(.640-y,0,.5)+.012*noise(y*30,np.sign(x)*3.,1.); d=np.maximum(d,np.where(z>-.02,gap-np.abs(x),-9.)); neck_=np.hypot(x*.92,z+.020)-.073-.10*np.clip(y-.655,0,.1); d=np.maximum(d,-np.where(y>.60,neck_,9.)); return smax(d,y-.712,.004)*.70
_R=[(-.074,.628),(-.044,.604),(0,.588),(.044,.604),(.074,.628)]; RPC=smooth_pts([(x,y,front(x,y,.030)+.004) for x,y in _R],40); _k=RPC[20]; RTL=[smooth_pts([_k,_k+np.float32([s*.012,-.038,.005]),_k+np.float32([s*.020,-.088,.003])],10) for s in(1,-1)]
def rope_(p):
    dc,u=curve(p,RPC); d=dc-.0052-.0010*np.cos(u*260+np.arctan2(p[...,1]-.60,p[...,2])*2)
    for P in RTL: e,_=curve(p,P); d=np.minimum(d,e-.0038)
    return np.minimum(d,ell(p,RPC[len(RPC)//2]+np.float32([0,-.002,.004]),(.011,.009,.008)))*.8
# 木牌：一片一片掛在腰繩上，各刻一個名字
_T=[(-.142,.305,.030),(-.108,.286,-.02),(-.070,.278,.05),(-.034,.270,-.04),(.040,.274,.03),(.072,.284,-.05),(.104,.290,.04),(.134,.302,-.03)]; TG=[]
for x,y,r in _T:
    P=onsurf([(x,y+.05),(x,y),(x,y-.05)],.010); c=P[len(P)//2]; h=2e-3; f=lambda q:skirt0(q); n=np.float32([float(f(c+np.float32([h,0,0]))-f(c-np.float32([h,0,0]))),0,float(f(c+np.float32([0,0,h]))-f(c-np.float32([0,0,h])))]); n=norm(n); s=np.cross([0,1,0],n); cr,sr=np.cos(r),np.sin(r); TG.append((np.float32([x,y,c[2]])+n*.020,np.stack([s*cr+np.float32([0,sr,0]),np.float32([0,cr,0])-s*sr,n],1).astype(np.float32)))
def tagq(p): Q=[(p-c)@R for c,R in TG]; D=[bx(q-np.float32([0,-.004*0,0]),(0,0,0),(.0158,.0370,.0032),.0022) for q in Q]; D=[smax(d,(np.abs(q[...,0])+np.abs(q[...,1])*.62-.0305)*.85,.002) for d,q in zip(D,Q)]; i=np.argmin(D,0); return np.min(D,0),i,Q
def tags(p):
    d,_,Q=tagq(p); s=9.
    for (c,R),q in zip(TG,Q): d=smax(d,-(np.hypot(q[...,0],q[...,1]-.029)-.0032),.001); s=np.minimum(s,seg(q,(0,.029,.004),(0,.070,-.006),.0019))
    return np.minimum(d,s)*.9
PARTS=std_parts(.46,wrap=(wrap,(-.125,.68,-.15),(.165,.99,.125),.0021,17000),cape=(cape,(-.40,.17,-.27),(.40,.73,.21),.0032,38000),cord=(rope_,(-.09,.48,.02),(.09,.65,.18),.0020,3500),tags=(tags,(-.18,.22,.02),(.18,.36,.22),.0016,9000)); PARTS['shirt']=(shirt,(-.47,.08,-.22),(.47,.69,.22),.0030,36000); PARTS['skirt']=(skirt,(-.36,-.62,-.32),(.36,S.ytop+.03,.32),.0040,46000)
ARM0=-.01
# ---------- 上色 ----------
import gown_paint as GP, gown_wear as GW
from gown_paint import *
from posekit import *
def extra(n,p,nn):
    x,y,z=p.T
    if n=='wrap': a=ANGH(p); w=WL(p); f=FW2(a,y-w)*.75; return cloth(col(76,74,72),p,nn,f,line(np.abs(y-w-.015+.004*np.sin(a*3))-.0140,.0013)*.7,[wrap,cap],42,.36)
    if n=='cape':
        a,t,l=cape_uv(p); g=noise(a*70,t*9,1.)*.55+noise(a*170,t*20,4.)*.45; dk=ridge(noise(a*52,t*5,7.))**5; tip=sm(.10,.36,t); c=mix(col(112,98,70),col(148,132,94),noise(a*9,t*4,2.)[:,None])*(.32+.95*g[:,None])*(1-.72*dk)[:,None]*(1-.30*tip)[:,None]; return c*(.32+.68*ao(p,nn,[cape,shirt]))
    if n=='cord': return col(160,138,96)*(.5+.6*np.cos((x+y)*600)[:,None]**2)*(.45+.55*ao(p,nn,[shirt]))
    if n=='tags':
        d,i,Q=tagq(p); q=np.stack(Q)[i,np.arange(len(p))]; s,c,_=script(q[:,0],q[:,1]-.004,3.+7.*i,.060,.0165,5,.0011); on=(d<.0012)&(q[:,2]>.0015); s=s*on*(np.abs(q[:,1]+.006)<.026)*(np.abs(q[:,0])<.0115); g=noise(q[:,0]*60+i,q[:,1]*18,i*3.); v=col(150,124,84)*(.50+.62*g[:,None])*(1-.85*s)[:,None]*(1-.5*line(np.hypot(q[:,0],q[:,1]-.029)-.0040,.0012))[:,None]; return np.where((d<.0016)[:,None],v,col(120,102,72)*(.5+.5*np.cos(p[:,1]*900)[:,None]**2))*(.4+.6*ao(p,nn,[tags,skirt]))
GP.setup(globals(),dict(img='meng_r.webp',keep=True,skin=(150,118,96),fade=(.0660,.0960),mix_=.34),
 dict(shirt=(88,84,76),collar=(66,63,58),inner=(104,98,88),cuff=(78,74,68),B2=(130,110,74),tie=(126,106,72),skirt=(82,78,71),skirt2=(96,91,82),skirt3=(64,61,56),legs=(66,63,58),boots=(50,46,43),blush=.35,stain=.42),extra,hc=(150,146,138),cut=.86,dens=dict(skirt=.78,cape=.95,wrap=1.1,tags=1.5,cord=1.2,shirt=.9),
 patches=(('body',1,.082,.470,.024,.028,.05,(68,65,60)),('sleeve',1,.15,.0,.028,.030,.2,(98,92,82)),('sleeve',-1,.13,.0,.024,.026,-.2,(70,66,61)),('skirt',1,.105,.05,.036,.046,.05,(60,57,53)),('skirt',1,-.09,-.22,.034,.036,-.1,(98,92,83)),('skirt',-1,.05,-.10,.036,.036,.1,(62,59,55))))
# ---------- 骨頭、鐵鍬、燈籠、動作 ----------
def own(name,p,put):
    if name=='cord': put('chest',1); return True
    if name=='cape':
        l=arm_tl(p)[:,0]; a=sm(-.035,.075,l)*sm(.045,-.010,sleeve0(p)-torso0(p)); GW.torso_w(p,put,a)
        for k,m in(('L',p[:,0]>0),('R',p[:,0]<=0)): put('arm'+k,a*m)
        return True
GW.setup(globals(),lap=-.024,head=('wrap',),rigid=dict(tags='hips'),props=('shovel','lamp','lamp','stool'),own=own,wide=False,arms='down',dz=.010,stance=.062,hw_=.032,nod=4,tilt=0,A=.135,B=.18,swing=1)
S0=.97; STOOP=8
SHL=1.045
def shovel(p):   # 鐵鍬：原點在把手頂端，柄往 -y；鍬面朝 +z
    x,y,z=p[...,0],p[...,1],p[...,2]; d=seg(p,(-.046,-.008,0),(.046,-.008,0),.0105); 
    for s in(1,-1): c=smooth_pts([(s*.046,-.008,0),(s*.050,-.040,0),(s*.034,-.085,0),(s*.008,-.120,0)],12); d=smin(d,curve(p,c)[0]-.0078,.004)
    d=smin(d,seg(p,(0,-.105,0),(0,-.80,0),.0128,.0138),.006); d=np.minimum(d,np.maximum(np.hypot(x,z)-.0175,np.abs(y+.150)-.030)); d=np.minimum(d,seg(p,(0,-.72,.002),(0,-.83,.006),.0185,.014)); u=np.clip((-.790-y)/.255,0,1); w=np.interp(u,[0,.10,.72,.90,1.],[.030,.078,.080,.056,.010]).astype(np.float32); bz=.010+.022*(x/.08)**2-.016*u*u; return np.minimum(d,smax(smax(np.abs(x)-w,np.maximum(y+.790,-SHL-y),.004),np.abs(z-bz)-.0036,.002)*.8)
def lampb(p): r=np.hypot(p[...,0],p[...,2]); y=p[...,1]+.205; R=np.interp(y,[-.105,-.085,-.05,.05,.085,.105],[.048,.064,.0705,.0705,.064,.048]).astype(np.float32)+.0011*np.cos(y*400); return np.maximum(r-R,np.abs(y)-.104)
def lampf(p): r=np.hypot(p[...,0],p[...,2]); y=p[...,1]+.205; w=lambda c,h,R:np.maximum(np.abs(r-R)-.0045,np.abs(y-c)-h); d=np.minimum(np.minimum(w(.108,.0085,.0480),w(-.110,.0095,.0480)),np.maximum(r-.047,np.abs(y+.113)-.005)); arc=np.maximum(np.abs(np.hypot(p[...,0],(p[...,1]+.055)*.72)-.040)-.0026,np.abs(p[...,2])-.0030); arc=np.maximum(arc,-(p[...,1]+.095)); return np.minimum(d,np.minimum(arc,seg(p,(-.012,-.002,0),(.012,-.002,0),.0045)))*.8
def props():
    def pt(n,p,nn,f):
        x,y,z=p.T
        if n=='shovel': ir=(y<-.720)|((np.abs(y+.150)<.031)); rust=noise(x*40,y*30,z*40); ed=sm(-.99,-1.035,y); return np.where(ir[:,None],mix(col(74,70,66),col(92,70,56),sm(.52,.72,rust)[:,None])*(.55+.6*noise(x*120,y*60,z*120)[:,None])*(1+.7*ed[:,None]),wood(col(112,90,64),p,nn,shovel,.7))*(.5+.5*ao(p,nn,[f]))
        if n=='lampb': Y=y+.205; a=np.arctan2(x,z); rib=line(np.cos(Y*400)+1,.35); g=np.exp(-((Y+.030)/.070)**2); c=col(255,214,140)*(.55+.62*g[:,None])*(1-.12*noise(a*3,Y*30,2.)[:,None]); return np.clip(c*(1-.30*rib[:,None])*(1-.35*line(np.sin(a*3),.05)[:,None]),0,1)
        return col(64,54,46)*(.6+.6*noise(x*80,y*80,z*80)[:,None])*(.5+.5*ao(p,nn,[f]))
    return GW.make([('shovel',shovel,(-.092,-1.06,-.024),(.092,.012,.050),.0026,12000),('lampb',lampb,(-.08,-.32,-.08),(.08,-.09,.08),.0024,6000),('lampf',lampf,(-.055,-.33,-.055),(.055,.01,.055),.0020,5000)],pt,['shovel','lamp','lamp'])
def moves(g):
    N=man.basics(g); A,E,s_,mx,hm,GY,blink=N.A,N.E,N.s_,N.mx,N.hm,N.GY,N.blink; TOP=-.6+SHL+.004
    def basis(d,f=(0,0,1)): d=A(d,float); d=d/np.linalg.norm(d); z=A(f,float); z=z-d*(z@d); z=z/np.linalg.norm(z); return np.stack([np.cross(d,z),d,z],1)   # +y（柄往上）朝 d、鍬面朝 f
    def lean(q,b=0.,o=(0,TOP,.262),d=(0,1,-.035)):   # 雙手疊在鍬把上（原畫姿勢）
        o=A(o,float); q['shovel']=(o,basis(d)); q['wR']=o+A([-.078,.030+b,-.030]); q['pR']=(-.95,-.45,-.10); q['hR']=((.93,-.06,.30),(.06,.93,.34)); q['cR']=.52; q['thR']=.35; q['wL']=o+A([.080,.006+b,-.028]); q['pL']=(.95,-.45,-.10); q['hL']=((-.93,.02,.30),(-.06,.93,.34)); q['cL']=.72; q['thL']=.45; return q
    def idle(t): b=s_(t*2); q=lean(N.idle(t),.0010*b); q['hp']=A(q['hp'],float)+[0,0,.004]; return q
    def staff(q,top,d,f=(0,0,1),low=None):   # 一手或兩手握著柄
        top=A(top,float); u=A(d,float); u=u/np.linalg.norm(u); q['shovel']=(top,basis(u,f)); return u
    def walk(t):
        q=N.walk(t); c=s_(t,.25); ph=(t+.12)%1; st=ph<.62; z=.300-.30*(ph/.62) if st else .0+.30*sm(0,1,np.float32((ph-.62)/.38)); y=0 if st else .060*np.sin(np.pi*(ph-.62)/.38); u=staff(q,(-.225,TOP+y-.004,.105+float(z)*.55),(-.02,1,-.16+float(z)*.55)); g_=A(q['shovel'][0])-u*.165; q['wR']=g_+A([.030,-.030,-.052]); q['pR']=(-.8,-.5,-.35); q['hR']=((-.05,.10,.99),(-.98,.05,.02)); q['cR']=.95; q['thR']=.7; return q
    def dig(t):   # 掘土：踩下去、撬起來、往旁邊一甩
        n=2; u=(t*n)%1; dn=E((0,0),(.18,1),(.34,1),(.50,0),(1,0))(u); up=E((0,0),(.34,0),(.52,1),(.62,1),(.80,0),(1,0))(u); tw=E((0,0),(.50,0),(.64,1),(.72,1),(.92,0),(1,0))(u); q=N.idle(0); q.update(hp=(0,-.050-.045*dn,-.02+.03*dn),hr=E3(8+6*dn,-14*tw),sp=E3(16+8*dn-8*up,-12*tw),ch=E3(14+6*dn-8*up,-12*tw),nk=E3(6),hd=E3(6,14*tw),aL=(.070,GY,.120),aR=(-.075,GY,-.090),yL=10,yR=16,bl=blink(t,.1,.6))
        top=A([-.100+.02*tw,.395-.125*dn+.050*up,.140+.030*dn-.02*up]); d=A([-.10-.30*tw,.80-.55*up,-.60-.45*up]); u_=staff(q,top,d,(0,.35,1.)); lo=top-u_*.46; q['wR']=top+A([-.052,.012,-.052]); q['pR']=(-.95,.10,-.45); q['hR']=((.62,-.36,.70),(-.42,.72,.55)); q['cR']=.85; q['thR']=.6; q['wL']=lo+A([.062,-.012,-.050]); q['pL']=(.95,-.30,-.30); q['hL']=((-.70,.22,.68),(.45,-.55,.70)); q['cL']=.92; q['thL']=.7; return q
    def lamp(t):   # 提著燈籠
        b=s_(t*2); q=N.idle(t); q.update(wR=(-.215,.350+.002*b,.175),pR=(-.7,-.25,-.7),hR=((-.10,-.35,.94),(-.55,.80,.25)),cR=.92,thR=.7); o,_=N.grip(q,'R',.0,.056,.018); q['lamp']=(o,E3(2*s_(t,.1),20,2*s_(t,.1))); return q
    def startle(t):   # 認出你的臉：身子往後一縮，又揉眼
        a=E((0,0),(.08,1),(.34,1),(.50,.35),(.82,.35),(1,0))(t); r=E((0,0),(.42,0),(.54,1),(.76,1),(.92,0),(1,0))(t); w=.008*np.sin(2*np.pi*t*11)*r; q=lean(N.idle(t)); q.update(sp=E3(-6*a),ch=E3(-5*a),nk=E3(4),hd=E3(-6*a+5*r,3*r),hp=(0,-.004,-.020*a),bl=1. if .56<t<.78 else 0.); q['wR']=mx(q['wR'],(-.070+w,.700,.140),r)+A([-.09,0,.08])*4*r*(1-r)*.6; q['pR']=mx(q['pR'],(-.75,-.75,.05),r); q['hR']=hm(q['hR'],((.55,.82,.05),(-.35,.20,.90)),r); q['cR']=.52+.1*r; return q
    return [('idle',idle,5.6),('walk',walk,1.35),('bow',N.gong,3.8),('dig',dig,4.4),('lamp',lamp,5.),('startle',startle,4.6),('sit',N.sit,5.)]
