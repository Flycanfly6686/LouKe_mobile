# 女裝角色共用的上色。角色檔呼叫 setup(globals(), ...)，把 paint / HC / HAIR / DENS / SIZE 放回角色模組
from gown import *
import gown
from paintkit import *
from scipy import ndimage as nd
_A=None
def rect(img,lm,ex,fy,mirror=None):   # 原畫的臉 → 正面、左右對稱的標準位置（薄板樣條）；mirror(X,Y)：這範圍改用另一側鏡射
    from scipy.interpolate import RBFInterpolator; im=cv2.imread(ART+img,-1).astype(np.float32); a=im[...,3:]/255 if im.shape[2]>3 else 1.; im=im[...,:3]*a+60*(1-a); u=2.6e-4; W,H=900,1000; (eR,eL),m=lm['eyes'],lm; my,by,ty=fy[0][2:5]; E0=np.mean(np.float32(m['eyes']),0); C0_=np.float32(m['chin']); L0=np.linalg.norm(C0_-E0); ax0=(C0_-E0)/L0; k0=.1082/L0; mr,mc_,ml=[np.float32(m[k]) for k in('mouthR','mouth','mouthL')]; mw=m.get('mw',float(np.linalg.norm(ml-mr))*k0/2); cy=lambda q:my-float((q-mc_)@ax0)*k0; T=[(-ex,.8137),(ex,.8137),(0,ty),(0,by),(-mw,cy(mr)),(0,my),(mw,cy(ml)),(0,.7055)]; A=[eR,eL,m['tip'],m['base'],m['mouthR'],m['mouth'],m['mouthL'],m['chin']]
    for ax_,ay,X,Y in m.get('add',()): A.append((ax_,ay)); T.append((X,Y))
    f=RBFInterpolator(np.float64(T)*100,np.float64(A),kernel='thin_plate_spline',smoothing=m.get('sm',.02)); gx,gy=np.meshgrid(np.arange(0,W+1,20),np.arange(0,H+1,20)); q=f(np.stack([(gx.ravel()-450)*u,.8137-(gy.ravel()-520)*u],1)*100).reshape(gx.shape+(2,)).astype(np.float32); y,x=np.mgrid[0:H,0:W].astype(np.float32); M=cv2.remap(q,x/20,y/20,cv2.INTER_CUBIC); o=cv2.remap(im,M[...,0],M[...,1],cv2.INTER_CUBIC,borderValue=(60,60,60)).clip(0,255)
    if mirror is not None: k=mirror((x-450)*u,.8137-(y-520)*u)[...,None]; o=o*(1-k)+o[:,::-1][:,np.r_[W-1,0:W-1]]*k
    return o
MU=lambda k,X,Y,a,b:(k,450+X/2.6e-4,520+(.8137-Y)/2.6e-4,a/2.6e-4,b/2.6e-4) if k=='E' else (k,450+X/2.6e-4,520+(.8137-b)/2.6e-4,450+a/2.6e-4,520+(.8137-Y)/2.6e-4)   # 立繪單位 → 標準臉圖 px：('E',x,y,rx,ry) 或 ('B',x0,y0,x1,y1)
def art_map(img,cx,ey,u,feat,oval,bad=(),keep=False,light=False,skin=(196,160,136),fade=(.0625,.0880),mix_=.7):
    """臉取自原畫：feat 五官範圍（不當成頭髮）、oval 臉的範圍、bad 一定要補掉的範圍；補掉髮絲並去掉大面積明暗"""
    im=(cv2.imread(ART+img,-1) if isinstance(img,str) else img).astype(np.float32)[:,:,:3]/255; h,w=im.shape[:2]; y,x=np.mgrid[0:h,0:w]; L=im@np.float32([.114,.587,.299]); sh=lambda q:((x-q[1])/q[3])**2+((y-q[2])/q[4])**2<1 if q[0]=='E' else (x>q[1])&(x<q[3])&(y>q[2])&(y<q[4])
    F=np.any([sh(q) for q in feat],0)&(not keep); ov=sh(('E',)+oval); med=np.median(L[ov&~F]); bl=cv2.GaussianBlur(L,(0,0),9); hair=(L<bl-.055)|(L<med*.45)
    if light: hair|=L>bl+.05
    if keep: hair[:]=False
    hair=cv2.dilate((hair&~F).astype(np.uint8),np.ones((7,7)))>0; hair&=~F
    for q in bad: hair|=sh(q)
    B=hair|~ov; ok=~B; sk=np.percentile(im[ok&~F],72 if keep else 50,axis=0); ix=nd.distance_transform_edt(B,return_distances=False,return_indices=True); f=im[ix[0],ix[1]]; soft=cv2.GaussianBlur(f,(0,0),12); k=cv2.GaussianBlur(B.astype(np.float32),(0,0),3)[...,None]; f=f*(1-k)+soft*k
    m=(ok&~F).astype(np.float32); lo=cv2.GaussianBlur(f*m[...,None],(0,0),32)/np.maximum(cv2.GaussianBlur(m,(0,0),32),.02)[...,None]; g=f/np.maximum(lo,.05)*sk; f=f*(1-mix_)+g*mix_; mk=cv2.GaussianBlur(sh(('E',cx,ey+(.8137-.8020)/u,fade[0]/u,fade[1]/u)).astype(np.float32),(0,0),9); T=col(*skin); return np.clip(f*T/sk,0,1.1),mk,T
def setup(g,face,cols,extra=None,patches=(),hc=(30,31,35),wx=1.,size=2560,dens={},cut=.80,gloss=1.):
    global _A
    if gown.S.lm:   # 有五官定位的角色：先擺正
        sx=gown.S.ex; face=dict(face); g['EXY']=(450,520,2.6e-4); face['img']=rect(face['img'],gown.S.lm,sx,gown.S.fy,face.pop('mirror',None)); my=gown.S.fy[0][2]; face.setdefault('oval',MU('E',0,.808,.0660,.0980)[1:]); face.setdefault('feat',[MU('E',s*sx,.8125,.0245,.0150) for s in(1,-1)]+[MU('B',-.066,.826,.066,.850),MU('B',-.017,.755,.017,.80),MU('E',0,my,.030,.0125)]); face['bad']=[MU(*b) for b in face.get('bad',())]
        if 'dbg' in face: cv2.imwrite(face.pop('dbg'),face['img'])
    cx,ey,u=g['EXY']; FM,FK,SK=art_map(face.pop('img'),cx,ey,u,**face); _A=SimpleNamespace(FM=FM,FK=FK,c={k:col(*v) if not isinstance(v,(int,float)) else v for k,v in cols.items()},extra=extra,patches=patches,head=g['PARTS']['head'][0],cap=g['PARTS']['cap'][0],bun=g.get('bun',gown.cap),bung=g.get('bung'))
    K.SK=SK; K.FS=cv2.GaussianBlur(FM,(0,0),6); K.art_xy=lambda p:(cx+p[:,0]/u/wx,ey+(.8137-p[:,1])/u); K.over=shirt; K.eye=(gown.S.ex*wx,.8135); K.lidw,K.lidh=.0225,.0125; HC=col(*hc)
    g.update(paint=paint,HC=HC,SIZE=size,DENS={**dict(skirt=.78,legs=.3,mane=.6,orn=1.6,boots=.8,belt=1.2,veil=1.1,band=1.3,apron=1.),**dens},K=K,HAIR=lambda t:np.clip((t.astype(np.float32)@np.float32([.114,.587,.299]))[...,None]*(HC/max(HC@np.float32([.114,.587,.299]),1e-3)*.5+.5)*cut,0,255 if t.dtype==np.uint8 else 1).astype(t.dtype)); _A.HC=HC
def skin_head(p,n):
    x,y,z=p.T; b=K.SK*(.92+.14*brush(p)); X,Y=K.art_xy(p); f=sample(_A.FM,X,Y); k=(sample(_A.FK,X,Y)[:,0]*sm(.10,.42,n[:,2])*(z>0))[:,None]; c=b*(1-k)+f*k; c=c*(.42+.58*ao(p,n,[_A.head,_A.cap,shirt],1.1)); ne=sm(.72,.68,y)[:,None]; c=c*(1-.14*ne)
    cl=line(y-.636-.09*np.abs(x)*.5,.0020)*(np.abs(x)>.012)*(np.abs(x)<.075)*(z>0)*.16; st=.045*line(np.abs(x)-np.interp(y,[.628,.725],[.011,.028]),.0014)*(z>-.01)*(y<.70)*(y>.635); bl=.35*_A.c.get('blush',1.)*np.exp(-((np.abs(x)-.040)/.013)**2-((y-.782)/.009)**2)*(z>0); c=c*(1-bl[:,None]*np.float32([.30,.22,.0]))
    ea=S.ears*line(EAR(p+n*.004)-.0045,.0022)*(np.abs(x)>.055)*.55; return c*(1-np.clip(cl+st+ea,0,.6)[:,None])
def patch(v,p,X,Y,on,seed,q):   # 補丁：布塊＋一圈針腳
    cx,cy,hw,hh,a,c=q; c_,s_=np.cos(a),np.sin(a); u,w=(X-cx)*c_+(Y-cy)*s_,-(X-cx)*s_+(Y-cy)*c_; wob=.0022*(noise(u*90+seed,w*90,seed)-.5)*2; d=np.maximum(np.abs(u)-hw,np.abs(w)-hh)+wob; m=on&(d<0); wv=.5+.5*np.cos(u*900)*np.cos(w*900); v=np.where(m[:,None],col(*c)*(.62+.5*brush(p,1.4)+.08*wv[:,None]),v); e=np.where(np.abs(u)/hw>np.abs(w)/hh,w,u); tick=on*(np.abs(d+.0005)<.0042)*(np.cos(e*620)>.35)*.85; return v*(1-np.clip(on*line(d,.0011)*.85+tick,0,.9)[:,None])
def grain(c,p,n,st,dk,fs): return c*(.45+.85*st[:,None])*(1-.75*np.clip(dk,0,1)[:,None])*(.4+.6*ao(p,n,fs))
def paint(name,p,n):
    x,y,z=p.T; C=_A.c
    if _A.extra is not None:
        r=_A.extra(name,p,n)
        if r is not None: return r
    if name=='head': return skin_head(p,n)
    if name[:3]=='arm': return skin_arm(p,n)
    if name[:3]=='lid': return lid(p,n)
    if name=='shirt':
        s0=sleeve0(p); f=np.maximum(folds_body(p)*sm(-.02,.03,s0),folds_arm(p)*sm(.03,-.01,s0)); q=arm_tl(p); l,s,h=q.T; b=cloth0(p); ins=(sl_shape(q)<-.004)&(l>LE-.14); c=np.broadcast_to(C['shirt'],p.shape).copy(); r,ll=lap(p); w=S.lw; yv=min(v[0] for v in S.XL); tie=min(v[0] for v in S.XR); fr_=(b>-.004)&((z>-.035)|(y>.634)); R=fr_&(y>tie)&(r>-.0015)&(r<w+.001); L=fr_&(y>yv-.03)&(ll>-.0015)&(ll<w+.001)&~(R|((r>w)&(y<yv+.012)&(x<.02))); col_=R|L; c[col_]=C['collar']; f=np.where(col_,f*.2,f); ink=(R*(line(r,.0014)+line(r-w,.0015))+L*(line(ll,.0014)+line(ll-w,.0015)))*.9
        if S.iw: i=fr_&(y>yv+.012)&((r<-.0015)&(r>-S.iw-.004)&(ll>-S.iw-.004)|(ll<-.0015)&(ll>-S.iw-.004)&(r>-S.iw-.004))&(b>-.0055); c[i]=C['inner']; f=np.where(i,0,f)
        cu=np.zeros(len(p),bool)
        if S.cuff: cw=S.cuff[0]; cu=(np.abs(l-(LE-cw))<cw+.0035)&(s0<.012); c[cu]=C.get('cuff',C['collar']); ink=ink+(line(l-(LE-2*cw-.0025),.0016)*.95+line(l-(LE-.006),.0011)*.5)*(s0<.012)
        if S.jhem is not None: ink=ink+line(y-JHEM(p)-.012,.0012)*.5*(s0>-.004)+line(y-JHEM(p),.002)*.6*(s0>-.004)
        f=np.where(cu,f*.35,f); v=cloth(c,p,n,f,ink,[shirt,skirt,_A.head],11,C.get('stain',.30)); v=v*(1-.35*ins[:,None]); st=ridge(noise(l*4+3,h*70+l*30,s*60))>.985; v=v*(1+.45*((st&(s0<.01)&~cu)[:,None])*np.float32([1.1,1.,.85]))
        if C.get('stitch'):   # 領緣的粗針腳
            e=(R|L)&(np.cos((y*1.0+x*.6)*330)>.25); v=v*(1-(e*np.where(R,line(r-.0065,.0010)+line(r-w+.0065,.0010),line(ll-.0065,.0010)+line(ll-w+.0065,.0010))*.75)[:,None])
        for i,(k,sg,*q_) in enumerate(_A.patches):
            if k=='sleeve': v=patch(v,p,l,s,(np.sign(x)==sg)&(s0<.012)&(h>-.02),i*3.1,q_)
            if k=='body': v=patch(v,p,x,y,(np.sign(z+.01)==sg)&(s0>-.004)&~col_,i*3.1,q_)
        return v
    if name=='skirt':
        a=ang(p); f=pleats(p); b=skirt0(p); g=noise(np.cos(a)*7+2,np.sin(a)*7+y*.8,y*1.2)[:,None]; g2=noise(np.cos(a)*15+7,np.sin(a)*15+y*.6,y*.9)[:,None]; sc,sa,sb=C['skirt'],C.get('skirt2',C['skirt']*1.22),C.get('skirt3',C['skirt']*.82); c=sc+(sa-sc)*sm(.30,.62,g); c=c+(sb-c)*sm(.58,.72,g2)*.8; ins=b<-.004; ink=line(y-HEM(p)-.012,.0013)*.5; under=0*x; ov=np.zeros(len(p),bool); grime=sm(S.hem+.29,S.hem+.01,y)*.45
        if S.over: O=OVER(p); ov=(b>.0036)&(y>O-.004); r=y-O; c=np.where(ov[:,None],C['over']*(.80+.62*g)*(1-.30*sm(.12,-.02,r))[:,None],c); ink=ink+ov*(line(r,.0035)*.9+line(r-.022-.01*g[:,0],.0011)*.4); under=(~ov)*sm(-.03,.0,r)*(r<.0)*.55
        v=cloth(c,p,n,f*C.get('fold',.92),np.clip(ink+under,0,1),[skirt,belt,shirt],13,.28)*(1-grime)[:,None]; st=ridge(noise(a*30,y*1.4+a*2,5.))>.975; v=v*(1+.7*(st&~ov)[:,None]*np.float32([1.1,1.,.85]))
        for i,(k,sg,*q_) in enumerate(_A.patches):
            if k=='skirt': v=patch(v,p,x,y,np.sign(z)==sg,i*3.1,q_)
        return v*(1-.45*ins[:,None])
    if name=='belt':
        b=base(p); c=np.broadcast_to(C['tie'],p.shape).copy(); ink=0*x; f=0*x; T=np.min([curve(p,cv)[0]-ww for cv,ww in gown.RB]+[9+0*x],0); hit=np.zeros(len(p),bool)
        for yc,h,off,th,k,sl in S.bands: d=np.abs(y-yc-sl*x)-h; on=(d<.0015)&(b>off-th-.003); c[on]=C[k]; hit|=on; ink=np.where(on,line(d+.001,.0016)*.9+.5*line(d+.005,.0010)*(C.get('seam',0)),ink); f=np.where(on,ridge(noise(x*24,y*60,z*24))**3*.7,f)
        if gown.KNP is not None: hit&=np.linalg.norm((p-gown.KNP)*[.6,1,1],axis=1)>.028*getattr(S,'bowk',1.)
        t=~hit; ink=np.where(t,line(T,.0013)*.9*(T<.003),ink); f=np.where(t,ridge(noise(x*120,y*8,3.))**3*.8,f); return cloth(c,p,n,f,ink,[belt,skirt],14,.25)
    if name=='trousers': f=folds_leg(p); q=ax(p); return cloth(C.get('trousers',C.get('legs')),p,n,f,line(y-LHEM(p)-.010,.0013)*.6,[trousers,skirt,boots],19,.32)*(1-.45*sm(S.trs[3]+.16,S.trs[3],y))[:,None]
    if name=='legs': return cloth(C.get('legs',col(84,84,82)),p,n,0*x,0*x,[legs,boots],15,.2)
    if name=='boots':
        if S.boot: tp=np.min([np.abs(y-k) for k in(-.375,-.455,-.535)],0); return cloth(C['boots'],p,n,ridge(noise(np.abs(x)*20,y*34,z*20))**2*.8,line(y+.5905,.0014)*.9+line(y-S.boot+.012,.0012)*.8+line(tp-.006,.0012)*.8,[boots,skirt],16,.25)
        return cloth(np.where((y<-.5905)[:,None],col(96,88,78),C.get('boots',col(44,50,54))),p,n,0*x,line(y+.5905,.0014)*.9+line(np.abs(np.abs(x)-.058-.06*np.clip(z,0,.2)),.0011)*(z>.03)*.7,[boots],16,.2)
    if name in('cap','bun','mane'):
        if name=='bun' and _A.bung: g=_A.bung(p); st=g[2]*.5+noise(x*120,y*120,z*120)*.5; dk=g[1]
        elif name=='mane': st=noise(x*150,y*7,z*30); dk=ridge(noise(x*60,y*4,2.))**4
        else: a=np.arctan2(np.abs(x),z+.03); st=noise(a*5+y*70,a*18,np.sign(x)+z*9); dk=ridge(noise(a*3+y*26,np.sign(x)*2,z*12))**4+S.part*line(x,.0012)*(z>0)*(y>.85)
        return grain(_A.HC*.9,p,n,st,dk,[_A.cap,_A.bun,_A.head])
wood=lambda c,p,n,f,k=1.:c*(.62+.6*noise(p[:,0]*20*k,p[:,1]*90*k,p[:,2]*90*k)[:,None])*(.4+.6*ao(p,n,[f]))
