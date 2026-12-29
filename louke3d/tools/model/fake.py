# 畫皮的臉：把畫皮原畫（tools/art/ID_f.webp）依五官位置對齊到該角色的 3D 臉型 → models/fake/ID.webp，對位資料 → models/fake/ID.json
# 用法：python fake.py 角色 [預覽.png]
import sys,json,os; CHAR=sys.argv[1]
import importlib,importlib.util,gown_paint as GP
# 五官在畫皮原畫上的像素位置（人工標定）：雙眼、鼻尖、鼻底、嘴角右、嘴中央、嘴角左、下巴
LM_=dict(zhou=((517,292),(658,293),(590,360),(588,388),(500,408),(588,428),(672,408),(590,545)),liu=((430,260),(542,211),(517,296),(511,316),(505,386),(550,361),(598,353),(568,428)),mother=((387.5,280),(525,276),(443,352),(449,378),(413.5,421),(461,420),(509.5,421),(465,492)),
 su=((365,312.5),(493.5,312.5),(428.5,377),(427.5,397),(356,406),(428.5,431),(506,407.5),(431,502)),doctor=((688.5,266),(796,271),(740,334.5),(737,364.5),(671,355),(737,392),(806,357),(733.5,462)),shen=((457,378),(588,342),(533,423.5),(530,436),(491,455),(544.5,463.5),(599.5,438.5),(562,528)),
 han=((458,369.5),(608,364.5),(520.5,437),(530.5,462),(438,482),(535.5,519),(635.5,478),(540,628)),yun=((467.5,330),(580,330),(519,390),(519,403.5),(450,401),(521.5,431.5),(596.5,401.5),(520,497.5)),qian=((628.5,349),(743.5,349),(687.5,410.5),(690,430.5),(652.5,461.5),(696,461.5),(737.5,461.5),(695,522)),
 tou=((470,424),(647.5,419),(560,504),(557.5,534),(496,581.5),(560,575),(621,576.5),(565,661.5)),he=((738,305),(926,305),(832,385),(829.5,425),(719.5,442.5),(829.5,482),(944.5,432.5),(830,580)),chen=((391.5,314),(503,313.5),(446.5,388.5),(448,401),(400,423.5),(446.5,428.5),(500,420),(444,508.5)),
 ye=((479,369),(644,349),(570,455),(570,468),(503,504),(574,510),(644,490),(579,589)),gu=((732,403.5),(877,428.5),(812,511),(792,540),(724.5,561),(772,581),(827,586),(768,675)),afu=((455,345),(590,343.5),(518.5,405),(521,427.5),(438.5,427.5),(523.5,462),(609.5,425),(521,540)),
 qin=((526,339.5),(651.5,343),(592.5,400.5),(592.5,420.5),(515,425.5),(587.5,453),(662.5,425.5),(595,515.5)),wang=((462,350.5),(599,350.5),(532,431.5),(532,446.5),(452,444),(530.5,478),(615.5,441.5),(530.5,556.5)),pm=((319,520),(581,520),(450,688),(450,725),(313,753),(450,784),(566,803),(450,936)),pf=((319,520),(581,520),(450,688),(450,725),(286,733),(450,784),(618,725),(450,936)),py=((319,520),(581,520),(450,688),(450,725),(288,733),(450,784),(614,725),(450,936)),yagu=((396,332.5),(523.5,332.5),(460,397.5),(460,406),(391,418.5),(458.5,440),(535,418.5),(458.5,511.5)))[CHAR]
# 沒有 lm 的角色：真人原畫上的鼻尖、鼻底、嘴中央（像素），用來推出 3D 臉上的高度
REAL=dict(shen=(440,462,478),wang=(406,421,447),yagu=(391,410,432),ye=(455,468,514),qin=(400,421,452),su=(376,394,420),afu=(412,432,468))
FADE=dict(su=(.0600,.0880),afu=(.0690,.0850))   # 其他人取自各自的設定
LIFT=dict(tou=1.25,gu=1.25,han=1.1,doctor=1.15)   # 原畫特別暗的提亮
CAP_={}; GPS_=GP.setup
def spy(g,face,cols,*a,**k): CAP_.update(face={x:y for x,y in face.items() if x in('fade','skin')},wx=k.get('wx',a[3] if len(a)>3 else 1.)); return GPS_(g,face,cols,*a,**k)
GP.setup=spy
from rig import *; import gown
u=2.6e-4; old=CHAR in('su','afu'); ex=float(K.eye[0]); ey=float(K.eye[1])
if getattr(gown,'S',None) is not None and getattr(gown.S,'fy',None) and not old: my,by,ty=gown.S.fy[0][2:5]
else:
    ys=np.linspace(.70,.90,2001); Q=K.art_xy(np.stack([0*ys,ys,0*ys],1)); py=np.broadcast_to(Q[1],ys.shape); ty,by,my=[float(np.interp(-v,-py[::1],ys)) if py[0]>py[-1] else float(np.interp(v,py,ys)) for v in REAL[CHAR]]
CH=.6737 if CHAR=='afu' else .7055; CY=.7566 if CHAR=='afu' else .8020; A=np.float64(LM_); e0=(A[0]+A[1])/2; ax=(A[7]-e0)/np.linalg.norm(A[7]-e0); k0=(ey-CH)/np.linalg.norm(A[7]-e0); side=np.array([-ax[1],ax[0]]); side=side if side@(A[1]-A[0])>0 else -side; ke=2*ex/np.linalg.norm(A[1]-A[0])
cx=lambda q:float((q-A[5])@side)*ke; cy=lambda q:my-float((q-A[5])@ax)*k0
T=np.float64([(-ex,ey),(ex,ey),(0,ty),(0,by),(cx(A[4]),cy(A[4])),(0,my),(cx(A[6]),cy(A[6])),(0,CH)]); ad=(((344,285),(-.0640,.8137)),((608,290),(.0665,.8137)),((368,410),(-.0520,.7460)),((598,418),(.0540,.7440)),((437,128),(0,.8930))) if CHAR=='mother' else ()
for p,q in ad: A=np.vstack([A,p]); T=np.vstack([T,q])
from scipy.interpolate import RBFInterpolator
W,H=900,1000; im=cv2.imread(ART+CHAR+'_f.webp',-1).astype(np.float32)[...,:3]; f=RBFInterpolator(T*100,A,kernel='thin_plate_spline',smoothing=.03); gx,gy=np.meshgrid(np.arange(0,W+1,20),np.arange(0,H+1,20)); q=f(np.stack([(gx.ravel()-450)*u,.8137-(gy.ravel()-520)*u],1)*100).reshape(gx.shape+(2,)).astype(np.float32); y,x=np.mgrid[0:H,0:W].astype(np.float32); M=cv2.remap(q,x/20,y/20,cv2.INTER_CUBIC); o=cv2.remap(im,M[...,0],M[...,1],cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE).clip(0,255)
fade=CAP_.get('face',{}).get('fade') or FADE.get(CHAR,(.0625,.0880)); skin=K.SK[::-1]*255
ov=GP.MU('E',0,CY+.006,.0600,.0920)[1:]; FM,_,_=GP.art_map(o,450,520,u,[GP.MU('B',-.06,.7,.06,.86)],ov,keep=True,skin=tuple(float(v) for v in skin),fade=fade,mix_=.18)
g=FM@np.float32([.114,.587,.299]); FM=(FM*.72+g[...,None]*np.float32([1.02,1.03,.96])*.28)*.94*LIFT.get(CHAR,1.); FM=np.clip(FM,0,1)   # 退一點血色
out=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../models/fake/'); os.makedirs(out,exist_ok=True); cv2.imwrite(out+CHAR+'.webp',cv2.resize((FM*255).round().astype(np.uint8),(720,800),interpolation=cv2.INTER_AREA),[cv2.IMWRITE_WEBP_QUALITY,84])
json.dump(dict(S0=S0,HK=HEADK,piv=[round(float(v),5) for v in HPIV],eye=[round(ex,5),round(ey,5)],fade=[round(float(v),5) for v in fade],skin=[round(float(v),4) for v in K.SK[::-1]],mouth=round(my,5),cy=CY,wr=[round(float(v),4) for v in HW((0,0,0),1)],tip=[round(float(v),4) for v in HW(FP['middle'][-1] if 'middle' in FP else FP[FING[1][0]][-1],1)]),open(out+CHAR+'.json','w'))
print(CHAR,'wx',CAP_.get('wx'),'鼻尖 %.4f 鼻底 %.4f 嘴 %.4f'%(ty,by,my),'fade',fade,os.path.getsize(out+CHAR+'.webp')//1024,'KB')
