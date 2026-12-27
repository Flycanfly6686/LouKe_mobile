# 塑形工具：用距離函數（SDF）雕形體 → 轉成網格 → 減面 → 展 UV → 逐像素上色 → 輸出帶骨架的 GLB
import numpy as np, json, struct, cv2, io
from scipy.interpolate import PchipInterpolator
from skimage import measure
import fast_simplification, xatlas, numba
rng=np.random.default_rng(7); LAT=rng.random((48,48,48)).astype(np.float32)
sm=lambda a,b,x:(lambda k:k*k*(3-2*k))(np.clip((x-a)/(b-a),0,1))
mix=lambda a,b,k:a+(b-a)*k
norm=lambda v:v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-9)
def noise(*c):   # 3D 值雜訊 0..1
    c=[np.asarray(x,np.float32) for x in np.broadcast_arrays(*c)]; i=[np.floor(x).astype(np.int32) for x in c]; f=[x-y for x,y in zip(c,i)]; f=[x*x*(3-2*x) for x in f]; o=0
    for a in(0,1):
        for b in(0,1):
            for d in(0,1): o=o+LAT[(i[0]+a)%48,(i[1]+b)%48,(i[2]+d)%48]*(f[0] if a else 1-f[0])*(f[1] if b else 1-f[1])*(f[2] if d else 1-f[2])
    return o
ridge=lambda n:1-np.abs(2*n-1)              # 接近 1 的地方是摺痕
def smin(a,b,k): h=np.clip(.5+.5*(b-a)/k,0,1); return b+(a-b)*h-k*h*(1-h)
smax=lambda a,b,k:-smin(-a,-b,k)
def seg(p,a,b,ra,rb=None):                  # 兩端粗細不同的膠囊
    a,b=np.float32(a),np.float32(b); rb=ra if rb is None else rb; d=b-a; t=np.clip(((p-a)@d)/(d@d),0,1); return np.linalg.norm(p-a-t[...,None]*d,axis=-1)-(ra+(rb-ra)*t)
def curve(p,pts,r=None):                    # 到折線的距離與沿線比例
    best=np.full(p.shape[:-1],9.,np.float32); tt=np.zeros_like(best); L=np.r_[0,np.cumsum([np.linalg.norm(np.subtract(b,a)) for a,b in zip(pts,pts[1:])])]
    for n,(a,b) in enumerate(zip(pts,pts[1:])):
        a,b=np.float32(a),np.float32(b); d=b-a; t=np.clip(((p-a)@d)/(d@d),0,1); q=np.linalg.norm(p-a-t[...,None]*d,axis=-1); m=q<best; best=np.where(m,q,best); tt=np.where(m,(L[n]+t*(L[n+1]-L[n]))/L[-1],tt)
    return best,tt
def smooth_pts(pts,n=24):
    pts=np.float32(pts); t=np.r_[0,np.cumsum(np.linalg.norm(np.diff(pts,axis=0),axis=1))]; from scipy.interpolate import CubicSpline; return CubicSpline(t,pts)(np.linspace(0,t[-1],n)).astype(np.float32)
def ell(p,c,r): q=(p-np.float32(c))/np.float32(r); k=np.linalg.norm(q,axis=-1); return (k-1)*min(r)
class Loft:                                  # 沿高度變化的橫斷面：半寬、前深、後深
    def __init__(s,T,n=2.3,zc=-.01): T=np.array(sorted(T)); s.y=T[:,0]; s.f=[PchipInterpolator(T[:,0],T[:,i]) for i in(1,2,3)]; s.n=n; s.zc=zc
    def __call__(s,p,dz=0):
        y=np.clip(p[...,1],s.y[0],s.y[-1]); w,zf,zb=[f(y).astype(np.float32) for f in s.f]; z=p[...,2]-s.zc; a=np.where(z>0,zf+dz-s.zc,s.zc-zb); a=np.maximum(a,.003); w=np.maximum(w,.003)
        q=((np.abs(p[...,0])/w)**s.n+(np.abs(z)/a)**s.n+1e-9)**(1/s.n); r=np.sqrt(p[...,0]**2+z**2); return np.maximum(np.where(q>.2,r*(1-1/np.maximum(q,.2)),-np.minimum(w,a)*.8),np.maximum(p[...,1]-s.y[-1],s.y[0]-p[...,1]))
def mesh(f,lo,hi,res,tris):
    ax=[np.arange(a,b+res,res,dtype=np.float32) for a,b in zip(lo,hi)]; v=np.empty([len(a) for a in ax],np.float32)
    for i in range(0,len(ax[0]),24): X=np.stack(np.meshgrid(ax[0][i:i+24],ax[1],ax[2],indexing='ij'),-1); v[i:i+24]=f(X)
    P,F,_,_=measure.marching_cubes(v,0,spacing=(res,)*3); P=(P+np.float32(lo)).astype(np.float32); F=F[:,::-1].astype(np.int32)
    if len(F)>tris: P,F=fast_simplification.simplify(P,F,target_count=tris,agg=7)
    P=P.astype(np.float32); return orient(P,F.astype(np.int32),f)
def grad(f,P,e=.0012): return norm(np.stack([f(P+np.float32(d)*e)-f(P-np.float32(d)*e) for d in np.eye(3)],-1))
def orient(P,F,f):
    N=grad(f,P); fn=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]); 
    if (fn*N[F].mean(1)).sum()<0: F=F[:,::-1].copy()
    return P,F,N.astype(np.float32)
def vnormals(P,F): n=np.zeros_like(P); fn=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]); [np.add.at(n,F[:,i],fn) for i in range(3)]; return norm(n).astype(np.float32)
@numba.njit(cache=True)
def _rast(uv,F,part,S,I,B):
    for t in range(len(F)):
        a,b,c=uv[F[t,0]],uv[F[t,1]],uv[F[t,2]]; D=(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1])
        if abs(D)<1e-9: continue
        for y in range(max(0,int(min(a[1],b[1],c[1]))-1),min(S,int(max(a[1],b[1],c[1]))+2)):
            for x in range(max(0,int(min(a[0],b[0],c[0]))-1),min(S,int(max(a[0],b[0],c[0]))+2)):
                u=((b[0]-x-.5)*(c[1]-y-.5)-(c[0]-x-.5)*(b[1]-y-.5))/D; v=((c[0]-x-.5)*(a[1]-y-.5)-(a[0]-x-.5)*(c[1]-y-.5))/D; w=1-u-v
                if min(u,v,w)>-.02: I[y,x]=t; B[y,x,0]=u; B[y,x,1]=v; B[y,x,2]=w
def atlas(parts,S,paint,wrap=1):   # parts: [(名稱,P,F,N,密度)] → 合併展 UV、逐像素呼叫 paint(名稱,位置,法線)
    P=[];F=[];N=[];Q=[];pid=[];o=0
    for i,(nm,p,f,n,k) in enumerate(parts): P.append(p);N.append(n);F.append(f+o);Q.append(p*k+[i*3,0,0]);pid.append(np.full(len(f),i));o+=len(p)
    P,F,N,Q,pid=map(np.concatenate,(P,F,N,Q,pid)); a=xatlas.Atlas(); a.add_mesh(Q.astype(np.float32),F.astype(np.uint32),N.astype(np.float32)); co=xatlas.ChartOptions(); co.max_cost=3.; po=xatlas.PackOptions(); po.resolution=S; po.padding=5; po.bilinear=True; a.generate(co,po); vm,F2,uv=a[0]
    F2=F2.astype(np.int32); print('  UV 利用率 %.2f 張數 %d'%(np.ravel(a.utilization)[0],a.atlas_count)); I=np.full((S,S),-1,np.int32); B=np.zeros((S,S,3),np.float32); _rast((uv*S).astype(np.float64),F2,pid,S,I,B)
    img=np.zeros((S,S,3),np.float32); yy,xx=np.nonzero(I>=0); t=I[yy,xx]; b=B[yy,xx][...,None]; q=(P[vm][F2[t]]*b).sum(1); nn=norm((N[vm][F2[t]]*b).sum(1))
    for i,pt in enumerate(parts):
        m=np.flatnonzero(pid[t]==i)
        for j in range(0,len(m),400000): k=m[j:j+400000]; img[yy[k],xx[k]]=paint(pt[0],q[k],nn[k])
    from scipy import ndimage as nd; ix=nd.distance_transform_edt(I<0,return_distances=False,return_indices=True); img=img[ix[0],ix[1]]
    vp=np.zeros(len(vm),np.int32); vp[F2.ravel()]=np.repeat(pid,3); return P[vm],F2,N[vm],uv.astype(np.float32),vp,np.clip(img,0,1)
# ---------- 四元數與 GLB ----------
def qmat(R):
    from scipy.spatial.transform import Rotation as Ro; return Ro.from_matrix(R).as_quat().astype(np.float32)
def pack_uv(uv):   # 貼圖座標改 16 位元（2560 像素的貼圖誤差約 .02 像素）；超出 0～1 就保留浮點數
    uv=np.asarray(uv,np.float32); return (uv*65535).round().astype(np.uint16) if uv.min()>=0 and uv.max()<=1 else uv
def pack_w(W):   # 骨頭權重改 16 位元，捨入誤差補在最大的那一格，總和維持剛好 1
    W=np.asarray(W,np.float64); W=W/W.sum(1,keepdims=True); q=np.floor(W*65535+.5).astype(np.int64); q[np.arange(len(q)),W.argmax(1)]+=65535-q.sum(1); return q.astype(np.uint16)
class Glb:
    def __init__(s): s.b=bytearray(); s.j=dict(asset=dict(version='2.0',generator='louke sculpt'),buffers=[],bufferViews=[],accessors=[],meshes=[],nodes=[],materials=[],textures=[],images=[],samplers=[dict(magFilter=9729,minFilter=9987,wrapS=10497,wrapT=10497)],skins=[],animations=[],scenes=[dict(nodes=[0])],scene=0)
    def view(s,d,target=None):
        while len(s.b)%4: s.b.append(0)
        v=dict(buffer=0,byteOffset=len(s.b),byteLength=len(d)); 
        if target: v['target']=target
        s.b+=d; s.j['bufferViews'].append(v); return len(s.j['bufferViews'])-1
    def acc(s,a,target=None,mm=False,norm=False):
        a=np.ascontiguousarray(a); ct={'f':5126,'H':5123,'I':5125,'B':5121}[a.dtype.char if a.dtype.char!='L' else 'I']; ty={1:'SCALAR',2:'VEC2',3:'VEC3',4:'VEC4',16:'MAT4'}[1 if a.ndim==1 else a.shape[1]]
        d=dict(bufferView=s.view(a.tobytes(),target),componentType=ct,count=len(a),type=ty)
        if norm: d['normalized']=True
        if mm: d['min']=np.atleast_1d(a.min(0)).tolist(); d['max']=np.atleast_1d(a.max(0)).tolist()
        s.j['accessors'].append(d); return len(s.j['accessors'])-1
    def mat(s,name,img=None,rough=.8,double=False,q=92):
        m=dict(name=name,pbrMetallicRoughness=dict(metallicFactor=0,roughnessFactor=rough),doubleSided=double)
        if img is not None: ok,e=cv2.imencode('.jpg',(img*255).round().astype(np.uint8),[cv2.IMWRITE_JPEG_QUALITY,q]); s.j['images'].append(dict(bufferView=s.view(e.tobytes()),mimeType='image/jpeg')); s.j['textures'].append(dict(sampler=0,source=len(s.j['images'])-1)); m['pbrMetallicRoughness']['baseColorTexture']=dict(index=len(s.j['textures'])-1)
        s.j['materials'].append(m); return len(s.j['materials'])-1
    def prim(s,P,F,N,uv,mat,J=None,W=None):
        N=np.where(np.linalg.norm(N,axis=1,keepdims=True)<.5,np.float32([0,1,0]),N)
        a=dict(POSITION=s.acc(P.astype(np.float32),34962,True),NORMAL=s.acc(N.astype(np.float32),34962),TEXCOORD_0=s.acc(u:=pack_uv(uv),34962,norm=u.dtype==np.uint16))
        if J is not None: w=pack_w(W); J=np.where(w>0,J,0); a['JOINTS_0']=s.acc(J.astype(np.uint8 if J.max()<256 else np.uint16),34962); a['WEIGHTS_0']=s.acc(w,34962,norm=True)
        return dict(attributes=a,indices=s.acc(F.astype(np.uint32).ravel(),34963),material=mat)
    def save(s,f):
        s.j['buffers']=[dict(byteLength=len(s.b))]; s.j={k:v for k,v in s.j.items() if v not in([],)}; j=json.dumps(s.j,separators=(',',':')).encode(); j+=b' '*(-len(j)%4)
        while len(s.b)%4: s.b.append(0)
        open(f,'wb').write(struct.pack('<4sII',b'glTF',2,28+len(j)+len(s.b))+struct.pack('<I4s',len(j),b'JSON')+j+struct.pack('<I4s',len(s.b),b'BIN\0')+bytes(s.b))
