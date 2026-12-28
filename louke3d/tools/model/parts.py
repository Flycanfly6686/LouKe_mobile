# 用法：python parts.py 角色 暫存.pkl　→ 塑形、展 UV、上色
import pickle,sys,time,importlib,importlib.util
MOD=lambda k:importlib.import_module(sys.argv[1]+k if importlib.util.find_spec(sys.argv[1]+k) else sys.argv[1]); C,T=MOD('_form'),MOD('_paint'); from paintkit import *; head,paint,hair=C.head,T.paint,C.hair
from concurrent.futures import ThreadPoolExecutor
def lids():   # 眼皮：貼著眼球表面的薄片，平時收在臉裡，眨眼時由骨頭推出來
    out=[]
    for s in(1,-1):
        V=[];n=11
        for j in range(n):
            for i in range(n+4):
                a,b=i/(n+3)*2-1,j/(n-1)*2-1; x=(K.eye[0]+K.lidw*a)*s; y=K.eye[1]+.0008+K.lidh*b*np.sqrt(max(0,1-abs(a)**2.6))-.0008; z=np.linspace(.05,.12,281); d=head(np.stack([np.full(281,x),np.full(281,y),z],-1).astype(np.float32)); V.append((x,y,z[np.argmax(d>.0010)]))
        m=n+4; F=[(j*m+i,j*m+i+1,j*m+m+i) for j in range(n-1) for i in range(m-1)]+[(j*m+i+1,j*m+m+i+1,j*m+m+i) for j in range(n-1) for i in range(m-1)]; V,F=np.float32(V),np.int32(F); F=F if s>0 else F[:,::-1].copy(); out.append(('lidL' if s>0 else 'lidR',V,F,vnormals(V,F)))
    return out
Q=float(os.environ.get('DRAFT',1)); FQ=lambda f,a,b,r,n:(f,a,b,r*Q,int(n/Q**2))   # DRAFT=1.6 之類：快速草稿
def build():
    R=dict(C.PARTS,arm=(forearm,(getattr(C,'ARM0',-.03),-.05,-.05),(.33,.06,.045),.0013,14000))
    with ThreadPoolExecutor(4) as ex: M=dict(zip(R,ex.map(lambda k:mesh(*FQ(*R[k])),R)))
    for k in R:   # 多工偶爾會算壞：超出範圍的零件單獨重算
        ok=lambda m:(m[0]>=np.float32(R[k][1])-.02).all() and (m[0]<=np.float32(R[k][2])+.02).all()
        if not ok(M[k]): print('重算',k); M[k]=mesh(*FQ(*R[k])); assert ok(M[k]),k
    P,F,N=M.pop('arm'); k=P[:,0]>.03; N2=N[:,:1]*AD+N[:,1:2]*np.float32([0,0,1])+N[:,2:]*HN; W=from_arm(P,EL)
    for s,nm in((1,'armL'),(-1,'armR')): M[nm]=((W*np.float32([s,1,1])).astype(np.float32),F if s<0 else F[:,::-1].copy(),(N2*np.float32([s,1,1])).astype(np.float32))
    for nm,*m in lids(): M[nm]=tuple(m)
    for k,(P,F,N) in M.items(): fn=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]); assert (fn*N[F].mean(1)).sum()>0,k+' 面朝向反了'
    return M
if __name__=='__main__':
    t=time.time(); M=build(); print('塑形',round(time.time()-t,1)); D=dict(head=2.6,armL=1.5,armR=1.5,lidL=2.,lidR=2.); E=getattr(T,'DENS',dict(towel=1.35)); skin=[k for k in M if k in D]; cl=[k for k in M if k not in D]
    with ThreadPoolExecutor(2) as ex: a=ex.submit(atlas,[(k,*M[k],D[k]) for k in skin],int(2048/Q),paint); b=ex.submit(atlas,[(k,*M[k],E.get(k,1.)) for k in cl],int(getattr(T,'SIZE',2048)/Q),paint); A,B=a.result(),b.result()
    print('上色',round(time.time()-t,1)); pickle.dump(dict(skin=(skin,*A),cloth=(cl,*B),hair=(*hair(),getattr(T,'HAIR',lambda t:t)(hair_tex(T.HC)))),open(sys.argv[2],'wb')); print('面數',len(A[1])+len(B[1]),round(time.time()-t,1))
