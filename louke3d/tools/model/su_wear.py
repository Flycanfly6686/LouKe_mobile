# 蘇姑娘專屬：裙、袖、長髮的骨頭與物理，琵琶與凳子，動作
from su_paint import *
from posekit import *
import drape
from drape import *
from scipy.interpolate import PchipInterpolator
from scipy.spatial.transform import Rotation
NECK=.027; NECKZ=.012; PROPB=('pipa','stool')
H1,H2,HF=np.float32([0,.705,-.085]),np.float32([0,.575,-.108]),np.float32([.064,.715,.022])
drape.setup(SK_,globals(),hair=(('hairA','head',H1,'back'),('hairB','hairA',H2,'back2'),('hairL','head',HF,'front'),('hairR','head',HF*np.float32([-1,1,1]),'front')))
def weights(name,p,put):
    x,y,z=p.T
    if name in('hair','mane'):
        b=sm(-.030,-.050,z)*sm(.745,.665,y); b2=b*sm(.625,.525,y); f=sm(-.050,-.030,z)*sm(.745,.675,y)*sm(.030,.040,np.abs(x)); put('hairA',b-b2); put('hairB',b2); put('hairL',f*(x>0)); put('hairR',f*(x<=0)); put('head',1-b-f); return True
    if name=='orn': put('head',1); return True
    if name=='shirt':
        l=arm_tl(p)[:,0]; s0=sleeve0(p); arm=sm(-.035,.050,l)*sm(.03,-.015,s0-torso0(p)); arm=np.where((l>.08)&(s0<torso0(p)-.02),1,arm); cl=sm(.045,.105,np.abs(x))*sm(.51,.585,y)*(1-arm); r=1-arm-cl; nk=sm(.645,.69,y)*.3*r; r=r-nk; put('neck',nk); ch=sm(.44,.52,y); put('chest',r*ch); put('spine',r*(1-ch)); a=sm(UA-.045,UA+.045,l)
        for k,m in(('L',x>0),('R',x<=0)): put('clav'+k,cl*m); put('sup'+k,arm*m*(1-a)); put('cuff'+k,arm*m*a)
        return True
    if name in('skirt','band'): cloth_w(p,put); return True
    if name=='legs': legs_w(p,put); return True
    if name in('pipa','peg','stool'): put('stool' if name=='stool' else 'pipa',1); return True
    return False
# ---------- 道具 ----------
PW=PchipInterpolator([-.215,-.205,-.17,-.10,-.03,.04,.10,.15,.19,.36,.40,.44],[.004,.045,.096,.120,.106,.078,.048,.027,.020,.0165,.021,.018])
def pipa(p):
    x,y,z=p[...,0],p[...,1],p[...,2]; w=PW(np.clip(y,-.215,.44)).astype(np.float32); th=np.where(y<.15,.030,.013+.017*sm(.19,.15,y)); z2=np.where(z<0,z/ (1.15),z*1.); d=smax((np.abs(x)-w)*.8,np.abs(z2)-th*np.where(z<0,np.sqrt(np.clip(1-(x/np.maximum(w,.004))**2*.75,.1,1)),.35),.006); d=np.maximum(d,np.maximum(-.216-y,y-.43))
    ds=np.maximum(np.hypot(x,y-.458)-.030,np.abs(z+.004)-.011); d=np.minimum(d,smax(ds,-9,.001)); br=np.linalg.norm(np.maximum(np.abs(p-np.float32([0,-.140,.0135]))-np.float32([.038,.0065,.004]),0),axis=-1)-.0025; d=np.minimum(d,br)
    for i,yy in enumerate(np.r_[np.linspace(.055,-.055,9)]): hw=.021+.0012*i; d=np.minimum(d,np.linalg.norm(np.maximum(np.abs(p-np.float32([.004,yy,.0125]))-np.float32([hw,.0016,.0026]),0),axis=-1)-.0012)
    return d

def pegs(p):
    d=None
    for s,yy in((1,.375),(1,.415),(-1,.385),(-1,.425)): e=seg(p,(s*.012,yy,-.004),(s*.094,yy+.012*0-.028*(s>0)+.03*(s<0)*0,-.004),.0052,.0092); d=e if d is None else np.minimum(d,e)
    return d
def stool(p): r=np.hypot(p[...,0],p[...,2]); y=p[...,1]; t=np.maximum(r-.118,np.abs(y-.405)-.016)-.004; b=np.maximum(np.abs(r-np.interp(y,[0,.2,.4],[.105,.128,.105]))-.010,np.abs(y-.2)-.2); a=np.arctan2(p[...,0],p[...,2]); h=np.maximum(np.abs((a*6/(2*np.pi)*1.)%1-.5)*.12-.036,np.abs(y-.2)-.12); return np.minimum(t,np.maximum(b,-h))
def props():
    M=[('pipa',pipa,(-.14,-.24,-.05),(.14,.50,.03),.0019,26000),('peg',pegs,(-.12,.33,-.02),(.12,.45,.02),.0024,2500),('stool',stool,(-.14,-.02,-.14),(.14,.44,.14),.0050,5000)]
    wood,rim,dk=col(150,131,114),col(44,40,38),col(70,56,46)
    def pt(n,p,nn):
        x,y,z=p.T
        if n=='pipa':
            g=noise(x*70,y*5,z*9)[:,None]; w=PW(np.clip(y,-.215,.44)); fr=(nn[:,2]>.5)&(z>.004)&(y<.17)&(np.abs(x)<w-.006); c=np.where(fr[:,None],wood*(.72+.42*g),rim*(.7+.6*g)); ink=fr*line(np.abs(x)-w+.0075,.0022)*.9+fr*(ridge(noise(x*45,y*3.5,4.))>.955)*.16; br=(np.abs(x)<.042)&(np.abs(y+.140)<.010)&(z>.0135); ff=(z>.0125)&(np.abs(x-.004)<.036)&(y<.058)&(y>-.058)&(nn[:,2]<.98)|(z>.0140)&(y<.06)&(y>-.06); c=np.where((br|ff)[:,None],dk*(.8+.5*g),c)
            nk=(y>.17)&(y<.37)&(nn[:,2]>.5); c=np.where(nk[:,None],dk*(.8+.4*g),c); ink=ink+nk*line((y*28)%1-.5,.06)*.5
            for xs in(-.0105,-.0035,.0035,.0105): xx=xs*np.interp(y,[-.14,.37],[1.5,.8]); on=(z>.002)&(nn[:,2]>.4)&(y>-.140)&(y<.375); c=c+(np.float32([.72,.76,.80])-c)*(on*line(x-xx,.0010)*.85)[:,None]; ink=ink+on*line(x-xx-.0022,.0010)*.4
            r=np.hypot(x,y-.458); ds=(r<.034)&(y>.43); a=np.arctan2(y-.458,x); c=np.where((ds&(r<.024)&(z>.004))[:,None],col(188,166,142)*(.75+.35*np.abs(np.cos(a*2.5)))[:,None],c); ink=ink+ds*line(r-.0245,.0016)*.9; return c*(1-np.clip(ink,0,.92)[:,None])*(.45+.55*ao(p,nn,[pipa]))
        g=noise(x*14,y*80,z*80)[:,None]; c=(rim*1.25 if n=='peg' else col(74,54,42))*(.6+.7*g); return c*(.4+.6*ao(p,nn,[dict(peg=pegs,stool=stool)[n]]))
    with np.errstate(all='ignore'): return atlas([(k,*mesh(f,a,b,r,n),1.) for k,f,a,b,r,n in M],1024,pt),['pipa','peg','stool']
# ---------- 動作 ----------
def moves(g):
    K_,E,s_,GY,blink,solve,foot,gait,BI=[g[k] for k in('K','E','s_','GY','blink','solve','foot','gait','BI')]; A=np.array
    st=lambda **k:dict(aL=(.056,GY,-.010),aR=(-.056,GY,-.018),yL=8,yR=9,**k); mx=lambda a,b,k:A(a,float)*(1-k)+A(b,float)*k
    def hm(a,b,k):   # 手掌朝向的球面內插，避免翻腕時瞬間翻轉
        F=[]
        for d,n in(a,b): d=A(d,float); d=d/np.linalg.norm(d); n=A(n,float); n=n-d*(n@d); n=n/np.linalg.norm(n); F.append(np.stack([d,n,np.cross(d,n)],1))
        v=Rotation.from_matrix(F[1]@F[0].T).as_rotvec(); M=Rotation.from_rotvec(v*float(k)).as_matrix()@F[0]; return M[:,0],M[:,1]
    def clasp(q,b=0.,z=0.,y=0.):   # 雙手交疊在腹前
        q.update(wL=(.050,.392+y+b,.158+z),wR=(-.050,.384+y+b,.166+z),pL=(.75,-.55,-.25),pR=(-.75,-.55,-.25),hL=((-.86,-.26,.18),(.10,.50,.85)),hR=((.86,-.20,.12),(-.10,.45,.88)),cL=.32,cR=.30,thL=.2,thR=.2); return q
    def idle(t): b=s_(t*2); w=s_(t); q=st(hp=(.006*w,-.004+.0012*b,0),hr=E3(0,1.*w,-.8*w),sp=E3(.8*b,0,.7*w),ch=E3(-.8*b,0,.5*w),nk=E3(4),hd=E3(3+.6*b,6*K_((0,0),(.2,.1),(.35,1.),(.55,.9),(.7,-.4),(.85,-.3))(t),3+1.5*w),bl=blink(t,.12,.45,.48,.80)); return clasp(q,.0015*b)
    def walk(t): q=gait(t,.165,.62,.030,1.5,0,.006,.016,.2,push=24,arms=False); q['hr']=E3(1,5*s_(t,.25),-2*s_(t)); q['nk']=E3(3); q['hd']=E3(3,0,1.2*s_(t)); c=s_(t,.25); q['ch']=E3(0,-4*c,0); return clasp(q,.003*np.cos(4*np.pi*t))
    def run(t):
        q=gait(t,.215,.40,.10,10,.55,-.016,.034,.75,push=42); c=s_(t,.25)
        for k,s,o in(('L',1,-1),('R',-1,1)): q['w'+k]=(s*.150,.395+.035*o*c,.13+.075*o*c); q['p'+k]=(s*.8,-.5,-.5); q['h'+k]=((-s*.45,.10,.9),(s*.75,.45,.35)); q['c'+k]=.75
        return q
    def wave(t):
        a=E((0,0),(.21,1),(.79,1),(1,0))(t); w=np.sin(2*np.pi*t*4)*sm(.18,.27,t)*sm(.82,.73,t); q=idle(t); q['wR']=mx(q['wR'],(-.235+.012*w,.735,.115),a)+A([-.10,-.02,.05])*4*a*(1-a)*.6; q['pR']=mx(q['pR'],(-.6,-.9,-.1),a); q['hR']=hm(q['hR'],((-.05+.42*w,1,.10),(-.12,.05,-1)),a); q['cR']=.30-.24*a; q['hd']=E3(1,-7*a,-5*a+2); q['bl']=blink(t,.3,.62); return q
    def bow(t):    # 萬福禮：手疊右腰，屈膝低頭
        a=E((0,0),(.18,1),(.82,1),(1,0))(t); b=E((0,0),(.16,0),(.42,1),(.60,1),(.84,0),(1,0))(t); q=idle(0); q.update(hp=(0,-.004-.085*b,-.012*b),hr=E3(3*b,-6*a),sp=E3(5*b),ch=E3(4*b),nk=E3(4+8*b),hd=E3(3+9*b,4*a,3),bl=1. if .42<t<.60 else blink(t,.08,.92),aR=(-.050,GY+.012*b,-.018-.055*b),tR=16*b,oR=-14*b); y=-.085*b
        for k,s,e in(('L',1,(-.045,.375,.158)),('R',-1,(-.118,.362,.140))): q['w'+k]=mx(q['w'+k],A(e)+[0,y-.01*b,.03*b],a)
        q['hL']=hm(((-.86,-.26,.18),(.10,.50,.85)),((-.93,-.12,.12),(.05,.35,.93)),a); q['hR']=hm(((.86,-.20,.12),(-.10,.45,.88)),((.80,-.02,.42),(-.35,.40,.85)),a); return q
    TL=np.radians(-21.); RP=lambda t=TL,y=0.,x=0.:ry(y)@rx(x)@rz(t)
    def hold(q,o,Rb,sl=0.,sm_=0.,cu=.35):
        q['pipa']=(o,Rb); at=lambda x,y,z:A(o)+Rb@A([x,y,z]); d=lambda *v:Rb@A(v)
        q.update(wL=at(.062,.150+sl,.030),pL=(.75,-.75,-.05),hL=(d(-.72,.62,.18),d(.42,.30,.86)),cL=.20+cu*.22,thL=.35,wR=at(-.092+.010*sm_,-.045-.018*sm_,.050),pR=(-.85,-.55,-.05),hR=(d(.93,.10-.22*sm_,-.12),d(-.05,.25,.96)),cR=.07+.12*(sm_*.5+.5),thR=.1); return q
    def pipa_(t): q=idle(t); b=s_(t*2); q['hd']=E3(8,-9+4*s_(t),7); q['nk']=E3(5); return hold(q,(.006,.402+.0015*b,.158),RP())
    def seat(t,b,w): return dict(hp=(0,.405-.6+.082-.20+.022,-.02),hr=E3(-3),sp=E3(3+.7*b),ch=E3(2-b),nk=E3(4),hd=E3(4+.6*b,7*w,2),bl=blink(t,.2,.62,.65),aL=(.060,GY,.290),aR=(-.060,GY,.268),yL=6,yR=6,stool=((0,-.6,-.03),np.eye(3)))
    def sit(t): b=s_(t*2); q=seat(t,b,s_(t)); y=-.300; q.update(wL=(.058,.325+y,.180),wR=(-.058,.318+y,.188),pL=(.8,-.35,-.5),pR=(-.8,-.35,-.5),hL=((-.86,-.10,.36),(.05,.92,.36)),hR=((.86,-.06,.32),(-.05,.92,.36)),cL=.28,cR=.26); return q
    def play(t):
        b=s_(t*2); w=s_(t); q=seat(t,b,w); q['sp']=E3(5+.7*b,2*w,2*w); q['hd']=E3(11+2*s_(t*2,.2),-10+5*w,8+2*w); q['bl']=1. if .52<t<.72 else blink(t,.2); p=np.sin(2*np.pi*t*8)*(.55+.45*np.sin(2*np.pi*t*2)); sl=E((0,0),(.12,0),(.20,-.035),(.42,-.035),(.50,.012),(.70,.012),(.78,-.05),(.90,-.05),(1,0))(t); return hold(q,(.0,.150,.185),RP(np.radians(-30.),0.,np.radians(-8.)),sl,p,.35+.4*np.sin(2*np.pi*t*6))
    def dance(t):  # 起舞：先左右揮袖，再轉一圈
        tr=E((0,0),(.42,0),(.80,1),(1,1))(t); yw=2*np.pi*tr; Q=ry(yw); w=np.sin(2*np.pi*t/.42) if t<.42 else 0.; w*=sm(0,.06,t); up=E((0,0),(.44,0),(.56,1),(.70,1),(.86,0),(1,0))(t); lift=.028*np.sin(np.pi*tr)**.5*1. if 0<tr<1 else 0; q=dict(hp=(.030*w,-.012+lift-.01*abs(w),0),hr=E3(0,np.degrees(yw)+10*w,-3*w),sp=E3(-3*up,6*w,-7*w),ch=E3(-5*up,6*w,-7*w),nk=E3(2),hd=E3(2-7*up,-9*w,9*w+5*up),bl=blink(t,.25,.5,.9))
        for k,s in(('L',1),('R',-1)): f=Q@A([s*.056,0,-.014]); q['a'+k]=(f[0],GY+(.045*abs(np.sin(2*np.pi*tr*2+(0 if s>0 else np.pi/2)))+lift)*(0<tr<1),f[2]); q['y'+k]=8+s*np.degrees(yw); q['t'+k]=24*(4*tr*(1-tr))**.5
        base=idle(0); c=ry(np.radians(10*w)); hv=ry(yw)
        for k,s in(('L',1),('R',-1)):
            z=s*w; r0=A(base['w'+k],float); ra=A([s*(.30+.06*max(z,0)),.56+.20*z,.17-.02*z]); rb=A([s*.27,.86,.04]) if s>0 else A([s*.375,.60,.10]); m=E((0,0),(.12,1),(.86,1),(1,0))(t); r=(ra*(1-up)+rb*up)*m+r0*(1-m); q['w'+k]=hv@r+[0,lift,0]; q['p'+k]=hv@(A([s*.6,-.8,-.25])*(1-up)+A([s*.9,-.35,-.35])*up); h1=hm(((s*.80,.35+.5*z,.35),(-s*.25,.85,.35)),((-s*.35,.92,.1),(s*.75,.35,.45)) if s>0 else ((s*.95,.22,.15),(-s*.2,.95,.2)),up); h1=hm(base['h'+k],h1,m); q['h'+k]=(hv@h1[0],hv@h1[1]); q['c'+k]=.30-.14*m; q['th'+k]=.35
        return q
    def cry(t):    # 拭淚
        a=E((0,0),(.16,1),(.84,1),(1,0))(t); sb=np.sin(2*np.pi*t*7)*sm(.2,.3,t)*sm(.82,.72,t); q=idle(t); q.update(sp=E3(5*a+.5*sb),ch=E3(6*a+.9*sb),nk=E3(4+9*a),hd=E3(3+9*a+.6*sb,-5*a,3+5*a),bl=1. if .22<t<.78 else blink(t,.1,.92)); w=.012*np.sin(2*np.pi*t*3)*a; q['wR']=mx(q['wR'],(-.078+w,.655,.165),a)+A([-.05,0,.05])*4*a*(1-a)*.6; q['pR']=mx(q['pR'],(-.55,-.85,.10),a); q['hR']=hm(q['hR'],((.42,.90,.06),(-.45,.10,.90)),a); q['cR']=.30+.18*a; q['wL']=mx(q['wL'],(-.012,.415,.170),a); return q
    return [('idle',idle,5.),('walk',walk,1.12),('run',run,.70),('wave',wave,3.),('bow',bow,3.8),('hold',pipa_,5.),('play',play,4.),('sit',sit,5.),('dance',dance,5.2),('cry',cry,4.6)]
