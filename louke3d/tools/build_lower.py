# 下半身貼圖：全部從角色自己的原畫取樣（裙褶往下延伸、袖子當褲管、腰帶當綁腿）
# 用法：python build_lower.py <art 資料夾>
import sys,cv2,json,numpy as np
A=sys.argv[1]; rng=np.random.default_rng(5)
rd=lambda n:cv2.imread(f'{A}/{n}',-1).astype(np.float32)/255
def runs(al,v):
    r=al[int(v*(al.shape[0]-1))]>.5; e=np.flatnonzero(np.diff(np.r_[0,r.astype(int),0])); return [(int(a),int(b)) for a,b in zip(e[::2],e[1::2]) if b-a>al.shape[1]*.03]
def warp(img,xf,yf,W,H):   # xf,yf: 輸出格 (s,t) → 來源像素
    s,t=np.meshgrid((np.arange(W)+.5)/W,(np.arange(H)+.5)/H); return cv2.remap(img,xf(s,t).astype(np.float32),yf(s,t).astype(np.float32),cv2.INTER_CUBIC,borderMode=cv2.BORDER_REFLECT)
def noise(W,H,cx,cy): return cv2.resize(rng.random((cy,cx)).astype(np.float32),(W,H),interpolation=cv2.INTER_CUBIC)
tri=lambda x:np.abs((x+1)%2-1)
sm=lambda a,b,x:(lambda k:k*k*(3-2*k))(np.clip((x-a)/(b-a),0,1))
def save(n,rgb,al): cv2.imwrite(f'{A}/{n}',(np.clip(np.dstack([rgb,al]),0,1)*255).round().astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,88])

def skirt(k,v0,strip,cloth):   # v0：接縫；strip：可往上取樣的裙面高度；cloth：鞋面布料 (u0,v0,u1,v1)
    spec=None
    for m in 'rf':
        im=rd(f'{k}_{m}.webp'); h,w=im.shape[:2]; al=im[:,:,3]; rgb=im[:,:,:3]; W,H=1024,1400; vs=np.linspace(0,1,64)
        L,R=[],[]
        for q in vs:
            r=runs(al,v0-strip*q); L.append(r[0][0]); R.append(r[-1][1])
        if spec is None: spec={'span':[[round(L[0]/w,4),round(R[0]/w,4)]],'v0':v0}
        L,R=[cv2.GaussianBlur(np.float32(a).reshape(-1,1),(1,9),0).ravel() for a in(L,R)]
        wob=noise(W,H,5,7)-.5; wob*=np.linspace(0,1,H)[:,None]
        def yy(s,t): return tri(t*2.15+wob*.35)          # 0..1 來回取樣，接縫處連續
        def xf(s,t): q=yy(s,t); a=np.interp(q,vs,L); b=np.interp(q,vs,R); return a+(b-a)*(.03+.94*np.clip(s+wob*.03,0,1))
        o=warp(rgb,xf,lambda s,t:(v0-strip*yy(s,t))*(h-1),W,H)
        t=(np.arange(H)+.5)[:,None]/H; s=(np.arange(W)+.5)[None]/W
        o*=(1-.38*sm(.45,1,t))[...,None]                  # 裙襬沾濕變深
        stain=sm(.45,.75,noise(W,H,14,8)*.6+t*.55); o*=(1-.25*stain)[...,None]
        fold=noise(W,3,26,1)[1][None]; o*=(.86+.28*fold)[...,None]
        rag=.952+.03*np.sin(s*37+fold*9)*.5-.05*np.abs(noise(W,3,70,1)[1][None]-.35); a=(t<rag).astype(np.float32); a=cv2.GaussianBlur(a,(0,0),1.6)
        ed=sm(.0,.018,rag-t); o*=(.15+.85*ed)[...,None]
        for _ in range(16):                              # 破口
            x,y=int(rng.uniform(.05,.95)*W),int(rng.uniform(.8,.97)*H); cv2.fillPoly(a,[np.int32([[x-rng.integers(4,13),H],[x+rng.integers(4,13),H],[x+rng.integers(-3,3),y]])],0)
        u0,b0,u1,b1=cloth; sh=cv2.resize(rgb[int(b0*h):int(b1*h),int(u0*w):int(u1*w)],(W,136))*.75
        save(f'{k}_l{m}.webp',np.vstack([o,sh]),np.vstack([a,np.ones((136,W),np.float32)]))
    return spec

def trousers(k,v0,legs,sleeve,belt,cloth):
    im=rd(f'{k}_r.webp'); h,w=im.shape[:2]; rgb=im[:,:,:3]; W,H=512,1400; out=[]
    for n,(a,b) in enumerate(legs):
        fl=n==1; wob=noise(W,H,4,8)-.5
        strip=warp(rgb,lambda s,t:(a+(b-a)*(.04+.92*s))*w,lambda s,t:(v0-.05*tri(t*H/90))*h,W,H)
        sl=np.float32(sleeve); q=lambda t:.02+.96*np.clip(t/.66,0,1)
        g=lambda i:(lambda t:np.interp(q(t),sl[:,0],sl[:,i]))
        c=warp(rgb,lambda s,t:(lambda x0,x1,e:(x0+(x1-x0)*(.05+.9*(1-e if fl else e))))(g(2)(t),g(3)(t),np.clip(s+wob*.05,0,1))*w,lambda s,t:g(1)(t+(.05*fl))*h,W,H)
        u0,b0,u1,b1=belt; bands=warp(rgb,lambda s,t:(u0+(u1-u0)*(1-s if fl else s))*w,lambda s,t:(b0+(b1-b0)*tri(.37*fl+(t+(s-.5)*.05*(1 if fl else -1))*13))*h,W,H)
        t=(np.arange(H)+.5)[:,None]/H; s=(np.arange(W)+.5)[None]/W; j=(noise(W,H,30,60)-.5)*.02
        o=strip*(1-sm(.02,.09,t))[...,None]+c*sm(.02,.09,t)[...,None]; kk=(t+j>.665).astype(np.float32); kk=cv2.GaussianBlur(kk,(0,0),1.2)[...,None]; o=o*(1-kk)+bands*.92*kk
        o*=(1-.75*np.exp(-((t+j-.665)/.006)**2))[...,None]    # 褲腳收口的墨線
        o*=(1-.35*sm(.55,1,t)*sm(.3,.7,noise(W,H,10,20)))[...,None]; o*=(.35+.65*sm(0,.05,np.minimum(s,1-s)))[...,None]
        out.append(o)
    u0,b0,u1,b1=cloth; sh=cv2.resize(rgb[int(b0*h):int(b1*h),int(u0*w):int(u1*w)],(W*2,136))*.5
    o=np.vstack([np.hstack(out),sh]); al=np.ones(o.shape[:2],np.float32); save(f'{k}_lr.webp',o,al); save(f'{k}_lf.webp',o*.82,al)
    return {'span':[[round(a,4),round(b,4)] for a,b in legs],'v0':v0}

def back(k,parts,hair,band):   # 側面與背面：同一個輪廓，把臉、手、樂器換成頭髮與衣料
    im=rd(f'{k}_r.webp'); h,w=im.shape[:2]; rgb=im[:,:,:3]; y,x=np.mgrid[0:h,0:w].astype(np.float32); v=y/h; u=x/w; o=rgb.copy()
    def fill(src,mask,sx=1.,sy=1.,wob=.0,dim=1.):       # src 區塊來回鋪滿 mask
        u0,v0,u1,v1=src; n=(noise(w,h,6,9)-.5)*wob; m=cv2.GaussianBlur(mask.astype(np.float32),(0,0),5)[...,None]
        c=cv2.remap(rgb,((u0+(u1-u0)*tri((u-u0)/(u1-u0)/sx+n))*w).astype(np.float32),((v0+(v1-v0)*tri((v-v0)/(v1-v0)/sy+n))*h).astype(np.float32),cv2.INTER_CUBIC)
        g=cv2.GaussianBlur(c,(0,0),40); c=g+(c-g)*.8; md=np.median(c[mask],0); c=md+(c-md)*.7   # 壓低對比，淡化重複花紋
        o[:]=o*(1-m)+c*dim*m
    for src,box,sx,sy,wob,dim in parts: fill(src,(u>box[0])&(v>box[1])&(u<box[2])&(v<box[3]),sx,sy,wob,dim)
    if band: v0,v1,bu0,bu1,x0,x1=band; m=((v>v0)&(v<v1)&(u>x0)&(u<x1)).astype(np.float32)[...,None]; c=cv2.remap(rgb,((bu0+(bu1-bu0)*tri((u-x0)/(bu1-bu0)/1.5))*w).astype(np.float32),y,cv2.INTER_CUBIC); o=o*(1-m)+c*m
    cx,cy,rx,vb,sp=hair; edge=vb+(noise(w,3,34,1)[1][None]-.5)*sp; hm=cv2.GaussianBlur(((np.abs(u-cx)<rx)&(v<edge)).astype(np.float32),(0,0),2)
    ang=np.arctan2(u*w-cx*w,np.maximum(v*h-cy*h,1)+420); a1=noise(1600,3,260,1)[1]; a2=noise(1600,3,60,1)[1]; q=((ang/np.pi+.5)*1599+(noise(w,h,5,7)-.5)*26).clip(0,1599).astype(int)
    st=.25+.5*a2[q]+.55*np.clip(a1[q],0,1); gl=1+1.1*np.exp(-((v-(cy+.075))/.035)**2); st*=gl; st*=sm(.08,.3,a1[q])*.8+.2; st*=1-.5*sm(vb-.12,vb,v)
    hc=np.float32([.105,.1,.095]) if k=='su' else np.float32([.12,.135,.14]); o=o*(1-hm[...,None])+(st[...,None]*hc)*hm[...,None]
    o*=(1-.45*np.exp(-((v-edge)/.012)**2)*(np.abs(u-cx)<rx))[...,None]
    cv2.imwrite(f'{A}/{k}_b.webp',(np.clip(o,0,1)*255).round().astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,86])

def rims(k):   # 真人／畫皮各自的邊緣厚度（R＝真人、G＝畫皮）
    from scipy import ndimage as nd
    d=cv2.imread(f'{A}/{k}_d.png'); H,W=d.shape[:2]; o=np.zeros((H,W,3),np.uint8)
    for m,c in(('r',2),('f',1)):
        a=cv2.resize(rd(f'{k}_{m}.webp')[:,:,3],(W,H),interpolation=cv2.INTER_AREA)>.5; a=np.pad(a,1); a=np.vstack([a[:-1],np.repeat(a[-2:-1],400,0)])
        v=np.clip(nd.distance_transform_edt(a)[1:H+1,1:W+1]/(.13*H),0,1); o[:,:,c]=(cv2.GaussianBlur(np.sqrt(1-(1-v)**2).astype(np.float32),(0,0),1.)*255).round()
    cv2.imwrite(f'{A}/{k}_t.png',o)

if __name__=='__main__':
    rims('su'); rims('chen')
    spec={'su':skirt('su',.975,.13,(.62,.87,.72,.93)),
      'chen':trousers('chen',.985,[(.158,.474),(.518,.797)],[(0,.493,.772,.92),(.5,.661,.793,.965),(1,.795,.808,.965)],(.26,.655,.62,.715),(.62,.555,.70,.605))}
    sk=(.13,.85,.84,.97); sl=(.05,.545,.19,.68)
    back('su',[(sl,(.02,.31,.62,.455),1.6,1.2,.25,1.),(sl,(.2,.31,.98,.455),1.6,1.2,.25,1.),(sk,(.2,.5,.74,.86),1,1.6,.1,1.),(sl,(.03,.455,.27,.72),1.3,1,.2,1.),(sl,(.7,.455,.97,.71),1.3,1,.2,1.)],(.44,.02,.2,.4,.05),(.455,.51,.25,.42,.24,.73))
    back('chen',[((.78,.36,.92,.6),(.0,.27,.75,.655),1.6,1.3,.25,1.),((.78,.36,.92,.6),(.0,.4,.24,.66),1.3,1,.2,1.)],(.5,.03,.3,.265,.05),None)
    print(json.dumps(spec))
