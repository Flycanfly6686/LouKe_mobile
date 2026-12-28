# 沈姑娘（沈霜）：鏢師。高馬尾、右衽深領勁裝、皮帶、護腕、長靴、背劍
import gown; from sculpt import *
gown.setup(ex=.0378,wx=1.,hw=((.70,1.2),(.735,1.14),(.7505,1.09),(.79,1.05),(.865,1.02),(.95,1.)),ears=True,neck=(.036,.041),sh=(.131,.603,-.016),ua=.228,fa=.205,slim=.94,
 body=[(.668,.046,.012,-.072),(.650,.060,.024,-.080),(.628,.088,.040,-.086),(.605,.110,.053,-.090),(.57,.123,.072,-.092),(.53,.124,.0875,-.088),(.49,.118,.083,-.081),(.44,.106,.071,-.074),(.39,.099,.064,-.070),(.34,.099,.064,-.071),(.28,.107,.068,-.080),(.24,.113,.071,-.084)],
 skirt=[(.40,.099,.067,-.072),(.36,.102,.070,-.076),(.30,.114,.080,-.088),(.22,.130,.095,-.103),(.10,.150,.113,-.121),(-.10,.182,.141,-.149),(-.35,.215,.172,-.178),(-.60,.24,.2,-.2)],
 bust=(.046,.520,.1130,.0530),ytop=.345,hem=-.335,rag=.018,pleat=1.,npl=17,rs=(.012,.036,.044,.041,.040,.0375),ds=(0,0,.004,.010,.006),le=.56,cuff=None,
 XR=[(.675,.050),(.655,.050),(.548,-.020),(.375,-.100)],XL=[(.675,.050),(.630,.046),(.548,.020)],lw=.026,iw=.009,yv=.548,
 bands=((.352,.030,.007,.0055,'B1',0),(.322,.0125,.0125,.0050,'B2',-.03),(.292,.017,.006,.0050,'B1',0)),tails=(([(.048,.318),(.052,.24),(.056,.16),(.058,.05)],.0125),([(-.040,.312),(-.042,.262),(-.043,.215)],.0040)),boot=-.33,
 FW=[(.70,.0605),(.76,.0635),(.80,.0640),(.84,.0600),(.865,.050),(.880,.030),(.889,.004),(.893,-.02)],part=False,capvol=.0095,capside=.1,caplo=.732)
from gown import *; from body import _HP,_th,_ph
EXY=(548,362,6.148e-4)   # 原畫對位：臉中心 px、眼高 px、比例
gown.prep_belt(); from gown import RB,KNP
STR=smooth_pts([(.050,.655,-.06),(.062,.652,.010),(.040,.575,.078),(-.010,.49,.098),(-.062,.41,.078),(-.100,.355,.035)],30); STR=proj(STR,torso0,.0078)
def gear(p):   # 斜背帶、帶扣、腰包、佩飾
    b=torso0(p); dc,u=curve(p,STR); d=smax(smax(dc-.0115,np.abs(b-.0078)-.0032,.002),-(p[...,1]-.33),.002); z=float(onsurf([(.0,.322),(.0,.321),(.0,.320)],.0)[0][2])+.018
    q=np.abs(p-np.float32([-.012,.322,z])); r=np.maximum(q[...,0]-.0145,q[...,1]-.0165); bk=np.maximum(np.abs(r+.0028)-.0028,q[...,2]-.0032); d=np.minimum(d,np.minimum(bk,seg(p,(-.024,.322,z+.002),(-.002,.322,z+.002),.0018)))
    c=np.float32([.104,.262,.052]); q=np.abs((p-c)@np.float32([[.80,0,.6],[0,1,0],[-.6,0,.8]]).T); pk=np.linalg.norm(np.maximum(q-np.float32([.026,.030,.012]),0),axis=-1)-.006; fl=np.linalg.norm(np.maximum(np.abs((p-c-np.float32([.003,.016,.004]))@np.float32([[.80,0,.6],[0,1,0],[-.6,0,.8]]).T)-np.float32([.028,.014,.0135]),0),axis=-1)-.005; d=np.minimum(d,smin(pk,fl,.002)); e=RB[1][0][-1]; return np.minimum(d,ell(p,e-np.float32([0,.012,0]),(.0065,.018,.0065)))
def bracer(p): q=arm_tl(p); l=q[...,0]-UA; r=np.interp(l,[.07,.10,.15,FA],[.0420,.0375,.0300,.0250]).astype(np.float32); s=np.hypot(q[...,1],q[...,2]); lace=.0014*np.cos(l*330)*(np.abs(q[...,1])<.012)*(q[...,2]<0); d=np.maximum(np.abs(s-r)-.0032-lace,np.abs(l-.133)-.062); return np.minimum(d,np.maximum(np.abs(s-r-.0024)-.0032,np.abs(np.abs(l-.133)-.058)-.0045))
# 劍：局部座標 y 軸沿劍身，護手在原點，柄朝 +y
SWA=np.float32([.1640,.690,-.118]); SWD=norm(np.float32([.246+.317,.873-.054,-.02])); SWX=norm(np.cross(SWD,[0,0,1.])); SWR=np.stack([SWX,SWD,np.cross(SWX,SWD)],1).astype(np.float32)
def scab(p): q=(p-SWA)@SWR; y=q[...,1]; w=np.interp(y,[-.70,-.66,-.02,0],[.010,.0165,.0195,.0205]).astype(np.float32); d=smax(np.abs(q[...,0])/1.-w,np.abs(q[...,2])-.0085,.006); d=np.maximum(d,np.maximum(y+.004,-.70-y)); rg=np.min([np.abs(y+k)-.010 for k in(.018,.20,.40,.675)],0); return np.minimum(d,np.maximum(d-.0022,rg))
TIEB=smooth_pts([(0,.9500,-.062),(.0,.985,-.080),(.0,1.0,-.100),(.0,.985,-.125)],20)
def bun(p):   # 馬尾根部與布條
    a=np.float32([0,.945,-.055]); u=norm(np.float32([0,.80,-.60])); q=p-a; h=q@u; r=np.linalg.norm(q-h[...,None]*u,axis=-1); d=np.maximum(r-.0265-.0022*np.cos(h*420+np.arctan2(q[...,0],q[...,2])*2),np.abs(h-.012)-.017); return smin(d,ell(p,(0,.935,-.050),(.060,.022,.052)),.012)
def ties(p):
    d=None
    for cv in TL: dc,u=curve(p,cv); q=smax(dc-.0095,np.abs(p[...,2]-np.interp(p[...,1],cv[::-1,1],cv[::-1,2]))-.0016,.001); d=q if d is None else np.minimum(d,q)
    return d
TL=[smooth_pts([(.018,.955,-.082),(.045,.93,-.115),(.062,.86,-.135),(.070,.79,-.130)],24),smooth_pts([(.012,.952,-.086),(.028,.91,-.128),(.036,.84,-.148),(.040,.745,-.142)],24)]
TIE=(np.pi,1.25)
def hair():
    global HW; H=Hair(11); J=H.J
    for s in(1,-1):   # 往後上梳攏
        for k,y in enumerate((.8905,.888,.884,.878,.870,.860,.848,.834,.820)): H.add(lock(hairline(y,s,.002),TIE,.024+J(.002),(.0135,.0215,.020),n=17,thick=.27,arc=.90))
        for k,(a,e) in enumerate(((.80,.0),(.90,-.12),(1.00,-.22),(1.10,-.30),(1.20,-.30),(1.32,-.10),(1.44,.05))): H.add(lock((s*a,e+J(.02)),TIE,.030,(.012,.0215,.020),n=16,thick=.25,arc=.90))
        for k in range(10): H.add(lock((s*(1.60+.165*k)+J(.02),-.24+J(.03)-.17*min(k,3)-.012*k),TIE,.030+J(.002),(.012,.022,.020),n=15,thick=.24,arc=.88))
        for k in range(3): H.add(strand(hang([(s*(.040+.008*k),.880-.006*k),(s*(.060+.004*k),.850),(s*(.066+.003*k),.81),(s*(.0665+.002*k),.76),(s*(.056+.012*k)+J(.004),.70-.022*k)],.0135),.0075+.001*k,.36,24))
        H.add(strand([(s*.070,.835,.004),(s*.076,.78,.010),(s*.074,.72,.020),(s*.070,.655,.040),(s*.078,.60,.062)],.011,.34,24),('hairL' if s>0 else 'hairR',),(.25,.6))
    H.add(strand(hang([(-.006,.893),(-.030,.872),(-.044,.845),(-.050,.818)],.006),.0055,.34,18))
    for k in range(20):   # 馬尾
        a=k*2.399; r=.018*np.sqrt((k+.5)/20); u=np.float32([r*np.cos(a),0,r*np.sin(a)]); x=u[0]; z=u[2]; L=.60+J(.05)+.10*(r/.018); g=1+2.6*(r/.018); H.add(strand([(x,.955,-.068+z*.5),(x*1.3,.995+z*.4,-.092+z),(x*g*.8,.985,-.128+z*.9),(x*g,.90,-.158+z*1.0),(x*g*1.1+.004,.79,-.166+z*1.0),(x*g+.008+J(.006),(.79+L)/2,-.158+z*.9),(x*g*.8+.010+J(.008),L,-.146+z*.8)],.022+J(.004),.34,26,c=(0,0,-.12)),('hairA','hairB'),(.10,.35,.75))
    o=H.build(); HW=H.W; return o
PARTS=std_parts(.44,gear=(gear,(-.12,.19,-.09),(.15,.68,.13),.0026,12000),bracer=(bracer,(-.46,.20,-.06),(.46,.47,.05),.0022,14000),scab=(scab,(-.36,.05,-.15),(.21,.74,-.08),.0030,6000),bun=(bun,(-.075,.90,-.12),(.075,1.0,.01),.0024,4000),ties=(ties,(.0,.73,-.17),(.09,.97,-.07),.0017,5000))
ARM0=.03
# ---------- 上色 ----------
import gown_paint as GP, gown_wear as GW
from gown_paint import *
from posekit import *
def SWL(p): return (p-SWA)@SWR
def extra(n,p,nn):
    x,y,z=p.T; lea,brs=col(70,54,46),col(132,112,78)
    if n=='gear':
        b=torso0(p); c=np.broadcast_to(lea,p.shape).copy(); dc,_=curve(p,STR); st=(dc<.013)&(y>.335); ink=st*(line(dc-.0112,.0015)*.9+line(dc-.0080,.0008)*(np.cos(y*700)>0)*.5); bk=(np.abs(x+.012)<.019)&(np.abs(y-.322)<.022)&(z>.05); c[bk]=brs; pk=(y<.31)&(x>.06); ink=ink+pk*(line(np.abs(y-.268),.0012)*.6); ts=(y<.24)&(x<0); c[ts]=col(96,52,48); return cloth(c,p,nn,ridge(noise(x*30,y*30,z*30))**3*.7,ink,[gear,belt],21,.3)
    if n=='bracer': q=arm_tl(p); l=q[:,0]-UA; lace=(np.abs(q[:,1])<.013)&(q[:,2]<0); return cloth(np.where(lace[:,None],col(96,82,66),col(58,48,44)),p,nn,ridge(noise(l*40,q[:,1]*60,q[:,2]*60))**3*.7,line(np.abs(np.abs(l-.133)-.058)-.0045,.0012)*.9+lace*line(np.cos(l*330)-0,.3)*.6,[bracer],22,.3)
    if n=='scab': q=SWL(p); yy=q[:,1]; rg=np.min([np.abs(yy+k)-.010 for k in(.018,.20,.40,.675)],0)<.0008; return cloth(np.where(rg[:,None],brs*.9,col(42,36,38)),p,nn,0*x,line(np.min([np.abs(yy+k)-.010 for k in(.018,.20,.40,.675)],0),.0012)*.8,[scab],23,.35)
    if n=='ties': return cloth(col(86,48,46),p,nn,0*x,0*x,[ties],24,.25)
    if n=='bun': a=np.float32([0,.945,-.055]); u=norm(np.float32([0,.80,-.60])); h=(p-a)@u; on=np.abs(h-.012)<.019; r=np.linalg.norm(p-a-h[:,None]*u,axis=1); on&=r<.034; g=noise(np.arctan2(x,z+.05)*9,y*8,1.); return np.where(on[:,None],cloth(col(86,48,46),p,nn,(.5+.5*np.cos(h*420+np.arctan2(x,z+.055)*2))**4*.8,0*x,[bun],24,.25),grain(col(30,30,34),p,nn,g,ridge(g)**5,[bun,cap]))
GP.setup(globals(),dict(img='shen_r.webp',feat=[('E',488,362,41,25),('E',609,362,41,25),('B',440,316,532,354),('B',556,322,643,354),('B',516,345,590,467),('B',502,457,592,506),('B',479,262,524,352),('B',457,375,482,444)],oval=(548,392,113,150),skin=(168,130,106),mix_=.78),
 dict(shirt=(58,60,66),collar=(40,41,46),inner=(104,98,92),B1=(70,66,66),B2=(82,58,46),tie=(70,66,66),skirt=(50,53,59),skirt2=(62,64,69),skirt3=(44,44,49),legs=(40,41,46),boots=(48,42,42),seam=1,blush=.5),extra,hc=(29,29,33),dens=dict(gear=1.2,bracer=1.1,scab=.9,ties=.9,boots=.8),
 patches=(('skirt',1,.085,-.12,.030,.036,.2,(66,64,66)),))
# ---------- 骨頭、佩劍、動作 ----------
def own(name,p,put):
    x,y,z=p.T
    if name=='gear':
        lo=(y<.345); W={}; GW.torso_w(p,lambda b,v:put(b,v*~lo)); put('hips',lo*1.); return True
    if name=='ties': b=sm(.955,.86,y); put('hairA',b); put('head',1-b); return True
GW.setup(globals(),hair=(('hairA','head',np.float32([0,.965,-.10]),'tail'),('hairB','hairA',np.float32([0,.80,-.155]),'tail'),('hairL','head',HF:=np.float32([.066,.745,.02]),'front'),('hairR','head',HF*np.float32([-1,1,1]),'front')),worn=(('sword','chest',SWA,SWR),),wide=False,props=('sword','stool'),rigid=dict(scab='chest'),own=own,arms='down',stz=.045,dz=-.035,A=.195,B=.25,nod=1,tilt=0,stance=.066,hw_=.012)
def blade(p): x,y,z=p[...,0],p[...,1],p[...,2]; w=np.interp(y,[-.665,-.63,-.55,0],[.001,.0105,.0135,.0150]).astype(np.float32); return np.maximum((np.abs(x)/w.clip(.001)+np.abs(z)/.0042-1)*.0040,np.maximum(y,-.668-y))
def hilt(p):
    x,y,z=p[...,0],p[...,1],p[...,2]; g=ell(p,(0,.004,0),(.036,.0085,.0125)); h=np.hypot(x,z*1.2)-.0098-.0009*np.cos(y*380+np.arctan2(x,z)*2); h=np.maximum(h,np.maximum(-y,y-.150)); return smin(smin(g,h,.003),ell(p,(0,.160,0),(.0165,.0135,.0125)),.003)
TS=smooth_pts([(0,.172,0),(.010,.176,.006),(.018,.150,.012),(.022,.10,.014)],16)
def tassel(p): d,u=curve(p,TS); y=p[...,1]; c=TS[-1]; r=np.hypot(p[...,0]-c[0],p[...,2]-c[2]); a=np.arctan2(p[...,0]-c[0],p[...,2]-c[2]); t=np.maximum(r-np.interp(y,[-.02,.09,.105],[.013,.0095,.005])-.0014*np.cos(a*9),np.maximum(-.02+.006*np.cos(a*7)-y,y-.105)); return np.minimum(d-.0022,t)
def props():
    def pt(n,p,nn,f):
        x,y,z=p.T
        if n=='blade': return col(168,176,180)*(.62+.5*noise(x*60,y*9,2.)[:,None])*(1-.55*line(x,.0016)[:,None])*(1-.35*(noise(x*200,y*60,4.)>.68)[:,None])
        if n=='hilt': g=(y<.016)|(y>.146); return np.where(g[:,None],col(136,116,80)*(.6+.6*noise(x*90,y*90,z*90)[:,None]),col(52,44,46)*(.6+.6*(.5+.5*np.cos(y*380+np.arctan2(x,z)*2))[:,None]))*(.4+.6*ao(p,nn,[f]))
        return col(104,48,46)*(.5+.8*noise(np.arctan2(x-.022,z-.014)*5,y*6,3.)[:,None])
    return GW.make([('blade',blade,(-.02,-.68,-.008),(.02,.005,.008),.0016,3000),('hilt',hilt,(-.045,-.01,-.02),(.045,.18,.02),.0017,7000),('tassel',tassel,(-.01,-.035,-.02),(.045,.185,.035),.0018,4000)],pt,['sword']*3)
def moves(g):
    import drape; drape.HI=1.9   # 飛踢時裙面可以掀過水平
    N=GW.basics(g); A,E,s_,mx,hm,GY,blink=N.A,N.E,N.s_,N.mx,N.hm,N.GY,N.blink
    def salute(t):   # 抱拳
        a=E((0,0),(.20,1),(.80,1),(1,0))(t); b=E((0,0),(.18,0),(.36,1),(.58,1),(.80,0),(1,0))(t); p=.012*np.sin(np.pi*np.clip((t-.2)/.14,0,1)); q=N.idle(0); r=dict(wL=(.034,.500-.02*b,.230+p),wR=(-.062,.535-.02*b,.205+p),pL=(.95,-.35,-.1),pR=(-.95,-.35,-.1),hL=((-.35,.90,.28),(.88,.30,.36)),hR=((.80,.10,.58),(-.55,.30,.78)),cL=.12,cR=1.,thL=.25,thR=.8); N.lerp(q,r,a); q.update(sp=E3(8*b),ch=E3(6*b),nk=E3(4+3*b),hd=E3(1+5*b),bl=blink(t,.12,.45,.88)); return q
    def hold(q,edge=None):   # 右手持劍：劍身從拇指側伸出
        o,(d,n,t)=N.grip(q,'R',.050,.052,.017); Y=-t; X=d; q['sword']=(o,np.stack([X,Y,np.cross(X,Y)],1)); return q
    def ready(t,b,w): return dict(hp=(-.02+.004*w,-.055+.003*b,.0),hr=E3(2,-24),sp=E3(4+.7*b,8),ch=E3(2-.8*b,12+1.5*w),nk=E3(3,2),hd=E3(2,2-2*w),aL=(.085,GY,.120),aR=(-.110,GY,-.150),yL=4,yR=48,tR=0,bl=blink(t,.3,.72),wL=(.155,.520+.002*b,.215),pL=(.8,-.7,-.2),hL=((-.35,.72,.62),(.75,-.05,.65)),cL=.10,thL=.3,wR=(-.215,.415+.003*b,.150),pR=(-.7,-.35,-.6),hR=((.18,-.30,.94),(-.93,.25,.25)),cR=.92,thR=.75)
    def guard(t): return hold(ready(t,s_(t*2),s_(t)))
    def slash(t):   # 揮劍：上舉、斜劈、反撩、收勢
        q=ready(0,0,0); k=np.array([0,.20,.32,.46,.60,.72,.86,1.]); ks=lambda *v:mx(v[(i:=int(np.clip(np.searchsorted(k,t,'right')-1,0,6)))],v[i+1],(lambda u:u*u*(3-2*u))((t-k[i])/(k[i+1]-k[i])))
        r0,up,cut,rv=A(q['wR']),(-.180,.830,.010),(.085,.330,.250),(-.300,.640,.190); q['wR']=ks(r0,up,up,cut,cut,rv,rv,r0)+A([-.07,.02,.17])*np.sin(np.pi*np.clip((t-.32)/.14,0,1))+A([-.05,0,.10])*np.sin(np.pi*np.clip(t/.20,0,1))+A([-.05,0,.05])*np.sin(np.pi*np.clip((t-.60)/.12,0,1)); H0,HU,HC_,HR=q['hR'],((-.15,.80,.55),(-.90,.10,-.35)),((.45,-.62,.62),(-.35,.55,.75)),((-.75,.25,.60),(-.45,.45,-.75))
        seq=[H0,HU,HU,HC_,HC_,HR,HR,H0]; i=int(np.clip(np.searchsorted(k,t,'right')-1,0,6)); u=(t-k[i])/(k[i+1]-k[i]); q['hR']=hm(seq[i],seq[i+1],u*u*(3-2*u)); q['pR']=ks((-.7,-.35,-.6),(-.9,-.1,-.3),(-.9,-.1,-.3),(-.6,-.7,.1),(-.6,-.7,.1),(-.7,-.6,-.4),(-.7,-.6,-.4),(-.7,-.35,-.6))
        yw=ks(A([0.]),A([-16.]),A([-16.]),A([26.]),A([26.]),A([-20.]),A([-20.]),A([0.]))[0]; fw=ks(A([0.]),A([-4.]),A([-4.]),A([12.]),A([12.]),A([2.]),A([2.]),A([0.]))[0]; q['ch']=E3(2+fw*.6,12+yw); q['sp']=E3(4+fw*.7,8+yw*.6); q['hr']=E3(2,-24+yw*.4); q['hd']=E3(2-fw*.4,2-yw*.75); q['hp']=(-.02,-.055-.03*max(fw,0)/12,.03*max(fw,0)/12); q['wL']=mx(q['wL'],(.215,.40,.02),E((0,0),(.34,0),(.44,1),(.60,1),(.86,0),(1,0))(t)); q['bl']=blink(t,.92); q['pL']=(.8,-.1,-.95); return hold(q)
    def kick(t):   # 飛踢：蓄力、躍起、右腿側踢、落地
        ch=E((0,0),(.18,1),(.27,0),(1,0))(t); up=np.sin(np.pi*np.clip((t-.25)/.40,0,1)); ex=E((0,0),(.30,0),(.42,1),(.52,1),(.66,0),(1,0))(t); ld=E((0,0),(.62,0),(.72,1),(.95,0),(1,0))(t); q=N.idle(0,N.hang); q.pop('stool',0); H=.17*up; q['hp']=(0,-.004-.10*ch-.08*ld+H,.02*ch-.05*ex); q['hr']=E3(4*ch-18*ex,-28*ex); q['sp']=E3(10*ch-6*ex+8*ld); q['ch']=E3(8*ch-4*ex,14*ex); q['hd']=E3(2+10*ex-6*ld,16*ex); a0=N.st(); q['aL']=mx(a0['aL'],(.050,GY+H+.13*up,-.10),up); q['aR']=mx(mx(a0['aR'],(-.05,GY+H+.17,.10),up),(-.02,.185+H*.6,.52),ex); e2=sm(.02,.45,ex); q['mR']=(-.05,.02+1.2*e2,1-.8*e2); q['tL']=34*up; q['tR']=-38*ex+20*up*(1-ex)
        r=dict(wL=(.19,.56,.20),wR=(-.275,.50,.05),pL=(.7,-.7,-.3),pR=(-.35,-.25,-1),hL=((-.35,.75,.55),(.75,-.05,.65)),hR=((.10,-.05,1.),(-.95,.25,.1)),cL=.95,cR=.95,thL=.8,thR=.8); N.lerp(q,r,max(ch,ex,min(1,up*1.6),ld)); q['bl']=blink(t,.05,.93); return q
    def cross(t): b=s_(t*2); w=s_(t); q=N.idle(t); q.update(wL=(-.052,.470+.0015*b,.128),wR=(.052,.440+.0015*b,.150),pL=(.9,-.5,.05),pR=(-.9,-.5,.05),hL=((-.92,.22,-.10),(-.10,.15,.98)),hR=((.92,.25,-.18),(.12,.10,.98)),cL=.22,cR=.30,thL=.1,thR=.1,hr=E3(0,4,-3),hd=E3(3+b,-6+5*w,1)); return q
    return [('idle',N.idle,5.),('walk',N.walk,1.05),('run',N.run,.66),('wave',N.wave,3.),('bow',salute,3.4),('guard',guard,4.),('slash',slash,2.2),('kick',kick,1.9),('cross',cross,5.),('sit',N.sit,5.)]
