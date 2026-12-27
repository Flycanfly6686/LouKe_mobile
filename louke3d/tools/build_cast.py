# 其餘 16 位角色的下半身、側面與背面；以及全部 18 位的輪廓厚度與邊緣深度清理。
# 先跑 build_lower.py（蘇姑娘、陳小六的貼圖是這裡的褲管來源）。用法：python build_cast.py <art 資料夾> [角色…]
import sys,cv2,numpy as np
import build_lower as B
from build_lower import rd,warp,noise,tri,sm,save
from scipy import ndimage as nd
A=sys.argv[1]; W,H=1024,1400; LU=np.float32([.114,.587,.299])
# kind：skirt 裙／robe 長袍／legs 長褲／shorts 短褲。r、f：真人與畫皮的接縫範圍。strip：可取樣的乾淨裙面高度；donor：不夠時借誰的布紋
# hair=(中心u,半寬,髮尾v,參差,來源區塊)；cloth：衣料取色；collar：後領；belt=(v0,v1,乾淨段u0,u1)；arms：手臂交界線；keep：以下保留原畫；own：保留原畫的物件區塊
C={
'afu':dict(kind='legs',r=[(.216,.505),(.515,.802)],v0=.985,hair=(.49,.24,.285,.05,(.38,.05,.6,.13)),collar=.335,cloth=(.32,.78,.5,.92),belt=(.665,.745,.33,.44),arms=(.27,.74),keep=.76),
'zhou':dict(kind='legs',r=[(.175,.5),(.505,.832)],v0=.985,hair=(.505,.17,.285,.03,(.36,.115,.62,.135)),collar=.315,cloth=(.12,.5,.3,.7),arms=(.2,.8),hat=.12,brim=(.19,.25,.2),dark=(.1,.11,.13)),
'tou':dict(kind='shorts',r=[(.162,.497),(.503,.836)],v0=.985,hair=(.5,.34,.38,.07,(.35,.06,.65,.16)),collar=.4,cloth=(.12,.55,.25,.7),arms=(.2,.8),keep=.93),
'doctor':dict(kind='robe',r=[(.236,.845)],f=[(.369,.871)],v0=.975,strip=.04,donor='liu',hair=(.55,.17,.26,.02,(.45,.05,.65,.11)),scarf=1,collar=.29,cloth=(.32,.84,.48,.96),belt=(.745,.78,.36,.44),arms=(.3,.82),own=[(0,.28,.27,.82)]),
'gu':dict(kind='robe',r=[(.218,.775)],v0=.98,strip=.012,donor='liu',hair=(.55,.2,.355,.03,(.42,.2,.45,.26)),bald=.22,collar=.4,cloth=(.5,.55,.64,.68),belt=(.87,.92,.28,.42),arms=(.2,.8),hat=.055),
'han':dict(kind='robe',r=[(.141,.857)],f=[(.15,.905)],v0=.98,strip=.06,donor='liu',hair=(.5,.16,.265,.02,(.4,.05,.6,.1)),collar=.295,cloth=(.4,.8,.6,.96),belt=(.67,.725,.42,.52),arms=(.27,.75),hat=.12,dark=(.11,.11,.11)),
'he':dict(kind='robe',r=[(.24,.82)],f=[(.21,.79)],v0=.98,strip=.012,donor='liu',hair=(.52,.17,.335,.02,(.44,.03,.6,.07)),collar=.35,cloth=(.12,.5,.25,.7),belt=(.87,.93,.3,.5),arms=(.2,.8),dark=(.12,.12,.13),fur=(.34,.44,(.33,.33,.45,.45)),own=[(.7,.2,1,.5)]),
'liu':dict(kind='robe',r=[(.131,.644)],v0=.975,strip=.2,donor='liu',hair=(.395,.13,.175,.02,(.3,.09,.32,.13)),bald=.1,collar=.2,cloth=(.2,.72,.55,.95),arms=(.17,.58),keep=.82,own=[(.63,.27,1,.62)]),
'mother':dict(kind='skirt',r=[(.142,.934)],v0=.975,strip=.15,hair=(.52,.27,.3,.02,(.4,.04,.65,.1)),scarf=1,collar=.33,cloth=(.1,.55,.2,.7),belt=(.775,.8,.4,.6),arms=(.2,.8),keep=.82),
'qian':dict(kind='skirt',r=[(.247,.722)],f=[(.254,.724)],v0=.975,strip=.13,hair=(.48,.15,.3,.03,(.4,.1,.55,.16)),collar=.33,cloth=(.4,.42,.48,.6),arms=(.31,.68),keep=.83,own=[(0,.55,.22,1),(.73,.55,1,1)]),
'qin':dict(kind='skirt',r=[(.104,.784)],v0=.975,strip=.04,donor='yagu',hair=(.465,.17,.3,.03,(.38,.03,.55,.06)),band=(.08,.19,(.4,.09,.55,.14)),collar=.33,cloth=(.2,.32,.3,.44),belt=(.63,.675,.3,.4),arms=(.23,.73),own=[(.79,.58,1,1)]),
'shen':dict(kind='skirt',r=[(.133,.878)],v0=.975,strip=.03,donor='yagu',hair=(.52,.2,.4,.08,(.42,.08,.6,.14)),collar=.35,cloth=(.33,.32,.46,.45),belt=(.66,.735,.35,.5),arms=(.25,.78),keep=.8,own=[(0,.84,.21,1),(.89,.8,1,1),(.8,.1,1,.42)]),
'wang':dict(kind='skirt',r=[(.168,.795)],f=[(.176,.798)],v0=.98,strip=.03,donor='yagu',hair=(.48,.19,.265,.02,(.4,.06,.56,.12)),collar=.3,cloth=(.1,.5,.2,.62),arms=(.2,.72),keep=.87,dark=(.11,.11,.12),own=[(.74,.25,1,.64)]),
'yagu':dict(kind='skirt',r=[(.115,.896)],v0=.975,strip=.2,donor='yagu',hair=(.5,.3,.42,.08,(.38,.05,.62,.12)),collar=.36,cloth=(.1,.45,.24,.6),belt=(.665,.71,.36,.41),arms=(.2,.78),keep=.76),
'ye':dict(kind='skirt',r=[(.166,.838)],v0=.98,strip=.01,donor='yagu',hair=(.5,.34,.5,.08,(.36,.03,.64,.12)),band=(.165,.245,(.36,.18,.6,.22)),collar=.42,cloth=(.1,.55,.2,.7),belt=(.645,.675,.41,.445),arms=(.17,.83)),
'yun':dict(kind='robe',r=[(.174,.866)],v0=.97,strip=.03,donor='liu',hair=(.46,.15,.265,.03,(.38,.1,.55,.15)),collar=.29,cloth=(.1,.55,.26,.75),belt=(.615,.66,.4,.5),arms=(.28,.64),dark=(.12,.12,.11),keep=.78,hat=.075,own=[(.72,.3,1,.66)]),
}
px=lambda im,b:im[int(b[1]*im.shape[0]):max(int(b[3]*im.shape[0]),int(b[1]*im.shape[0])+4),int(b[0]*im.shape[1]):int(b[2]*im.shape[1]),:3]
def tone(im,b):   # 區塊的代表色：去掉墨線後的平均
    p=px(im,b).reshape(-1,3); l=p@LU; k=l>=np.percentile(l,35); return p[k].mean(0)
def recolor(tex,col,g=1.): l=np.clip(tex@LU,0,1); l=l/max(np.percentile(l,60),.01); return np.clip(np.power(l,g),0,1.7)[...,None]*col
def strip(k,m,span,v0,hgt,W=W,H=H,amp=2.15,mg=.03):   # 接縫往上取一段裙面，來回鋪到地
    im=rd(f'{k}_{m}.webp'); h,w=im.shape[:2]; al=im[:,:,3]; vs=np.linspace(0,1,48); L,R=[],[]
    for q in vs:
        r=[x for x in B.runs(al,v0-hgt*q) if x[0]/w<span[1]-.05 and x[1]/w>span[0]+.05] or [(span[0]*w,span[1]*w)]
        L.append(np.clip(r[0][0]/w,span[0]-.01,span[0]+.12)); R.append(np.clip(r[-1][1]/w,span[1]-.12,span[1]+.01))
    L,R=[np.r_[a[0],cv2.GaussianBlur(np.float32(a).reshape(-1,1),(1,9),0).ravel()[1:]] for a in(L,R)]; wob=(noise(W,H,5,7)-.5)*np.linspace(0,1,H)[:,None]
    yy=lambda s,t:tri(t*amp+wob*.35)
    def xf(s,t): q=yy(s,t); a=np.interp(q,vs,L); b=np.interp(q,vs,R); return (a+(b-a)*(mg+(1-2*mg)*np.clip(s+wob*.03,0,1)))*w
    return warp(im[:,:,:3],xf,lambda s,t:(v0-hgt*yy(s,t))*(h-1),W,H)
t=(np.arange(H)+.5)[:,None]/H; s=(np.arange(W)+.5)[None]/W
def shoes(col): return np.clip(col*.55,0,1)[None,None]*(.8+.4*noise(W,136,30,8))[...,None]
def lower(k,c):
    for m in 'rf':
        spans=c.get('f',c['r']) if m=='f' else c['r']; v0=c['v0']; im=rd(f'{k}_{m}.webp'); seam=(spans[0][0]+.04,v0-.025,spans[-1][1]-.04,v0); col=tone(im,seam)
        if c['kind'] in('skirt','robe'):
            o=strip(k,m,spans[0],v0,c['strip'],amp=2.15 if c['strip']>.1 else 2.15*.13/max(c['strip'],.02))
            if c.get('donor'):
                d=c['donor']; o2=recolor(strip(d,'r',C[d]['r'][0],C[d]['v0'],C[d]['strip'],mg=.17),col,1. if m=='r' else 1.25); z=sm(.015,.07,t+(noise(W,H,40,3)-.5)*.03)[...,None]; o=o*(1-z)+o2*z
            o=o*(1-(.38 if c['kind']=='skirt' else .3)*sm(.45,1,t))[...,None]; stain=sm(.45,.75,noise(W,H,14,8)*.6+t*.55); o*=(1-.25*stain)[...,None]
            fold=noise(W,3,26,1)[1][None]; o*=(.86+.28*fold)[...,None]; rough={'skirt':.05,'robe':.025}[c['kind']]
            rag=.965+.02*np.sin(s*37+fold*9)*.5-rough*np.abs(noise(W,3,70,1)[1][None]-.35); a=cv2.GaussianBlur((t<rag).astype(np.float32),(0,0),1.6); o*=(.15+.85*sm(0,.018,rag-t))[...,None]
        else:
            ch=rd(f'chen_l{m}.webp')[:H,:,:3]; legs=[]
            for n,sp in enumerate(spans):
                q=recolor(ch[:,n*512:(n+1)*512],col,1.); st=strip(k,m,sp,v0,.03,512,H,18); z=sm(.01,.05,t)[...,None]; q=st*(1-z)+q*z
                if c['kind']=='shorts':   # 短褲：膝下是小腿膚色
                    sk=tone(im,(.42,.27,.58,.3)); x=(np.arange(512)+.5)[None]/512; j=(noise(512,H,24,60)-.5)*.02; kk=sm(.445,.452,t+j)[...,None]; leg=(sk*.8)[None,None]*(.55+.6*np.sin(np.pi*x)**.7+.25*(noise(512,H,6,14)-.5)-.25*sm(.8,1,t)-.1*sm(.55,.8,noise(512,H,9,18)))[...,None]; q=q*(1-kk)+leg*kk; q*=(1-.8*np.exp(-((t+j-.447)/.006)**2))[...,None]
                legs.append(q)
            o=np.hstack(legs); a=np.ones((H,W),np.float32)
        save(f'{k}_l{m}.webp',np.vstack([o,shoes(col)]),np.vstack([a,np.ones((136,W),np.float32)]))

def back(k,c):
    im=rd(f'{k}_r.webp'); h,w=im.shape[:2]; rgb=im[:,:,:3]; y,x=np.mgrid[0:h,0:w].astype(np.float32); u,v=x/w,y/h; o=rgb.copy(); cx,rx,vb,sp,hs=c['hair']; blur=lambda m,s=3:cv2.GaussianBlur(m.astype(np.float32),(0,0),s)[...,None]
    liu=rd('liu_r.webp'); lh,lw=liu.shape[:2]; q=cv2.remap(liu[:,:,:3],((.2+.36*tri((u-cx)*w/h/.42+.5+(noise(w,h,5,5)-.5)*.08))*lw).astype(np.float32),((.72+.22*tri(v*1.7+(noise(w,h,4,6)-.5)*.3))*lh).astype(np.float32),cv2.INTER_CUBIC)
    s0,s1=c['r'][0][0],c['r'][-1][1]; g=sm(.5,.93,v)[...,None]; ct=tone(im,c['cloth']); cs=tone(im,(s0+.04,c['v0']-.025,s1-.04,c['v0'])); ct=ct*min(1,1.35*(cs@LU)/(ct@LU)); cl=recolor(q,np.float32([1,1,1]),.9)*(ct*(1-g)+cs*.88*g); cl*=(1.05-.3*noise(w,h,7,6))[...,None]; co=c['collar']; edge=co+((u-cx)/.3)**2*.03
    m=blur((v>edge)&(v<c.get('keep',2)+(noise(w,h,30,1)[:1]-.5)*.012)); o=o*(1-m)+cl*m
    if 'belt' in c:
        v0,v1,a,b=c['belt']; bm=blur((v>v0)&(v<v1),1.2); a0,a1=c['arms']; tor=blur((u>a0)&(u<a1),1.5); bx=cv2.remap(rgb,((a+(b-a)*tri((u-cx)/(b-a)/1.4))*w).astype(np.float32),y,cv2.INTER_CUBIC); o=o*(1-bm*tor)+bx*bm*tor
        for e in(v0,v1): o*=(1-.75*np.exp(-((v-e)/.0016)**2)*tor[...,0])[...,None]
    for n,a in enumerate(c['arms']):   # 手臂與背的交界墨線
        va=co+.13; ve=min(c.get('keep',.95),.86); xx=a+(-1 if n else 1)*.035*np.sin(np.clip((v-va)/(ve-va),0,1)*3.1)+(noise(3,h,1,9)[:,1:2]-.5)*.02; o*=(1-.8*np.exp(-((u-xx)*w/(1.5+3*sm(va,ve,v)))**2)*sm(va,va+.05,v)*(1-sm(ve-.05,ve,v)))[...,None]; o*=(1-.35*np.exp(-((u-xx)*w/26)**2)*sm(va,va+.05,v)*(1-sm(ve-.05,ve,v)))[...,None]
    sk=tone(im,(cx-.04,min(vb,.3)-.07,cx+.04,min(vb,.3)-.04)); nm=blur((v>vb-.06)&(v<=edge)&(np.abs(u-cx)<rx)); o=o*(1-nm)+(sk*.55)[None,None]*(.8+.4*noise(w,h,6,9))[...,None]*nm
    o*=(1-.7*np.exp(-((v-edge)/.003)**2)*(np.abs(u-cx)<rx))[...,None]
    hc=np.float32(c['dark']) if 'dark' in c else tone(im,hs)*(.8 if c.get('scarf') else .72); hc=hc*min(1,.42/max(hc@LU,.01)); bot=vb+(noise(w,3,34,1)[1][None]-.5)*sp; hm=blur((np.abs(u-cx)<rx)&(v<bot)&(v>c.get('hat',-1)),2); cy=.03
    ang=np.arctan2((u-cx)*w,np.maximum((v-cy)*h,1)+420); a1=noise(1600,3,260,1)[1]; a2=noise(1600,3,60,1)[1]; qi=((ang/np.pi+.5)*1599+(noise(w,h,5,7)-.5)*26).clip(0,1599).astype(int)
    if c.get('scarf'): st=(.75+.4*a2[qi]+.12*a1[qi])*(1-.5*np.exp(-((v-(vb-.055)-.02*np.cos((u-cx)*9))/.004)**2))
    else: st=(.35+.55*a2[qi]+.5*np.clip(a1[qi],0,1))*(1+.45*np.exp(-((v-.1)/.035)**2))*(sm(.08,.3,a1[qi])*.75+.25)
    ht=st[...,None]*hc
    if 'bald' in c: bk=sm(c['bald']+.02,c['bald']-.02,v+(noise(w,h,40,6)-.5)*.03)[...,None]; ht=ht*(1-bk)+tone(im,(cx-.05,c['bald']-.06,cx+.05,c['bald']-.02))[None,None]*(.75+.3*noise(w,h,5,6))[...,None]*bk
    if 'band' in c: b0,b1,bs=c['band']; bk=blur((v>b0)&(v<b1),1.2); ht=ht*(1-bk)+tone(im,bs)[None,None]*(.45+.45*noise(w,h,3,60))[...,None]*bk; ht*=(1-.7*(np.exp(-((v-b0)/.0016)**2)+np.exp(-((v-b1)/.0016)**2)))[...,None]
    o=o*(1-hm)+ht*hm; o*=(1-.45*np.exp(-((v-bot)/.01)**2)*(np.abs(u-cx)<rx))[...,None]
    if 'brim' in c: a,b,v1=c['brim']; bx=cv2.remap(rgb,((a+(b-a)*tri((u-cx+.17)/(b-a)))*w).astype(np.float32),y,cv2.INTER_CUBIC); bm=blur((np.abs(u-cx)<.17)&(v<v1-((u-cx)/.17)**2*.012)&(v>.1),2); o=o*(1-bm)+bx*bm
    if 'fur' in c: b0,b1,bs=c['fur']; fu,fv=bs[0],bs[1]; f=cv2.remap(rgb,((fu+(bs[2]-fu)*tri((u-fu)/(bs[2]-fu)))*w).astype(np.float32),((fv+(bs[3]-fv)*tri((v-fv)/(bs[3]-fv)))*h).astype(np.float32),cv2.INTER_CUBIC); j=((u-cx)/.3)**2*.06+(noise(w,3,50,1)[1][None]-.5)*.02; fm=blur((v>b0+j)&(v<b1+j)&(np.abs(u-cx)<.3),2); o=o*(1-fm)+f*fm
    for b in c.get('own',[]): bm=blur((u>b[0])&(v>b[1])&(u<b[2])&(v<b[3]),6); o=o*(1-bm)+rgb*bm
    cv2.imwrite(f'{A}/{k}_b.webp',(np.clip(o,0,1)*255).round().astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,84])

def rims(k):   # _t：R/G＝真人/畫皮的邊緣厚度；_d 的深度：輪廓邊緣混到背景的部分，用內側的值補掉（重跑結果幾乎不變）
    d=cv2.imread(f'{A}/{k}_d.png'); H,W=d.shape[:2]; o=np.zeros((H,W,3),np.uint8); n=d.copy()
    for m,c,dc in(('r',2,2),('f',1,1)):
        a=cv2.resize(rd(f'{k}_{m}.webp')[:,:,3],(W,H),interpolation=cv2.INTER_AREA)>.5; a=nd.binary_opening(a,iterations=1)|a; a2=np.vstack([np.pad(a,((1,0),(1,1))),np.repeat(np.pad(a,((0,0),(1,1)))[-1:],400,0)])
        e=nd.distance_transform_edt(a2)[1:H+1,1:W+1]; o[:,:,c]=(cv2.GaussianBlur(np.sqrt(1-(1-np.clip(e/(.13*H),0,1))**2).astype(np.float32),(0,0),1.)*255).round()
        core=e>5; core|=a&~nd.binary_dilation(core,iterations=9); z=d[:,:,dc].astype(np.float32); ix=nd.distance_transform_edt(~core,return_distances=False,return_indices=True); f=z[ix[0],ix[1]]; g=cv2.GaussianBlur(f,(0,0),3); g=np.where(core,f,g); n[:,:,dc]=np.clip(g,0,255).round()
    cv2.imwrite(f'{A}/{k}_t.webp',o,[cv2.IMWRITE_WEBP_QUALITY,101]); cv2.imwrite(f'{A}/{k}_d.png',n)

if __name__=='__main__':
    for k in sys.argv[2:] or ['su','chen',*C]:
        if k in C: lower(k,C[k]); back(k,C[k])
        rims(k)
