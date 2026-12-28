# 男裝角色共用：身形預設、鬍鬚、男子的動作。角色檔：man.setup(...) 之後照 gown 的用法
import gown
from sculpt import *
BODY_=[(.672,.050,.014,-.078),(.652,.066,.026,-.088),(.628,.098,.044,-.096),(.605,.124,.060,-.101),(.57,.139,.078,-.104),(.52,.140,.086,-.100),(.47,.134,.084,-.093),(.42,.127,.079,-.087),(.37,.124,.077,-.085),(.32,.126,.079,-.088),(.24,.132,.083,-.094)]
SKIRT_=[(.40,.126,.080,-.087),(.36,.127,.081,-.088),(.30,.134,.088,-.095),(.22,.145,.098,-.106),(.10,.161,.113,-.122),(-.10,.183,.136,-.146),(-.35,.205,.158,-.169),(-.60,.224,.176,-.188)]
def rows(T,w=1.,d=1.): return [(y,a*w,b*d,c*(1+(d-1)*.4)) for y,a,b,c in T]
def setup(w=1.,d=1.,lo=1.,**k):   # w 肩寬腰寬、d 肚子厚度、lo 下襬寬度
    D=dict(male=1.,ears=True,neck=(.043,.049),nose=1.12,cheek=1.,sh=(.146*w,.596,-.018),ua=.236,fa=.210,slim=1.10,body=rows(BODY_,w,d),skirt=rows(SKIRT_,w*lo,d*lo**.5),ytop=.392,hem=-.565,rag=.012,npl=15,pleat=.85,rs=(.014,.043,.053,.055,.053,.051),ds=(0,0,.014,.034,.052),le=.80,cuff=(.022,.0046),
     XR=[(.675,.054),(.655,.053),(.575,-.010),(.375,-.118*w)],XL=[(.675,.054),(.655,.053),(.575,.010)],lw=.036,yv=.575,bands=((.366,.022,.0085,.0050,'B1',0),),FW=[(.70,.0640),(.76,.0660),(.81,.0660),(.85,.0590),(.872,.044),(.885,.024),(.893,-.02)],caplo=.738,capvol=.0095,capside=.2,part=False,ft=1.12); return gown.setup(**{**D,**k})
def beard(H,L=.10,n=13,wide=.050,w=.0115,rows_=2,y0=None,chain=None,t=(.2,.5),tip=.45,chin=True):   # 絡腮到下巴的長鬚：沿下顎排根、往下收
    J=H.J; my=gown.S.fy[0][2]; hw=float(gown.S.hw[2][1]) if False else 1.
    for r in range(rows_):
        for i in range(n):
            u=(i+.5*(r%2)+.25)/(n-.5)*2-1; x=wide*u; yr=((my if y0 is None else y0)-.013-.010*r)+(.030+.012*r)*abs(u)**2.2; ln=L*(1-.62*abs(u)**1.6)*(1-.16*r)+J(.010); P=[(x,yr),(x*(.90+.10*(1-tip))+J(.002),yr-ln*.45),(x*tip+J(.004),yr-ln)]; H.add(strand_hug(P,w+J(.0015),off=.0022+.0028*r),chain,t)
def hug(P,off,n=14):   # 貼著臉皮長的鬍子：只量臉，不量衣服；過了下巴就順勢垂下，不往脖子縮
    pts=gown.smooth_pts([(a,b,0) for a,b in P],n)[:,:2]; z=np.linspace(-.02,.16,361).astype(np.float32); out=[]; last=None; ch=.7125
    for x,y in pts:
        d=gown.head(np.stack([np.full(361,x),np.full(361,max(y,ch)),z],-1).astype(np.float32)); i=np.flatnonzero(d<off); v=float(z[i[-1]]) if len(i) else None
        if v is None or (last is not None and v<last-.012): v=(last if last is not None else .03)-.0004
        if y<ch and last is not None: v=min(v,last)-.0006
        out.append(v); last=v
    from scipy.ndimage import gaussian_filter1d; return np.column_stack([pts,gaussian_filter1d(np.array(out),1.,mode='nearest')])
def strand_hug(P,w,off=.003,n=20,thick=.34): return gown.strand(hug(P,off),w,thick,n)
def strand_on(P,w,off=.008,n=20,thick=.34): return gown.strand(gown.hang(P,off),w,thick,n)
def mustache(H,k=6,L=.026,w=.0068,drop=.012,spread=1.):
    J=H.J; my,by=gown.S.fy[0][2:4]; y=(my*.40+by*.60)
    for s in(1,-1):
        for i in range(k): u=i/(k-1); x=(.0025+.017*u)*spread; H.add(strand_hug([(s*x,y+.001-.002*u),(s*(x+L*.45),y-.004-drop*.35*(.5+u)),(s*(x+L*(.75+.25*u))+J(.001),y-.006-drop*(.6+.5*u))],w,.0022,14))
def comb(H,TIE,w=.026,arc=.90,lift=.0205,end=.013,back=True,ymax=9.,root=.0125):   # 往後上梳攏的頭髮；ymax 帽子以下才長
    lock,hairline=gown.lock,gown.hairline; J=H.J; ys=[y for y,_ in gown.S.FW if y>.80]; top=max(ys)
    for s in(1,-1):
        for y in np.linspace(min(top-.0025,ymax),.822,9 if ymax>1 else 4): H.add(lock(hairline(float(y),s,.002),TIE,w-.002+J(.002),(root,lift,end),n=17,thick=.26,arc=arc))
        for a,e in((.80,.0),(.90,-.12),(1.00,-.22),(1.10,-.30),(1.20,-.30),(1.32,-.10),(1.44,.05)): H.add(lock((s*a,e+J(.02)),TIE,w+.004,(min(root,.012),lift,end),n=16,thick=.25,arc=arc))
        if back:
            for k in range(10): H.add(lock((s*(1.58+.168*k)+J(.02),-.24+J(.03)-.17*min(k,3)-.012*k),TIE,w+.005+J(.002),(.012,lift,end),n=15,thick=.24,arc=arc))
def shag(H,seed_top=(0.,1.35),rings=((1.02,.758,.708,.034,(.014,.024,.024),19),(1.12,.795,.745,.036,(.016,.030,.028),16),(1.2,.845,.800,.038,(.017,.032,.031),13)),fringe=(),a0=62,messy=1.):   # 蓬亂短髮：瀏海＋兩側後腦三層
    from body import _HP,_th,_ph,find,lock; J=H.J; r=H.r
    for X,Y,w,lift in fringe: b=find(X,Y); a=(seed_top[0]+np.clip(X*4,-.5,.6)+J(.06),seed_top[1]+J(.05)); H.add(lock(a,b,w,(.012,lift+.003,.0195+J(.003)*messy),twist=J(.08)*messy))
    for ring,(ph0,Y0,Y1,w,of,n) in enumerate(rings):
        for k in range(n): th=np.radians(a0+(360-2*a0)*(k+.5*(ring%2)+.25)/n)+J(.06); c=np.cos(th); Yk=mix(Y0,Y1,max(0,-c))+J(.012)*messy; cand=np.abs(_HP[...,1]-Yk)+np.abs((_th-th+np.pi)%(2*np.pi)-np.pi)*.05; i=np.unravel_index(cand.argmin(),cand.shape); H.add(lock((th+J(.1),ph0+J(.06)),(th+J(.14)*messy,_ph[i]),w*r.uniform(.8,1.1),(of[0],of[1]+J(.003),of[2]+J(.007)*messy),twist=J(.1)*messy))
def spikes(H,pts,w=.018,L=.05):   # 翹起的髮尖：(方位角, 仰角, 長度)
    from body import on_head
    for a,e,l in pts:
        j=H.J(.25); H.add(gown.strand([on_head(a,min(e+.60,1.50),.010),on_head(a+j*.4,e+.28,.022),on_head(a+j*.8,e+.04,.022+l*.30),on_head(a+j,e-.10,.020+l)],w,.32,14,c=(0,0,-.02),root=.3))
# ---------- 動作 ----------
def basics(g):
    import gown_wear as GW; from posekit import E3; N=GW.basics(g); A,E,s_,mx,hm,GY,blink=N.A,N.E,N.s_,N.mx,N.hm,N.GY,N.blink; cf=GW.G_.cfg; gz=cf.get('gz',0.); lp=cf.get('lap',0.); st=cf.get('stance',.066)
    def gong(t,deep=1.):   # 拱手作揖
        a=E((0,0),(.18,1),(.82,1),(1,0))(t); b=E((0,0),(.18,0),(.40,1),(.60,1),(.82,0),(1,0))(t)*deep; q=N.idle(0); r=dict(wL=(.040,.515-.045*b,.235+gz+.02*b),wR=(-.062,.540-.045*b,.215+gz+.02*b),pL=(.95,-.45,-.1),pR=(-.95,-.45,-.1),hL=((-.45,.84,.30),(.85,.36,.38)),hR=((.80,.10,.58),(-.55,.30,.78)),cL=.14,cR=1.,thL=.25,thR=.8); N.lerp(q,r,a); q.update(hp=(0,-.004-.006*b,-.020*b),hr=E3(6*b),sp=E3(10*b),ch=E3(8*b),nk=E3(4+4*b),hd=E3(2+8*b),bl=1. if .42<t<.58 else blink(t,.10,.90)); return q
    def sit(t):   # 坐下，雙手擱在膝上
        b=s_(t*2); w=s_(t); q=N.seat(t,b,w); q.update(aL=(.085,GY,.285),aR=(-.088,GY,.265),yL=12,yR=14)
        for k,s in(('L',1),('R',-1)): q['w'+k]=(s*.118,-.042+lp+.0015*b,.185); q['p'+k]=(s*.95,-.1,-.6); q['h'+k]=((-s*.22,-.16,1),(s*.15,1,.12)); q['c'+k]=.26; q['th'+k]=.2
        return q
    def kneel(t,b=0.,low=0.): return dict(hp=(0,-.350-.040*low,-.02-.155*low),hr=E3(4*low),sp=E3(4+.7*b),ch=E3(4-b),nk=E3(5),hd=E3(4),bl=blink(t,.2,.6),aL=(.072,-.552,-.350),aR=(-.072,-.552,-.350),tL=158,tR=158,oL=-6,oR=-6,mL=(.12,-.8,1.),mR=(-.12,-.8,1.),yL=2,yR=2)
    REL={}
    def wrist(q,k,q0,q1,a,key):   # 手腕改用「相對前臂」內插，避免前臂繞遠路翻一圈
        from scipy.spatial.transform import Rotation as Ro,Slerp; f,h=N.BI['fore'+k],N.BI['hand'+k]
        if key not in REL: REL[key]=Slerp([0,1],Ro.from_matrix([(lambda R:R[f].T@R[h])(N.solve(x)[3]) for x in(q0,q1)]))
        q.pop('h'+k,None); q['g'+k]=REL[key](np.clip(a,0,1)).as_matrix(); return q
    def sweat(t):   # 右手背抹額
        a=E((0,0),(.18,1),(.82,1),(1,0))(t); w=np.sin(2*np.pi*t*3)*sm(.2,.3,t)*sm(.8,.7,t); q=N.idle(t); hk=cf.get('face',0.); q['wR']=mx(q['wR'],(-.105+.030*w,.800+hk,.120),a)+A([-.10,0,.06])*4*a*(1-a)*.6; q['pR']=mx(q['pR'],(-.9,-.55,.05),a); q['hR']=hm(q['hR'],((.93,.25,.05),(-.10,.30,-.95)),a); q['cR']=q['cR']*(1-a)+.30*a; q.update(sp=E3(3*a),hd=E3(4*a+2,4*a,-6*a),bl=1. if .30<t<.72 else blink(t,.12,.9))
        if 'sweat' not in REL and 0<t: q0=N.idle(0); wrist({},'R',q0,dict(q0,sp=E3(3),wR=(-.105,.800+hk,.120),pR=(-.9,-.55,.05),hR=((.93,.25,.05),(-.10,.30,-.95))),0,'sweat')
        return wrist(q,'R',None,None,a,'sweat') if 0<t else q
    N.__dict__.update(gong=gong,sit=sit,kneel=kneel,sweat=sweat); return N
bx=lambda p,c,h,r=.002:np.linalg.norm(np.maximum(np.abs(p-np.float32(c))-np.float32(h),0),axis=-1)+np.minimum((np.abs(p-np.float32(c))-np.float32(h)).max(-1),0)-r   # 圓角方塊
def script(x,y,seed=0,cw=.0165,ch=.0125,n=4,w=.0008):   # 潦草字跡（不是真的字）：cw 行距、ch 字高；回傳濃淡與所在行、字
    from paintkit import line; c=np.round(x/cw); u=x-c*cw; r=np.floor(y/ch); v=y-(r+.5)*ch; k=c*7.3+r*3.1+seed; s=np.zeros(len(x))
    for i in range(n): a=noise(k+i*9.7,k*.7,i*2.)*6.3; o,o2=(noise(k*1.3+i*5,1.,2.)-.5)*ch*.95,(noise(k*1.7+i*3.3,7.,i*1.1)-.5)*ch*.95; d=np.abs((u-o)*np.sin(a)-(v-o2)*np.cos(a)); L=np.abs((u-o)*np.cos(a)+(v-o2)*np.sin(a)); s=np.maximum(s,line(d,w)*(L<ch*.36))
    return s,c,r
def hold(N,q,name,k='R',at=.048,f=.052,pm=.017):   # 手握柄：道具的 +y 沿拇指反方向
    o,(d,n,t)=N.grip(q,k,at,f,pm); Y=-t; q[name]=(o,np.stack([d,Y,np.cross(d,Y)],1)); return q
