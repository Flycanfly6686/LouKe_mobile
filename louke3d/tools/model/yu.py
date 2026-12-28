# 余老篙：老船夫。尖頂斗笠、蓑衣、補丁短打、腰間魚簍、綁腿草鞋；道具是竹釣竿，左肩站著魚鷹
import man,gown; from sculpt import *
man.setup(w=1.06,d=1.02,ex=.0330,hw=((.70,1.36),(.7215,1.32),(.735,1.27),(.7505,1.20),(.79,1.06),(.8137,1.0),(.865,1.),(.95,1.)),neck=(.045,.052),nose=1.14,cheek=.8,slim=1.18,male=1.1,
 lm=dict(eyes=((1101,392),(1254,386)),tip=(1174,474),base=(1177,502),mouthR=(1120,552),mouth=(1186,543),mouthL=(1254,550),chin=(1192,636)),
 rs=(.014,.045,.056,.059,.062,.066),ds=(0,0,.014,.034,.058),le=.80,cuff=(.022,.0055),hem=.010,rag=.05,npl=11,pleat=.6,XR=[(.675,.056),(.655,.056),(.530,-.022),(.375,-.115)],XL=[(.675,.056),(.655,.056),(.530,.022)],yv=.530,lw=.042,
 bands=((.366,.0240,.0085,.0055,'B1',.0),(.346,.0065,.0130,.0040,'B2',.05),(.384,.0065,.0130,.0040,'B2',-.03)),knot=(-.040,.366),tails=(([(-.040,.362),(-.046,.28),(-.050,.20),(-.052,.15)],.0120),([(-.034,.360),(-.032,.29),(-.034,.23)],.0105)),bowk=.85,trs=(.072,.060,.050,-.40,.012),ft=1.18)
from gown import *; from man import *
gown.prep_belt(); from gown import RB,KNP
HC0=np.float32([0,-.004,-.018]); HT=np.radians(-6.); RIM=.228; HY=PchipInterpolator([0,.012,.030,.060,.095,.135,.180,.228,.34],[1.008,.998,.974,.940,.906,.882,.862,.843,.805])   # 尖頂斗笠側影
def hq(p): q=p-HC0; y,z=q[...,1]-.9,q[...,2]; return np.stack([q[...,0],y*np.cos(HT)+z*np.sin(HT)+.9,-y*np.sin(HT)+z*np.cos(HT)],-1)
def hat(p):   # 斗笠：竹篾一根根從尖頂往外放射，中間與外緣各箍一圈
    q=hq(p); r=np.hypot(q[...,0],q[...,2]); a=np.arctan2(q[...,0],q[...,2]); y=HY(np.minimum(r,.34)).astype(np.float32); sl=np.where(r<.06,.62,np.where(r<.1,.75,.90)); w=.0015*np.cos(a*44)*sm(.03,.09,r); d=smax(np.abs(q[...,1]-y)*sl-.0040-w,r-RIM+.003*noise(a*9,1.,1.),.003); rim=np.hypot(r-RIM+.002,q[...,1]-HY(RIM))-.0068; bd=np.hypot(r-.112,q[...,1]-HY(.112)-.003)-.0050; kn=ell(q,(0,1.014,0),(.0130,.0150,.0130)); return np.minimum(np.minimum(np.minimum(d,rim),bd),kn)*.8
def hair():
    global HW; H=Hair(43); J=H.J; comb(H,(np.pi,.62),.024,.92,.015,.011)
    for s in(1,-1):
        for k in range(4): H.add(strand_on([(s*(.060+.0015*k),.846-.010*k),(s*(.0635+.001*k),.820-.010*k),(s*(.0628+.0015*k)+J(.001),.794-.010*k)],.0088,.006,14))
    o=H.build(); HW=H.W; V=o[0]; q=hq(V); r=np.hypot(q[:,0],q[:,2]); lim=HY(np.minimum(r+.012,.33))-.012; e=q[:,1]-lim; m=(e>0)&(r<.2)
    k=np.clip((e+.022)/.020,0,1)*(r<.2); f=1-k*(1-np.minimum(1,(.066+.35*np.maximum(r-.066,0))/np.maximum(r,1e-4))); V[:,0]=HC0[0]+(V[:,0]-HC0[0])*f; V[:,2]=HC0[2]+(V[:,2]-HC0[2])*f; V[m,1]-=(e-.003*np.tanh(e/.012))[m]; return o
def straw(p):   # 草鞋的繩帶
    q=ax(p); f=boots(p); y=q[...,1]; z=q[...,2]; d=9.
    for a,b in((.62,-.566),(-.62,-.566),(0,-.552)): d=np.minimum(d,smax(np.abs((z-.022)*a+(y-b))-.0052,np.abs(f)-.0045,.002))
    return np.minimum(d,smax(np.abs(y+.5915)-.0075,np.abs(f+.0005)-.0048,.002))*.8
def cape_uv(p):   # 蓑衣的紋路座標：a 繞身體的角度、t 由領口往下的比例
    x,y,z=p[...,0],p[...,1],p[...,2]; a=np.arctan2(x*1.0,z+.025); l=arm_tl(p)[...,0]; dn=np.where(sleeve0(p)<torso0(p),np.maximum(l+.075,0)+.03,.655-y); return a,np.maximum(np.minimum(np.maximum(dn,0),.6),0),l
def spike(a,s,k,n): return np.abs(((a*n/(2*np.pi)+noise(a*3+s,s,1.)*2)%1)-.5)*2*k
def cape(p):   # 蓑衣：兩層棕毛，下緣一束一束參差，胸前敞開、繩子綁住
    x,y,z=p[...,0],p[...,1],p[...,2]; a,t,l=cape_uv(p); b=smin(torso0(p),sleeve0(p),.05); th=a*62+noise(a*7,y*5,2.)*5; st=(.5+.5*np.cos(th)); g=.5+.5*np.cos(a*23+noise(a*5,1.,3.)*6)
    arm=sm(.02,-.03,sleeve0(p)-torso0(p)); lo_y=.300+.055*spike(a,1.,1.,15)+.05*noise(a*6,2.,1.); lo_l=.215-.050*spike(a*2.2+y*3,4.,1.,15)-.03*noise(a*6,y*7,4.); below=mix((lo_y-y),(l-lo_l),arm)
    d1=smax(np.abs(b-.020-.006*g-.004*st-.030*sm(.60,.32,y)*(1-arm))-.0062,below,.006)
    up_y=.480+.050*spike(a,7.,1.,13); up_l=.085-.045*spike(a*2.2+y*3,9.,1.,13); below2=mix((up_y-y),(l-up_l),arm); d2=smax(np.abs(b-.034-.006*g-.004*st)-.0056,below2,.005); d=np.minimum(d1,d2)
    gap=.040+.42*np.clip(.640-y,0,.4)+.012*noise(y*30,np.sign(x)*3.,1.); d=np.maximum(d,np.where(z>-.02,gap-np.abs(x),-9.)); neck_=np.hypot(x*.92,z+.020)-.070; d=np.maximum(d,-np.where(y>.60,neck_,9.)); return smax(d,y-.672,.004)*.70
def rope_(p):   # 領口的草繩
    dc,u=curve(p,RPC); d=dc-.0052-.0010*np.cos(u*260+np.arctan2(p[...,1]-.60,p[...,2])*2)
    for P in RTL: e,_=curve(p,P); d=np.minimum(d,e-.0036)
    return np.minimum(d,ell(p,RPC[len(RPC)//2]+np.float32([0,-.002,.004]),(.011,.009,.008)))*.8
_R=[(-.066,.628),(-.040,.606),(0,.592),(.040,.606),(.066,.628)]; RPC=smooth_pts([(x,y,front(x,y,.030)+.004) for x,y in _R],40); _k=RPC[20]; RTL=[smooth_pts([_k,_k+np.float32([s*.010,-.030,.004]),_k+np.float32([s*.016,-.072,.002])],10) for s in(1,-1)]
PARTS=std_parts(.46,hat=(hat,(-.28,.79,-.31),(.28,1.04,.26),.0030,22000),straw=(straw,(-.13,-.605,-.10),(.13,-.51,.14),.0022,8000),cape=(cape,(-.40,.24,-.25),(.40,.70,.20),.0032,34000),cord=(rope_,(-.085,.50,.02),(.085,.65,.17),.0020,3500)); PARTS['shirt']=(shirt,(-.47,.10,-.22),(.47,.69,.22),.0030,36000)
ARM0=-.01
# ---------- 上色 ----------
import gown_paint as GP, gown_wear as GW
from gown_paint import *
from posekit import *
def extra(n,p,nn):
    x,y,z=p.T
    if n=='hat':
        q=hq(p); r=np.hypot(q[:,0],q[:,2]); a=np.arctan2(q[:,0],q[:,2]); seam=line(np.sin(a*11),.10)*sm(.03,.08,r); g=noise(a*46,r*9,1.)*.6+noise(a*120,r*20,2.)*.4; rim=(np.abs(r-RIM)<.010)|(np.abs(r-.112)<.0065); c=col(150,128,84)*(.48+.80*g[:,None])*(1-.62*seam)[:,None]*(1-.35*sm(.60,.75,noise(x*18,z*18,3.)))[:,None]; c=np.where(rim[:,None],col(128,102,62)*(.55+.55*noise(a*30,1.,1.)[:,None])*(1-.7*(np.cos(a*26)>.93))[:,None],c); under=nn[:,1]<-.1; return c*np.where(under,.40,1.)[:,None]*(.45+.55*ao(p,nn,[hat,cap,head]))
    if n=='cape':
        a,t,l=cape_uv(p); g=noise(a*70,t*9,1.)*.55+noise(a*170,t*20,4.)*.45; dk=ridge(noise(a*52,t*5,7.))**5; tip=sm(.10,.32,t); c=mix(col(116,100,66),col(150,132,88),noise(a*9,t*4,2.)[:,None])*(.34+.95*g[:,None])*(1-.72*dk)[:,None]*(1-.25*tip)[:,None]; return c*(.32+.68*ao(p,nn,[cape,shirt]))
    if n=='cord': return col(168,142,92)*(.5+.6*np.cos((x+y)*600)[:,None]**2)*(.45+.55*ao(p,nn,[shirt]))
    if n=='legs': f=(np.cos((y+.05*np.sin(np.arctan2(x-np.sign(x)*.058,z)))*230)*.5+.5)**6; return cloth(col(88,84,72),p,nn,f*.4,line(np.cos((y+.05*np.sin(np.arctan2(x-np.sign(x)*.058,z)))*230)-1,.03)*.8,[legs,boots,trousers],15,.05)
    if n=='boots': return cloth(np.where((y<-.583)[:,None],col(122,98,62),col(92,84,70)),p,nn,ridge(noise(x*40,z*60,y*40))**4*.6,line(y+.5835,.0013)*.8,[boots],16,.4)
    if n=='straw': return col(136,110,70)*(.45+.8*noise(x*160,y*60,z*160)[:,None])*(1-.6*(np.cos((x+z)*420)>.80))[:,None]*(.4+.6*ao(p,nn,[boots,straw]))
GP.setup(globals(),dict(img='yu_r.webp',keep=True,skin=(146,108,80),fade=(.0690,.0990),mix_=.42),
 dict(shirt=(72,78,76),collar=(60,66,66),cuff=(62,68,67),B1=(58,60,56),B2=(120,98,62),tie=(116,94,60),skirt=(66,72,71),skirt2=(78,84,81),skirt3=(54,60,60),trousers=(58,60,58),boots=(96,84,68),blush=.35),extra,hc=(66,67,66),dens=dict(legs=.8,hat=.80,straw=1.0,trousers=.72,skirt=.85,cape=.95,cord=1.2,shirt=.9),
 patches=(('body',1,.070,.430,.026,.030,.05,(58,64,64)),('sleeve',-1,.16,.010,.024,.028,.2,(84,88,82)),('sleeve',1,.14,.00,.024,.026,-.2,(56,62,62)),('skirt',1,.075,.10,.030,.034,.1,(56,62,60)),('skirt',-1,-.06,.12,.034,.030,.1,(82,86,80))))
# ---------- 骨頭、釣竿、魚簍、魚鷹、動作 ----------
def own(name,p,put):
    if name=='trousers': legs_w(p,put); return True
    if name=='straw': y,z=p[:,1],p[:,2]; toe=sm(.035,.075,z); [put('foot'+k,m*(1-toe)) or put('toe'+k,m*toe) for k,m in(('L',p[:,0]>0),('R',p[:,0]<=0))]; return True
    if name=='cord': put('chest',1); return True
    if name=='cape':
        l=arm_tl(p)[:,0]; a=sm(-.035,.075,l)*sm(.045,-.010,sleeve0(p)-torso0(p)); GW.torso_w(p,put,a)
        for k,m in(('L',p[:,0]>0),('R',p[:,0]<=0)): put('arm'+k,a*m)
        return True
from gown_wear import legs_w
CRA,CRR=np.float32([.128,.268,.118]),E3(-4,22,-4); BDA,BDR=np.float32([.216,.618,-.022]),E3(3,-22,-9)
GW.setup(globals(),lap=-.028,head=('hat',),worn=(('creel','hips',CRA,CRR),('bird','clavL',BDA,BDR)),props=('rod','creel','bird','stool'),own=own,wide=False,arms='down',dz=.0,stance=.072,hw_=.034,nod=1,tilt=0,A=.19,B=.25,swing=1)
S0=1.05; STOOP=3
RY=np.linspace(-.42,1.62,60); RP_=np.stack([0*RY,RY,-.050*np.clip((RY-.3)/1.3,0,1)**2],1).astype(np.float32); KNY=np.array([-.40,-.24,-.06,.13,.33,.54,.76,.99,1.23,1.46])
def rod(p): dc,u=curve(p,RP_); y=p[...,1]; k=np.min([np.abs(y-v) for v in KNY],0); return (dc-np.interp(y,[-.42,.3,1.62],[.0135,.0100,.0040]).astype(np.float32)-.0022*np.exp(-(k/.005)**2))*.9
def creel(p):   # 魚簍：細口鼓腹，原點在口緣
    x,y,z=p[...,0],p[...,1],p[...,2]; r=np.hypot(x,z*1.12); a=np.arctan2(x,z); R=np.interp(y,[-.200,-.185,-.12,-.05,-.018,0],[.046,.060,.076,.060,.038,.046]).astype(np.float32); w=.0018*np.cos(a*18+np.pi*np.floor(y/.011))*np.cos(y/.011*np.pi*2); d=np.maximum(np.maximum(r-R-w,-.200-y),y); d=np.maximum(d,-np.maximum(r-R+.007,-.05-y)); return np.minimum(np.minimum(d,np.hypot(r-.046,y)-.0055),np.hypot(r-.040,y+.020)-.0042)*.8
NK=smooth_pts([(0,.150,.030),(0,.190,.050),(0,.232,.040),(0,.268,.022),(0,.300,.032),(0,.314,.056)],26)
def bird(p):   # 魚鷹：原點在腳底，臉朝 +z
    x,y,z=p[...,0],p[...,1],p[...,2]; q=ax(p); b=ell(p,(0,.108,.000),(.046,.082,.052)); b=smin(b,ell(p,(0,.145,.022),(.036,.050,.040)),.02); n,u=curve(p,NK); nk=n-np.interp(u,[0,.35,.75,1],[.031,.020,.0165,.020]).astype(np.float32); d=smin(b,nk,.018); d=smin(d,ell(p,(0,.318,.060),(.0195,.0185,.0270)),.008); bk=seg(p,(0,.317,.078),(0,.313,.150),.0092,.0044); bk=np.minimum(bk,seg(p,(0,.313,.150),(0,.300,.156),.0044,.0022)); d=smin(d,bk,.004)
    wg=ell(q,(.041,.100,-.018),(.016,.082,.040)); wg=smin(wg,seg(q,(.036,.060,-.040),(.012,-.010,-.082),.016,.006),.02); d=smin(d,wg,.006); t=np.maximum(np.abs(x)-.024+.06*np.clip(-.03-z,0,.2),np.abs(z+.062-(y-.03)*.55)-.007); t=smax(t,np.maximum(-.100-y,y-.06),.006); d=np.minimum(d,t); lg=smin(seg(q,(.020,.040,.012),(.022,.006,.016),.0085,.0055),seg(q,(.022,.004,.014),(.030,.002,.050),.0045,.0028),.004); lg=np.minimum(lg,np.minimum(seg(q,(.022,.004,.014),(.012,.002,.052),.0042,.0026),seg(q,(.022,.004,.014),(.022,.002,-.012),.0042,.0026))); d=np.minimum(d,lg); rg,_=curve(p,NK); nkR=np.abs(p@np.float32([0,.86,.50])-(.232*.86+.040*.5))-.0040; d=np.minimum(d,smax(rg-.0225,nkR,.002)); return d*.85
def props():
    def pt(n,p,nn,f):
        x,y,z=p.T
        if n=='rod': k=np.min([np.abs(y-v) for v in KNY],0); return col(158,138,86)*(.62+.6*noise(x*60,y*9,z*60)[:,None])*(1-.6*(k<.0035))[:,None]*(.5+.5*ao(p,nn,[f]))
        if n=='creel': r=np.hypot(x,z); a=np.arctan2(x,z); w=(.5+.5*np.cos(a*18+np.pi*np.floor(y/.011)))*(.55+.45*np.abs(np.sin(y/.011*np.pi))); return col(138,114,72)*(.35+.85*w[:,None])*(1-.55*((y<-.012)&(r<.034)))[:,None]*(.4+.6*ao(p,nn,[f]))
        q=np.abs(x); fe=ridge(noise(q*70,y*34+z*40,z*50))**3; sc=(.5+.5*np.cos(y*190+np.floor(q*90)*3.1))*(z<-.0); c=col(38,48,50)*(.55+.9*noise(q*40,y*22,z*40)[:,None])*(1-.55*fe)[:,None]*(1+.35*sc)[:,None]; bk=(z>.084)&(y>.28); c=np.where(bk[:,None],col(150,126,80)*(.6+.5*noise(x*90,y*90,z*40)[:,None])*(1-.7*line(y-.3135,.0012))[:,None],c); ck=((z-.066)/.017)**2+((y-.310)/.0125)**2<1; c=np.where((ck&(q>.008))[:,None],col(208,196,150),c); ey=((z-.066)**2+(y-.3225)**2)**.5; c=np.where((ey<.0052)&(q>.010),1,0)[:,None]*col(80,170,130)+np.where((ey<.0052)&(q>.010),0,1)[:,None]*c; c=np.where(((ey<.0026)&(q>.010))[:,None],col(8,8,8),c)
        rg,_=curve(p,NK); cr=(np.abs(p@np.float32([0,.86,.50])-(.232*.86+.040*.5))<.0050)&(rg>.0195); c=np.where(cr[:,None],col(176,150,98)*(.6+.5*np.cos(np.arctan2(x,z)*16)[:,None]**2),c); ft=(y<.030)&(z>-.02)&(q<.040); c=np.where(ft[:,None],col(56,54,46),c); return c*(.45+.55*ao(p,nn,[f]))
    return GW.make([('rod',rod,(-.022,-.44,-.075),(.022,1.64,.022),.0044,4500),('creel',creel,(-.085,-.205,-.080),(.085,.010,.080),.0024,8000),('bird',bird,(-.064,-.105,-.115),(.064,.345,.165),.0026,13000)],pt,['rod','creel','bird'])
def moves(g):
    N=man.basics(g); A,E,s_,mx,hm,GY,blink=N.A,N.E,N.s_,N.mx,N.hm,N.GY,N.blink
    def basis(d,up=(0,0,1)):   # 竿子的 +y 朝 d，彎曲朝 -up
        d=A(d,float); d=d/np.linalg.norm(d); z=A(up,float); z=z-d*(z@d); z=z/np.linalg.norm(z); return np.stack([np.cross(d,z),d,z],1)
    def look(t): return 6*N.K((0,0),(.2,.3),(.38,-1.),(.6,-.8),(.8,.5))(t)
    def idle(t):   # 釣竿扛在右肩（原畫姿勢）
        b=s_(t*2); q=N.idle(t); g=A([-.205,.505+.0015*b,.170]); d=A([.36,.60,-.62]); d=d/np.linalg.norm(d); q['rod']=(g+d*.02,basis(d,(0,.4,.9))); q['wR']=g+A([-.012,-.046,-.008]); q['pR']=(-.75,-.65,-.10); q['hR']=((.34,.88,.32),(-.62,.06,.78)); q['cR']=.98; q['thR']=.7; q['hd']=E3(1+.6*b,look(t),1.2*s_(t)); return q
    def walk(t):
        q=N.walk(t); c=s_(t,.25); g=A([-.200,.500+.006*np.cos(4*np.pi*t),.170+.01*c]); d=A([.34,.62,-.62]); d=d/np.linalg.norm(d); q['rod']=(g+d*.02,basis(d,(0,.4,.9))); q['wR']=g+A([-.012,-.046,-.008]); q['pR']=(-.75,-.65,-.10); q['hR']=((.34,.88,.32),(-.62,.06,.78)); q['cR']=.98; q['thR']=.7; return q
    def fish(t):   # 坐著垂釣：雙手握竿，竿尖輕輕點動
        b=s_(t*2); w=s_(t); q=N.sit(t); tp=E((0,0),(.52,0),(.57,1),(.62,0),(.67,.8),(.74,0),(1,0))(t); d=A([.04,.36+.03*w+.05*tp,.93]); d=d/np.linalg.norm(d); o=A([-.02,-.005+.002*b,.215]); Rb=basis(d,(0,1,-.2)); q['rod']=(o+d*.12,Rb)
        for k,s,l in(('R',-1,-.010),('L',1,.115)): g=o+d*l; q['w'+k]=g+A([s*.040,-.030,-.040]); q['p'+k]=(s*.85,-.55,-.35); q['h'+k]=((-s*.52,.42,.62),(s*.70,.50,.25)); q['c'+k]=.95; q['th'+k]=.6
        q.update(sp=E3(7+.6*b),ch=E3(5-b),nk=E3(5),hd=E3(5+2*tp+.5*b,5*w,0),bl=blink(t,.12,.4,.81)); return q
    def point(t):   # 指著河面說話
        a=E((0,0),(.18,1),(.74,1),(1,0))(t); n=np.sin(2*np.pi*t*3)*sm(.2,.3,t)*sm(.72,.6,t); q=idle(t); q['wL']=mx(q['wL'],(.300,.600+.010*n,.250),a)+A([.05,0,.06])*4*a*(1-a)*.5; q['pL']=mx(q['pL'],(.5,-.85,-.1),a); q['hL']=hm(q['hL'],((.62,.10,.78),(.30,.94,-.10)),a); q['cL']=.34+.5*a; q['xL']=dict(index=.34*(1-a)+.04*a); q['thL']=.25+.3*a; q.update(hd=E3(1,24*a,-2*a),ch=E3(-1,8*a,0),bl=blink(t,.1,.5,.9)); return q
    def pet(t):   # 摸摸魚鷹
        a=E((0,0),(.20,1),(.80,1),(1,0))(t); w=np.sin(2*np.pi*t*3)*sm(.22,.32,t)*sm(.80,.70,t); q=N.idle(t); q['wR']=mx(q['wR'],(.140,.715+.018*w,.135),a)+A([-.08,0,.10])*4*a*(1-a)*.7; q['pR']=mx(q['pR'],(-.6,-.75,.15),a); q['hR']=hm(q['hR'],((.88,.42,-.20),(-.20,.62,.75)),a); q['cR']=.34-.14*a; q.update(hd=E3(-1,20*a,3*a),nk=E3(3,8*a),bl=blink(t,.1,.46,.88)); return q
    return [('idle',idle,6.),('walk',walk,1.2),('wave',N.wave,3.),('bow',N.gong,3.8),('fish',fish,6.4),('point',point,3.8),('pet',pet,4.2),('sit',N.sit,5.)]
