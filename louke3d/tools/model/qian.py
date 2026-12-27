# 錢婆婆：白髮盤髻、黑布帶、斜襟短襖配長裙；道具是燈籠、竹籃、針線
import man,gown; from sculpt import *; from man import comb,strand_on,bx
gown.setup(ex=.0365,male=.45,ears=True,hw=((.70,1.36),(.7215,1.34),(.735,1.30),(.7505,1.23),(.79,1.10),(.8137,1.06),(.865,1.05),(.95,1.02)),nose=1.12,cheek=1.25,neck=(.0385,.045),sh=(.126,.592,-.016),ua=.214,fa=.194,slim=1.02,
 lm=dict(eyes=((625,352),(737,352)),tip=(678,410),base=(679,433),mouthR=(632,470),mouth=(677,459),mouthL=(727,470),chin=(679,521)),
 body=[(.670,.048,.014,-.076),(.652,.062,.024,-.086),(.628,.088,.042,-.094),(.605,.110,.060,-.100),(.57,.127,.084,-.103),(.52,.134,.100,-.103),(.47,.138,.105,-.102),(.42,.143,.109,-.105),(.36,.151,.114,-.111),(.30,.160,.120,-.119),(.24,.169,.128,-.128),(.18,.178,.136,-.137),(.12,.187,.144,-.146)],
 skirt=[(.40,.128,.094,-.092),(.36,.132,.098,-.096),(.30,.143,.105,-.104),(.24,.152,.113,-.113),(.18,.161,.121,-.122),(.12,.170,.129,-.131),(.0,.187,.144,-.147),(-.10,.200,.156,-.160),(-.35,.228,.182,-.187),(-.60,.250,.204,-.210)],
 ytop=.38,jhem=.170,jrag=.008,hem=-.572,rag=.02,npl=19,pleat=.9,rs=(.013,.037,.050,.054,.057,.060),ds=(0,.0,.016,.034,.046),le=.70,cuff=(.024,.0065),
 XR=[(.675,.050),(.655,.049),(.618,.012),(.560,-.030),(.485,-.072),(.14,-.086)],XL=[(.675,.050),(.655,.049),(.600,.006)],lw=.022,iw=.013,yv=.598,
 knot=(-.066,.492),tails=(([(-.070,.490),(-.080,.40),(-.088,.30),(-.094,.20),(-.098,.115)],.0125),([(-.062,.488),(-.068,.40),(-.072,.31),(-.076,.235)],.0110)),bowk=1.15,
 FW=[(.70,.0720),(.78,.0700),(.81,.0665),(.837,.055),(.86,.038),(.878,.020),(.889,.008),(.896,-.02)],caplo=.735,capvol=.0095,capside=.15,part=False)
from gown import *; from body import _HP,_th,_ph
gown.prep_belt(); from gown import RB,KNP
bun,bung=ringbun((0,.984,-.020),.027,.0260,-.12,h=.85)
RBT=[smooth_pts([(.040,.962,-.030),(.085,.950,-.050),(.125,.905,-.062),(.140,.850,-.060),(.175,.800,-.058)],26),smooth_pts([(.036,.958,-.036),(.070,.930,-.064),(.100,.875,-.080),(.098,.820,-.078),(.122,.775,-.076)],26)]
def band(p):   # 束髮的黑布帶
    x,y,z=p[...,0],p[...,1],p[...,2]; r=np.hypot(x,z+.022); a=np.arctan2(x,z+.022); d=np.maximum(np.abs(r-.0385-.0016*np.cos((y-.958)*520+a))-.0050,np.abs(y-.9585+.10*(z+.02))-.0125)
    d=smin(d,ell(p,(.040,.960,-.030),(.013,.012,.012)),.004)
    for c in RBT: dc,u=curve(p,c); w=np.interp(u,[0,.2,.8,1],[.005,.0105,.0110,.006]); cz=np.interp(x,c[:,0],c[:,2]); d=np.minimum(d,smax(dc-w,np.abs(z-cz-.003*np.sin(u*20))-.0022,.001)*.8)
    return d
def hair():
    global HW; H=Hair(61); J=H.J; comb(H,(np.pi,1.40),.0245,.90,.0200,.0140)
    for s in(1,-1):
        for k in range(5): H.add(strand(hang([(s*(.012+.008*k),.8955-.004*k),(s*(.040+.006*k),.874-.004*k),(s*(.062+.003*k),.835),(s*(.072+.002*k),.790-.006*k),(s*(.070+.007*k)+J(.004),.735-.014*k)],.011),.0085-.0006*k,.34,24))
        for k in range(3): H.add(strand([(s*.070,.83-.01*k,.0-.01*k),(s*(.084+.004*k),.79,-.004-.012*k),(s*(.086+.008*k),.74,-.004-.014*k),(s*(.080+.012*k)+J(.004),.685-.012*k,.004-.012*k)],.0060,.34,20))
    o=H.build(); HW=H.W; return o
PARTS=std_parts(.44,band=(band,(-.05,.755,-.10),(.19,.985,.03),.0019,9000),bun=(bun,(-.065,.92,-.085),(.065,1.03,.045),.0021,9000))
ARM0=-.01
# ---------- 上色 ----------
import gown_paint as GP, gown_wear as GW
from gown_paint import *
from posekit import *
def extra(n,p,nn):
    x,y,z=p.T
    if n=='band': a=np.arctan2(x,z+.022); return cloth(col(44,45,49),p,nn,ridge(noise(a*4,y*60,x*30))**3*.8,0*x,[band,bun],42,.2)
GP.setup(globals(),dict(img='qian_r.webp',keep=True,skin=(166,136,114),fade=(.0720,.0960),mix_=.30),
 dict(shirt=(48,51,55),collar=(40,43,48),inner=(118,98,80),cuff=(98,84,72),tie=(40,43,48),skirt=(54,52,52),skirt2=(66,62,60),skirt3=(46,45,46),legs=(60,58,58),boots=(42,40,41),blush=.35),extra,hc=(152,148,143),cut=.90,dens=dict(band=1.,skirt=.7),
 patches=(('body',1,-.098,.560,.018,.022,.3,(98,78,64)),('body',1,.088,.245,.024,.030,.05,(40,42,46)),('sleeve',1,.09,.004,.020,.022,.3,(72,70,70)),('body',-1,.06,.42,.032,.030,-.1,(62,64,68)),('skirt',1,.07,-.20,.030,.036,.1,(74,60,52)),('skirt',1,-.10,-.40,.030,.028,-.15,(64,58,54))))
# ---------- 燈籠、竹籃、針線 ----------
GW.setup(globals(),wide=True,head=('band',),props=('lamp','basket','needle','stool'),dz=.030,nod=5,tilt=0,A=.135,B=.175,hw_=.012,swing=1,lap=.01,seat=.0)
S0=.92; STOOP=11
def lampb(p):   # 燈籠紙身：原點在提把
    r=np.hypot(p[...,0],p[...,2]); y=p[...,1]+.205; R=np.interp(y,[-.105,-.085,-.05,.05,.085,.105],[.048,.064,.0705,.0705,.064,.048]).astype(np.float32)+.0011*np.cos(y*400); return np.maximum(r-R,np.abs(y)-.104)
def lampf(p): r=np.hypot(p[...,0],p[...,2]); y=p[...,1]+.205; w=lambda c,h,R:np.maximum(np.abs(r-R)-.0045,np.abs(y-c)-h); d=np.minimum(np.minimum(w(.108,.0085,.0480),w(-.110,.0095,.0480)),np.maximum(r-.047,np.abs(y+.113)-.005)); arc=np.maximum(np.abs(np.hypot(p[...,0],(p[...,1]+.055)*.72)-.040)-.0026,np.abs(p[...,2])-.0030); arc=np.maximum(arc,-(p[...,1]+.095)); return np.minimum(d,np.minimum(arc,seg(p,(-.012,-.002,0),(.012,-.002,0),.0045)))*.8
def baskt(p):   # 竹籃
    x,y,z=p[...,0],p[...,1]+.185,p[...,2]; r=np.hypot(x,z*1.18); a=np.arctan2(x,z); R=np.interp(y,[-.075,-.05,.02,.045],[.060,.080,.100,.103]).astype(np.float32); w=.0020*np.cos(a*20+np.pi*np.floor(y/.012))*np.cos(y/.012*np.pi*2); d=np.maximum(np.maximum(r-R-w,-.075-y),y-.045); d=np.maximum(d,-np.maximum(r-R+.008,-.050-y)); d=np.minimum(d,np.hypot(r-.101,y-.045)-.0075); h=np.hypot(np.hypot(x,(y-.045)*.72)-.100,z)-.0062-.0012*np.cos(a*3+y*180); return np.minimum(d,np.maximum(h,.03-y))*.85
def goods(p):
    q=p+np.float32([0,.185,0]); d=9.
    for cx,cz,an,tl in((-.045,.020,.4,.5),(.012,.034,-.9,.25),(-.010,-.036,1.6,.4)): u=norm(np.float32([np.cos(an),tl,np.sin(an)])); c=np.float32([cx,.030,cz]); v=q-c; t=v@u; r=np.linalg.norm(v-t[...,None]*u,axis=-1); d=np.minimum(d,smin(np.maximum(r-.0165+.0008*np.cos(t*900),np.abs(t)-.018),np.maximum(r-.0200,np.abs(np.abs(t)-.021)-.0028),.002))
    s=9.
    for sg in(1,-1): c=np.float32([.052+.014*sg,.108,-.006]); e=q-c; e=np.stack([e[...,0],e[...,1]*.75,e[...,2]],-1); s=np.minimum(s,np.maximum(np.abs(np.hypot(e[...,0],e[...,1])-.0125)-.0026,np.abs(e[...,2])-.0028)); s=np.minimum(s,seg(q,(.052+.010*sg,.092,-.006),(.044-.012*sg,.010,-.006),.0034,.0022))
    return np.minimum(np.minimum(d,s),smax(np.abs(q[...,1]+.012-.006*noise(q[...,0]*40,q[...,2]*40,1.))-.012,np.hypot(q[...,0],q[...,2]*1.18)-.086,.004))
def ndl(p): return np.minimum(seg(p,(0,0,0),(0,.055,0),.0011,.0022),9.)
TH_=smooth_pts([(0,.054,0),(.020,.040,.004),(.030,-.010,.004),(.022,-.070,.002),(.030,-.125,.0)],20)
def thr(p): return curve(p,TH_)[0]-.0012
def props():
    def pt(n,p,nn,f):
        x,y,z=p.T
        if n=='lampb': Y=y+.205; a=np.arctan2(x,z); rib=line(np.cos(Y*400)+1,.35); g=np.exp(-((Y+.030)/.070)**2); c=col(255,214,140)*(.55+.62*g[:,None])*(1-.12*noise(a*3,Y*30,2.)[:,None]); fl=np.exp(-(x/.0085)**2-((Y+.020)/.030)**2)*(z>0); cd=(np.abs(x)<.0135)&(Y<-.045)&(Y>-.092)&(z>0); c=c*(1-.18*cd[:,None])+fl[:,None]*col(255,250,220)*.6; return np.clip(c*(1-.30*rib[:,None])*(1-.35*line(np.sin(a*3),.05)[:,None]),0,1)
        if n=='lampf': return col(64,54,46)*(.6+.6*noise(x*80,y*80,z*80)[:,None])*(.5+.5*ao(p,nn,[f]))
        if n=='baskt': Y=y+.185; a=np.arctan2(x,z); w=(.5+.5*np.cos(a*20+np.pi*np.floor(Y/.012)))*(.55+.45*np.abs(np.sin(Y/.012*np.pi))); return np.where((Y>.050)[:,None],col(104,82,58)*(.6+.5*np.cos(a*3+Y*180)[:,None]**2),col(98,77,55)*(.35+.8*w[:,None]))*(.4+.6*ao(p,nn,[f]))
        if n=='goods': Y=y+.185; me=(Y>.056)|((x>.030)&(np.abs(z+.006)<.0055)); lo=Y<.006; c=np.where(lo[:,None],col(92,84,76),col(140,116,84)); return np.where((me&~lo)[:,None],col(118,120,118),c)*(.5+.6*noise(x*70,y*160,z*70)[:,None])*(.4+.6*ao(p,nn,[f,baskt]))
        return col(200,200,196) if n=='ndl' else col(150,64,54)*(.7+.4*noise(y*200,1.,1.)[:,None])
    return GW.make([('lampb',lampb,(-.08,-.32,-.08),(.08,-.09,.08),.0024,7000),('lampf',lampf,(-.055,-.33,-.055),(.055,.01,.055),.0020,6000),('baskt',baskt,(-.12,-.275,-.10),(.12,.02,.10),.0026,13000),('goods',goods,(-.10,-.215,-.08),(.10,-.05,.08),.0021,9000),('ndl',ndl,(-.004,-.003,-.004),(.004,.06,.004),.0007,600),('thr',thr,(-.006,-.13,-.006),(.036,.06,.010),.0009,1500)],pt,['lamp','lamp','basket','basket','needle','needle'])
def moves(g):
    N=GW.basics(g); A,E,s_,mx,hm,GY,blink=N.A,N.E,N.s_,N.mx,N.hm,N.GY,N.blink
    def lamp(q,sw=0.): o,_=N.grip(q,'R',.0,.056,.018); q['lamp']=(o,E3(3*sw,20,2.5*sw)); return q
    def bsk(q,sw=0.): o,_=N.grip(q,'L',.0,.056,.018); q['basket']=(o,E3(-3*sw,70,3*sw)); return q
    def hr_(b=0.,z=0.): return dict(wR=(-.205,.345+b,.165+z),pR=(-.7,-.25,-.7),hR=((-.10,-.35,.94),(-.55,.80,.25)),cR=.92,thR=.7)
    def hl_(b=0.,z=0.): return dict(wL=(.215,.345+b,.150+z),pL=(.7,-.25,-.7),hL=((.10,-.35,.94),(.55,.80,.25)),cL=.92,thL=.7)
    def carry(t): b=s_(t*2); q=N.idle(t); q.update(hr_(.002*b),**hl_(.002*b)); q['hd']=E3(3+.6*b,8*s_(t),0); return bsk(lamp(q,s_(t,.1)),s_(t,.3))
    def lwalk(t): q=N.gait(t,.135,.64,.026,2,0,.007,.018,.2,push=22,arms=False); q['hr']=E3(1,4*s_(t,.25),-2*s_(t)); q['nk']=E3(3); q['hd']=E3(2,0,1.2*s_(t)); b=.004*np.cos(4*np.pi*t); c=s_(t,.25); q.update(hr_(b,.012*c),**hl_(b,-.012*c)); return bsk(lamp(q,3*s_(t*2,.05)),3*s_(t*2,.12))
    def peer(t):   # 舉燈照人，瞇眼細看
        a=E((0,0),(.20,1),(.82,1),(1,0))(t); sw=np.sin(2*np.pi*t*2)*sm(.2,.35,t)*sm(.82,.7,t); q=N.idle(t); q.update(hr_(),**hl_()); r=dict(wR=(-.110+.070*sw,.640,.285),pR=(-.85,-.55,-.1),hR=((.06,.10,.98),(-.45,.88,.05))); q['wR']=mx(q['wR'],r['wR'],a)+A([-.05,0,.03])*4*a*(1-a); q['pR']=mx(q['pR'],r['pR'],a); q['hR']=hm(q['hR'],r['hR'],a); q.update(hr=E3(3*a),sp=E3(6*a,-3*sw),ch=E3(5*a,-5*sw),nk=E3(4+6*a),hd=E3(3-14*a,-9*sw,-5*a),bl=max(.42*a,blink(t,.1,.9)),hp=(0,-.004,.020*a)); return bsk(lamp(q,2*sw),s_(t))
    def thread(t):   # 坐著穿針引線
        b=s_(t*2); q=N.seat(t,b,0); pl=E((0,0),(.30,0),(.42,1),(.62,1),(.86,0),(1,0))(t); jit=.0015*np.sin(2*np.pi*t*13)*(1-pl); q.update(wL=(.082,.262,.262),pL=(.9,-.5,-.2),hL=((-.62,.62,.46),(.42,.10,.90)),cL=.45,thL=.5); tip=A([.022,.335,.318]); q['needle']=(tip+A([0,.0,0]),E3(0,0,14)); q.update(hR=((.66,.52,.52),(-.50,-.02,.86)),pR=(-.9,-.5,-.2),cR=.45,thR=.5); q['wR']=(-.050-.105*pl+jit,.268+.050*pl,.270+.035*pl); q.update(sp=E3(7),ch=E3(7),nk=E3(8),hd=E3(4+2*b,2-6*pl,3),bl=.38+.62*blink(t,.24,.7)); return q
    def scold(t):   # 叉腰指人
        a=E((0,0),(.12,1),(.88,1),(1,0))(t); j=np.sin(2*np.pi*t*5)*sm(.12,.2,t)*sm(.88,.8,t); q=N.idle(t); r=dict(q); r.update(wL=(.178,.335,.045),pL=(1.,-.05,-.55),hL=((-.62,-.42,.66),(.62,.25,.74)),cL=.16,thL=.0,wR=(-.120+.008*j,.555+.024*j,.330),pR=(-.7,-.7,-.2),hR=((.12,.14+.35*j,.98),(-.45,.88,-.10)),cR=.95,thR=.6); N.lerp(q,r,a); q['xR']=dict(index=.95*(1-a)*.36+.06*a); q.update(hr=E3(2*a,8*a),sp=E3(2*a+1.2*j*a),ch=E3(1.2*j,-10*a),nk=E3(4),hd=E3(2+3*j,-3*a,3*np.sin(2*np.pi*t*2)*a),bl=blink(t,.3,.7)); return q
    return [('idle',N.idle,5.),('walk',N.walk,1.25),('run',N.run,.78),('wave',N.wave,3.),('bow',N.bow,3.8),('lamp',carry,5.),('lwalk',lwalk,1.30),('peer',peer,5.),('thread',thread,5.),('scold',scold,3.8),('sit',N.sit,5.)]
