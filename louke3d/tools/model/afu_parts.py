from afu_paint import *
import pickle,sys,time
from concurrent.futures import ThreadPoolExecutor
def lids():   # 眼皮：貼著眼球表面的薄片，平時收在臉裡，眨眼時由骨頭推出來
    out=[]
    for s in(1,-1):
        V=[];n=11
        for j in range(n):
            for i in range(n+4):
                a,b=i/(n+3)*2-1,j/(n-1)*2-1; x=(.0407+.0245*a)*s; y=.7925+.0125*b*np.sqrt(max(0,1-abs(a)**2.6))-.0008; z=np.linspace(.05,.12,281); d=head(np.stack([np.full(281,x),np.full(281,y),z],-1).astype(np.float32)); V.append((x,y,z[np.argmax(d>.0010)]))
        m=n+4; F=[(j*m+i,j*m+i+1,j*m+m+i) for j in range(n-1) for i in range(m-1)]+[(j*m+i+1,j*m+m+i+1,j*m+m+i) for j in range(n-1) for i in range(m-1)]; V,F=np.float32(V),np.int32(F); F=F if s>0 else F[:,::-1].copy(); out.append(('lidL' if s>0 else 'lidR',V,F,vnormals(V,F)))
    return out
def build():
    R=dict(head=(head,(-.13,.44,-.13),(.13,.94,.12),.0021,26000),jacket=(jacket,(-.42,.02,-.15),(.42,.69,.14),.0036,34000),belt=(belt,(-.15,.09,-.11),(.15,.34,.12),.0025,8000),towel=(towel,(-.15,.35,-.13),(.15,.70,.12),.0026,8000),trousers=(trousers,(-.17,-.38,-.12),(.17,.27,.11),.0036,14000),boots=(boots,(-.13,-.605,-.08),(.13,-.29,.13),.0025,16000),cap=(cap,(-.12,.68,-.15),(.12,.96,.11),.0028,8000),bun=(bun,(-.05,.915,-.08),(.07,1.0,.03),.0018,5000),arm=(forearm,(-.03,-.05,-.05),(.33,.06,.045),.0013,14000))
    with ThreadPoolExecutor(4) as ex: M=dict(zip(R,ex.map(lambda k:mesh(*R[k]),R)))
    P,F,N=M.pop('arm'); k=P[:,0]>.03; N2=N[:,:1]*AD+N[:,1:2]*np.float32([0,0,1])+N[:,2:]*HN; W=from_arm(P,EL)
    for s,nm in((1,'armL'),(-1,'armR')): M[nm]=((W*np.float32([s,1,1])).astype(np.float32),F if s<0 else F[:,::-1].copy(),(N2*np.float32([s,1,1])).astype(np.float32))
    for nm,*m in lids(): M[nm]=tuple(m)
    for k,(P,F,N) in M.items(): fn=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]); assert (fn*N[F].mean(1)).sum()>0,k+' 面朝向反了'
    return M
if __name__=='__main__':
    t=time.time(); M=build(); print('塑形',round(time.time()-t,1)); D=dict(head=2.6,armL=1.5,armR=1.5,lidL=2.,lidR=2.); skin=[k for k in M if k in D]; cl=[k for k in M if k not in D]
    with ThreadPoolExecutor(2) as ex: a=ex.submit(atlas,[(k,*M[k],D[k]) for k in skin],2048,paint); b=ex.submit(atlas,[(k,*M[k],1.35 if k=='towel' else 1.) for k in cl],2048,paint); A,B=a.result(),b.result()
    print('上色',round(time.time()-t,1)); pickle.dump(dict(skin=(skin,*A),cloth=(cl,*B),hair=(*hair(),hair_tex())),open(sys.argv[1],'wb')); print('面數',len(A[1])+len(B[1]),round(time.time()-t,1))
