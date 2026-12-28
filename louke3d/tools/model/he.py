# 何老闆（何大有）：鹽商。圓臉肥身、毛領毛袖皮襖、玉扳指；道具是鹽袋與算盤
import man,gown; from sculpt import *
FB=[(.672,.058,.020,-.082),(.652,.080,.038,-.094),(.628,.114,.062,-.104),(.605,.142,.086,-.110),(.57,.163,.112,-.115),(.52,.176,.136,-.115),(.46,.186,.156,-.113),(.40,.190,.166,-.114),(.34,.189,.165,-.118),(.28,.189,.162,-.124),(.22,.192,.160,-.130)]
FS=[(.42,.189,.165,-.114),(.36,.190,.166,-.117),(.30,.190,.164,-.123),(.22,.194,.161,-.131),(.10,.202,.162,-.143),(-.10,.217,.170,-.160),(-.35,.234,.182,-.180),(-.60,.248,.194,-.196)]
man.setup(ex=.0358,hw=((.70,1.80),(.7215,1.66),(.735,1.52),(.7505,1.40),(.768,1.25),(.79,1.13),(.8137,1.08),(.865,1.05),(.95,1.03)),plump=1.,neck=(.054,.062),nose=1.02,cheek=1.35,male=.7,slim=1.26,sh=(.170,.590,-.018),ua=.226,fa=.198,
 lm=dict(eyes=((757,303),(960,303)),tip=(862,392),base=(862,424),mouthR=(772,463),mouth=(862,474),mouthL=(965,461),chin=(862,598)),
 body=FB,skirt=FS,ytop=.40,hem=-.505,rag=.012,npl=13,pleat=.7,rs=(.016,.050,.064,.068,.064,.058),ds=(0,0,.010,.022,.014),le=.86,cuff=None,XR=[(.675,.060),(.655,.059),(.575,.0),(.385,-.150)],XL=[(.675,.060),(.655,.059),(.575,.0)],yv=.575,lw=.030,
 bands=((.372,.026,.0085,.0055,'B1',.0),),knot=(-.055,.372),tails=(([(-.057,.368),(-.066,.27),(-.070,.18),(-.074,.09)],.0140),([(-.048,.366),(-.050,.30),(-.052,.22)],.0125)),bowk=1.0,
 FW=[(.70,.0740),(.76,.0790),(.81,.0775),(.842,.0700),(.860,.060),(.875,.045),(.885,.026),(.890,.006),(.892,-.02)],caplo=.745,ft=1.18)
from gown import *; from man import *
from body import find
gown.prep_belt(); from gown import RB,KNP
bun,bung=ringbun((0,.948,-.072),.0175,.0185,-.65,h=.9)
def fd(p):   # 毛皮：領（含後頸）、斜襟、袖口的帶狀範圍，負＝裡面
    r,l=lap(p); y,z=p[...,1],p[...,2]; R=np.maximum(np.maximum(-r-.004,r-np.interp(y,[.38,.52,.60,.64],[.034,.046,.070,.072])),.40-y); L=np.maximum(np.maximum(-l-.004,l-np.interp(y,[.52,.60,.64],[.046,.070,.072])),.545-y); f=np.minimum(np.where((y<.60)&(p[...,0]<-.02)&(l<0),R,np.minimum(R,L)),9.); bk=np.maximum(np.maximum(.600-y,z+.028),np.abs(p[...,0])-.115); return np.minimum(np.where(z>-.045,f,9.),bk)
def tuft(p,s=1.): x,y,z=p[...,0]*s,p[...,1]*s,p[...,2]*s; return ridge(noise(x*52+y*20,y*34,z*52))**2*.6+ridge(noise(x*95,y*60+x*40,z*95))**2*.4
def fur(p):
    b=cloth0(p); t=tuft(p); e=fd(p)+.018*(t-.5); d=smax(np.abs(b-.0100)-.0085-.0110*t,e,.010); d=np.maximum(d,-collar(p,.0430+S.neck[0]-.0335)); d=np.maximum(d,sm(.02,.0,sleeve0(p)-torso0(p)+.012)*.05-.02)
    q=arm_tl(p); l=q[...,0]; c=smax(np.abs(sl_shape(q,.0060))-.0085-.0120*t,np.abs(l-LE+.026)-.030-.010*(t-.4),.010); return np.minimum(d,c)*.62
def ring(p):   # 左手拇指的玉扳指
    q=to_arm(p,EL)-np.float32([FA,0,0]); a,b=TH[1],TH[2]; u=norm(b-a); v=q-(a*.45+b*.55); t=v@u; r=np.linalg.norm(v-t[...,None]*u,axis=-1); return np.where(p[...,0]>0,smax(np.abs(r-.0118*HK/1.1)-.0034,np.abs(t)-.0085,.003),9.)
def hair():
    global HW; H=Hair(101); J=H.J; comb(H,(np.pi,1.02),.0230,.92,.0125,.0125,root=.0050)
    for x in np.linspace(-.054,.054,19):   # 額頂沿髮際補一排，往後梳
        yy=np.linspace(.845,.8915,94); y=float(yy[np.flatnonzero(FW_(yy)>=abs(x))[-1]]); H.add(lock(find(float(x)+J(.001),y+.0005-abs(J(.003))),(np.pi,1.02),.0150+J(.002),(.0060,.0150,.0125),n=17,thick=.24,arc=.92))
    for s in(1,-1):
        for k in range(4): H.add(strand_on([(s*(.0725+.001*k),.835-.012*k),(s*(.0755+.001*k),.806-.010*k),(s*(.0760+.001*k)+J(.001),.775-.010*k)],.0085,.005,14))
    mustache(H,5,.020,.0030,.006,1.2); my=gown.S.fy[0][2]
    for k in range(7): u=k/3-1; H.add(strand_hug([(.006*u,my-.0215),(.007*u,my-.036),(.002*u+J(.001),my-.053-J(.004))],.0040,.0022,12))
    o=H.build(); HW=H.W; return o
PARTS=std_parts(.50,fur=(fur,(-.47,.17,-.17),(.47,.69,.20),.0026,42000),ring=(ring,(.455,.22,-.004),(.518,.28,.062),.0011,1500),bun=(bun,(-.05,.90,-.125),(.05,1.0,-.02),.0018,6000)); PARTS['skirt']=(skirt,(-.36,-.62,-.32),(.36,S.ytop+.03,.32),.0046,42000); PARTS['belt']=(belt,(-.25,-.05,-.18),(.25,.45,.26),.0026,14000)
ARM0=.03
# ---------- 上色 ----------
import gown_paint as GP, gown_wear as GW
from gown_paint import *
from posekit import *
def extra(n,p,nn):
    x,y,z=p.T
    if n=='fur': t=tuft(p); g=noise(x*180+y*60,y*50,z*180)*.55+noise(x*70,y*30,z*70)*.45; v=col(122,111,101)*(.26+.62*g[:,None]+.44*t[:,None]); v=v*(1-.55*sm(.58,.75,noise(x*18+3,y*18,z*18)))[:,None]; return v*(.40+.60*ao(p,nn,[shirt,head]))*(1-.45*sm(.80,.98,ridge(noise(x*150,y*30+x*50,z*150))))[:,None]
    if n=='ring': return col(94,142,118)*(.7+.5*noise(x*120,y*120,z*120)[:,None])*(.55+.45*ao(p,nn,[ring]))
GP.setup(globals(),dict(img='he_r.webp',keep=True,skin=(186,154,136),fade=(.0740,.1000),mix_=.25),
 dict(shirt=(76,65,59),collar=(60,51,47),B1=(70,61,55),tie=(70,61,55),skirt=(68,59,54),skirt2=(80,69,63),skirt3=(57,49,46),legs=(66,58,54),boots=(44,40,40),blush=.6),extra,hc=(48,45,44),dens=dict(fur=1.0,ring=2.,skirt=.72),
 patches=(('body',1,.112,.470,.028,.030,.05,(66,56,52)),('body',1,-.140,.440,.024,.028,.2,(88,76,68)),('sleeve',-1,.10,.004,.030,.026,.25,(66,56,52)),('sleeve',1,.14,.0,.026,.026,-.2,(88,76,68)),('skirt',1,.10,-.12,.036,.036,.06,(60,52,48))))
# ---------- 鹽袋、算盤、動作 ----------
def own(name,p,put):
    if name=='ring': put('thumb1L',1); return True
    if name=='fur': return GW.weights('shirt',p,put)
GW.setup(globals(),wide=False,rigid={},props=('sack','abacus','stool'),own=own,arms='down',lap=.045,dz=.075,gz=.055,stance=.084,hw_=.048,nod=-1,tilt=1,A=.160,B=.200,seat=.004,stz=-.03)
S0=1.02; HEADK=1.10
def sack(p):   # 鹽袋：原點在袋底中央，開口朝上
    x,y,z=p[...,0],p[...,1],p[...,2]; a=np.arctan2(x,z); r=np.hypot(x,z*1.08); fo=(.5+.5*np.cos(a*8+noise(a*2,y*6,1.)*4))**2; R=np.interp(y,[-.005,.02,.08,.15,.20,.235,.262],[.055,.080,.096,.088,.070,.078,.094]).astype(np.float32); d=smax(r-R+.006*fo*sm(.08,.20,y)-.004*noise(x*18,y*18,z*18),np.maximum(-y,y-.258-.008*np.cos(a*5)),.006); return np.maximum(d,-np.maximum(r-R+.008,.212-y))*.8
def salt(p): x,y,z=p[...,0],p[...,1],p[...,2]; r=np.hypot(x,z); c=noise(x*110,y*110,z*110); return np.maximum((y-.262+r*.55-.014*np.abs(c-.5)*2-.006*noise(x*50,y*50,z*50)),np.maximum(r-.078,.215-y))*.7
AW2,AH=.118,.070
def abac(p):
    x,y,z=p[...,0],p[...,1],p[...,2]; q=np.stack([np.abs(x),np.abs(y),z],-1); fr2=np.minimum(bx(q,(AW2,0,0),(.0055,AH+.005,.0095)),bx(q,(0,AH,0),(AW2+.005,.0055,.0095))); fr2=np.minimum(fr2,bx(p,(0,.026,0),(AW2,.0032,.0075),.001)); k=np.clip(np.round(x/.0196),-5,5); u=x-k*.0196; rod=np.maximum(np.hypot(u,z)-.0013,np.abs(y)-AH); d=np.minimum(fr2,rod); h=(np.sin(k*12.9)*43758.5)%1
    for i in range(2): yy=.0355+.0108*i+(.0105 if i else 0)*(h>.4); d=np.minimum(d,ell3(u,y-yy,z))
    for i in range(5): yy=-.060+.0108*i+.0245*(i>=np.floor(h*5.9)); d=np.minimum(d,ell3(u,y-yy,z))
    return d*.8
ell3=lambda a,b,c:(np.sqrt((np.hypot(a,c)/.0084)**2+(b/.0050)**2)-1)*.0050
def props():
    def pt(n,p,nn,f):
        x,y,z=p.T
        if n=='sack': a=np.arctan2(x,z); fo=(.5+.5*np.cos(a*8+noise(a*2,y*6,1.)*4))**2; wv=.5+.5*np.cos(a*90)*np.cos(y*520); return cloth(col(104,86,74),p,nn,fo*sm(.08,.20,y)*.8,0*x,[f],71,.35)*(.82+.22*wv[:,None])
        if n=='salt': return col(214,216,216)*(.55+.55*noise(x*150,y*150,z*150)[:,None])*(.45+.55*ao(p,nn,[f,sack]))
        fr_=(np.abs(x)>AW2-.007)|(np.abs(y)>AH-.007)|(np.abs(y-.026)<.0045); jd=(np.abs(x-.0196*4)<.009)&(np.abs(y-.052)<.007); return np.where(fr_[:,None],col(76,54,42)*(.6+.6*noise(x*20,y*60,z*60)[:,None]),np.where(jd[:,None],col(96,146,122),col(40,31,28)*(.7+.8*noise(x*60,y*60,z*60)[:,None])))*(.4+.6*ao(p,nn,[f]))
    return GW.make([('sack',sack,(-.11,-.01,-.11),(.11,.275,.11),.0030,10000),('salt',salt,(-.085,.21,-.085),(.085,.285,.085),.0026,5000),('abac',abac,(-.128,-.080,-.013),(.128,.080,.013),.0016,26000)],pt,['sack','sack','abacus'])
def moves(g):
    N=man.basics(g); A,E,s_,mx,hm,GY,blink=N.A,N.E,N.s_,N.mx,N.hm,N.GY,N.blink
    def sh(q,b=0.,sw=0.):   # 鹽袋扛在左肩，左手扶著
        q['sack']=(A([.205,.640+b,-.020]),E3(-4,20,-10+sw)); q.update(wL=(.190,.660+b,.185),pL=(.95,-.6,-.1),hL=((-.10,.80,-.36),(.10,.35,.92)),cL=.42,thL=.35); return q
    def carry(t): b=s_(t*2); q=N.idle(t); q.update(ch=E3(-1,0,-4),hd=E3(-1+.6*b,-6+4*s_(t),-6)); return sh(q,.002*b)
    def swalk(t): q=N.gait(t,.150,.64,.026,2,0,.008,.022,.2,push=22,arms=False); q['hr']=E3(1,4*s_(t,.25),-2.5*s_(t)); q['ch']=E3(0,-2*s_(t,.25),-4); q['nk']=E3(3); q['hd']=E3(-1,-4,-5); N.swing(q,t,.085,0.); return sh(q,-.018+.008*np.cos(4*np.pi*(t-.14)),2*s_(t))
    def count(t):   # 撥算盤
        q=N.idle(t); b=s_(t*2); o=A([-.010,.455+.0015*b,.330]); R=E3(-52,0,0); q['abacus']=(o,R); at=lambda *v:o+R@A(v,float); d=lambda *v:R@A(v,float); k=np.floor(t*8); f=(t*8)%1; xs=[-.078,-.02,.04,.078,.0,-.059,.02,-.04]; X=mx([xs[int(k)%8]],[xs[int(k+1)%8]],sm(.45,1,f))[0]; hit=sm(.0,.18,f)*sm(.45,.25,f); tip=at(X,-.020-.022*hit,.018+.020*(1-hit)); q['hR']=((.42,-.50,.76),(-.35,.72,.60)); D,n_,_=N.thumb('R',q['hR']); q.update(wR=tip-D*.108+n_*.012,pR=(-.9,-.5,-.2),cR=.75,thR=.55,wL=at(.150,-.030,-.030),pL=(.9,-.6,-.2),hL=(d(-.72,.60,.10),d(.22,.12,-.96)),cL=.40,thL=.55); q['xR']=dict(index=.16,middle=.35); q.update(nk=E3(8),hd=E3(9,-2+3*s_(t*2),2),bl=blink(t,.27,.69)); return q
    def laugh(t):   # 捧著肚子大笑
        a=E((0,0),(.14,1),(.84,1),(1,0))(t); j=np.sin(2*np.pi*t*9)*sm(.12,.22,t)*sm(.86,.76,t); q=N.idle(t); r=dict(q)
        for k,s in(('L',1),('R',-1)): r['w'+k]=(s*.125,.375+.007*j,.262); r['p'+k]=(s*.95,-.35,-.1); r['h'+k]=((-s*.82,-.10,.36),(s*.30,.10,.94)); r['c'+k]=.16; r['th'+k]=.05
        N.lerp(q,r,a); q.update(hp=(0,-.004-.008*a+.004*j,0),sp=E3(-4*a+j),ch=E3(-6*a+1.8*j),nk=E3(4-3*a),hd=E3(-1-9*a+2*j,0,4*a),bl=1. if .20<t<.82 else blink(t,.92)); return q
    def rub(t):   # 搓手陪笑
        r_=np.sin(2*np.pi*t*7)*E((0,0),(.12,1),(.88,1),(1,0))(t); a=E((0,0),(.12,1),(.88,1),(1,0))(t); q=N.idle(t); r=dict(q); r.update(wL=(.060,.470+.012*r_,.285),wR=(-.060,.470-.012*r_,.285),pL=(.95,-.5,-.1),pR=(-.95,-.5,-.1),hL=((-.55,.62,.40),(.80,.45,.32)),hR=((.55,.62,.40),(-.80,.45,.32)),cL=.18,cR=.18,thL=.15,thR=.15); N.lerp(q,r,a); n=E((0,0),(.25,0),(.38,1),(.50,.2),(.62,1),(.78,0),(1,0))(t); q.update(sp=E3(4*a+3*n),ch=E3(3*a+3*n),nk=E3(4+3*n),hd=E3(-1+7*n,5*s_(t*2)*a,5*a),bl=max(.35*a,blink(t,.2,.55,.92))); return q
    return [('idle',N.idle,5.),('walk',N.walk,1.18),('run',N.run,.74),('wave',N.wave,3.),('bow',N.gong,3.6),('sack',carry,5.),('swalk',swalk,1.22),('count',count,4.),('laugh',laugh,3.6),('rub',rub,4.),('sit',N.sit,5.)]
