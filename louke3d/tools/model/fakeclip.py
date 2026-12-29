# 畫皮的動作：peel 撕下臉皮（一次）、hold 拎著臉皮（循環）、lurk 垂手歪頭（循環）→ models/fake/ID.bin
# 用法：python fakeclip.py 角色
import sys,json
from moves import *
IDLE=next(f for n,f,_ in MOVES if n=='idle'); FPS=15; HI=BI['head']; nrm=lambda v:np.asarray(v,float)/max(np.linalg.norm(v),1e-9)
def base():   # 待機的第一格，手臂改寫成手腕位置，好跟後面的動作內插
    q=dict(IDLE(0)); r=solve(q); R,P=r[3],r[4]
    for s,k in((1,'L'),(-1,'R')):
        A,El,Wr=P[BI['arm'+k]],P[BI['fore'+k]],P[BI['hand'+k]]; Rh=R[BI['hand'+k]]; d=nrm(Wr-A); po=(El-A)-d*((El-A)@d); [q.pop(a+k,None) for a in 'ufg']; q['w'+k]=Wr.copy(); q['p'+k]=nrm(po) if np.linalg.norm(po)>.01 else np.array([s*.5,-.5,-.6]); q['h'+k]=(Rh@MX(AD,s).astype(float),Rh@MX(HN,s).astype(float)); q.setdefault('c'+k,.18); q.setdefault('th'+k,q['c'+k])
    return q
FLOOR=GY-.064   # 鞋底
Q0=base(); ONE_=any(b in Q0 for b in('baby',))   # 抱著孩子的那隻手不動
def turn_(h0,h1,a):   # 手掌方向走最短的旋轉，不會中途翻面
    if a<=0: return h0
    from scipy.spatial.transform import Rotation as Ro; F0,F1=[np.asarray(fr(np.array(x,float),np.array(y,float))) for x,y in(h0,h1)]; M=Ro.from_rotvec(Ro.from_matrix(F1@F0.T).as_rotvec()*a).as_matrix(); return tuple(M@nrm(v) for v in h0)
def arm(q,k,w,p,h,c,th,a,out=.0):
    s=1 if k=='L' else -1; q['w'+k]=np.array(q['w'+k])*(1-a)+np.array(w,float)*a+np.array([s*out,0,out*1.2])*4*a*(1-a); q['p'+k]=nrm(np.array(q['p'+k])*(1-a)+nrm(p)*a); q['h'+k]=turn_(q['h'+k],h,a); q['c'+k]=q['c'+k]*(1-a)+c*a; q['th'+k]=q['th'+k]*(1-a)+th*a
TIP=float(np.linalg.norm(FP['middle'][-1]))*.90 if 'middle' in FP else .095
def face(q,p):   # 臉上的點 → 現在的世界位置
    r=solve(q); return r[4][HI]+r[3][HI]@(HPIV+(np.array(p,float)-HPIV)*HEADK-BP[HI])
import paintkit; EY_=float(paintkit.K.eye[1]); YT,YB=EY_+.058,EY_-.092; ZF=.082   # 額頭抓的高度、下巴、臉面深度
def posture(q,hun,tilt,pit,yaw=0.,b=0.): q['sp']=q.get('sp',np.eye(3))@E3(14*hun+b); q['ch']=q.get('ch',np.eye(3))@E3(12*hun-b); q['nk']=q.get('nk',np.eye(3))@E3(-7*hun+pit*.4,yaw*.3,tilt*.35); q['hd']=q.get('hd',np.eye(3))@E3(-13*hun+pit*.6,yaw*.7,tilt*.65)
HOLD=dict(w=(-.185,.560,.215),p=(-.75,-.65,-.1),h=((.10,.34,.93),(-.35,.90,-.25)),c=.78,th=.7)
def tail(q,a):   # 右手拎著、左手垂下
    arm(q,'R',HOLD['w'],HOLD['p'],HOLD['h'],HOLD['c'],HOLD['th'],a)
    if not ONE_: arm(q,'L',(.185,.215,.075),(.6,-.2,-.75),((.05,-.96,.28),(.80,.05,.55)),.62,.4,a)
LP=5.6
def drop(q,x):   # 懷裡的包袱：一鬆手就掉到腳邊
    if 'bag' not in q: return q
    O,R=q['bag']; O=np.array(O,float); fl=FLOOR+.086*1.0; t=max(0.,x-.35); y=O[1]-3.4*t*t; T=np.sqrt(max(O[1]-fl,0)/3.4); k=min(t/T,1.); u=max(0.,t-T); y=max(y,fl) if t<T else fl+.035*np.sin(np.pi*min(u/.22,1.)); q['bag']=(np.array([O[0]+(.075-O[0])*k,y,O[2]+(.335-O[2])*k]),R@E3(-10*k,26*k,-13*k)); return q
def peel(t):
    x=t*LP; q=dict(Q0); jerk=E((0,0),(.25,0),(.40,1),(1.0,1),(1.25,-.7),(2.3,-.5),(3.4,.2),(4.2,1.),(5.6,1.))(x); up=E((0,0),(.95,0),(1.75,1),(9,1))(x); dig=E((0,0),(1.75,0),(2.2,1),(9,1))(x); pl=E((0,0),(2.35,0),(3.55,1),(9,1))(x); off=E((0,0),(3.5,0),(4.05,1),(9,1))(x); end=E((0,0),(4.0,0),(4.85,1),(9,1))(x); back=E((0,0),(2.3,0),(2.9,1),(3.6,.7),(4.2,0),(9,0))(x); shk=np.sin(x*31)*.9*sm(2.25,2.5,x)*sm(3.6,3.3,x)
    posture(q,.9*sm(3.4,4.6,x),13*jerk+shk,-13*back+5*sm(3.8,4.6,x)-3*sm(.3,.5,x)*sm(1.2,.9,x),6*jerk); q['bl']=0.
    if up>0:
        y=YT+(YB-YT)*pl; bz=.008+.030*np.sin(np.pi*pl)+.012*pl
        for k,s in(('L',1),('R',-1)):
            if k=='L' and ONE_: continue
            tp=face(q,(s*(.040-.012*pl),y,ZF+bz-.010*(1-pl))); d=nrm(np.array([-s*.42,.74,-.52])*(1-pl)+np.array([-s*.50,.52,-.69])*pl); w=tp-d*TIP; w=w*(1-off)+np.array([s*.055-.045,.560,.300])*off; n=np.array([s*.30,.45,.84])
            arm(q,k,w,(s*.85,-.45+.25*up,.05),(nrm(d*(1-off)+np.array([-s*.3,.35,.88])*off),n),.20+.42*dig+.1*pl,.3+.4*dig,up,.05)
    tail(q,end); return drop(q,x)
def hold(t):
    q=dict(Q0); b=np.sin(2*np.pi*t*2); w=np.sin(2*np.pi*t); tw=np.exp(-((t-.42)/.012)**2)-np.exp(-((t-.47)/.02)**2); posture(q,.9,13+3*w+9*tw,5+1.2*b,6+4*w-6*tw,.8*b); q['bl']=0.; tail(q,1.); q['wR']=np.array(q['wR'])+[.004*w,.004*b,0]; return drop(q,9)
def lurk(t):
    q=dict(Q0); b=np.sin(2*np.pi*t*2); w=np.sin(2*np.pi*t); tw=np.exp(-((t-.30)/.012)**2)-np.exp(-((t-.35)/.02)**2)+.8*np.exp(-((t-.74)/.012)**2); posture(q,1.15,-15-4*w+10*tw,4+1.5*b,-8*w+8*tw,1.*b); q['bl']=0.
    for k,s in(('L',1),('R',-1)):
        if k=='L' and ONE_: continue
        arm(q,k,(s*(.165+.006*w),.235+.006*b,.120),(s*.6,-.1,-.8),((-s*.05,-.90,.43),(s*.55,.30,.78)),.50+.10*np.sin(2*np.pi*t*3+s),.35,1.)
    return drop(q,9)
if __name__=='__main__':
    out=[];data=[];off=0; par=np.array(PAR); T0=(BP-np.where(par[:,None]>=0,BP[par],0)).astype(np.float32)*S0; T0[0]=0; first=None
    for nm,f,L,loop in(('peel',peel,LP,0),('hold',hold,4.,1),('lurk',lurk,5.,1)):
        fs=clip(f,L); fs=fs[::2]; n=len(fs); Q=np.stack([qmat(x[0]) for x in fs]); TT=np.stack([x[1] for x in fs]).astype(np.float32)*S0; SS=np.stack([x[2] for x in fs]).astype(np.float32); sg=np.sign((Q[1:]*Q[:-1]).sum(-1)); sg[sg==0]=1; Q[1:]*=np.cumprod(sg,0)[...,None].astype(np.float32); tr=[]
        def add(b,p,v,k):
            global off
            c=np.abs(v-v[:1]).max()<4e-5; v=v[:1] if c else v; a=np.clip(np.round(v*k),-32768,32767).astype('<i2'); tr.append([b,p,len(v),off]); data.append(a.tobytes()); off+=a.size
        for i,b in enumerate(BN):
            if i==0: continue
            if np.abs(np.abs(Q[:,i,3])-1).max()>1e-6: add(b,'q',Q[:,i],32767)
            if b in('hips','lidL','lidR') or b[:2]=='sk' or b in PROPB and SS[:,i].max()>.5: add(b,'t',TT[:,i],8192)
            if b in PROPB and SS[:,i].max()>.5: add(b,'s',SS[:,i,None],8192)
        out.append(dict(name=nm,L=L,n=n,loop=loop,tr=tr)); seam=np.abs(Q[0]-Q[-1]).max() if loop else -1; print(CHAR,nm,n,'格 軌',len(tr),'接縫 %.4f'%seam,'最大跳動 %.0f°'%np.degrees(2*np.arccos(np.clip(np.abs((Q[1:]*Q[:-1]).sum(-1)),0,1))).max(),BN[int(np.arccos(np.clip(np.abs((Q[1:]*Q[:-1]).sum(-1)),0,1)).max(0).argmax())])
    h=json.dumps(out,separators=(',',':')).encode(); h+=b' '*(-(len(h)+4)%4); p=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../models/fake/',CHAR+'.bin'); open(p,'wb').write(np.uint32(len(h)).tobytes()+h+b''.join(data)); print(CHAR,os.path.getsize(p)//1024,'KB')
