# 女裝角色共用的骨頭權重、凳子等道具與基本動作
import numpy as np, drape
from gown_paint import *
import gown
from posekit import *
from drape import cloth_w,legs_w
from scipy.spatial.transform import Rotation
H1,H2,HF=np.float32([0,.705,-.085]),np.float32([0,.575,-.108]),np.float32([.064,.715,.022])
def setup(g,hair=(),worn=(),wide=True,props=('stool',),head=(),rigid={},own=None,**cfg):
    """hair：(骨名,父骨,位置,擺法)；wide 寬袖（袖底朝下的滾轉骨）；head 跟著頭的零件；rigid {零件: 骨頭}"""
    global G_; G_=SimpleNamespace(hair=hair,wide=wide,head=set(head)|{'cap','bun','orn'},rigid=rigid,own=own,g=g,cfg=cfg); drape.setup(gown.SK_,g,yc=max(gown.S.hem+.003,-.585),sleeves=wide,hair=hair,worn=worn); g.update(NECK=.027,NECKZ=.012,PROPB=props,weights=weights)
def torso_w(p,put,arm=0.):   # 披在上身的東西：肩、頸、胸、腰，再往下交給裙骨
    x,y,z=p.T; cl=sm(.045,.105,np.abs(x))*sm(.51,.585,y)*(1-arm); r=1-arm-cl; nk=sm(.645,.69,y)*.3*r; r=r-nk; put('neck',nk); cloth_w(p,lambda b,v:put(b,v*r),.42,.52)
    for k,m in(('L',x>0),('R',x<=0)): put('clav'+k,cl*m)
def weights(name,p,put):
    x,y,z=p.T
    if G_.own and G_.own(name,p,put): return True
    if name=='hair':
        if 'HW' not in G_.g: G_.g['hair']()
        for k,w in G_.g['HW'].items(): put(k,w)
        return True
    if name=='mane': b=sm(.745,.665,y); b2=b*sm(.625,.525,y); put('hairA',b-b2); put('hairB',b2); put('head',1-b); return True
    if name in G_.rigid: put(G_.rigid[name],1); return True
    if name in G_.head: put('head',1); return True
    if name=='shirt':
        l=arm_tl(p)[:,0]; s0=sleeve0(p); arm=sm(-.035,.050,l)*sm(.03,-.015,s0-torso0(p)); arm=np.where((l>.08)&(s0<torso0(p)-.02),1,arm); torso_w(p,put,arm); a=sm(UA-.045,UA+.045,l); u,c=('sup','cuff') if G_.wide else('arm','fore')
        for k,m in(('L',x>0),('R',x<=0)): put(u+k,arm*m*(1-a)); put(c+k,arm*m*a)
        return True
    if name=='bracer':
        l=arm_tl(p)[:,0]; tw=np.clip((l-UA-.02)/(FA-.04),0,1)
        for k,m in(('L',x>0),('R',x<=0)): put('fore'+k,m*(1-tw)); put('twist'+k,m*tw)
        return True
    if name in('skirt','belt'): cloth_w(p,put); return True
    if name=='legs': legs_w(p,put); return True
    return False
# ---------- 道具 ----------
def stool(p): r=np.hypot(p[...,0],p[...,2]); y=p[...,1]; t=np.maximum(r-.118,np.abs(y-.405)-.016)-.004; b=np.maximum(np.abs(r-np.interp(y,[0,.2,.4],[.105,.128,.105]))-.010,np.abs(y-.2)-.2); a=np.arctan2(p[...,0],p[...,2]); h=np.maximum(np.abs((a*6/(2*np.pi)*1.)%1-.5)*.12-.036,np.abs(y-.2)-.12); return np.minimum(t,np.maximum(b,-h))
STOOL=('stool',stool,(-.14,-.02,-.14),(.14,.44,.14),.0050,5000)
def broom(p): h=seg(p,(0,-.02,0),(0,.86,0),.0085,.0075); y=p[...,1]; w=np.interp(y,[-.27,-.02,.04],[.075,.028,.012]).astype(np.float32); a=np.arctan2(p[...,0],p[...,2]); b=np.maximum(np.hypot(p[...,0],p[...,2]*1.9)-w-.004*np.sin(a*11+y*8),np.maximum(-.27+.012*np.sin(a*17)-y,y-.045))*.7; return np.minimum(h,b)
box=lambda p,c,h,r=.001:np.linalg.norm(np.maximum(np.abs(p-np.float32(c))-np.float32(h),0),axis=-1)+np.minimum((np.abs(p-np.float32(c))-np.float32(h)).max(-1),0)-r
def make(M,pt,own):   # M：(名稱, SDF, 下界, 上界, 解析度, 面數)；own：各零件掛哪根骨頭
    M=list(M)+[STOOL]; f={m[0]:m[1] for m in M}; pp=lambda n,p,nn:wood(col(74,54,42),p,nn,stool,.8) if n=='stool' else pt(n,p,nn,f[n])
    with np.errstate(all='ignore'): return atlas([(k,*mesh(fn,a,b,r,n),1.) for k,fn,a,b,r,n in M],1024,pp),list(own)+['stool']
# ---------- 動作 ----------
def basics(g):
    """回傳共用的小工具與基本動作；角色檔再挑選、改寫"""
    N=SimpleNamespace(**{k:g[k] for k in('K','E','s_','GY','blink','solve','foot','gait','BI')}); A=N.A=np.array; K_,E,s_,GY,blink,gait=N.K,N.E,N.s_,N.GY,N.blink,N.gait; dz=G_.cfg.get('dz',0.); st_=G_.cfg.get('stance',.056)
    N.st=st=lambda **k:dict(aL=(st_,GY,-.010),aR=(-st_,GY,-.018),yL=8,yR=9,**k); N.mx=mx=lambda a,b,k:A(a,float)*(1-k)+A(b,float)*k
    def hm(a,b,k):   # 手掌朝向的球面內插
        F=[]
        for d,n in(a,b): d=A(d,float); d=d/np.linalg.norm(d); n=A(n,float); n=n-d*(n@d); n=n/np.linalg.norm(n); F.append(np.stack([d,n,np.cross(d,n)],1))
        v=Rotation.from_matrix(F[1]@F[0].T).as_rotvec(); M=Rotation.from_rotvec(v*float(k)).as_matrix()@F[0]; return M[:,0],M[:,1]
    def lerp(q,r,k,keys=None):   # 兩個姿勢之間內插（手、腳、手指）；中途手往外繞
        for s,c in((1,'L'),(-1,'R')):
            if 'w'+c in r and 'w'+c in q: q['w'+c]=mx(q['w'+c],r['w'+c],k)+A([s*.03,0,.05])*4*k*(1-k)*.6; q['p'+c]=mx(q['p'+c],r['p'+c],k); q['h'+c]=hm(q['h'+c],r['h'+c],k); q['c'+c]=q.get('c'+c,.18)*(1-k)+r.get('c'+c,.18)*k; q['th'+c]=q.get('th'+c,.2)*(1-k)+r.get('th'+c,.2)*k
        return q
    def clasp(q,b=0.,y=0.,z=0.): q.update(wL=(.050,.392+y+b,.158+dz+z),wR=(-.050,.384+y+b,.166+dz+z),pL=(.75,-.55,-.25),pR=(-.75,-.55,-.25),hL=((-.86,-.26,.18),(.10,.50,.85)),hR=((.86,-.20,.12),(-.10,.45,.88)),cL=.32,cR=.30,thL=.2,thR=.2); return q
    def hang(q,b=0.,o=0.,c=.34):   # 雙手自然垂在身側
        w=G_.cfg.get('hw_',.0)
        for k,s in(('L',1),('R',-1)): q['w'+k]=(s*(SH[0]+.066+w+o),SH[1]-.95*(UA+FA)+b,.020); q['p'+k]=(s*.12,-.1,-1.); q['h'+k]=((-s*.05,-1,.16),(s*.95,-.05,.25)); q['c'+k]=c; q['th'+k]=.25
        return q
    rest=hang if G_.cfg.get('arms')=='down' else clasp; N.rest=rest
    def idle(t,hands=None): b=s_(t*2); w=s_(t); q=st(hp=(.006*w,-.004+.0012*b,0),hr=E3(0,1.*w,-.8*w),sp=E3(.8*b,0,.7*w),ch=E3(-.8*b,0,.5*w),nk=E3(4),hd=E3(G_.cfg.get('nod',3)+.6*b,6*K_((0,0),(.2,.1),(.35,1.),(.55,.9),(.7,-.4),(.85,-.3))(t),G_.cfg.get('tilt',2)+1.5*w),bl=blink(t,.12,.45,.48,.80)); return (hands or rest)(q,.0015*b)
    def swing(q,t,a,el):   # 走跑時擺手
        c=s_(t,.25); w=G_.cfg.get('hw_',.0)
        for k,s,o in(('L',1,-1),('R',-1,1)): f=o*c*a; q['w'+k]=(s*(SH[0]+.066+w-.03*el-.012*abs(f)/max(a,1e-3)),SH[1]-.94*(UA+FA)+.19*el+.10*abs(f)+.10*max(f,0),.030+.09*el+f); q['p'+k]=(s*(.12+.2*el),-.1,-1); q['h'+k]=((-s*(.05+.25*el),-1+el*1.1,.25+f*2+el*.8),(s*.95,-.05+.2*el,.15)); q['c'+k]=.40+.35*el; q['th'+k]=.35
        return q
    def walk(t):
        dn=G_.cfg.get('arms')=='down' or G_.cfg.get('swing'); q=gait(t,G_.cfg.get('A',.165),.62,.030,1.5,0,.006,.016,.2,push=24,arms=False); q['hr']=E3(1,5*s_(t,.25),-2*s_(t)); q['nk']=E3(3); q['hd']=E3(G_.cfg.get('nod',3),0,1.2*s_(t)); c=s_(t,.25); q['ch']=E3(0,-4*c,0); return swing(q,t,.095,0.) if dn else clasp(q,.003*np.cos(4*np.pi*t))
    def run(t): q=gait(t,G_.cfg.get('B',.215),.40,.10,10,.55,-.016,.034,.75,push=42); [q.pop(k+s,0) for k in'uf' for s in'LR']; return swing(q,t,.085,1.)
    def wave(t):
        a=E((0,0),(.21,1),(.79,1),(1,0))(t); w=np.sin(2*np.pi*t*4)*sm(.18,.27,t)*sm(.82,.73,t); q=idle(t); q['wR']=mx(q['wR'],(-.235-G_.cfg.get('hw_',0)*.5+.012*w,.735,.115),a)+A([-.10,-.02,.05])*4*a*(1-a)*.6; q['pR']=mx(q['pR'],(-.6,-.9,-.1),a); q['hR']=hm(q['hR'],((-.05+.42*w,1,.10),(-.12,.05,-1)),a); q['cR']=.30-.24*a; q['hd']=E3(1,-7*a,-5*a+2); q['bl']=blink(t,.3,.62); return q
    def bow(t):    # 萬福禮
        a=E((0,0),(.18,1),(.82,1),(1,0))(t); b=E((0,0),(.16,0),(.42,1),(.60,1),(.84,0),(1,0))(t); q=idle(0); q.update(hp=(0,-.004-.085*b,-.012*b),hr=E3(3*b,-6*a),sp=E3(5*b),ch=E3(4*b),nk=E3(4+8*b),hd=E3(3+9*b,4*a,3),bl=1. if .42<t<.60 else blink(t,.08,.92),aR=(-st_+.006,GY+.012*b,-.018-.055*b),tR=16*b,oR=-14*b); y=-.085*b
        for k,s,e in(('L',1,(-.045,.375,.158+dz)),('R',-1,(-.118,.362,.140+dz))): q['w'+k]=mx(q['w'+k],A(e)+[0,y-.01*b,.03*b],a)
        q['hL']=hm(((-.86,-.26,.18),(.10,.50,.85)),((-.93,-.12,.12),(.05,.35,.93)),a); q['hR']=hm(((.86,-.20,.12),(-.10,.45,.88)),((.80,-.02,.42),(-.35,.40,.85)),a); return q
    def seat(t,b=0.,w=0.): return dict(hp=(0,.405-.6+.082-.20+.022+G_.cfg.get('seat',0.),-.02),hr=E3(-3),sp=E3(3+.7*b),ch=E3(2-b),nk=E3(4),hd=E3(4+.6*b,7*w,2),bl=blink(t,.2,.62,.65),aL=(.060,GY,.290),aR=(-.060,GY,.268),yL=6,yR=6,stool=((0,-.6,G_.cfg.get('stz',-.03)),np.eye(3)))
    def sit(t): b=s_(t*2); q=seat(t,b,s_(t)); y=-.300; zz=G_.cfg.get('lap',0.); q.update(wL=(.058,.325+y+zz,.180+max(dz,0)),wR=(-.058,.318+y+zz,.188+max(dz,0)),pL=(.8,-.35,-.5),pR=(-.8,-.35,-.5),hL=((-.86,-.10,.36),(.05,.92,.36)),hR=((.86,-.06,.32),(-.05,.92,.36)),cL=.28,cR=.26); return q
    def cry(t):
        a=E((0,0),(.16,1),(.84,1),(1,0))(t); sb=np.sin(2*np.pi*t*7)*sm(.2,.3,t)*sm(.82,.72,t); q=idle(t); q.update(sp=E3(5*a+.5*sb),ch=E3(6*a+.9*sb),nk=E3(4+9*a),hd=E3(3+9*a+.6*sb,-5*a,3+5*a),bl=1. if .22<t<.78 else blink(t,.1,.92)); w=.012*np.sin(2*np.pi*t*3)*a; q['wR']=mx(q['wR'],(-.078+w,.655,.165),a)+A([-.05,0,.05])*4*a*(1-a)*.6; q['pR']=mx(q['pR'],(-.55,-.85,.10),a); q['hR']=hm(q['hR'],((.42,.90,.06),(-.45,.10,.90)),a); q['cR']=.30+.18*a; q['wL']=mx(q['wL'],(-.012,.415,.170+dz),a); return q
    def thumb(k,h):   # 手的三軸：指向 d、手背 n、拇指側 t
        d=A(h[0],float); d=d/np.linalg.norm(d); n=A(h[1],float); n=n-d*(n@d); n=n/np.linalg.norm(n); return d,n,np.cross(d,n)*(1 if k=='L' else -1)
    def grip(q,k,at=.0,f=.050,pm=.020):   # 握住一根柄：回傳（握點沿拇指方向移 at 的位置, 三軸）
        d,n,t=thumb(k,q['h'+k]); return A(q['w'+k],float)+d*f-n*pm+t*at,(d,n,t)
    N.__dict__.update(hm=hm,lerp=lerp,clasp=clasp,hang=hang,idle=idle,walk=walk,run=run,wave=wave,bow=bow,seat=seat,sit=sit,cry=cry,swing=swing,thumb=thumb,grip=grip,dz=dz); return N
