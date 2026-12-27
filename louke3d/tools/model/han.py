# 韓捕快（韓劭）：皂隸高帽、黑布袍、雙皮帶、腰刀
import man,gown; from sculpt import *
man.setup(w=1.09,d=1.02,ex=.0322,hw=((.70,1.40),(.7215,1.33),(.735,1.26),(.7505,1.17),(.79,1.05),(.8137,1.01),(.865,1.),(.95,1.)),neck=(.0455,.052),nose=1.22,cheek=1.15,slim=1.16,
 lm=dict(eyes=((475,292),(588,285)),tip=(528,350),base=(533,369),mouthR=(478,392),mouth=(538,402),mouthL=(595,384),chin=(541,478)),
 rs=(.014,.045,.057,.062,.061,.040),ds=(0,0,.014,.038,.006),le=.93,cuff=(.020,.0050),hem=-.530,rag=.012,npl=13,pleat=.8,XR=[(.675,.055),(.655,.054),(.590,.0),(.385,-.120)],XL=[(.675,.055),(.655,.054),(.590,.0)],yv=.590,lw=.042,
 bands=((.372,.0235,.0090,.0060,'B1',0),(.322,.0140,.0100,.0055,'B2',-.13)),tails=(([(-.060,.318),(-.064,.25),(-.066,.19)],.0095),([(-.082,.316),(-.090,.25),(-.094,.17)],.0080)),ft=1.16)
from gown import *; from man import *
gown.prep_belt(); from gown import RB,KNP
HATL=Loft([(.80,.0790,.0800,-.114),(.868,.0800,.0850,-.116),(.90,.0815,.0870,-.118),(1.045,.0890,.0955,-.126)],n=2.35,zc=-.014)
LO=lambda p:.864-.17*np.clip(.075-p[...,2],0,.2)
FLP=[smooth_pts([(s*.070,.800,-.072),(s*.100,.775,-.074),(s*.124,.735,-.066),(s*.132,.700,-.058)],16) for s in(1,-1)]
CRD=[smooth_pts([(s*.076,.800,-.030),(s*.084,.760,-.014),(s*.083,.720,.004),(s*.094,.675,.022),(s*.103,.625,.046)],20) for s in(1,-1)]
def hat(p):   # 皂隸帽
    x,y,z=p[...,0],p[...,1],p[...,2]; a=np.arctan2(x,z+.014); h=HATL(p); lo=LO(p); d=smax(h-.0007*noise(a*8,y*30,1.),y-1.040+.006*noise(x*14,z*14,1.),.009); d=np.maximum(d,-np.maximum(h+.0065,y-1.025)); d=np.maximum(d,lo-y); b=smax(np.abs(h-.0015)-.0050,np.abs(y-lo-.0195)-.0195,.003); d=np.minimum(d,b)
    q=p-np.float32([0,.892,.0905]); d=np.minimum(d,smax(smax(np.abs(np.maximum(np.abs(q[...,0])-.0185,np.abs(q[...,1])-.0150))-.0024,np.abs(q[...,2]+.5*q[...,0]**2*8)-.0040,.001),0*x-1,.001)); d=np.minimum(d,ell(p,(0,.888,.0915),(.0105,.0095,.0055))); d=np.minimum(d,np.minimum(np.maximum(np.abs(np.hypot(x,y-.914)-.0052)-.0017,np.abs(z-.0955)-.0022),ell(p,(0,.902,.0945),(.0035,.0060,.0035))))
    for c in FLP: dc,u=curve(p,c); w=np.interp(u,[0,.3,1],[.007,.0145,.0185]); d=np.minimum(d,smax(smax(dc-w,np.abs(z-np.interp(y,c[::-1,1],c[::-1,2])-.003*np.sin(x*130))-.0030,.001),c[-1][1]+.004*np.sin(x*200)-y,.001)*.85)
    for c in CRD: dc,u=curve(p,c); d=np.minimum(d,dc-.0040-.0016*np.cos(u*70+np.arctan2(p[...,0]-np.interp(u,np.linspace(0,1,20),c[:,0]),z)*2)); d=np.minimum(d,ell(p,c[-1]-np.float32([0,.010,0]),(.0065,.014,.0065)))
    return d
SWA=np.float32([.106,.372,.121]); SWT=np.float32([.196,-.105,.118]); SWD=norm(SWA-SWT); SWX=norm(np.cross(SWD,[0,0,1.])); SWR=np.stack([SWX,SWD,np.cross(SWX,SWD)],1).astype(np.float32); SL=.480   # 刀鞘：口、尾、方向
bend=lambda q:np.stack([q[...,0]+.10*q[...,1]**2,q[...,1],q[...,2]],-1)   # 微彎
def scab(p): q=bend((p-SWA)@SWR); y=q[...,1]; w=np.interp(y,[-SL,-SL+.03,-.02,0],[.012,.0190,.0200,.0215]).astype(np.float32); d=smax(np.abs(q[...,0])-w,np.abs(q[...,2])-.0088,.006); d=np.maximum(d,np.maximum(y+.003,-SL-y)); rg=np.min([np.abs(y+k)-h for k,h in((.016,.012),(.115,.007),(.30,.007),(.455,.022))],0); return np.minimum(d,np.maximum(d-.0024,rg))
ZB=float(onsurf([(0,.372),(0,.371),(0,.370)],.0)[0][2]); XB=.020
def gear(p):   # 帶扣、掛刀的皮環
    x,y,z=p[...,0],p[...,1],p[...,2]; q=np.abs(p-np.float32([XB,.372,ZB+.0165])); r=np.maximum(q[...,0]-.0190,q[...,1]-.0205); d=np.maximum(np.abs(r+.0030)-.0030,q[...,2]-.0036); d=np.minimum(d,seg(p,(XB-.018,.372,ZB+.0195),(XB+.012,.372,ZB+.0195),.0019)); c=np.float32([.088,.312,.112]); d=np.minimum(d,np.maximum(np.abs(np.hypot(x-c[0],y-c[1])-.0135)-.0032,np.abs(z-c[2]-.004)-.0040))
    for k in(-.055,.055): d=np.minimum(d,np.linalg.norm(p-np.float32([XB+k,.372,ZB+.0150-6*max(abs(k)-.02,0)**2*.9]),axis=-1)-.0048)
    return np.minimum(d,seg(p,(.092,.350,.100),(.112,.345,.120),.0050))
def hair():
    global HW; H=Hair(81); J=H.J; comb(H,(np.pi,.02),.025,.92,.0150,.012,ymax=.846)
    for s in(1,-1):
        for k in range(5): H.add(strand_on([(s*(.0585+.0018*k),.850-.012*k),(s*(.0630+.001*k),.826-.010*k),(s*(.0620+.0015*k)+J(.001),.792-.010*k)],.0095,.006,14))
    o=H.build(); HW=H.W; return o
PARTS=std_parts(.46,hat=(hat,(-.155,.595,-.15),(.155,1.06,.11),.0022,24000),scab=(scab,(.05,-.15,.08),(.24,.40,.155),.0022,7000),gear=(gear,(-.06,.28,.06),(.13,.41,.16),.0017,6000))
ARM0=.06
# ---------- 上色 ----------
import gown_paint as GP, gown_wear as GW
from gown_paint import *
from posekit import *
def extra(n,p,nn):
    x,y,z=p.T; irn=lambda:col(120,118,112)*(.5+.7*noise(x*90,y*90,z*90)[:,None])
    if n=='head':   # 頸上縫過的疤
        c=GP.skin_head(p,nn); a=np.arctan2(x,z+.01); X=(a-.62)*.045; Y=y-.675; d=np.abs(X-.25*Y-.003*np.sin(Y*190)); on=(np.abs(Y)<.026)&(z>-.01); k=on*(line(d,.0010)*.7+(d<.0050)*(np.cos(Y*520)>.72)*.55); return c*(1-k[:,None])
    if n=='hat':
        a=np.arctan2(x,z+.014); mt=(np.abs(x)<.022)&(np.abs(y-.894)<.0185)&(z>.084)|(np.hypot(x,y-.914)<.0085)&(z>.090); lo=LO(p); hd=HATL(p); side=(hd>.0075)&(y<.81); c=np.where(mt[:,None],irn(),col(46,45,46)); v=cloth(c,p,nn,ridge(noise(a*2,y*26,1.))**5*.6,(~side&~mt)*(line(y-lo-.0405,.0014)*.8+line(y-lo-.0355,.0008)*.5+line(1.034-y,.0014)*.5),[hat,cap],42,.22); return v
    if n=='scab': q=(p-SWA)@SWR; Y=q[:,1]; rg=np.min([np.abs(Y+k)-h for k,h in((.016,.012),(.115,.007),(.30,.007),(.455,.022))],0)<.0010; return np.where(rg[:,None],irn(),cloth(col(40,37,37),p,nn,0*x,0*x,[scab],23,.3))*(1-.8*line(np.min([np.abs(np.abs(Y+k)-h) for k,h in((.016,.012),(.115,.007),(.30,.007),(.455,.022))],0),.0012))[:,None]
    if n=='gear': return np.where((x>.085)[:,None]&(y>.325)[:,None],col(66,56,50)*(.6+.5*noise(x*60,y*60,z*60)[:,None]),irn())*(.35+.65*ao(p,nn,[gear,belt]))
GP.setup(globals(),dict(img='han_r.webp',keep=True,skin=(158,118,92),fade=(.0660,.0940),mix_=.30),
 dict(shirt=(50,49,50),collar=(42,41,42),cuff=(40,39,41),B1=(58,50,46),B2=(64,54,48),tie=(54,47,43),skirt=(47,46,47),skirt2=(56,55,56),skirt3=(39,38,40),legs=(44,43,44),boots=(38,36,37),blush=.2,seam=1,stain=.22),extra,hc=(29,28,30),dens=dict(hat=1.0,scab=1.1,gear=1.5),patches=(('sleeve',1,.13,.01,.022,.020,.3,(44,43,44)),('skirt',-1,.05,-.10,.030,.034,.1,(41,40,42))))
# ---------- 腰刀、動作 ----------
GW.setup(globals(),worn=(('sword','hips',SWA,SWR),),head=('hat',),rigid=dict(scab='hips',gear='hips'),props=('sword','stool'),arms='down',lap=-.028,dz=.0,stance=.076,hw_=.024,nod=0,tilt=0,A=.205,B=.265)
S0=1.09
def blade(p): q=bend(p); x,y,z=q[...,0],q[...,1],q[...,2]; w=np.interp(y,[-.455,-.40,-.05,0],[.001,.0165,.0145,.0140]).astype(np.float32); e=np.interp(x,[-.015,.012],[.0008,.0040]).astype(np.float32); return np.maximum(np.maximum(np.abs(x)-w,np.abs(z)-e),np.maximum(y,-.458-y))
def hilt(p): x,y,z=p[...,0],p[...,1],p[...,2]; g=smax(np.hypot(x,z*1.5)-.0330,np.abs(y-.004)-.0040,.003); h=smax(np.hypot(x*.85,z*1.1)-.0118-.0010*np.cos(y*360+np.arctan2(x,z)*2),np.maximum(-y,y-.140),.002); r=np.maximum(np.abs(np.hypot(x,y-.158)-.0155)-.0045,np.abs(z)-.0052); return np.minimum(np.minimum(g,h),r)*.9
def props():
    def pt(n,p,nn,f):
        x,y,z=p.T
        if n=='blade': q=bend(p); return col(158,164,166)*(.60+.5*noise(x*60,y*9,2.)[:,None])*(1-.55*line(q[:,0]-.004,.0013)[:,None])*(1.12-.30*(q[:,0]>.004)[:,None])
        g=(y<.0095)|(y>.139); return np.where(g[:,None],col(112,104,90)*(.55+.6*noise(x*90,y*90,z*90)[:,None]),col(56,46,42)*(.55+.6*(.5+.5*np.cos(y*360+np.arctan2(x,z)*2))[:,None]))*(.4+.6*ao(p,nn,[f]))
    return GW.make([('blade',blade,(-.04,-.47,-.008),(.03,.005,.008),.0015,3500),('hilt',hilt,(-.04,-.005,-.028),(.04,.182,.028),.0017,6000)],pt,['sword']*2)
def moves(g):
    N=man.basics(g); A,E,s_,mx,hm,GY,blink=N.A,N.E,N.s_,N.mx,N.hm,N.GY,N.blink; X_,Y_=A(SWX,float),A(SWD,float)
    def grab(q):   # 右手握住還在鞘裡的刀柄
        d,n=X_,-np.cross(X_,Y_); t=N.thumb('R',(d,n))[2]; hp=A(q.get('hp',(0,0,0)),float); return A(SWA,float)+hp-d*.052+n*.018-t*.060,(d,n)
    def hold(q,at=.060): o,(d,n,t)=N.grip(q,'R',at,.052,.018); Y=-t; q['sword']=(o,np.stack([d,Y,np.cross(d,Y)],1)); return q
    LH=dict(wL=(.158,.352,.150),pL=(.9,-.15,-.6),hL=((-.52,-.30,.62),(.50,.60,.62)),cL=.55,thL=.35)   # 左手扶著刀鞘口
    def rest(t): b=s_(t*2); w=s_(t); q=N.idle(t); q.update(LH,wR=(-.198,.350+.002*b,.080),pR=(-1.,-.05,-.50),hR=((.72,-.42,.52),(-.55,.22,.78)),cR=.50,thR=.15,hr=E3(0,4,-2),ch=E3(-1,3+1.5*w),hd=E3(-3+.6*b,-6+5*w,-4)); return q
    def ready(t,b,w): return dict(hp=(-.02+.004*w,-.055+.003*b,.0),hr=E3(2,-24),sp=E3(4+.7*b,8),ch=E3(2-.8*b,12+1.5*w),nk=E3(3,2),hd=E3(2,2-2*w),aL=(.092,GY,.125),aR=(-.118,GY,-.155),yL=4,yR=48,tR=0,bl=blink(t,.3,.72),wL=(.170,.500+.002*b,.215),pL=(.8,-.7,-.2),hL=((-.35,.72,.62),(.75,-.05,.65)),cL=.10,thL=.3,wR=(-.225,.415+.003*b,.165),pR=(-.7,-.35,-.6),hR=((.18,-.30,.94),(-.93,.25,.25)),cR=.95,thR=.8)
    def draw(t):   # 拔刀：按鞘、抽出、亮刃、收刀
        u=t if t<=.55 else 0; k=np.array([0,.14,.20,.36,.50,.70,.80,.90,1.]); q=N.idle(t); i=int(np.clip(np.searchsorted(k,t,'right')-1,0,7)); s=(t-k[i])/(k[i+1]-k[i]); s=s*s*(3-2*s); a=E((0,0),(.14,1),(.90,1),(1,0))(t); r=dict(q); r.update(LH); N.lerp(q,r,a); q['hp']=(0,-.010*a,0); q['hr']=E3(0,6*a); gw,gh=grab(q); out=gw+Y_*.40+A([-.02,0,.03]); H1=dict(q); hi=(-.235,.520,.230); hh=((.18,-.20,.96),(-.93,.25,.20))
        W=[A(N.idle(t)['wR']),gw,gw,out,A(hi),A(hi),out,gw,A(N.idle(t)['wR'])]; HH=[N.idle(t)['hR'],gh,gh,gh,hh,hh,gh,gh,N.idle(t)['hR']]; pp=[(-.12,-.1,-1.),(-.8,-.6,.1),(-.8,-.6,.1),(-.9,-.25,.1),(-.85,-.45,-.3),(-.85,-.45,-.3),(-.9,-.25,.1),(-.8,-.6,.1),(-.12,-.1,-1.)]
        q['wR']=mx(W[i],W[i+1],s)+(A([-.06,-.04,.16])*4*s*(1-s)*.7 if i in(0,7) else 0); q['hR']=hm(HH[i],HH[i+1],s); q['pR']=mx(pp[i],pp[i+1],s); q['cR']=.34+.62*E((0,0),(.08,0),(.16,1),(.89,1),(.97,0),(1,0))(t); q['thR']=.25+.5*a; m=E((0,0),(.20,0),(.50,1),(.70,1),(.90,0),(1,0))(t); q.update(sp=E3(3*a,-3*a+4*m),ch=E3(3*a-2*m,12*a-20*m),hd=E3(4*a-6*m,8*a-6*m),bl=blink(t,.1,.96)); return hold(q) if .20<=t<=.90 else q
    def slash(t):   # 劈刀：上舉、斜劈、反撩、收勢
        q=ready(0,0,0); k=np.array([0,.20,.32,.46,.60,.72,.86,1.]); i=int(np.clip(np.searchsorted(k,t,'right')-1,0,6)); u=(t-k[i])/(k[i+1]-k[i]); u=u*u*(3-2*u); ks=lambda *v:mx(v[i],v[i+1],u); r0,up,cut,rv=A(q['wR']),(-.200,.835,.020),(.080,.330,.275),(-.310,.640,.200); q['wR']=ks(r0,up,up,cut,cut,rv,rv,r0)+A([-.08,.02,.18])*np.sin(np.pi*np.clip((t-.32)/.14,0,1))+A([-.05,0,.10])*np.sin(np.pi*np.clip(t/.20,0,1))+A([-.05,0,.06])*np.sin(np.pi*np.clip((t-.60)/.12,0,1)); H0,HU,HC_,HR=q['hR'],((-.15,.80,.55),(-.90,.10,-.35)),((.45,-.62,.62),(-.35,.55,.75)),((-.75,.25,.60),(-.45,.45,-.75)); sq=[H0,HU,HU,HC_,HC_,HR,HR,H0]; q['hR']=hm(sq[i],sq[i+1],u); q['pR']=ks((-.7,-.35,-.6),(-.9,-.1,-.3),(-.9,-.1,-.3),(-.6,-.7,.1),(-.6,-.7,.1),(-.7,-.6,-.4),(-.7,-.6,-.4),(-.7,-.35,-.6))
        yw=ks(*[A([v]) for v in(0.,-16.,-16.,26.,26.,-20.,-20.,0.)])[0]; fw=ks(*[A([v]) for v in(0.,-4.,-4.,12.,12.,2.,2.,0.)])[0]; q['ch']=E3(2+fw*.6,12+yw); q['sp']=E3(4+fw*.7,8+yw*.6); q['hr']=E3(2,-24+yw*.4); q['hd']=E3(2-fw*.4,2-yw*.75); q['hp']=(-.02,-.055-.03*max(fw,0)/12,.03*max(fw,0)/12); q['wL']=mx(q['wL'],(.235,.40,.02),E((0,0),(.34,0),(.44,1),(.60,1),(.86,0),(1,0))(t)); q['bl']=blink(t,.92); q['pL']=(.8,-.1,-.95); return hold(q)
    def point(t):   # 指著人喝問，左手按刀
        a=E((0,0),(.12,1),(.88,1),(1,0))(t); j=np.sin(2*np.pi*t*4)*sm(.12,.2,t)*sm(.88,.8,t); q=N.idle(t); r=dict(q); r.update(LH,wR=(-.135+.006*j,.590+.016*j,.360),pR=(-.7,-.7,-.2),hR=((.12,.06+.22*j,.99),(-.45,.88,-.10)),cR=.95,thR=.6); N.lerp(q,r,a); q['xR']=dict(index=.36*(1-a)+.05*a); q.update(hr=E3(2*a,8*a),sp=E3(4*a+j*a),ch=E3(3*a+j,-12*a),hd=E3(2*a+2*j,3*a,0),bl=blink(t,.3,.7)); return q
    def cross(t): b=s_(t*2); w=s_(t); q=N.idle(t); q.update(wL=(-.060,.470+.0015*b,.160),wR=(.060,.436+.0015*b,.185),pL=(.9,-.5,.05),pR=(-.9,-.5,.05),hL=((-.92,.22,-.10),(-.10,.15,.98)),hR=((.92,.25,-.18),(.12,.10,.98)),cL=.22,cR=.30,thL=.1,thR=.1,hr=E3(0,4,-3),hd=E3(-3+b,-6+5*w,-5)); return q
    return [('idle',N.idle,5.),('walk',N.walk,1.10),('run',N.run,.68),('wave',N.wave,3.),('bow',N.gong,3.4),('rest',rest,5.),('draw',draw,4.6),('slash2',slash,2.4),('point',point,3.6),('cross',cross,5.),('sit',N.sit,5.)]
