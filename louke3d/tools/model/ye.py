# 葉姑娘（葉小蟬）：盲眼繡娘。白紗蒙眼、淡色長髮、左肩粗辮、寬袖長衫
import gown; from sculpt import *
gown.setup(ex=.0345,hw=((.70,1.42),(.7215,1.36),(.735,1.28),(.7505,1.20),(.79,1.10),(.8137,1.075),(.865,1.05),(.95,1.02)),nose=.85,neck=(.0325,.0365),sh=(.113,.602,-.014),ua=.216,fa=.196,slim=.80,
 body=[(.668,.043,.014,-.070),(.650,.054,.024,-.078),(.628,.076,.040,-.083),(.605,.096,.053,-.086),(.57,.108,.071,-.087),(.53,.112,.083,-.085),(.48,.115,.086,-.086),(.42,.121,.089,-.091),(.36,.130,.095,-.098),(.30,.141,.103,-.108),(.24,.153,.113,-.119),(.18,.165,.124,-.130)],
 skirt=[(.40,.094,.064,-.070),(.36,.098,.067,-.073),(.30,.116,.082,-.088),(.24,.134,.097,-.103),(.18,.147,.108,-.114),(.10,.166,.126,-.133),(-.10,.200,.156,-.163),(-.35,.233,.187,-.194),(-.60,.260,.214,-.220)],
 ytop=.38,jhem=.225,jrag=.006,npl=21,rs=(.012,.034,.0445,.0475,.050,.054),ds=(0,.0,.020,.046,.070),le=.80,cuff=(.020,.0045),
 XR=[(.675,.048),(.655,.047),(.594,-.012),(.485,-.082),(.20,-.096)],XL=[(.675,.048),(.655,.047),(.594,.012)],lw=.040,yv=.594,
 knot=(-.080,.484),tails=(([(-.082,.482),(-.088,.40),(-.094,.32),(-.098,.25)],.0100),([(-.074,.480),(-.074,.41),(-.078,.34)],.0090)),bowk=1.15,
 FW=[(.70,.0640),(.76,.0650),(.81,.0630),(.85,.0510),(.868,.038),(.884,.018),(.894,-.02)],caplo=.716)
from gown import *; from body import _HP,_th,_ph
EXY=(580,360,4.664e-4)
S.bands=()
gown.prep_belt(); from gown import RB,KNP
VB=lambda p:(lambda a:(.8415+.012*np.clip(-p[...,2]/.1,0,1),.7850+.014*np.clip(-p[...,2]/.1,0,1)+.006*np.cos(a*2)))(np.arctan2(np.abs(p[...,0]),p[...,2]))
TA=[smooth_pts([(s*.086,.815,-.050),(s*.094,.79,-.060),(s*.098,.73,-.070),(s*.104,.66,-.085),(s*.112,.60,-.098)],24) for s in(1,-1)]
def veil(p):   # 蒙眼白紗與兩側垂下的紗尾
    x,y,z=p[...,0],p[...,1],p[...,2]; a=np.arctan2(np.abs(x),z+.02); f=ridge(noise(a*4+1,y*120+a*8,np.sign(x)*2.))**2; t,b=VB(p); h=skull(p)-(.0045+.0285*sm(.70,1.10,a)); d=smax(np.abs(h-.0040)-.0034+.0012*f,np.maximum(y-t,b-y),.003); d=np.minimum(d,ell(p,(0,.818,-.142),(.020,.014,.012)))
    for cv in TA:
        dc,u=curve(p,cv); w=np.interp(u,[0,.12,.5,1],[.008,.017,.032,.038]); cz=np.interp(y,cv[::-1,1],cv[::-1,2]); cx=np.interp(y,cv[::-1,1],cv[::-1,0]); s=np.sign(cv[-1][0]); n=norm(np.float32([s*.75,0,-.66])); tn=np.float32([.66*s,0,.75]); q=np.stack([x-cx,0*x,z-cz],-1); fo=.0055*np.sin((q@tn)*210+y*14)*np.clip(u*2.2,0,1); d=np.minimum(d,smax(smax(np.abs(q@n+fo)-.0026,np.abs(q@tn)-w,.002),np.maximum(cv[-1][1]+.018*(edge(q@tn*30,3.,1.)-.5)-y,y-.81),.001)*.8)
    return d
BR=[(.074,.755,-.004),(.086,.700,.030),(.080,.640,.060),(.071,.575,.094),(.070,.52,.104),(.072,.465,.106)]
def hair():
    global HW; H=Hair(7); J=H.J
    for s in(1,-1):
        for k in range(10): a=(s*(.03+.10*k),1.13-.030*k+J(.02)); b=(s*(1.06+.13*k)+J(.03),-.42+.05*k+J(.05)); H.add(lock(a,b,.029+J(.003),(.0165,.027+J(.002),.0225+J(.002)),n=15,thick=.26))
        for k in range(5): H.add(lock((s*(.10+.2*k),1.28),(s*(1.3+.3*k),.38-.06*k),.030,(.019,.027,.023),n=11,thick=.25))
        for k in range(8): H.add(lock((s*(1.05+.24*k)+J(.05),.52+J(.05)),(s*(1.22+.25*k)+J(.05),-.80+J(.06)),.036,(.019,.0245,.012),n=13,thick=.24))
    for k in range(13): th=np.pi+(k-6)*.27; H.add(lock((th+J(.05),1.25),(th+J(.05),J(.08)),.038,(.012,.022,.019),n=13,thick=.24))
    for xy,w in [([(-.018,.884),(-.036,.850),(-.046,.80),(-.050,.75),(-.044,.70),(-.052,.655),(-.046,.60)],.0060),([(-.028,.880),(-.052,.84),(-.060,.79),(-.060,.74),(-.066,.68),(-.058,.63)],.0068),([(.012,.886),(.024,.862),(.023,.822)],.0042),([(-.008,.888),(-.024,.866),(-.024,.830),(-.030,.79)],.0040),([(.030,.880),(.050,.84),(.058,.79),(.056,.74),(.060,.69)],.0060)]: H.add(strand(hang(xy,.0125),w,.38,26),('hairR',) if xy[0][0]<0 and w>.005 else None,(.55,.9))
    for k,(x1,ye,w) in enumerate([(.070,.60,.018),(.080,.64,.018),(.074,.56,.015)]):   # 右前側散髮
        X=[(-.079,.80-.01*k),(-.081,.74),(-.6*.079-.4*x1,.69),(-x1,.645),(-x1*1.02+J(.006),ye)]; P=[(x,y,front(x,y,.006)) for x,y in X]; P[0]=(P[0][0],P[0][1],.012-.012*k); P[1]=(P[1][0],P[1][1],.014-.010*k); H.add(strand(P,w,.32,22),('hairR',),(.3,.65))
    for ly,(n,w,yb,oz) in enumerate([(11,.026,.40,.0),(9,.028,.45,.008),(7,.026,.52,.014)]):
        for k in range(n):
            u=(k+.5)/n*2-1; u+=J(.05); th=np.pi+u*1.45; p0=on_head(np.float32([th]),np.float32([.30+J(.05)]),np.float32([.007+oz*.4]))[0]; xe=.070*u+J(.006); ye=yb+.05*u*u+J(.016); zz=lambda x,b:b-oz+.35*x*x/.07; H.add(strand([p0,(.068*u,.765,zz(.068*u,-.092)+.02*abs(u)),(.066*u,.69,zz(.066*u,-.100)),(.070*u,.60,zz(.07*u,-.118)),(xe,(ye+.6)/2,zz(xe,-.116)),(xe*.96,ye,zz(xe,-.112))],w*H.r.uniform(.85,1.15),.26,22),('hairA','hairB'),(.32,.55,.85))
    for k in range(6): y=.80-.012*k; H.add(strand([(.080,y+.03,-.045+.010*k),(.084,y-.01,-.030+.008*k),(.080+.002*k,.735,-.010+.004*k),(.076,.700,.024)],.017,.4,16),None)
    c,w=braid(BR,.0135,3.6)
    for i,q in enumerate(c): H.add(rope(q,w*1.05,70),('hairL',),(.12,.45))
    e=np.float32(BR[-1]); z=lambda y:front(.072,y,.010)
    for k in range(9): a=k*.7; x=np.sin(a)*.013*(k/9+.3); H.add(strand([(e[0]+x*.2,e[1]+.012,e[2]),(e[0]+x*1.4,e[1]-.025,e[2]+.004*np.cos(a)),(e[0]+x*1.8,e[1]-.055,e[2]-.001),(e[0]+x*1.1+J(.004),e[1]-.092+J(.012),e[2]-.004)],.012,.5,14),('hairL',),(-2,-1))
    o=H.build(); HW=H.W; return o
def orn(p): e=np.float32(BR[-1])+np.float32([0,.006,0]); q=p-e; return np.maximum(np.hypot(q[...,0],q[...,2]*1.3)-.0125,np.abs(np.abs(q[...,1])-.0035)-.0028)
def mane(p):
    y=p[...,1]; w=np.interp(y,[.42,.46,.55,.66,.74,.82],[.030,.058,.066,.062,.060,.058]).astype(np.float32); zc=np.interp(y,[.42,.50,.60,.66,.72,.80],[-.099,-.102,-.105,-.096,-.082,-.080]).astype(np.float32)+.35*p[...,0]**2/.07; q=smax(np.abs(p[...,0])-w,np.abs(p[...,2]-zc)-.0125,.012); return np.maximum(np.maximum(q,.42+.03*noise(p[...,0]*60,1.,1.)-y),y-.82)
PARTS=std_parts(.44,veil=(veil,(-.16,.57,-.17),(.16,.86,.11),.0020,22000),orn=(orn,(.05,.45,.08),(.095,.49,.13),.0012,2500),mane=(mane,(-.09,.42,-.14),(.09,.84,-.04),.004,3000))
ARM0=.012
# ---------- 上色 ----------
import gown_paint as GP, gown_wear as GW
from gown_paint import *
from posekit import *
def extra(n,p,nn):
    x,y,z=p.T
    if n=='veil':
        t,b=VB(p); tl=(np.abs(x)>.07)&(y<.80)&(z<-.03); a=np.arctan2(np.abs(x),z+.02); f=ridge(noise(a*4+1,y*120+a*8,np.sign(x)*2.))**2*.75; c=np.broadcast_to(col(160,161,156),p.shape).copy(); fr=(z>0)&~tl; ax_=np.abs(x)-.0345; lash=line(y-.8065-.10*ax_**2/.02,.0016)*(np.abs(ax_)<.0185)*.42; brow=line(y-.829+.12*np.abs(ax_),.0030)*(np.abs(ax_)<.020)*.16; sh=.12*np.exp(-(ax_/.020)**2-((y-.813)/.010)**2); ink=fr*(lash+brow)+(~tl)*(line(y-t+.001,.0013)+line(y-b-.001,.0013))*.75; c=c*(1+.22*fr[:,None])*(1-fr[:,None]*sh[:,None]*.6); f=np.where(tl,ridge(noise(x*30+z*30,y*4,2.))**3*.7,f*np.where(fr,.12,.40)); return cloth(c,p,nn,f,ink,[veil],31,.14)
    if n=='orn': return cloth(col(108,58,56),p,nn,0*x,0*x,[orn],32,.2)
GP.setup(globals(),dict(img='ye_r.webp',feat=[('B',539,418,608,472),('B',522,488,628,548)],oval=(578,420,136,172),skin=(206,180,160),fade=(.0600,.0850)),
 dict(shirt=(138,132,121),collar=(158,153,143),cuff=(150,145,134),tie=(128,120,109),skirt=(108,104,97),skirt2=(122,117,109),skirt3=(94,90,85),fold=.80,legs=(120,118,112),boots=(84,76,72),stitch=1,stain=.24,blush=.9),extra,hc=(137,127,111),cut=.80,
 patches=(('body',1,.062,.325,.020,.024,.1,(146,136,122)),('sleeve',1,.235,.006,.022,.018,.2,(140,132,120)),('skirt',1,-.05,-.12,.026,.030,-.2,(140,128,112))))
# ---------- 骨頭、繡繃、動作 ----------
def own(name,p,put):
    x,y,z=p.T
    if name=='veil': b=sm(.80,.66,y)*(np.abs(x)>.06)*(z<-.02)*.85; put('hairA',b); put('head',1-b); return True
    if name=='orn': put('hairL',1); return True
GW.setup(globals(),hair=(('hairA','head',GW.H1,'back'),('hairB','hairA',GW.H2,'back2'),('hairL','head',np.float32([.080,.725,.016]),'front'),('hairR','head',np.float32([-.072,.715,.022]),'front')),props=('hoop','needle','stool'),own=own,dz=-.004,nod=4,tilt=3)
RO=[((-.030,.022),.034),((.036,-.012),.030),((-.012,-.046),.024),((.030,.052),.020)]
def hoop(p): r=np.hypot(p[...,0],p[...,1]); return np.minimum(np.minimum(np.hypot(r-.112,p[...,2])-.0056,np.hypot(r-.1195,p[...,2]+.001)-.0046),box_((p-np.float32([0,.128,0])),(.010,.008,.007)))
box_=lambda q,h:np.linalg.norm(np.maximum(np.abs(q)-np.float32(h),0),axis=-1)-.0015
def silk(p): return np.maximum(np.hypot(p[...,0],p[...,1])-.1135,np.abs(p[...,2]-.0015)-.0016)
def skirtc(p): r=np.hypot(p[...,0],p[...,1]); a=np.arctan2(p[...,0],p[...,1]); w=.016+.012*noise(a*2,1.,3.); return np.maximum(np.abs(p[...,2]+.004+(r-.122)*.9+.004*np.cos(a*17))-.0018,np.maximum(.121-r,r-.122-w))*.7
def needle(p): c,_=curve(p,smooth_pts([(0,0,-.022),(.004,-.02,-.05),(.020,-.05,-.075),(.030,-.075,-.10)],14)); return np.minimum(seg(p,(0,0,-.024),(0,0,.030),.0012,.0006),c-.0009)
def props():
    def pt(n,p,nn,f):
        x,y,z=p.T
        if n=='hoop': return wood(col(142,110,76),p,nn,f)
        if n=='needle': return np.where((z>-.024)[:,None],col(186,190,192),col(120,40,40))*np.ones((len(p),1))
        c=col(206,202,190)*(.84+.2*noise(x*300,y*300,1.)[:,None])
        if n=='silk':
            for (a,b),r in RO:
                d=np.hypot(x-a,y-b); th=np.arctan2(y-b,x-a); w=.5+.5*np.cos(d/r*17+th*1.0+np.sin(th*5)*.9); m=d<r*(.90+.12*np.cos(th*5+a*90)); c=np.where(m[:,None],col(150,44,44)*(.50+.62*w)[:,None],c); c=c*(1-(line(d-r*(.90+.12*np.cos(th*5+a*90)),.0013)*.7)[:,None])
            for a,b,an in((-.066,-.012,2.6),(.002,.076,1.2),(.070,.022,.3),(.018,-.074,-1.1),(-.058,.058,2.2)): u=(x-a)*np.cos(an)+(y-b)*np.sin(an); v=-(x-a)*np.sin(an)+(y-b)*np.cos(an); m=(u/.020)**2+(v/.0085)**2<1; c=np.where(m[:,None],col(74,92,70)*(.6+.6*(np.abs(v)>.0012))[:,None],c)
        return c*(.55+.45*ao(p,nn,[f]))
    return GW.make([('hoop',hoop,(-.13,-.13,-.012),(.13,.142,.012),.0022,6000),('silk',silk,(-.118,-.118,-.002),(.118,.118,.005),.0011,3000),('skirtc',skirtc,(-.155,-.155,-.035),(.155,.155,.012),.0022,5000),('needle',needle,(-.006,-.08,-.105),(.036,.006,.034),.0011,900)],pt,['hoop']*3+['needle'])
def moves(g):
    N=GW.basics(g); A,E,s_,mx,hm,GY,blink=N.A,N.E,N.s_,N.mx,N.hm,N.GY,N.blink
    def hoop_(q,o,Rb,mode=0,s=0.):   # 左手托繃框；右手扶框或拿針
        at=lambda x,y,z:A(o,float)+Rb@A([x,y,z]); d=lambda *v:Rb@A(v,float); q['hoop']=(o,Rb); q.update(wL=at(.150,-.030,-.010),pL=(.85,-.55,-.1),hL=(d(-.72,.10,-.62),d(.60,-.25,-.75)),cL=.42,thL=.05)
        if mode==0: q.update(wR=at(-.150,-.030,-.010),pR=(-.85,-.55,-.1),hR=(d(.72,.10,-.62),d(-.60,-.25,-.75)),cR=.42,thR=.05)
        else: pz=.030+.055*s; q.update(wR=at(-.058-.012*s,-.058,pz+.050),pR=(-.9,-.35,-.05),hR=(d(.62,.62,-.42),d(-.60,.20,.78)),cR=.46,thR=.55); q['needle']=(at(-.010,.010,pz-.018),Rb@rx(np.pi))
        return q
    def show(t): b=s_(t*2); q=N.idle(t); q['hd']=E3(8,4*s_(t),4); return hoop_(q,(0,.462+.0015*b,.205),rx(np.radians(-24.)))
    def sew(t): b=s_(t*2); q=N.seat(t,b,.3*s_(t)); q['sp']=E3(6+.5*b); q['hd']=E3(10,-4+3*s_(t),6); s=.5-.5*np.cos(2*np.pi*t*4); return hoop_(q,(.012,.165,.225),rx(np.radians(-42.)),1,s)
    def grope(t):   # 伸手探路，小步走
        q=g['gait'](t,.095,.68,.020,2,0,.004,.014,.2,push=16,arms=False); c=s_(t,.25); q['hr']=E3(1,3*c,-1.5*s_(t)); q['sp']=E3(4); q['ch']=E3(3,-2*c); q['nk']=E3(2); q['hd']=E3(-2,9*s_(t),6); sw=s_(t,.1); q.update(wR=(-.105+.055*sw,.515+.020*s_(t*2),.345),pR=(-.6,-.8,-.1),hR=((.05+.35*sw,.30,.95),(-.10,.95,-.30)),cR=.10,thR=.05,wL=(.120+.03*sw,.445+.015*s_(t*2,.3),.300),pL=(.7,-.75,-.1),hL=((-.10+.2*sw,.12,.98),(.15,.97,-.12)),cL=.14,thL=.05); return q
    def listen(t):   # 側耳聽：頭轉開、手扶耳邊
        a=E((0,0),(.18,1),(.84,1),(1,0))(t); w=s_(t*2)*a; q=N.idle(t); r=dict(q); r.update(wR=(-.158,.672+.002*w,.098),pR=(-.9,-.6,.1),hR=((.30,.93,-.20),(-.60,.25,.75)),cR=.22,thR=.15,wL=(.0,.405,.165),pL=q['pL'],hL=q['hL'],cL=.3); N.lerp(q,r,a); q['sp']=E3(2*a,-5*a,3*a); q['ch']=E3(2*a,-8*a,3*a); q['nk']=E3(4+3*a,10*a,4*a); q['hd']=E3(4+2*a,(24+4*s_(t*1))*a,(9+w)*a+3); return q
    return [('idle',N.idle,5.),('walk',N.walk,1.16),('run',N.run,.72),('wave',N.wave,3.),('bow',N.bow,3.8),('show',show,5.),('sew',sew,4.),('grope',grope,1.9),('listen',listen,4.4),('sit',N.sit,5.)]
