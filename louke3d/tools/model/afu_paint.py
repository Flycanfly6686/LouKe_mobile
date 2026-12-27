# 阿福的上色：臉取自原畫筆觸（攤平光影、補掉瀏海），其餘全部用程式畫
from afu_form import *
import os
ART=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../art/afu_r.webp')
col=lambda *c:np.float32(c)[::-1]/255      # 寫 RGB，存 BGR
def face_map():
    im=cv2.imread(ART,-1).astype(np.float32)/255; a=im[:,:,3]; im=im[:,:,:3]; h,w=a.shape; y,x=np.mgrid[0:h,0:w]; L=im@np.float32([.114,.587,.299])
    box=lambda x0,y0,x1,y1:(x>x0)&(x<x1)&(y>y0)&(y<y1); eye=((x-456)/52.)**2+((y-345)/27.)**2<1; eye|=((x-593)/54.)**2+((y-345)/27.)**2<1; brow=box(408,292,502,330)|box(552,292,640,330); feat=eye|brow|box(485,372,562,436)|box(446,434,612,500); feat&=~box(486,282,508,314)
    oval=((x-528)/112.)**2+((y-405)/138.)**2<1; hair=(L<.30); hair=cv2.dilate(hair.astype(np.uint8),np.ones((9,9)))>0; hair&=~feat; bad=hair|~oval; bad|=box(486,282,508,314); bad|=box(498,230,560,362)&(L<.46)
    ok=~bad; sk=np.median(im[ok&~feat],0); from scipy import ndimage as nd; ix=nd.distance_transform_edt(bad,return_distances=False,return_indices=True); f=im[ix[0],ix[1]]; soft=cv2.GaussianBlur(f,(0,0),16); k=cv2.GaussianBlur(bad.astype(np.float32),(0,0),4)[...,None]; f=f*(1-k)+soft*k
    # 攤平：除掉大範圍明暗，讓光影交給 3D 燈光
    m=(ok&~feat).astype(np.float32); lo=cv2.GaussianBlur(f*m[...,None],(0,0),38)/np.maximum(cv2.GaussianBlur(m,(0,0),38),.02)[...,None]; g=f/np.maximum(lo,.05)*sk; f=f*.3+g*.7; w3=np.float32([.114,.587,.299]); f=f*np.clip((f@w3)/(sk@w3),.12,1.25)[...,None]**.55; mk=cv2.GaussianBlur((((x-527)/108.)**2+((y-408)/128.)**2<1).astype(np.float32),(0,0),9); return f,mk,sk
FM,FK,SK=face_map(); _t=np.float32([.84,.96,1.05]); SK=SK*_t; FM=FM*_t   # 臉、手、脖子一起調暖，膚色一致
def sample(im,X,Y):
    n=len(X); r=-(-n//4096); pad=lambda v:np.resize(np.r_[v.astype(np.float32),np.zeros(r*4096-n,np.float32)],(r,4096)); return cv2.remap(im,pad(X),pad(Y),cv2.INTER_LINEAR).reshape(r*4096,-1)[:n]
def art_xy(p): py=(1-p[:,1])*1664; return 517+p[:,0]*1664+np.interp(py,[348,535],[7.3,14]),py
ALL=[jacket,trousers,belt,towel,head,cap]
def ao(p,n,fs,k=1.): 
    o=0
    for h,w in((.008,.5),(.02,.3),(.045,.2)): q=p+n*h; d=np.min([f(q) for f in fs],0); o=o+w*np.clip((h-d)/h,0,1)
    return np.clip(1-o*k,0,1)[:,None]
brush=lambda p,s=1:(noise(p[:,0]*60*s,p[:,1]*22*s,p[:,2]*60*s)*.6+noise(p[:,0]*190*s,p[:,1]*60*s,p[:,2]*190*s)*.4)[:,None]
line=lambda d,w:np.exp(-(d/w)**2)
def skin_arm(p,n):
    q=arm_tl(p); l=q[:,0]-UA; hp=q-np.float32([UA+FA,0,0]); c=SK*(.62+.24*brush(p)); red=np.zeros(len(p)); ink=np.zeros(len(p))
    for nm,_,L,r in FING:
        a=FP[nm]
        for i,wd in((1,.0011),(2,.0010)): d=np.linalg.norm(hp-a[i],axis=1); al=(hp-a[i])@norm(a[i+1]-a[i-1]); on=(d<r*1.5); ink+=on*line(al,wd)*(.55 if i==1 else .45); red+=on*line(al,.004)*.5
        red+=line(np.linalg.norm(hp-a[0]-np.float32([0,0,.006]),axis=1),.007)*.6; tip=a[3]; e=norm(a[3]-a[2]); v=hp-tip+e*.0015; al=v@e; sd=np.abs(v[:,1]-e[1]*al); nail=(q[:,2]-tip[2]>r*.28)&(np.abs(al)<.0052)&(sd<r*.62); edge=(q[:,2]-tip[2]>r*.2)&(np.abs(al)<.0062)&(sd<r*.8)&~nail; c=np.where(nail[:,None],SK*.92,c); ink+=edge*.55
    c=c*(1-.18*red[:,None]*[1.,.6,.1]); return c*(1-np.clip(ink,0,.8)[:,None])*(.55+.45*ao(p,n,[lambda x:jacket(x),lambda x:forearm(arm_tl(x)-np.float32([UA,0,0]))]))
def skin_head(p,n):
    x,y,z=p.T; b=SK*(.90+.2*brush(p)); X,Y=art_xy(p); f=sample(FM,X,Y); k=(sample(FK,X,Y)[:,0]*sm(.10,.42,n[:,2])*(z>0))[:,None]; c=b*(1-k)+f*k
    e=np.stack([np.abs(x)-.0775,y-.768,z+.022],-1); inear=(np.abs(e)<[.022,.034,.022]).all(1)&(x*x>.0745**2); c=np.where(inear[:,None],c*[.80,.86,1.]*(.45+.75*sm(-.010,-.001,EAR(p-n*.004)+(n[:,2]*.004))[:,None]),c)
    fs=[head,cap,jacket]; c=c*(.42+.58*ao(p,n,fs,1.15)); ne=sm(.69,.65,y)[:,None]; c=c*(1-.18*ne); cl=line(y-.6075-.09*np.abs(x)*.4,.0022)*(np.abs(x)>.012)*(np.abs(x)<.07)*(z>0)*.4; st=.12*line(np.abs(x)-np.interp(y,[.60,.70],[.0125,.034]),.0016)*(z>-.01)*(y<.672)*(y>.61); return c*(1-np.clip(cl+st,0,.6)[:,None])
FS=cv2.GaussianBlur(FM,(0,0),6); cv2_soft=lambda X,Y:sample(FS,X,Y)
def lid(p,n): x,y=np.abs(p[:,0]),p[:,1]; c=SK*.80*(.92+.16*brush(p)); u=(x-.0407)/.0235; yl=.7862+.004*u*u; ed=((x-.0407)/.0245)**2+((y-.7917)/.0125)**2; X,Y=art_xy(p); k=sm(.55,.95,ed)[:,None]; c=c*(1-k)+cv2_soft(X,Y)*k; ink=line(y-yl,.0017)*sm(1.,.8,np.abs(u))+.35*line(y-.8005+.005*u*u,.0010); return c*(1-np.clip(ink,0,.93)[:,None])
JC,PC,BC,TC,WC,SC=col(50,41,37),col(42,36,34),col(82,64,52),col(133,113,92),col(62,51,44),col(38,31,28)
def cloth(c,p,n,fold,ink,fs,seed=0,stain=.35):
    b=brush(p+seed*.37); v=c*(.72+.55*b); hi=sm(.55,.8,noise(p[:,0]*26+seed,p[:,1]*9,p[:,2]*26))[:,None]; v=v*(1+.28*hi); v=v*(1-stain*sm(.58,.78,noise(p[:,0]*15+9+seed,p[:,1]*15,p[:,2]*15))[:,None])
    sp=noise(p[:,0]*95+seed,p[:,1]*95,p[:,2]*95)*noise(p[:,0]*12,p[:,1]*12+seed,p[:,2]*12); v=v*(1-.45*sm(.50,.56,sp)[:,None]); sh=sm(.35,.9,fold)[:,None]; v=v*(1-.55*sh); cr=sm(.80,.93,fold)*.85; rim=line(fold-.42,.09)[:,None]*.30; v=v*(1+rim)
    wt=ridge(noise(p[:,0]*150+p[:,1]*260+seed,p[:,1]*30-p[:,0]*20,p[:,2]*150)); v=v*(1-.10*(wt>.8)[:,None]); return v*(1-np.clip(ink+cr,0,.92)[:,None])*(.38+.62*ao(p,n,fs))
def paint(name,p,n):
    x,y,z=p.T
    if name=='head': return skin_head(p,n)
    if name[:3]=='arm': return skin_arm(p,n)
    if name[:3]=='lid': return lid(p,n)
    if name=='jacket':
        s0=sleeve0(p); f=np.maximum(folds_body(p)*sm(-.03,.03,s0),folds_arm(p)*sm(.03,-.01,s0)); b=cloth0(p); ink=np.zeros(len(p)); c=np.broadcast_to(JC,p.shape).copy(); inlap=np.zeros(len(p),bool)
        for i,cv in enumerate(LC[::-1]): dc,_=curve(p,cv); on=(dc<.0166)&(b>-.006); inlap|=on; ink=np.where(on,0,ink)+line(dc-.0162,.0016)*(b>-.01)*.95+on*line(dc-.0095,.0008)*.45
        f=np.where(inlap,f*.25,f); c[inlap]=JC*1.28; ink+=line(y-HEM(p)-.012,.0011)*.55*(BODY(p)>-.012); q=arm_tl(p); l=q[:,0]; ink+=(s0<.012)*(line(l-(CUFF-.041),.0016)+line(l-(CUFF-.020),.0014))*.8
        for cx,cy,sz in((-.105,.20,.024),(.075,.455,.019)): # 補丁
            u,w=x-cx+.2*(y-cy),y-cy; m=np.maximum(np.abs(u),np.abs(w))-sz; on=(m<0)&(z>0)&(s0>.0); c[on]=JC*np.float32([1.05,1.16,1.3]); ink+=(z>0)*(s0>0)*(line(m,.0012)*.8+(np.abs(m)<.005)*(np.sin((u+w)*620)>.72)*.7)
        return cloth(c,p,n,f,ink,[jacket,belt,towel,head],1)
    if name=='belt':
        yy=y+.012*np.sin(np.arctan2(x,z))*.4; g=np.cos((yy-.287)/.0118*np.pi); on=np.abs(yy-.287)<.035; tail=(y<.25)&(z>.05); f=np.where(on&~tail,sm(-.6,-1.,g)*.95,.0)+tail*ridge(noise(x*150,y*7,3.))**4; return cloth(BC,p,n,f,0*x,[belt,jacket],2,.10)
    if name=='towel':
        dc,t=curve(p,TW); f=ridge(noise(x*60+y*4,y*6,z*30))**2.2; w=.030+.008*sm(.55,.4,y); ink=line(dc-w+.001,.0016)*.8+line(dc-w+.006,.0008)*.35; end=np.where(x<0,.40,.372); ink+=(line(y-end-.02,.0012)+line(y-end-.026,.0010))*.5; v=cloth(TC,p,n,f*.9,ink,[towel,jacket,head],3,.45); s=sm(.60,.66,noise(x*42,y*42,z*42+7))[:,None]; return v*(1-.45*s*sm(.60,.45,y)[:,None])
    if name=='trousers':
        ink=line(y-CF-.020,.0016)*.8; c=np.broadcast_to(PC,p.shape).copy(); q=ax(p); u,w=x-.075,y+.12; m=np.maximum(np.abs(u+.15*w),np.abs(w))-.026; on=(m<0)&(z>0); c[on]=PC*1.35; ink+=(z>0)*(line(m,.0012)*.8+(np.abs(m)<.0055)*(np.sin((u+w)*560)>.72)*.7); return cloth(c,p,n,folds_leg(p),ink,[trousers,boots,jacket],4)
    if name=='boots':
        q=ax(p); w=y+.10*(q[:,0]-.077)*.6; wrap=(y>-.525)&(q[:,2]<.05); g=np.abs(np.sin(w/.0185*np.pi)); f=np.where(wrap,sm(.38,.05,g)*.98,0); sole=y<-.5875; c=np.where(wrap[:,None],WC,SC); c=np.where(sole[:,None],col(92,78,62),c); ink=np.where(~wrap&~sole,line(y+.5265,.002)*.9+line(np.abs(q[:,0]-.078-.1*np.clip(z,0,.2)),.0012)*(z>.02)*.8,0)+line(y+.5868,.0016)*.9+sole*(np.sin(z*900)>.8)*.4; return cloth(c,p,n,f,ink,[boots,trousers],5)
    if name in('cap','bun'):
        a=np.arctan2(x,z+.02) if name=='cap' else np.arctan2(y-BUN[1],x-BUN[0])*1.; u=ridge(noise(a*7,y*7,z*9)) if name=='cap' else ridge(noise((y-BUN[1])*70+(x-BUN[0])*45,(z-BUN[2])*25+a,3.)); st=noise(a*46,y*9,z*20); c=HC*(.5+.75*st[:,None])*(1-.7*sm(.7,.95,u)[:,None])
        if name=='bun': tie=np.abs(y-.9345)<.0065; c=np.where(tie[:,None],BC*(.8+.5*st[:,None])*(1-.6*line(np.abs(y-.9345)-.0055,.0012)[:,None]),c)
        return c*(.45+.55*ao(p,n,[cap,bun,head]))
HC=col(36,28,26)
def hair_tex(W=1024,H=512):
    y,x=np.mgrid[0:H,0:W]; k=x*8//W; u=(x*8/W)%1; v=y/H; s=noise(u*15+k*7,v*2.+k,1.)*.6+noise(u*38+k*5,v*3+k,5.)*.4; e=np.minimum(u,1-u); c=np.float32(HC)[None,None]*(.45+.95*s)[...,None]; warm=sm(.6,.75,noise(u*9+k*3,v*1.4+k*2,8.))[...,None]; c=c*(1+warm*np.float32([.12,.28,.5])); gl=(np.exp(-((v-.36-.05*np.sin(u*9+k))/.11)**2)*sm(.45,.7,s))[...,None]; c=c+gl*np.float32([.13,.14,.17]); c*=(1-.6*sm(.86,.97,ridge(noise(u*13+k*11,v*1.6,3.))))[...,None]; c*=(.18+.82*sm(.02,.10,e))[...,None]; c*=(.55+.45*sm(0,.25,v))[...,None]; return np.clip(c,0,1).astype(np.float32)
