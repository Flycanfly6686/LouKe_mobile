# 老周（周福生）：賣炭翁。竹編斗笠、破袍短打、綁腿草鞋；道具是一擔炭
import man,gown; from sculpt import *
man.setup(w=1.08,d=1.10,ex=.0318,hw=((.70,1.45),(.7215,1.40),(.735,1.32),(.7505,1.22),(.79,1.05),(.8137,1.0),(.865,1.),(.95,1.)),neck=(.048,.055),nose=1.12,cheek=.9,slim=1.20,
 lm=dict(eyes=((519,291),(661,293)),tip=(597,360),base=(590,387),mouthR=(526,441),mouth=(588,438),mouthL=(648,442),chin=(588,537)),
 rs=(.014,.046,.058,.062,.066,.072),ds=(0,0,.016,.040,.072),le=.86,cuff=(.020,.0050),hem=-.075,rag=.03,npl=11,pleat=.6,XR=[(.675,.056),(.655,.056),(.515,-.022),(.375,-.115)],XL=[(.675,.056),(.655,.056),(.515,.022)],yv=.515,lw=.050,
 bands=((.362,.026,.0085,.0055,'B1',.01),),knot=(.080,.362),tails=(([(.082,.358),(.092,.27),(.098,.20)],.0125),([(.074,.356),(.076,.30),(.078,.245)],.0110)),bowk=.9,trs=(.074,.062,.052,-.40,.012),ft=1.18)
from gown import *; from man import *
gown.prep_belt(); from gown import RB,KNP
HC0=np.float32([0,0,-.022]); HT=np.radians(-7.); HY=PchipInterpolator([0,.025,.055,.078,.095,.16,.232,.30],[.959,.956,.943,.920,.891,.864,.846,.832])   # 斗笠側影
def hq(p): q=p-HC0; y,z=q[...,1]-.9,q[...,2]; return np.stack([q[...,0],y*np.cos(HT)-z*np.sin(HT)*-1.+.9,-y*np.sin(HT)+z*np.cos(HT)],-1)
def hat(p):   # 斗笠
    q=hq(p); r=np.hypot(q[...,0],q[...,2]); a=np.arctan2(q[...,0],q[...,2]); y=HY(np.minimum(r,.30)).astype(np.float32); sl=np.where(r<.09,.72,.90); w=.0016*np.cos(a*36)*np.cos(r*260)*sm(.03,.08,r); d=smax(np.abs(q[...,1]-y)*sl-.0042-.0034*np.exp(-((r-.086)/.013)**2)-w,r-.226+.003*noise(a*9,1.,1.),.003); rim=np.hypot(r-.224,q[...,1]-HY(.224))-.0066; bd=np.hypot(r-.092,q[...,1]-HY(.092)-.004)-.0062; return np.minimum(np.minimum(d,rim),bd)*.85
def hair():
    global HW; H=Hair(41); J=H.J; comb(H,(np.pi,.62),.025,.92,.017,.012)
    for x,y,a,b in((-.030,.893,.004,.862),(-.010,.895,.020,.868),(.004,.895,-.012,.872),(.030,.892,.044,.866),(-.046,.884,-.052,.852)): H.add(strand_on([(x,y),((x+a)/2,(y+b)/2+.004),(a,b)],.010,.006,12))
    for s in(1,-1):
        for k in range(4): H.add(strand_on([(s*(.060+.0015*k),.850-.010*k),(s*(.0635+.001*k),.822-.010*k),(s*(.0625+.0015*k)+J(.001),.792-.010*k)],.0090,.006,14))
    o=H.build(); HW=H.W; V=o[0]; q=hq(V); r=np.hypot(q[:,0],q[:,2]); lim=HY(np.minimum(r+.012,.30))-.010; e=q[:,1]-lim; m=(e>0)&(r<.2)   # 帽子壓住的頭髮：貼到帽裡，不穿出來
    k=np.clip((e+.022)/.020,0,1)*(r<.2); f=1-k*(1-np.minimum(1,(.070+.35*np.maximum(r-.070,0))/np.maximum(r,1e-4))); V[:,0]=HC0[0]+(V[:,0]-HC0[0])*f; V[:,2]=HC0[2]+(V[:,2]-HC0[2])*f
    V[m,1]-=(e-.003*np.tanh(e/.012))[m]; return o
def straw(p):   # 草鞋的繩帶
    q=ax(p); f=boots(p); y=q[...,1]; z=q[...,2]; d=9.
    for a,b in((.62,-.566),(-.62,-.566),(0,-.552)): d=np.minimum(d,smax(np.abs((z-.022)*a+(y-b))-.0052,np.abs(f)-.0045,.002))
    return np.minimum(d,smax(np.abs(y+.5915)-.0075,np.abs(f+.0005)-.0048,.002))*.8
PARTS=std_parts(.46,hat=(hat,(-.24,.77,-.27),(.24,.98,.23),.0027,22000),straw=(straw,(-.13,-.605,-.10),(.13,-.51,.14),.0022,9000)); PARTS['shirt']=(shirt,(-.47,.10,-.22),(.47,.69,.22),.0030,44000)
ARM0=-.01
# ---------- 上色 ----------
import gown_paint as GP, gown_wear as GW
from gown_paint import *
from posekit import *
def extra(n,p,nn):
    x,y,z=p.T
    if n=='hat':
        q=hq(p); r=np.hypot(q[:,0],q[:,2]); a=np.arctan2(q[:,0],q[:,2]); u=r/.0125; k=np.maximum(np.round(r/.030),1)*14; v=a*k/(2*np.pi); chk=(np.floor(u)+np.floor(v))%2; e=np.maximum(line(u-np.round(u),.13),line(v-np.round(v),.10)*.9); rim=(np.abs(r-.224)<.008)|(np.abs(r-.092)<.0072); g=noise(a*40,r*30,1.)*.5+noise(x*30,y*30,z*30)*.5; c=np.where((chk>0)[:,None],col(104,82,58),col(84,66,48))*(.55+.75*g[:,None])*(1-.72*e)[:,None]; c=np.where(rim[:,None],col(108,84,58)*(.5+.6*noise(a*30,1.,1.)[:,None])*(1-.7*(np.cos(a*22)>.93))[:,None],c); under=nn[:,1]<-.1; return c*np.where(under,.42,1.)[:,None]*(.45+.55*ao(p,nn,[hat,cap,head]))
    if n=='legs': f=(np.cos((y+.05*np.sin(np.arctan2(x-np.sign(x)*.058,z)))*230)*.5+.5)**6; return cloth(col(92,82,66),p,nn,f*.4,line(np.cos((y+.05*np.sin(np.arctan2(x-np.sign(x)*.058,z)))*230)-1,.03)*.8,[legs,boots,trousers],15,.05)
    if n=='boots': return cloth(col(104,82,56) if False else np.where((y<-.583)[:,None],col(122,98,62),col(96,84,68)),p,nn,ridge(noise(x*40,z*60,y*40))**4*.6,line(y+.5835,.0013)*.8,[boots],16,.4)
    if n=='straw': return col(136,110,70)*(.45+.8*noise(x*160,y*60,z*160)[:,None])*(1-.6*(np.cos((x+z)*420)>.80))[:,None]*(.4+.6*ao(p,nn,[boots,straw]))
GP.setup(globals(),dict(img='zhou_r.webp',keep=True,skin=(150,112,84),fade=(.0680,.0980),mix_=.30),
 dict(shirt=(64,60,50),collar=(56,52,44),cuff=(54,50,42),B1=(50,46,40),tie=(50,46,40),skirt=(60,56,47),skirt2=(70,66,56),skirt3=(50,46,40),trousers=(56,53,47),boots=(96,84,68),blush=.4),extra,hc=(36,33,32),dens=dict(legs=.8,hat=.80,straw=1.1,trousers=.75,skirt=.9),
 patches=(('body',1,-.080,.500,.022,.034,.05,(52,48,42)),('body',1,.088,.470,.022,.028,-.1,(78,72,60)),('sleeve',-1,.10,.010,.026,.030,.2,(76,70,58)),('sleeve',1,.30,-.02,.026,.024,-.2,(50,46,40)),('skirt',1,.075,.06,.030,.034,.1,(74,68,56)),('skirt',-1,-.06,.10,.034,.030,.1,(48,45,39))))
# ---------- 骨頭、炭擔、動作 ----------
def own(name,p,put):
    if name=='trousers': legs_w(p,put); return True
    if name=='straw': y,z=p[:,1],p[:,2]; toe=sm(.035,.075,z); [put('foot'+k,m*(1-toe)) or put('toe'+k,m*toe) for k,m in(('L',p[:,0]>0),('R',p[:,0]<=0))]; return True
from gown_wear import legs_w
GW.setup(globals(),lap=-.028,head=('hat',),props=('pole','baska','baskb','stool'),own=own,arms='down',dz=.0,stance=.072,hw_=.022,nod=2,tilt=0,A=.20,B=.26,swing=1)
S0=1.04; STOOP=3
def pole(p): z=p[...,2]; y=p[...,1]+.045*(z/.62)**2; return np.maximum(np.hypot(p[...,0]*.8,y)-.0135+.003*np.abs(z)/.62,np.abs(z)-.66)
def bask(p):   # 竹簍裝炭：原點在吊繩頂端
    x,y,z=p[...,0],p[...,1]+.62,p[...,2]; r=np.hypot(x,z); a=np.arctan2(x,z); R=np.interp(y,[-.17,-.10,.02,.10],[.095,.118,.128,.122]).astype(np.float32); w=.0022*np.cos(a*22+np.pi*np.floor(y/.016))*np.cos(y/.016*np.pi*2); d=np.maximum(np.maximum(r-R-w,-.17-y),y-.10); d=np.maximum(d,-np.maximum(r-R+.010,.03-y)); d=np.minimum(d,np.hypot(r-.124,y-.10)-.0085)
    q=np.stack([x,y,z],-1)
    for i in range(16): b=i*2.4; k=.030*np.sqrt(i)*.78; c=np.float32([k*np.cos(b),.070+.040*(1-k/.12)+.012*np.sin(i*5),k*np.sin(b)]); t=np.float32([np.cos(i*1.7),.35*np.sin(i*3),np.sin(i*1.7)]); t=t/np.linalg.norm(t); d=np.minimum(d,smax(seg(q,c-t*.028,c+t*.028,.0175,.0150),-(np.abs((q-c)@np.float32([t[2],0,-t[0]]))*-1+.0145),.004))
    A_=np.stack([np.abs(x),y,z],-1); B_=np.stack([x,y,np.abs(z)],-1); return np.minimum(d,np.minimum(seg(A_,(.122,.10,0),(.004,.62,0),.0032),seg(B_,(0,.10,.122),(0,.62,.004),.0032)))*.85
def props():
    def pt(n,p,nn,f):
        x,y,z=p.T
        if n=='pole': return wood(col(118,90,56),p[:,[2,0,1]],nn[:,[2,0,1]],lambda q:pole(q[...,[1,2,0]]),.6)*(1-.6*(np.abs(np.abs(z)-.60)<.004))[:,None]
        Y=y+.62; r=np.hypot(x,z); a=np.arctan2(x,z); R=np.interp(Y,[-.17,-.10,.02,.10],[.095,.118,.128,.122]); co=(Y>.03)&(r<R-.006)&(Y<.17); rope_=(Y>.112)&~co; w=(.5+.5*np.cos(a*22+np.pi*np.floor(Y/.016)))*(.55+.45*np.abs(np.sin(Y/.016*np.pi))); c=col(100,78,54)*(.35+.8*w[:,None]); c=np.where(co[:,None],col(38,38,40)*(.6+1.0*noise(x*70,Y*70,z*70)[:,None])*(1+.8*(noise(x*30,Y*90,z*30)>.72))[:,None],c); c=np.where(rope_[:,None],col(128,106,72)*(.6+.5*np.cos(Y*500)[:,None]**2),c); return c*(.4+.6*ao(p,nn,[f]))
    return GW.make([('pole',pole,(-.03,-.08,-.68),(.03,.03,.68),.0042,3000),('bask',bask,(-.15,-.80,-.15),(.15,.01,.15),.0040,13000),('bask2',bask,(-.15,-.80,-.15),(.15,.01,.15),.0040,13000)],lambda n,p,nn,f:pt(n[:4],p,nn,f),['pole','baska','baskb'])
def moves(g):
    N=man.basics(g); A,E,s_,mx,hm,GY,blink=N.A,N.E,N.s_,N.mx,N.hm,N.GY,N.blink
    def haul(t):   # 挑炭走路：扁擔隨步伐彈動，兩簍前後晃
        q=N.gait(t,.165,.64,.030,3,0,.010,.030,.2,push=24,arms=False); b=np.cos(4*np.pi*(t-.14)); P=A([-.112,.668-.030+.010*b,-.005]); tw=2*s_(t,.25); R_=E3(0,tw,0); q['pole']=(P,R_)
        for k,z_ in(('baska',.60),('baskb',-.60)): o=P+R_@A([0,-.055+.010*np.cos(4*np.pi*(t-.24)),z_]); q[k]=(o,E3(5*s_(t*2,.05)*(1 if z_>0 else -.9),tw+12,3*s_(t)))
        q['hr']=E3(3,3*s_(t,.25),-2*s_(t)); q['sp']=E3(4,0,2); q['ch']=E3(3,-2*s_(t,.25),3); q['nk']=E3(2); q['hd']=E3(-1,0,-3); N.swing(q,t,.075,0.); q.update(wR=(-.128,.640+.010*b,.215),pR=(-.7,-.7,-.2),hR=((.15,.55,.82),(-.75,.50,-.25)),cR=.75,thR=.55); return q
    def palms(t):   # 把手翻過來看指甲縫裡的炭灰
        a=E((0,0),(.16,1),(.86,1),(1,0))(t); f=E((0,0),(.30,0),(.42,1),(.66,1),(.78,0),(1,0))(t); b=s_(t*2); q=N.idle(t); r=dict(q)
        for k,s in(('L',1),('R',-1)): r['w'+k]=(s*.095,.385+.002*b,.225); r['p'+k]=(s*.7,-.7,-.4); r['h'+k]=hm(((-s*.22,.16,.96),(s*.10,.98,-.10)),((-s*.22,.16,.96),(-s*.18,-.98,.10)),f); r['c'+k]=.30-.10*f; r['th'+k]=.25
        N.lerp(q,r,a); q.update(sp=E3(3*a),nk=E3(4+3*a),hd=E3(2+6*a,5*s_(t*2)*a,0),bl=blink(t,.2,.55,.9)); return q
    def tip_(t):   # 扶斗笠致意
        a=E((0,0),(.24,1),(.74,1),(1,0))(t); n=E((0,0),(.26,0),(.42,1),(.58,1),(.74,0),(1,0))(t); q=N.idle(t); q['wR']=mx(q['wR'],(-.158,.812-.010*n,.262+.022*n),a)+A([-.12,-.05,.10])*4*a*(1-a)*.6; q['pR']=mx(q['pR'],(-.85,-.6,-.05),a); q['hR']=hm(q['hR'],((.34,.52,-.60),(-.62,.10,.55)),a); q['cR']=q['cR']*(1-a)+.42*a; q['thR']=.25+.3*a; q.update(sp=E3(5*n),ch=E3(3*n),nk=E3(4),hd=E3(2-3*n,-4*a,-2*a),bl=blink(t,.1,.9)); return q   # 帽簷寬：用上身欠身，頭少低，眼睛才露得出來
    def gong(t):   # 拱手：同上，欠身但抬著臉
        b=E((0,0),(.18,0),(.40,1),(.60,1),(.82,0),(1,0))(t); q=N.gong(t); q.update(hr=E3(5*b),sp=E3(8*b),ch=E3(6*b),nk=E3(4-4*b),hd=E3(2-9*b),bl=blink(t,.10,.90)); return q
    def warm(t):   # 蹲著烤火、搓手
        r_=np.sin(2*np.pi*t*8)*E((0,0),(.42,0),(.50,1),(.86,1),(.94,0),(1,0))(t); c=E((0,0),(.42,0),(.50,1),(.86,1),(.94,0),(1,0))(t); b=s_(t*2); q=dict(hp=(0,-.335,-.105),hr=E3(18),sp=E3(12+.6*b),ch=E3(8-.6*b),nk=E3(-6),hd=E3(-20+3*c,5*s_(t),0),bl=blink(t,.15,.4,.78),aL=(.085,GY+.032,.030),aR=(-.088,GY+.036,.005),tL=20,tR=22,oL=-18,oR=-20,yL=20,yR=22,mL=(.45,.1,1.),mR=(-.45,.1,1.))
        for k,s in(('L',1),('R',-1)): q['w'+k]=mx((s*.085,.075+.004*s_(t*3,.2*s),.335),(s*.028,.085+s*.020*r_,.300),c); q['p'+k]=(s*.8,-.4,-.3); q['h'+k]=hm(((-s*.10,.32,.94),(s*.10,.93,-.33)),((-s*.30,.62,.72),(s*.93,.10,.32)),c); q['c'+k]=.12; q['th'+k]=.1
        return q
    return [('idle',N.idle,5.),('walk',N.walk,1.12),('run',N.run,.70),('wave',N.wave,3.),('bow',gong,3.6),('haul',haul,1.16),('palms',palms,4.6),('sweat',N.sweat,4.),('tip',tip_,3.4),('warm',warm,5.),('sit',N.sit,5.)]
