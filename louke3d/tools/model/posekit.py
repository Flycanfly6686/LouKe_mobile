# 旋轉與手腳求解的小工具
import numpy as np
rx=lambda a:np.array([[1,0,0],[0,np.cos(a),-np.sin(a)],[0,np.sin(a),np.cos(a)]]); ry=lambda a:np.array([[np.cos(a),0,np.sin(a)],[0,1,0],[-np.sin(a),0,np.cos(a)]]); rz=lambda a:np.array([[np.cos(a),-np.sin(a),0],[np.sin(a),np.cos(a),0],[0,0,1]])
E3=lambda x=0,y=0,z=0:ry(np.radians(y))@rx(np.radians(x))@rz(np.radians(z))   # 度：x 前傾、y 轉、z 側彎
def fr(d,h): d=d/np.linalg.norm(d); h=h-d*(h@d); h=h/max(np.linalg.norm(h),1e-6); return np.stack([d,h,np.cross(d,h)],1)
def axis_rot(a,t): from scipy.spatial.transform import Rotation as Ro; return Ro.from_rotvec(np.asarray(a,float)*t).as_matrix()
def two_bone(a,t,l1,l2,pole):
    d=t-a; L=np.linalg.norm(d); L2=np.clip(L,abs(l1-l2)+.004,l1+l2-.0015); d=d/max(L,1e-6); p=pole-d*(pole@d); p=p/max(np.linalg.norm(p),1e-6); c=(l1*l1+L2*L2-l2*l2)/(2*l1*L2); m=a+d*l1*c+p*l1*np.sqrt(max(0,1-c*c)); e=a+d*L2; return m,e
def minrot(a,b):   # 把方向 a 轉到 b 的最小旋轉
    a=a/max(np.linalg.norm(a),1e-9); b=b/max(np.linalg.norm(b),1e-9); v=np.cross(a,b); s=np.linalg.norm(v); return axis_rot(v/s,np.arctan2(s,a@b)) if s>1e-7 else np.eye(3)
