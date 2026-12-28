# 黑子：四足的骨架、塑形、上色、動作自成一套。用法：python dog.py ../../models/heizi.glb
# 臉朝 +z、腳踩 y=0、單位公尺
import sys,os,time; from sculpt import *; from paintkit import col,ao,line; import paintkit
from scipy.spatial.transform import Rotation as Ro; from scipy.ndimage import gaussian_filter1d
ax=lambda p:np.stack([np.abs(p[...,0]),p[...,1],p[...,2]],-1)
# ---------- 骨頭（綁定姿勢） ----------
L=lambda v,s:(v[0]*s,v[1],v[2])
SHO,ELB,WRI,PAW,TOE=(.050,.405,.185),(.062,.285,.140),(.062,.125,.160),(.062,.040,.170),(.062,.018,.215)
HIP,KNE,HOC,FOO,FTO=(.050,.425,-.200),(.072,.290,-.125),(.066,.150,-.262),(.066,.038,-.240),(.066,.018,-.190)
B=[('root',None,(0,0,0),(0,.1,0)),('hips','root',(0,.430,-.170),(0,.430,-.250)),('spine','hips',(0,.435,-.120),(0,.430,.060)),('chest','spine',(0,.430,.070),(0,.410,.210)),('neck','chest',(0,.470,.215),(0,.590,.310)),('head','neck',(0,.615,.325),(0,.640,.420)),('jaw','head',(0,.606,.385),(0,.592,.470)),
 ('tail1','hips',(0,.472,-.262),(0,.505,-.325)),('tail2','tail1',(0,.505,-.325),(0,.565,-.372)),('tail3','tail2',(0,.565,-.372),(0,.630,-.372)),('tail4','tail3',(0,.630,-.372),(0,.672,-.330))]
for s,k in((1,'L'),(-1,'R')):
    B+=[('ear'+k,'head',L((.040,.690,.325),s),L((.058,.765,.322),s)),('lid'+k,'head',L((.030,.655,.400),s),L((.030,.655,.405),s)),('arm'+k,'chest',L(SHO,s),L(ELB,s)),('fore'+k,'arm'+k,L(ELB,s),L(WRI,s)),('wrist'+k,'fore'+k,L(WRI,s),L(PAW,s)),('paw'+k,'wrist'+k,L(PAW,s),L(TOE,s)),
        ('thigh'+k,'hips',L(HIP,s),L(KNE,s)),('shin'+k,'thigh'+k,L(KNE,s),L(HOC,s)),('hock'+k,'shin'+k,L(HOC,s),L(FOO,s)),('foot'+k,'hock'+k,L(FOO,s),L(FTO,s))]
BN=[b[0] for b in B]; BI={n:i for i,n in enumerate(BN)}; PAR=[-1 if b[1] is None else BI[b[1]] for b in B]; BP=np.float32([b[2] for b in B]); BE=np.float32([b[3] for b in B]); assert all(p<i for i,p in enumerate(PAR))
# ---------- 塑形 ----------
TAIL=smooth_pts([(0,.468,-.250),(0,.505,-.325),(0,.565,-.372),(0,.630,-.372),(0,.678,-.322)],26)
EYE=np.float32([.0300,.6560,.3985]); SLIT=lambda z:.6015-.10*(z-.40)
def ear(p):   # 豎耳：三角形、前面凹；左耳（+x）缺一角、耳尖折下來
    q=ax(p); a,b=np.float32([.0400,.678,.326]),np.float32([.0640,.782,.322]); d=norm(b-a); v=q-a; t=v@d; side=v@np.float32([d[1],-d[0],0]); w=np.interp(t,[-.02,0,.03,.085,.107],[.030,.029,.0255,.0095,.0015]).astype(np.float32); z=v[...,2]+.010*np.clip(1-(side/.027)**2,0,1)*sm(.10,.02,t)-.006
    e=smax(np.hypot(np.maximum(np.abs(side)-w,0),0*t)+np.minimum(np.abs(side)-w,0),np.abs(z)-.0046-.006*sm(.06,-.01,t),.003); e=smax(e,np.maximum(-.02-t,t-.107),.003); L_=p[...,0]>0; notch=np.hypot(side-.020,t-.066)-.0125; e=np.where(L_,smax(e,np.maximum(-notch,t-.090),.002),e)
    c=np.float32([.0655,.7560,.336]); fl=np.maximum(np.abs((q-c)@norm(np.float32([.25,.35,-1])))-.0036,np.linalg.norm((q-c)*[1.,.9,.6],axis=-1)-.0128+.010*np.clip(c[1]-q[...,1],0,.03)); return np.minimum(e,np.where(L_,fl,9.))*.8
ANG=(.45,1.05,.15,1.46)   # 毛流方向：軀幹往後下、頸胸往下、頭往後、腿直直往下（分開算再混合，不會擠成橫紋）
def flows(p,f):
    x,y,z=p[...,0],p[...,1],p[...,2]; w=.012*(noise(x*14,y*11,z*11)-.5); lg=np.maximum(sm(.36,.24,y),0); hd=sm(.31,.37,z)*(1-lg); nk=sm(.10,.22,z)*(1-lg)*(1-hd); W=(1-lg-hd-nk,nk,hd,lg); o=0
    for a,k in zip(ANG,W): c,s=np.cos(a),np.sin(a); o=o+k*f(x+w,y*c-z*s+w,-(y*s+z*c))
    return o
def furry(p,k): return k*flows(p,lambda x,t,u:ridge(noise(x*58,t*58,u*11))**2-.35+.45*(ridge(noise(x*120+7,t*120,u*20))**2-.35))   # 一撮一撮順毛的起伏
def head_(p):
    q=ax(p); x,y,z=q[...,0],q[...,1],q[...,2]; d=ell(p,(0,.654,.346),(.0650,.0550,.0660)); d=smin(d,ell(q,(.030,.628,.360),(.033,.032,.046)),.034); mz=smin(seg(p,(0,.632,.400),(0,.622,.482),.0310,.0205),seg(p,(0,.612,.395),(0,.604,.468),.0290,.0170),.010); d=smin(d,mz,.020); d=smin(d,ell(q,(.0125,.612,.468),(.0125,.0130,.0180)),.006); d=smin(d,seg(q,(.024,.672,.384),(.038,.668,.372),.0085,.0070),.012)
    d=smax(d,-(np.linalg.norm(q-EYE,axis=-1)-.0120),.004); d=np.minimum(d,np.linalg.norm(q-EYE+np.float32([.0008,0,.0025]),axis=-1)-.0112); d=smin(d,ell(p,(0,.632,.4985),(.0135,.0105,.0095)),.003); d=smax(d,-ell(q,(.0072,.6285,.5080),(.0034,.0030,.0050)),.002)
    return smax(d,-np.maximum(np.maximum(np.abs(y-SLIT(z))-.0015-.012*np.clip(z-.40,0,.1)*0,.405-z),x-.0275),.0015)
def paw(p,c,back=0):   # 腳掌與四趾
    q=ax(p); d=ell(q,np.float32(c)+[0,.004,.006],(.0255,.0205,.0330))
    for i,(dx,dz) in enumerate(((-.0185,.022),(-.0065,.033),(.0065,.033),(.0185,.022))): d=smin(d,ell(q,np.float32(c)+[dx,-.004,dz],(.0092,.0125,.0165)),.004); d=np.minimum(d,seg(q,np.float32(c)+[dx,-.004,dz+.013],np.float32(c)+[dx,-.012,dz+.024],.0030,.0014))
    return smax(d,-p[...,1]+.001,.003)
def body(p):
    q=ax(p); y,z=p[...,1],p[...,2]; d=ell(p,(0,.385,.150),(.0850,.1150,.1400)); d=smin(d,ell(p,(0,.425,.000),(.0720,.0760,.1700)),.05); d=smin(d,ell(p,(0,.430,-.180),(.0720,.0760,.1000)),.05); d=smin(d,seg(p,(0,.440,.190),(0,.600,.320),.0790,.0560),.045); d=smin(d,ell(p,(0,.385,.235),(.056,.080,.052)),.03)
    d=smin(d,seg(q,SHO,ELB,.0480,.0290),.030); d=smin(d,seg(q,ELB,WRI,.0270,.0185),.014); d=smin(d,seg(q,WRI,PAW,.0190,.0190),.010); d=smin(d,paw(p,(.062,.022,.176)),.010)
    d=smin(d,seg(q,HIP,KNE,.0640,.0390),.030); d=smin(d,seg(q,KNE,HOC,.0350,.0165),.016); d=smin(d,seg(q,HOC,FOO,.0180,.0180),.008); d=smin(d,paw(p,(.066,.022,-.232)),.010); d=smin(d,seg(q,(HOC[0],HOC[1]+.012,HOC[2]-.004),(HOC[0],HOC[1]+.05,HOC[2]+.022),.0125,.014),.012)
    tc,u=curve(p,TAIL); d=smin(d,tc-np.interp(u,[0,.25,.6,.9,1],[.022,.029,.033,.022,.008]).astype(np.float32)-.005*ridge(noise(u*9,p[...,0]*60,y*44)),.022); d=smin(d,head_(p),.018*np.clip(1-(z-.36)/.05,.2,1)); 
    k=np.where(y<.24,.0018,.0052)*sm(.440,.350,z)+.0004+.0050*np.exp(-((z-.262)/.05)**2-((y-.41)/.07)**2); return (d+furry(p,k)*np.minimum(1,np.linalg.norm(q-EYE,axis=-1)/.03))*.85
RPC=[]
for a in np.linspace(0,2*np.pi,40,endpoint=False):   # 草繩項圈：沿脖子一圈，前面垂低
    n=norm(np.float32([0,.795,.605])); u=np.float32([1,0,0]); v=np.cross(n,u); c=np.float32([0,.522,.258]); dr=u*np.cos(a)+v*np.sin(a); t=np.linspace(.03,.16,261)[:,None]; P=c+dr*t; f=body(P.astype(np.float32)); RPC.append(P[np.argmax(f>.0045)])
RPC=np.float32(RPC); RPC=np.stack([gaussian_filter1d(RPC[:,i],1.5,mode='wrap') for i in range(3)],1); FR=RPC[np.argmax(RPC[:,2])]; RPC=np.vstack([RPC,RPC[:1]])
def onf(x,y,off=.004): z=np.linspace(.12,.42,601); f=body(np.stack([np.full(601,x),np.full(601,y),z],-1).astype(np.float32)); return (x,y,float(z[601-1-np.argmax(f[::-1]<off)]))
_y=FR[1]; TL=[smooth_pts([FR,onf(.016,_y-.030,.006),onf(.026,_y-.066,.006),onf(.022,_y-.104,.007)],14),smooth_pts([FR,onf(-.018,_y-.024,.006),onf(-.034,_y-.046,.006),onf(-.042,_y-.070,.007)],12)]
def rope(p):
    d,u=curve(p,RPC); d=d-.0062-.0012*np.cos(u*300+np.arctan2(p[...,1]-.52,p[...,0]*3)); d=np.minimum(d,np.minimum(ell(p,FR+np.float32([0,.001,.004]),(.0135,.0115,.0095)),seg(p,FR+np.float32([-.010,.006,.006]),FR+np.float32([.010,-.006,.006]),.0065)))
    for T in TL: e,v=curve(p,T); d=np.minimum(d,e-.0046-.0008*np.cos(v*90)-.003*sm(.88,1,v)*(.6+.4*np.cos(p[...,0]*900)))
    return d*.8
def teeth(p):
    q=ax(p); d=seg(q,(.0108,.603,.472),(.0110,.5935,.473),.0028,.0008)
    for i in range(5): d=np.minimum(d,seg(q,(.0112+.0014*i,.603,.460-.012*i),(.0112+.0014*i,.5985,.460-.012*i),.0028,.0012))
    return np.minimum(d,seg(q,(.004,.602,.480),(.004,.599,.480),.0026,.0016))
def lids():
    out=[]
    for s in(1,-1):
        V=[];n=11
        for j in range(n):
            for i in range(n): a,b=(i/(n-1)*2-1)*1.25,(j/(n-1)*2-1)*1.05; d=np.float32([np.sin(a),np.sin(b)*np.cos(a),np.cos(b)*np.cos(a)]); V.append((EYE+np.float32([-.0008,0,-.0025])+d*.0124)*[s,1,1])
        F=[(j*n+i,j*n+i+1,j*n+n+i) for j in range(n-1) for i in range(n-1)]+[(j*n+i+1,j*n+n+i+1,j*n+n+i) for j in range(n-1) for i in range(n-1)]; V,F=np.float32(V),np.int32(F); F=F if s>0 else F[:,::-1].copy(); out.append(('lidL' if s>0 else 'lidR',V,F,vnormals(V,F),2.))
    return out
# ---------- 上色 ----------
def fur(p,n):   # 黑毛：順著身體的筆觸，亮處偏灰褐
    f=flows(p,lambda x,t,u:noise(x*260,t*260,u*26)*.55+noise(x*120,t*120,u*13+4)*.45); b=col(58,54,52)*(.30+1.10*f[:,None]); hi=sm(.50,.72,flows(p,lambda x,t,u:noise(x*17,t*17,u*7+3)))[:,None]; b=b*(1+.55*hi); dk=flows(p,lambda x,t,u:ridge(noise(x*64,t*64,u*9+5))**6); st=flows(p,lambda x,t,u:(ridge(noise(x*170,t*170,u*15+9))>.965)*1.); return b*(1-.72*dk)[:,None]*(1+.5*(st[:,None]*hi))
def paint(name,p,n):
    x,y,z=p.T; q=ax(p)
    if name=='teeth': return col(206,192,160)*(.75+.3*noise(x*200,y*200,z*200)[:,None])
    if name=='rope': d,u=curve(p,RPC); return col(166,140,92)*(.48+.62*np.cos(u*300+np.arctan2(y-.52,x*3))[:,None]**2)*(.7+.5*noise(x*160,y*160,z*160)[:,None])*(.40+.60*ao(p,n,[body,rope]))
    c=fur(p,n)
    if name[:3]=='lid': return c*.62*(1-.8*line(y-EYE[1]+.0072,.0016))[:,None]
    w=noise(x*60,y*46,z*50); ch=np.exp(-((p[:,0]+.004)/.030)**2-((y-.405+.35*p[:,0])/.046)**2)*(z>.20)*(n[:,2]>-.1)+.25*(w-.5); ch=np.where(z>.18,sm(.30,.52,ch),0)*(y<.50); wt=col(196,186,168)*(.55+.55*noise(x*140,y*26,z*120)[:,None]); c=c*(1-ch[:,None])+wt*ch[:,None]   # 胸口一撮白毛
    bz=np.exp(-(p[:,0]/.0095)**2-((z-.434)/.027)**2)*(y>.625); bz=sm(.35,.75,bz+.3*(w-.5)); c=c*(1-.8*bz[:,None])+wt*.72*.8*bz[:,None]   # 鼻樑的白
    mz=sm(.40,.46,z)*(y<.625); c=c*(1+.30*mz[:,None]); ns=ell(p,(0,.632,.4985),(.0150,.0120,.0110))<.0006; c=np.where(ns[:,None],col(26,24,26)*(.7+.6*noise(x*220,y*220,z*220)[:,None])+.10*sm(.4,.9,n[:,1])[:,None],c)
    sl=(np.abs(y-SLIT(z))<.0030)&(z>.4035)&(x<.0290); ins=sl&(np.abs(n[:,1])>.6)&(x<.0245); c=np.where(ins[:,None],col(122,52,48)*(.7+.4*w[:,None]),np.where(sl[:,None],c*.22,c))
    e=np.linalg.norm(q-EYE+np.float32([.0008,0,.0025]),axis=1); g=norm(q-EYE+np.float32([.0008,0,.0025])); f=norm(np.float32([.30,.03,1.])); a=np.arccos(np.clip(g@f,-1,1)); on=(e<.0122)&(z>EYE[2]-.002); ir=col(176,116,48)*(.50+.8*noise(a*9,np.arctan2(g[:,1],g[:,0])*5,1.)[:,None]); ec=np.where((a<.40)[:,None],col(8,8,8),np.where((a<.76)[:,None],ir,col(38,30,26))); ec=np.where((np.linalg.norm(g-norm(np.float32([.05,.42,1.])),axis=1)<.14)[:,None],col(220,214,198),ec); c=np.where(on[:,None],ec,c*(1-.75*line(np.linalg.norm(q-EYE,axis=1)-.0140,.0020))[:,None])
    er=(name=='ears')&(y>.700)&(n[:,2]>.45); c=np.where(er[:,None],c*.6+col(96,66,58)*(.30+.25*noise(x*90,y*40,1.)[:,None]),c)
    cl=(y<.024)&(((z>.218)&(z<.26))|((z>-.190)&(z<-.14))); c=np.where((cl&(y<.020))[:,None],col(58,52,48),c); toe=0*x
    for cx,cz in((.062,.176),(.066,-.232)):
        for k in(-.0125,0,.0125): toe=np.maximum(toe,line(x-cx-k,.0014)*(np.abs(z-cz-.030)<.018)*(y<.034))
    return c*(1-.7*toe)[:,None]*(.40+.60*ao(p,n,[body,ear]))
# ---------- 權重 ----------
def weights(name,P):
    W=np.zeros((len(P),len(BN)),np.float32)
    if name in('teeth',) or name[:3]=='lid': W[:,BI['head' if name=='teeth' else name]]=1; return W
    x,y,z=P.T; R=dict(hips=.075,spine=.075,chest=.095,neck=.062,head=.055,jaw=.016,tail1=.024,tail2=.030,tail3=.030,tail4=.026); D=np.full_like(W,9.)
    for i,n in enumerate(BN):
        if n in('root','lidL','lidR') or n[:3]=='ear' or n=='jaw': continue
        a,b=BP[i],BE[i]; d=b-a; t=np.clip(((P-a)@d)/(d@d),0,1); D[:,i]=np.maximum(np.linalg.norm(P-a-t[:,None]*d,axis=1)-(R.get(n) or dict(arm=.036,fore=.020,wrist=.018,paw=.018,thigh=.048,shin=.022,hock=.017,foot=.018)[n[:-1]]),0)
        if n[-1] in'LR': D[:,i]+=np.where((x>0)==(n[-1]=='L'),0,.06*sm(0,.012,np.abs(x)))+.02*(np.abs(x)<.012)
        if n[:4]=='tail': D[:,i]+=np.where(z>-.262,.05,0)
        if n in('hips','spine','chest'): D[:,i]+=.5*np.clip(.33-y,0,1)
    if name=='rope': D[:,[i for i,n in enumerate(BN) if n not in('chest','neck')]]=9.
    W=1/(D+.007)**3; W[D>=8]=0; W/=W.sum(1,keepdims=True); W[W<.03]=0; W/=W.sum(1,keepdims=True)
    if name=='ears': W[:]=0; k=sm(.690,.712,y); W[:,BI['head']]=1-k; W[:,BI['earL']]=k*(x>0); W[:,BI['earR']]=k*(x<=0); return W
    if name=='body':
        h=sm(.40,.415,z)*(y<SLIT(z))*(y>.55); hd=BI['head']; W*=(1-h)[:,None]; W[:,BI['jaw']]=h; k=sm(.355,.395,z)*(y>.55)*(1-h); W*=(1-k)[:,None]; W[:,hd]+=k
    return W/W.sum(1,keepdims=True)
# ---------- 動作 ----------
E3=lambda x=0.,y=0.,z=0.:Ro.from_euler('yxz',[y,x,z],degrees=True).as_matrix()
A=lambda v:np.array(v,float); s_=lambda t,o=0.:np.sin(2*np.pi*(t+o)); hsm=lambda a,b,t:float(sm(a,b,np.float32(t)))
def fr(d,side): d=d/np.linalg.norm(d); x=side-d*(side@d); x=x/np.linalg.norm(x); return np.stack([x,d,np.cross(x,d)],1)
def E(*k):
    t=[a for a,_ in k]; v=[np.asarray(b,float) for _,b in k]
    def f(x): i=int(np.clip(np.searchsorted(t,x,'right')-1,0,len(t)-2)); u=np.clip((x-t[i])/(t[i+1]-t[i]),0,1); u=u*u*(3-2*u); return v[i]*(1-u)+v[i+1]*u
    return f
def solve(q):   # q：hp 髖位移、hr 髖轉、sp ch nk hd 各段轉、tl 尾巴（上抬, 左右）、jw 張嘴、er 耳朵、bl 閉眼、f／h＋L/R 腳掌（位置, 掌骨俯仰角, 腳掌俯仰角）
    n=len(BN); R=[np.eye(3)]*n; T=[A(b) for b in BP]; M=q.get('rt',np.eye(3)); 
    def put(k,r,t=None): i=BI[k]; p=PAR[i]; R[i]=R[p]@r; T[i]=T[p]+R[p]@(BP[i]-BP[p]) if t is None else A(t)
    R[0]=M; T[0]=A(q.get('ro',(0,0,0))); put('hips',q.get('hr',np.eye(3)),T[0]+M@(A(BP[1])+A(q.get('hp',(0,0,0)))))
    for k,b in(('spine','sp'),('chest','ch'),('neck','nk'),('head','hd')): put(k,q.get(b,np.eye(3)))
    put('jaw',E3(q.get('jw',0.))); up,sd=q.get('tl',(0,0)); cu=q.get('tc',0.)
    for i in range(4): put(f'tail{i+1}',E3((-up if i==0 else -cu),sd*(1 if i else .8),0))
    for s,k in((1,'L'),(-1,'R')):
        e=q.get('er',(0,0)); put('ear'+k,E3(-e[0],0,s*-e[1])); i=BI['lid'+k]; put('lid'+k,np.eye(3)); T[i]=T[i]-R[BI['head']]@A([0,0,.010*(1-q.get('bl',0.))])
        for a,(u,l,m,t_),pole in(('f',('arm','fore','wrist','paw'),-1),('h',('thigh','shin','hock','foot'),1)):
            pt,ma,pa=q[a+k][:3]; out=q[a+k][3] if len(q[a+k])>3 else .0; pt=T[0]+M@A(pt); j=[BI[v+k] for v in(u,l,m,t_)]; d3=M@A([0,-np.cos(np.radians(ma)),np.sin(np.radians(ma))]); L3=np.linalg.norm(BE[j[2]]-BP[j[2]]); w=pt-d3*L3   # w：腕／踝的位置
            p=PAR[j[0]]; R0=R[p]; a0=T[p]+R0@(BP[j[0]]-BP[p]); l1=np.linalg.norm(BE[j[0]]-BP[j[0]]); l2=np.linalg.norm(BE[j[1]]-BP[j[1]]); v=w-a0; D=np.linalg.norm(v); Dc=np.clip(D,abs(l1-l2)+.004,l1+l2-.0015); vd=v/D; po=M@A([s*out,.0,pole]); po=po-vd*(po@vd); po=po/np.linalg.norm(po); c=(l1*l1+Dc*Dc-l2*l2)/(2*l1*Dc); kn=a0+vd*l1*c+po*l1*np.sqrt(max(0,1-c*c)); w=a0+vd*Dc; sx=M@A([1.,0,0])
            tgt=(kn-a0,w-kn,d3,M@A([0,-np.sin(np.radians(pa+26)),np.cos(np.radians(pa+26))])); pos=(a0,kn,w,w+d3*L3)
            for i,d,o in zip(j,tgt,pos): bd=A(BE[i]-BP[i]); R[i]=fr(d,sx)@fr(bd,A([1.,0,0])).T; T[i]=o
    return R,T
FP=lambda s:(A([s*.062,.040,.170]),7.,0.); HP=lambda s:(A([s*.066,.038,-.240]),11.,0.)
def stand(): return dict(fL=FP(1),fR=FP(-1),hL=HP(1),hR=HP(-1),nk=E3(0),hd=E3(2))
def blink(t,*c): return max([0.]+[1-abs(t-x)/.018 for x in c if abs(t-x)<.018])
def idle(t): b=s_(t*3); w=s_(t); q=stand(); q.update(hp=(0,-.004+.001*b,0),ch=E3(.6*b),nk=E3(4+1.2*b,8*E((0,0),(.2,0),(.3,1),(.5,1),(.62,-.8),(.84,-.8),(1,0))(t)),hd=E3(4,14*E((0,0),(.18,0),(.28,1),(.5,1),(.6,-.8),(.84,-.8),(1,0))(t),0),tl=(6,16*s_(t*4)),tc=2,er=(4*b,0),bl=blink(t,.2,.55,.88)); return q
def gait(t,A_,duty,lift,off,bob,hd,ph,fold=26):
    q=stand(); c2=np.cos(4*np.pi*t); q['hp']=(0,-.012+bob*c2,0); q['hr']=E3(0,2.5*s_(t),2.*s_(t,.25)); q['sp']=E3(0,-2.5*s_(t)); q['ch']=E3(0,-1.5*s_(t),0); q['nk']=E3(10+hd*c2); q['hd']=E3(-4-hd*c2)
    for k,s,a,o in(('fL',1,'f',ph[0]),('fR',-1,'f',ph[1]),('hL',1,'h',ph[2]),('hR',-1,'h',ph[3])):
        u=(t+o)%1; b=(FP if a=='f' else HP)(s); p=A(b[0]); 
        if u<duty: z=A_*(.5-u/duty); y=0; m=0; pa=sm(duty*.82,duty,np.float32(u))*24
        else: v=(u-duty)/(1-duty); e=v*v*(3-2*v); z=A_*(-.5+e); y=lift*np.sin(np.pi*v)**1.2; m=np.sin(np.pi*min(1,v*1.25)); pa=24*(1-v)+30*m*(1-v)
        g=(.5-u/duty)*2 if u<duty else 0; q[k]=(p+[-s*.012,y+.012*float(pa)/24*(1 if u>duty*.8 else 0),z+off*(1 if a=='f' else .4)],b[1]-(fold*2.0*m if a=='f' else -fold*1.0*m)-(16*z/A_ if A_ else 0),float(pa))
    q.update(tl=(10,10*s_(t,.1)),tc=3); return q
walk=lambda t:gait(t,.300,.62,.050,.0,.004,2.2,(0,.5,.75,.25))
run=lambda t:gait(t,.400,.42,.090,.0,.014,3.5,(0,.5,.5,0),34)
def sitq(b=0.,yaw=0.,lean=0.):   # 坐姿（原畫）：後腿折起、前腿撐直
    q=dict(hp=(0,-.262+.001*b,-.020),hr=E3(-50),sp=E3(-4),ch=E3(8-.6*b),nk=E3(20,yaw*.4),hd=E3(27,yaw,lean),tl=(-14,0),tc=32,er=(2*b,0)); q['fL']=(A([.056,.040,.070]),5.,0.); q['fR']=(A([-.050,.040,.078]),5.,0.)
    for s,k in((1,'hL'),(-1,'hR')): q[k]=(A([s*.112,.036,-.045]),83.,-20.,.55)
    return q
def sit(t): b=s_(t*3); q=sitq(b,12*E((0,0),(.15,0),(.28,1),(.46,1),(.6,-.9),(.82,-.9),(1,0))(t)); q.update(tl=(-14,14*s_(t*3)*hsm(.1,.2,t)*hsm(.5,.4,t)),bl=blink(t,.1,.42,.7)); return q
def sniff(t):   # 湊近門縫聞
    b=s_(t*7)*hsm(.02,.12,t)*hsm(.98,.88,t); y=9*s_(t); q=stand(); q.update(hp=(0,-.014,.020),hr=E3(3),sp=E3(2),ch=E3(10),nk=E3(38+1.5*b,y),hd=E3(-14+2.5*b,y*.6),tl=(2,6*s_(t*2)),er=(10,-4),jw=0); return q
def bark(t):   # 狂吠：前身壓低、一聲一聲往前衝
    n=5; u=(t*n)%1; k=E((0,0),(.10,1),(.30,.35),(.5,0),(1,0))(u); g=s_(t*n*3)*.4; q=stand(); q.update(hp=(0,-.034+.010*k,.010+.022*k),hr=E3(5-3*k),sp=E3(4-3*k),ch=E3(2-7*k),nk=E3(16-20*k+g,5*s_(t)),hd=E3(-4-8*k+g,4*s_(t)),jw=26*k+3,tl=(-16-6*k,5*g),tc=-6,er=(-26*k-8,6)); q['fL']=(A([.076,.040,.196]),13.,0.); q['fR']=(A([-.078,.040,.182]),11.,0.); q['hL']=(A([.080,.038,-.262]),8.,0.); q['hR']=(A([-.080,.038,-.268]),8.,0.); return q
def lie(t,sleep=1.):   # 趴著睡：下巴擱在前腳上
    b=s_(t*2); q=dict(hp=(0,-.257+.002*b,-.010),hr=E3(-4),sp=E3(3),ch=E3(6-.8*b),nk=E3(40+.8*b,-10),hd=E3(-26,-10,4),tl=(34,24),tc=32,er=(-8,6),bl=1.); q['fL']=(A([.066,.030,.360]),84.,-20.); q['fR']=(A([-.050,.030,.350]),84.,-20.)
    for s,k in((1,'hL'),(-1,'hR')): q[k]=(A([s*.128,.030,-.100]),84.,-20.,.75)
    return q
def pet(t):   # 被摸頭：坐著，頭往上蹭、瞇眼、尾巴掃地
    a=E((0,0),(.12,1),(.88,1),(1,0))(t); w=s_(t*3)*a; q=sitq(s_(t*3),4*w,9*w+6*a); q.update(nk=E3(20-10*a,4*w),hd=E3(27-12*a,6*w,10*w),tl=(-14,24*s_(t*9)),er=(-22*a,8*a),bl=.80*a,jw=5*a); return q
def dead(t):   # 側躺，不動
    q=dict(rt=E3(0,0,86),ro=(.385,.084,0),hp=(0,-.02,0),hr=E3(4),sp=E3(6),ch=E3(6),nk=E3(26),hd=E3(4),tl=(24,0),tc=24,er=(-10,6),bl=1.,jw=6); q['fL']=(A([.050,.120,.300]),50.,30.); q['fR']=(A([-.050,.100,.330]),52.,30.); q['hL']=(A([.060,.130,-.200]),30.,30.); q['hR']=(A([-.060,.110,-.170]),34.,30.); return q
MOVES=[('idle',idle,6.),('walk',walk,.92),('run',run,.50),('sit',sit,7.),('sniff',sniff,3.2),('bark',bark,2.4),('lie',lie,5.),('pet',pet,4.),('dead',dead,1.)]
def skin(P,N,W,R,T): o=np.zeros_like(P,float); nn=o.copy(); [(o.__iadd__(W[:,i:i+1]*((P-BP[i])@R[i].T+T[i])),nn.__iadd__(W[:,i:i+1]*(N@R[i].T))) for i in range(len(BN)) if W[:,i].any()]; return o.astype(np.float32),norm(nn).astype(np.float32)
def build(Q):
    M=[(n,*mesh(f,a,b,r*Q,int(k/Q**2)),d) for n,f,a,b,r,k,d in(('body',body,(-.13,-.005,-.42),(.13,.80,.52),.0031,44000,1.),('ears',ear,(-.095,.655,.295),(.095,.80,.36),.0016,9000,1.2),('rope',rope,(-.10,.36,.15),(.10,.62,.36),.0019,9000,1.1),('teeth',teeth,(-.03,.58,.40),(.03,.61,.495),.0011,900,1.))]+lids(); P,F,N,uv,vp,img=atlas(M,int(2048/Q),paint); W=np.zeros((len(P),len(BN)),np.float32)
    for i,m in enumerate(M): k=vp==i; W[k]=weights(m[0],P[k])
    i=np.argsort(-W,1)[:,:4]; w4=np.take_along_axis(W,i,1); w4/=w4.sum(1,keepdims=True); W4=np.zeros_like(W); np.put_along_axis(W4,i,w4,1); return P,F,N,uv,img,W4,i,w4
def export(D,out):
    P,F,N,uv,img,_,J,W=D; g=Glb(); g.j['nodes']=[dict(name='heizi',children=[1])]; par=np.array(PAR)
    for i,n in enumerate(BN): c=[j+1 for j in range(len(BN)) if PAR[j]==i]; t=BP[i]-(BP[PAR[i]] if PAR[i]>=0 else 0); g.j['nodes'].append(dict(name=n,translation=t.tolist(),**({'children':c} if c else {})))
    ibm=np.stack([np.eye(4,dtype=np.float32)]*len(BN)); ibm[:,3,:3]=-BP; g.j['skins'].append(dict(joints=[i+1 for i in range(len(BN))],skeleton=1,inverseBindMatrices=g.acc(ibm.reshape(-1,16)))); g.j['meshes'].append(dict(name='heizi',primitives=[g.prim(P,F,N,uv,g.mat('fur',img,.8),J,W)])); g.j['nodes'].append(dict(name='heizi_mesh',mesh=0,skin=0)); g.j['scenes'][0]['nodes']=[0,len(g.j['nodes'])-1]
    for nm,f,Ln in MOVES:
        n=max(4,round(Ln*30)); ts=np.linspace(0,Ln,n+1,dtype=np.float32); Q=[];TT=[]
        for k in range(n+1): R,T=solve(f(k/n)); Q.append(qmat(np.stack([R[i] if PAR[i]<0 else R[PAR[i]].T@R[i] for i in range(len(BN))]))); TT.append([T[i] if PAR[i]<0 else R[PAR[i]].T@(T[i]-T[PAR[i]]) for i in range(len(BN))])
        Q=np.stack(Q); TT=np.float32(TT); sg=np.sign((Q[1:]*Q[:-1]).sum(-1)); sg[sg==0]=1; Q[1:]*=np.cumprod(sg,0)[...,None].astype(np.float32); ta=g.acc(ts,mm=True); one=g.acc(ts[[0,-1]],mm=True); sa=[];ch=[]
        def tr(i,path,v): c=np.abs(v-v[:1]).max()<1e-5; sa.append(dict(input=one if c else ta,output=g.acc(np.ascontiguousarray(v[[0,-1]] if c else v)),interpolation='LINEAR')); ch.append(dict(sampler=len(sa)-1,target=dict(node=i+1,path=path)))
        for i,b in enumerate(BN):
            tr(i,'rotation',Q[:,i])
            if b in('root','hips') or b[:3]=='lid': tr(i,'translation',TT[:,i])
        g.j['animations'].append(dict(name=nm,samplers=sa,channels=ch))
    g.save(out)
if __name__=='__main__':
    t=time.time(); Q=float(os.environ.get('DRAFT',1)); D=build(Q); print('塑形上色',round(time.time()-t,1),'面數',len(D[1])); err=[]
    for nm,f,_ in MOVES:   # 檢查腳有沒有踩進地面
        lo=min(skin(D[0][::7],D[2][::7],D[5][::7],*solve(f(k/8)))[0][:,1].min() for k in range(8)); err.append(f'{nm} {lo:.3f}')
    print('最低點',err); export(D,sys.argv[1]); print('MB',round(os.path.getsize(sys.argv[1])/1e6,2),round(time.time()-t,1))
