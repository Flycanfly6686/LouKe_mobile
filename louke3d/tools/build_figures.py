import sys,os,glob,json,numpy as np,cv2,onnxruntime as ort,ncnn
from scipy import ndimage as nd
A,M,OUT=sys.argv[1:4]; only=sys.argv[4:]
os.makedirs(OUT,exist_ok=True)
ds=ort.InferenceSession(M+'/d.onnx'); inn=ds.get_inputs()[0].name
net=ncnn.Net(); net.opt.use_vulkan_compute=False; net.opt.use_fp16_arithmetic=False; net.opt.use_bf16_storage=False; net.opt.num_threads=2
net.load_param(M+'/r/models/realesrgan-x4plus-anime.param'); net.load_model(M+'/r/models/realesrgan-x4plus-anime.bin')
import hashlib
def up4(bgr):
    p=OUT+'/../cache/'+hashlib.md5(bgr.tobytes()).hexdigest()+'.npy'
    if not os.path.exists(p): np.save(p,(up4_(bgr)*255).round().astype(np.uint8))
    return np.load(p).astype(np.float32)/255
def up4_(bgr):
    h,w=bgr.shape[:2]; o=np.zeros((h*4,w*4,3),np.float32); T=160;P=12
    pad=cv2.copyMakeBorder(bgr,P,P,P,P,cv2.BORDER_REFLECT)
    for y in range(0,h,T):
        for x in range(0,w,T):
            hh=min(T,h-y);ww=min(T,w-x)
            t=pad[y:y+hh+2*P,x:x+ww+2*P][:,:,::-1].astype(np.float32)/255
            arr=np.ascontiguousarray(t.transpose(2,0,1)); mat=ncnn.Mat(arr).clone(); ex=net.create_extractor(); ex.input('data',mat)
            _,rm=ex.extract('output'); r=np.array(rm).copy().transpose(1,2,0)[:,:,::-1]
            o[y*4:(y+hh)*4,x*4:(x+ww)*4]=r[P*4:(P+hh)*4,P*4:(P+ww)*4]
    return np.clip(o,0,1)
def depth(bgr):
    h0,w0=bgr.shape[:2]; n=max(h0,w0); py,px=n-h0,(n-w0)//2
    bgr=cv2.copyMakeBorder(bgr,py,0,px,n-w0-px,cv2.BORDER_CONSTANT,value=tuple(map(int,bgr[0,0]))); h=w=n; W=H=518
    im=cv2.resize(bgr,(W,H),interpolation=cv2.INTER_CUBIC)[:,:,::-1].astype(np.float32)
    im=(im/255-[.485,.456,.406])/[.229,.224,.225]
    d=ds.run(None,{inn:im.transpose(2,0,1)[None].astype(np.float32)})[0].squeeze()
    return cv2.resize(d,(w,h),interpolation=cv2.INTER_CUBIC)[py:,px:px+w0]
meta={}
if __name__=='__main__':
  for f in sorted(glob.glob(A+'/fig_*_color.png')):
    k=os.path.basename(f)[4:-10]
    if only and k not in only: continue
    c=cv2.cvtColor(cv2.imread(f,-1),cv2.COLOR_BGR2BGRA) if cv2.imread(f,-1).shape[2]==3 else cv2.imread(f,-1)
    fk=cv2.imread(f'{A}/fig_{k}_fake.png',-1); h,w=c.shape[:2]
    if fk.shape[:2]!=(h,w): print(k,'fake size',fk.shape); fk=cv2.resize(fk,(w,h))
    a=(c[:,:,3]>127).astype(np.uint8)
    lb,n=nd.label(a); 
    if n>1:
        sz=nd.sum(a,lb,range(1,n+1)); a=np.isin(lb,[i+1 for i,s in enumerate(sz) if s>60]).astype(np.uint8)
    # 白色鑲邊：把緊貼邊緣的過亮像素用內側顏色取代
    def fillbg(img,m):
        idx=nd.distance_transform_edt(m==0,return_indices=True)[1]; return img[idx[0],idx[1]]
    rgb=c[:,:,:3]
    edge=nd.distance_transform_edt(a)
    lum=rgb.max(2).astype(int); 
    if k in('su',):                       # 髮間殘留的白底
        nb=((rgb.min(2)>205)&(edge<14)); 
        lb,n=nd.label(nb); a[nd.binary_dilation(nb,iterations=1)]=0
    er=cv2.erode(a,np.ones((3,3),np.uint8))
    base=fillbg(rgb,er)
    big=up4(base)
    fr=fk[:,:,2].astype(np.float32); af=(fk[:,:,3]>127).astype(np.uint8); lb,n=nd.label(af); sz=nd.sum(af,lb,range(1,n+1)); af=np.isin(lb,[i+1 for i,s in enumerate(sz) if s>60]).astype(np.uint8)
    if k=='su': af=af&a
    fr=cv2.GaussianBlur(fillbg(fr,cv2.erode(af,np.ones((3,3),np.uint8))),(0,0),.55)
    fbig=up4(cv2.cvtColor(np.clip(fr,0,255).astype(np.uint8),cv2.COLOR_GRAY2BGR)).mean(2)
    # 畫皮：用紅圖的明暗，配真人的色相；直方圖對齊
    yb=big@np.float32([.114,.587,.299])
    A4=cv2.resize(a.astype(np.float32),(w*4,h*4),interpolation=cv2.INTER_CUBIC); A4=cv2.GaussianBlur(A4,(0,0),2.2); 
    m4=A4>.5; F4=cv2.GaussianBlur(cv2.resize(af.astype(np.float32),(w*4,h*4),interpolation=cv2.INTER_CUBIC),(0,0),2.2); mf4=F4>.5
    q=np.linspace(0,100,65); fy=np.interp(fbig,np.maximum.accumulate(np.percentile(fbig[mf4],q)+np.arange(65)*1e-6),np.percentile(yb[m4],q))
    cr=cv2.GaussianBlur(big,(0,0),14); cy=cr@np.float32([.114,.587,.299])
    fbgr=np.clip(cr/(cy[...,None]+.03)*fy[...,None]*.92+fy[...,None]*.06,0,1)
    TH=1664; TW=int(round(w*4*TH/(h*4)))
    rs=lambda i:cv2.resize(i,(TW,TH),interpolation=cv2.INTER_AREA)
    for nme,i in(('r',big),('f',fbgr)):
        al=np.clip((rs(A4 if nme=='r' else F4)-.5)*3+.5,0,1); o=np.dstack([rs(i),al]); cv2.imwrite(f'{OUT}/{k}_{nme}.webp',(np.clip(o,0,1)*255).round().astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,86])
    # 深度
    def dep(img,a,er):
        g=np.where(a[...,None]>0,img,np.uint8([110,110,110])); P=60
        g=cv2.copyMakeBorder(g.astype(np.uint8),P,0,P,P,cv2.BORDER_CONSTANT,value=(110,110,110))
        d=(depth(g)+depth(g[:,::-1])[:,::-1])/2
        d=d[P:,P:-P]; ins=er>0
        lo,hi=np.percentile(d[ins],[4,99.5]); d=np.clip((d-lo)/(hi-lo),0,1.1)/1.1
        return fillbg(d.astype(np.float32),er)
    dr=dep(base,a,er); df=dep((np.clip(cv2.resize(fbgr,(w,h),interpolation=cv2.INTER_AREA),0,1)*255).astype(np.uint8),af,cv2.erode(af,np.ones((3,3),np.uint8)))
    un=np.maximum(a,af); dt=nd.distance_transform_edt(np.vstack([un,np.repeat(un[-1:],200,0)]))[:h]
    R=.13*h; t=np.clip(dt/R,0,1); inf=np.sqrt(1-(1-t)**2)
    # 打包：R=真人深度 G=畫皮深度 B=膨脹厚度
    pk=np.dstack([inf,df,dr]); pk=cv2.GaussianBlur(pk.astype(np.float32),(0,0),.7)
    pk=cv2.resize(pk,(w*2,h*2),interpolation=cv2.INTER_CUBIC)
    cv2.imwrite(f'{OUT}/{k}_d.png',(np.clip(pk,0,1)*255).round().astype(np.uint8))
    # 眼睛：在街景裡找立繪位置，換算到立繪座標
    st=cv2.imread(f'{A}/street_{k}_real.jpg',0).astype(np.float32); tg=cv2.cvtColor(cv2.imread(f'{A}/fig_{k}.png',-1)[:,:,:3],cv2.COLOR_BGR2GRAY)
    H0=int(h*.5); best=(-1,)
    st=cv2.GaussianBlur(st,(0,0),1.5)
    for s in np.arange(.8,2.4,.02):
        t=cv2.GaussianBlur(cv2.resize(tg[:H0],None,fx=s,fy=s).astype(np.float32),(0,0),1.5); mk=cv2.resize((a[:H0]*1.).astype(np.float32),(t.shape[1],t.shape[0]))
        if t.shape[0]>720 or t.shape[1]>1280: break
        r=cv2.matchTemplate(st,t,cv2.TM_CCORR_NORMED,mask=mk); _,v,_,p=cv2.minMaxLoc(np.nan_to_num(r,posinf=0,neginf=0))
        if v>best[0]: best=(v,s,p)
    meta[k]={'w':w,'h':h,'fit':[round(float(best[0]),3),round(float(best[1]),3),*map(int,best[2])]}
    print(k,meta[k],flush=True)
  json.dump(meta,open(f'{os.path.dirname(os.path.abspath(__file__))}/meta/meta_{only[0] if only else "all"}.json','w'))
