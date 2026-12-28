# 鄒主簿：縣衙文書。黑紗高帽、單片眼鏡、圓領官袍、寬袖；道具是一疊戶籍、毛筆
import man,gown; from sculpt import *
man.setup(w=.97,d=.94,ex=.0338,hw=((.70,1.16),(.7215,1.18),(.735,1.17),(.7505,1.13),(.79,1.05),(.8137,1.02),(.865,1.),(.95,1.)),neck=(.041,.047),nose=1.25,cheek=1.25,slim=1.0,male=.95,
 lm=dict(eyes=((470,383),(614,382)),tip=(539,462),base=(539,494),mouthR=(480,524),mouth=(539,521),mouthL=(599,522),chin=(539,600)),
 rs=(.013,.042,.053,.061,.070,.082),ds=(0,0,.026,.082,.135),le=.87,cuff=(.016,.0044),hem=-.585,rag=.006,npl=11,pleat=.65,XR=[(.675,.047),(.655,.046),(.590,-.010),(.576,-.022)],XL=[(.675,.047),(.655,.046),(.590,.010)],yv=.590,lw=.026,iw=.0,
 bands=((.372,.0140,.0075,.0048,'B1',0),),FW=[(.70,.0620),(.76,.0650),(.81,.0650),(.85,.0590),(.872,.044),(.885,.024),(.893,-.02)],ft=1.10)
from gown import *; from man import *
gown.prep_belt(); from gown import RB,KNP
HA=Loft([(.80,.0780,.0790,-.112),(.866,.0795,.0850,-.114),(.90,.0805,.0865,-.115),(.968,.0800,.0830,-.115)],n=2.6,zc=-.014); HB=Loft([(.80,.0770,.050,-.114),(.90,.0790,.050,-.118),(1.040,.0830,.046,-.122)],n=2.8,zc=-.040)
LO=lambda p:.866-.16*np.clip(.075-p[...,2],0,.2)
def hat(p):   # 黑紗高帽：前低後高兩層，帽沿一道寬邊，正面一塊玉
    x,y,z=p[...,0],p[...,1],p[...,2]; w=.0008*noise(np.arctan2(x,z+.014)*8,y*26,1.); lo=LO(p); a=smax(HA(p)-w,y-.962-.10*np.clip(z,0,.1)+.004*noise(x*14,z*14,1.),.008); b=smax(HB(p)-w,y-1.036+.30*np.clip(np.abs(x)-.04,0,.1),.010); d=smin(a,b,.004); d=np.maximum(d,lo-y); d=np.maximum(d,-np.maximum(HA(p)+.0065,y-.945)); d=np.minimum(d,smax(np.abs(HA(p)-.0018)-.0048,np.abs(y-lo-.0150)-.0150,.003)); d=np.minimum(d,smax(np.abs(HA(p)-.0010)-.0030,np.abs(y-.950-.10*np.clip(z,0,.1))-.0045,.002)); q=p-np.float32([0,.912,.0885]); return np.minimum(d,smax(np.maximum(np.abs(q[...,0])-.0125,np.abs(q[...,1])-.0070),np.abs(q[...,2]+3*q[...,0]**2)-.0042,.002))*.9
def hair():
    global HW; H=Hair(57); J=H.J; comb(H,(np.pi,.02),.024,.92,.0145,.011,ymax=.842)
    for s in(1,-1):
        for k in range(6): H.add(strand_on([(s*(.0590+.0016*k),.848-.012*k),(s*(.0628+.001*k),.822-.010*k),(s*(.0618+.0014*k)+J(.001),.786-.010*k)],.0086,.006,14))
    o=H.build(); HW=H.W; return o
def rho(p): return np.hypot(p[...,0],(p[...,1]-.652-.050*sm(.02,-.06,p[...,2]))*.92)-.0720
def yoke(p):   # 圓領：外袍在領口外圍多一層，往外漸漸貼回衣身
    b=cloth0(p); r=rho(p); off=.0125*sm(.135,.018,r)-.0030*sm(.02,.135,r)-.002; d=smax(smax(b-off,-r,.002),-(b+.004),.001); pip=np.hypot(r-.0005,b-.0100)-.0050; return np.minimum(d,pip)*.85
_mc=np.float32([-.0338,.8125,.0]); MZ=float(np.linspace(.03,.13,401)[np.argmax(head(np.stack([np.full(401,-.0338),np.full(401,.790),np.linspace(.03,.13,401)],-1).astype(np.float32))>.0025)]); MC=np.float32([-.0338,.8118,MZ+.0035]); CDM=smooth_pts([(-.0550,.8060,MC[2]-.003),(-.0700,.775,.052),(-.0740,.735,.042),(-.066,.690,.060),(-.058,.640,front(-.058,.640,.012)+.004),(-.060,.585,front(-.060,.585,.012)+.003)],40)
def mono(p):   # 單片眼鏡：銅框、薄鏡片不做，掛繩垂到領口
    q=p-MC; r=np.hypot(q[...,0],q[...,1]); d=np.hypot(r-.0218,q[...,2]+1.6*q[...,0]*-.12)-.0026; d=np.minimum(d,np.hypot(np.hypot(p[...,0]+.0590,p[...,1]-.8045)-.0032,p[...,2]-MC[2]+.004)-.0011); c,_=curve(p,CDM); return np.minimum(d,c-.0014)
PARTS=std_parts(.47,hat=(hat,(-.105,.80,-.145),(.105,1.06,.105),.0022,16000),yoke=(yoke,(-.215,.42,-.15),(.215,.70,.17),.0022,30000),mono=(mono,(-.085,.57,-.0),(.0,.845,.16),.0010,7000)); PARTS['skirt']=(skirt,(-.36,-.62,-.32),(.36,S.ytop+.03,.32),.0040,46000); PARTS['shirt']=(shirt,(-.47,.02,-.24),(.47,.69,.24),.0031,46000)
ARM0=-.01
# ---------- 上色 ----------
import gown_paint as GP, gown_wear as GW
from gown_paint import *
from posekit import *
SH_=(62,62,66)
def extra(n,p,nn):
    x,y,z=p.T
    if n=='hat': a=np.arctan2(x,z+.014); jd=(np.abs(x)<.0135)&(np.abs(y-.912)<.0080)&(z>.081); lo=LO(p); g=(np.cos(a*150)>.2)*(np.cos(y*700)>.2)*.25; v=cloth(col(36,36,40),p,nn,ridge(noise(a*2,y*26,1.))**5*.6+g,line(y-lo-.0305,.0014)*.8+line(y-.9445-.10*np.clip(z,0,.1),.0012)*.6,[hat,cap],42,.22); return np.where(jd[:,None],col(116,136,116)*(.7+.5*noise(x*70,y*70,2.)[:,None])*(1-.7*(line(np.abs(x)-.0110,.0010)+line(np.abs(y-.912)-.0058,.0010)))[:,None],v)
    if n=='yoke': r=rho(p); b=cloth0(p); pi=np.hypot(r-.0005,b-.0100)<.0062; f=folds_body(p)*sm(.02,.09,r); return np.where(pi[:,None],cloth(col(44,43,46),p,nn,0*x,line(r-.0052,.0011)*.9,[yoke,head],22,.2),cloth(col(*SH_),p,nn,f*.9,line(r-.0060,.0014)*.8+line(r-.0150,.0009)*.45,[yoke,shirt,head],11,.30))
    if n=='mono': c,_=curve(p,CDM); return np.where((c<.0022)[:,None],col(44,38,36)*(.7+.5*noise(x*200,y*200,z*200)[:,None]),col(166,136,74)*(.45+.8*noise(x*150,y*150,z*90)[:,None]))
_gm=lambda X,Y:np.clip(sm(1.25,.95,np.hypot((X+.0338)/.0300,(Y-.8115)/.0300)),0,1)
GP.setup(globals(),dict(img='zou_r.webp',mirror=_gm,keep=True,skin=(160,132,110),fade=(.0670,.0960),mix_=.32),
 dict(shirt=SH_,collar=(150,146,136),cuff=(52,52,56),B1=(44,41,42),tie=(44,41,42),skirt=(58,58,62),skirt2=(69,69,73),skirt3=(48,48,52),legs=(60,58,58),boots=(38,36,37),blush=.15,stain=.34),extra,hc=(92,90,88),dens=dict(skirt=.72,hat=1.05,yoke=.95,mono=1.6),
 patches=(('sleeve',-1,.14,-.01,.022,.024,.2,(52,52,56)),('skirt',1,-.075,-.20,.028,.032,.08,(50,50,54))))
# ---------- 骨頭、戶籍與毛筆、動作 ----------
def own(name,p,put):
    if name=='yoke': s0=sleeve0(p); l=arm_tl(p)[:,0]; a=sm(-.035,.050,l)*sm(.03,-.015,s0-torso0(p)); GW.torso_w(p,put,a); [put('sup'+k,a*m) for k,m in(('L',p[:,0]>0),('R',p[:,0]<=0))]; return True
    if name=='mono': k=sm(.665,.755,p[:,1]); put('head',k); put('neck',(1-k)*.5); put('chest',(1-k)*.5); return True
GW.setup(globals(),head=('hat',),props=('papers','pen','stool'),own=own,arms='down',lap=-.028,dz=-.005,stance=.062,hw_=.018,nod=5,tilt=0,A=.150,B=.205)
S0=1.05; STOOP=7
def papers(p):   # 一疊戶籍：每疊錯開一點，原點在下緣中央，紙面朝 +z、往 +y 立起
    x,y,z=p[...,0],p[...,1],p[...,2]; d=9.
    for i in range(9): a=.05*np.sin(i*2.7); c,s=np.cos(a),np.sin(a); ox,oy,oz=.008*np.sin(i*1.9),.128+.009*np.cos(i*2.3),-.020+.005*i; u,v=(x-ox)*c+(y-oy)*s,-(x-ox)*s+(y-oy)*c; w=z-oz-.004*np.sin(u*30+i)*sm(.02,.12,np.abs(v)); d=np.minimum(d,np.maximum(np.maximum(np.abs(u)-.082+.002*np.sin(v*90+i),np.abs(v)-.122+.002*np.sin(u*70+i)),np.abs(w)-.0019))
    return d*.8
def pen(p): h=seg(p,(0,.016,0),(0,.205,0),.0044,.0038); return np.minimum(np.minimum(h,ell(p,(0,.004,0),(.0062,.020,.0062))),seg(p,(0,-.014,0),(0,.004,0),.0012,.0050))
def props():
    def pt(n,p,nn,f):
        x,y,z=p.T
        if n=='pen': return np.where((y<.017)[:,None],col(30,28,28),col(108,76,50)*(.6+.5*noise(x*60,y*20,z*60)[:,None]))*(.5+.5*ao(p,nn,[f]))
        fr_=nn[:,2]>.5; s,c,_=script(x,y,3.,.0175,.0150,5,.0009); s=s*fr_*(np.abs(x)<.066)*(np.abs(y-.130)<.098); v=col(178,164,136)*(.66+.40*noise(x*30,y*30,z*160)[:,None])*(1-.35*sm(.58,.75,noise(x*18+5,y*18,2.))[:,None]); v=v*(1-.80*s)[:,None]*(1-.35*fr_*line(np.abs(x-np.round(x/.0175)*.0175+.00875*0)-.00875,.0008))[:,None]; return v*(.35+.65*ao(p,nn,[f]))
    return GW.make([('papers',papers,(-.100,-.01,-.032),(.100,.268,.032),.0019,15000),('pen',pen,(-.010,-.018,-.010),(.010,.212,.010),.0014,1600)],pt,['papers','pen'])
def moves(g):
    N=man.basics(g); A,E,s_,mx,hm,GY,blink=N.A,N.E,N.s_,N.mx,N.hm,N.GY,N.blink
    def stack(q,b=0.,o=(.018,.335,.232),R=E3(-14,-10,-9)):   # 左臂由下托著、右手橫按住（原畫姿勢）
        o=A(o,float)+[0,b,0]; q['papers']=(o,R); f=lambda x,y,z:o+R@A([x,y,z])
        q['wL']=f(.118,-.010,.006); q['pL']=(.80,-.60,-.25); q['hL']=((-.93,-.05,.30),(.24,-.70,.66)); q['cL']=.40; q['thL']=.30
        q['wR']=f(-.100,.096,.052); q['pR']=(-.85,-.50,-.2); q['hR']=((.96,.05,-.02),(.02,.16,.98)); q['cR']=.20; q['thR']=.25; return q
    def idle(t): q=stack(N.idle(t),.002*s_(t*2)); return q
    def walk(t): return stack(N.walk(t),.004*np.cos(4*np.pi*t))
    def leaf(t):   # 翻查戶籍：低頭，右手一張張撥
        a=E((0,0),(.12,1),(.88,1),(1,0))(t); u=(t*4)%1; k=np.sin(np.pi*u)*sm(.10,.18,t)*sm(.90,.82,t); q=N.idle(t); R=E3(-14-30*a,-10+8*a,-9+7*a); stack(q,.02*a,(.018-.012*a,.335+.02*a,.232+.01*a),R); q['wR']=A(q['wR'])+A([.045*k,.050*k,.030*k]); q.update(sp=E3(3*a),ch=E3(4*a),nk=E3(4+7*a),hd=E3(5+12*a,3*s_(t)*a),bl=blink(t,.15,.4,.66,.9)); return q
    def point(t):   # 抬手一指，沉著臉說話
        a=E((0,0),(.18,1),(.74,1),(1,0))(t); n=np.sin(2*np.pi*t*3)*sm(.2,.3,t)*sm(.72,.6,t); q=idle(t); q['wR']=mx(q['wR'],(-.205,.560+.012*n,.300),a)+A([-.05,0,.05])*4*a*(1-a)*.5; q['pR']=mx(q['pR'],(-.6,-.8,-.1),a); q['hR']=hm(q['hR'],((-.12,.10+.10*n,.98),(-.35,.92,-.10)),a); q['cR']=.20+.62*a; q['xR']=dict(index=.20*(1-a)+.02*a); q['thR']=.25+.4*a; q.update(hd=E3(5+2*n*a,-6*a),bl=blink(t,.1,.5,.9)); return q
    def write(t):   # 坐在案後寫字：毛筆在紙上走
        b=s_(t*2); q=N.sit(t); u=(t*3)%1; w=np.sin(2*np.pi*t*9)*(u<.8); tip=A([-.060+.018*np.sin(2*np.pi*t*9),.130+.003*max(0,np.sin(2*np.pi*t*9+1.6)),.300+.030*(.5-t)]); d=A([-.10,.96,-.24]); d=d/np.linalg.norm(d); z=A([0,.24,.96]); z=z-d*(z@d); z=z/np.linalg.norm(z); q['pen']=(tip+d*.014,np.stack([np.cross(d,z),d,z],1)); h=tip+d*.088
        q['wR']=h+A([-.058,-.022,-.062]); q['pR']=(-.85,-.40,-.35); q['hR']=((.52,.05,.85),(-.50,.80,.20)); q['cR']=.78; q['xR']=dict(index=.62); q['thR']=.62; q['wL']=(.135,.128,.262); q['pL']=(.95,-.15,-.3); q['hL']=((-.70,-.06,.70),(.05,.99,.10)); q['cL']=.12; q['thL']=.1; q.update(sp=E3(8),ch=E3(7),nk=E3(9),hd=E3(12+.6*b,4*np.sin(2*np.pi*t*3)*.5),bl=blink(t,.2,.55,.85)); return q
    return [('idle',idle,5.6),('walk',walk,1.25),('wave',N.wave,3.),('bow',N.gong,3.8),('leaf',leaf,5.),('point',point,3.8),('write',write,6.),('sit',N.sit,5.)]
