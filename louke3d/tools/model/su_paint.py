# 蘇姑娘的上色：臉取自原畫筆觸，其餘用程式畫
from su_form import *
from paintkit import *
def face_map():
    im=cv2.imread(ART+'su_r.webp',-1).astype(np.float32)/255; im=im[:,:,:3]; h,w=im.shape[:2]; y,x=np.mgrid[0:h,0:w]; w3=np.float32([.114,.587,.299]); L=im@w3
    E=lambda cx,cy,rx,ry:((x-cx)/rx)**2+((y-cy)/ry)**2<1; box=lambda a,b,c,d:(x>a)&(x<c)&(y>b)&(y<d)
    eye=E(370,309,38,25)|E(485,306,37,25); brow=box(346,266,404,292)|box(448,264,506,290); mark=E(426,252,27,22); feat=eye|brow|mark|box(396,362,458,398)|box(384,404,470,446)
    oval=E(427,350,96,150); bl=cv2.GaussianBlur(L,(0,0),9); hair=(L<bl-.07)|(L<.42); hair=cv2.dilate((hair&~feat).astype(np.uint8),np.ones((7,7)))>0; hair&=~feat; bad=hair|~oval
    ok=~bad; sk=np.median(im[ok&~feat],0); from scipy import ndimage as nd; ix=nd.distance_transform_edt(bad,return_distances=False,return_indices=True); f=im[ix[0],ix[1]]; soft=cv2.GaussianBlur(f,(0,0),12); k=cv2.GaussianBlur(bad.astype(np.float32),(0,0),3)[...,None]; f=f*(1-k)+soft*k
    m=(ok&~feat).astype(np.float32); lo=cv2.GaussianBlur(f*m[...,None],(0,0),32)/np.maximum(cv2.GaussianBlur(m,(0,0),32),.02)[...,None]; g=f/np.maximum(lo,.05)*sk; f=f*.3+g*.7; nk=cv2.GaussianBlur((E(427,350,24,62)).astype(np.float32),(0,0),9)[...,None]*.45; f=f*(1-nk)+cv2.GaussianBlur(f,(0,0),14)*nk; mk=cv2.GaussianBlur(E(427,352,98,142).astype(np.float32),(0,0),8); return f,mk,sk
FM,FK,SK=face_map(); _s=np.float32([.90,.97,1.])*.80; SK=SK*_s; FM=FM*_s
def art_xy(p): return 427+p[:,0]/WX*1664,(1-p[:,1])*1664
K.SK=SK; K.FS=cv2.GaussianBlur(FM,(0,0),6); K.art_xy=art_xy; K.over=shirt; K.eye=(.0343*WX,.8135); K.lidw,K.lidh=.0225,.0125
HC=col(30,31,35)
def skin_head(p,n):
    x,y,z=p.T; b=K.SK*(.92+.14*brush(p)); X,Y=art_xy(p); f=sample(FM,X,Y); k=(sample(FK,X,Y)[:,0]*sm(.10,.42,n[:,2])*(z>0))[:,None]; c=b*(1-k)+f*k; c=c*(.42+.58*ao(p,n,[head,cap,shirt],1.1)); ne=sm(.72,.68,y)[:,None]; c=c*(1-.14*ne)
    cl=line(y-.636-.09*np.abs(x)*.5,.0020)*(np.abs(x)>.012)*(np.abs(x)<.075)*(z>0)*.16; st=.045*line(np.abs(x)-np.interp(y,[.628,.725],[.011,.028]),.0014)*(z>-.01)*(y<.70)*(y>.635); bl=.35*np.exp(-((np.abs(x)-.040)/.013)**2-((y-.782)/.009)**2)*(z>0); c=c*(1-bl[:,None]*np.float32([.30,.22,.0])); return c*(1-np.clip(cl+st,0,.6)[:,None])
SH_,TR,SKA,SKB,SKC,OV,BD,TI,RBN=col(48,66,73),col(41,44,47),col(52,62,66),col(66,63,60),col(38,45,49),col(42,46,48),col(40,43,46),col(104,98,92),col(118,107,98)
TEAR=[(-1,.018,.012,.020),(-1,.112,.020,.015),(1,.150,.010,.018)]
def paint(name,p,n):
    x,y,z=p.T
    if name=='head': return skin_head(p,n)
    if name[:3]=='arm': return skin_arm(p,n)
    if name[:3]=='lid': return lid(p,n)
    if name=='shirt':
        s0=sleeve0(p); f=np.maximum(folds_body(p)*sm(-.02,.03,s0),folds_arm(p)*sm(.03,-.01,s0)); q=arm_tl(p); l,s,h=q.T; c=np.broadcast_to(SH_,p.shape).copy(); w=np.abs(x)-VN(y); b=cloth0(p); ins=(sl_shape(q)<-.004)&(l>.2); lap=(np.abs(w-.0125)<.0145)&(b>-.004)&(z>-.06)&(y>.5); c[lap]=TR*1.15; f=np.where(lap,f*.2,f)
        cu=(np.abs(l-(LE-.022))<.0255)&(s0<.012); c[cu]=TR; f=np.where(cu,f*.35,f); ink=line(np.abs(w-.0125)-.0135,.0014)*(b>-.004)*(z>-.06)*(y>.5)*.9+(line(l-(LE-.0465),.0016)*.95+line(l-(LE-.006),.0011)*.5)*(s0<.012)
        v=cloth(c,p,n,f,ink,[shirt,skirt,head],11,.30); v=v*(1-.35*ins[:,None]); st=ridge(noise(l*4+3,h*70+l*30,s*60))>.985; v=v*(1+.45*((st&(s0<.01)&~cu)[:,None])*np.float32([1.1,1.,.85]))
        for sg,tl,th_,r in TEAR:   # 破洞，露出皮膚
            m=np.hypot((l-tl)/.8,(s-th_)*1.)-r*(1+.55*(noise(l*120+tl*50,s*120,h*60)-.5)*2); on=(np.sign(x)==sg)&(h>-.02)&(s>-.01); v=np.where((on&(m<0))[:,None],K.SK*.82*(.85+.2*brush(p)),v); v=v*(1-.9*(on*line(m,.0016))[:,None])
        return v
    if name=='skirt':
        a=ang(p); f=pleats(p); b=skirt0(p); g=noise(np.cos(a)*7+2,np.sin(a)*7+y*.8,y*1.2)[:,None]; g2=noise(np.cos(a)*15+7,np.sin(a)*15+y*.6,y*.9)[:,None]; c=SKC+(SKA-SKC)*sm(.30,.62,g); c=c+(SKB-c)*sm(.58,.72,g2)*.8; ov=(b>.0030)&(y<OVER(p)+.0)|((y>OVER(p))&(b>.0045)); ov=(b>.0036)&(y>OVER(p)-.004); r=(y-OVER(p))
        c=np.where(ov[:,None],OV*(.80+.62*g)*(1-.30*sm(.12,-.02,r))[:,None],c); ink=ov*(line(r,.0035)*.9+line(r-.022-.01*g[:,0],.0011)*.4)+line(y-HEM(p)-.012,.0013)*.5; under=(~ov)*sm(-.03,.0,r)*(r<.0)*.55; grime=sm(-.30,-.58,y)*.45; ins=b<-.004; v=cloth(c,p,n,f,np.clip(ink+under,0,1),[skirt,band,shirt],13,.28)*(1-grime)[:,None]; st=ridge(noise(a*30,y*1.4+a*2,5.))>.975; v=v*(1+.7*(st&~ov)[:,None]*np.float32([1.1,1.,.85])); return v*(1-.45*ins[:,None])
    if name=='band':
        b=SK_(p); s=skirt0(p); rb=(y<.488); t=np.abs(y-.518-.05*x)<.0105; kn=np.linalg.norm((p-np.float32([-.082,.517,KNZ+.010]))*[.6,1,1],axis=1)<.024; c=np.where((rb|kn)[:,None],RBN,np.where((t&(b>.007))[:,None],TI,BD)); u=np.min([np.where(np.abs(curve(p,cv)[0])<9,curve(p,cv)[0]-ww,9) for cv,ww in RB],0); f=np.where(rb,ridge(noise(x*120,y*8,3.))**3*.8,ridge(noise(x*24,y*60,z*24))**3*.7); ink=(rb*line(u,.0013)*.9)+(~rb)*(~kn)*(line(np.abs(y-.518-.05*x)-.0100,.0014)*.95+line(np.abs(y-.5195)-.0375,.0016)*.9); return cloth(c,p,n,f,ink,[band,skirt],14,.22)
    if name=='legs': return cloth(col(84,84,82),p,n,0*x,0*x,[legs,boots],15,.2)
    if name=='boots': ink=line(y+.5905,.0014)*.9+line(np.abs(np.abs(x)-.058-.06*np.clip(z,0,.2)),.0011)*(z>.03)*.7; return cloth(np.where((y<-.5905)[:,None],col(96,88,78),col(44,50,54)),p,n,0*x,ink,[boots],16,.2)
    if name=='orn':
        c=np.broadcast_to(col(134,112,78),p.shape).copy()
        for cc,r in FL: d=np.linalg.norm(p-np.float32(cc),axis=1); on=d<r*1.35; ce=np.linalg.norm(p-np.float32(cc)-norm(np.float32([np.sign(cc[0])*.35,.25,1.]))*.004,axis=1)<.0046; c[on]=col(112,64,62)*(.62+.55*sm(0,r,d[on]))[:,None]; c[ce]=col(170,140,86)
        return c*(.7+.4*brush(p,2))*(.4+.6*ao(p,n,[orn,cap]))
    if name in('cap','bun','mane'):
        if name=='bun': g=bun_g(p); st=g[2]*.5+noise(x*120,y*120,z*120)*.5; dk=g[1]
        elif name=='cap': a=np.arctan2(np.abs(x),z+.03); st=noise(a*5+y*70,a*18,np.sign(x)+z*9); dk=ridge(noise(a*3+y*26,np.sign(x)*2,z*12))**4+line(x,.0012)*(z>0)*(y>.85)
        else: st=noise(x*150,y*7,z*30); dk=ridge(noise(x*60,y*4,2.))**4
        return HC*(.45+.85*st[:,None])*(1-.75*np.clip(dk,0,1)[:,None])*(.4+.6*ao(p,n,[cap,bun,head]))
SIZE=3072
DENS=dict(skirt=.78,legs=.3,mane=.6,orn=1.6,boots=.8,band=1.2)
HAIR=lambda t:np.clip((t.astype(np.float32)@np.float32([.114,.587,.299]))[...,None]*np.float32([1.03,1.0,.93])*.80,0,255 if t.dtype==np.uint8 else 1).astype(t.dtype)   # 髮色去掉暖調
