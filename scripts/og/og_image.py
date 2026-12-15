# Builds public/og.jpg (docs/architecture.md section 3): the approved OG look, two corner
# glows of warped-noise liquid mesh with grain, under the text layer from scripts/og-text.ts
# multiplied in (tinted ink).
# Same seeds as the approved image, so the glows match it exactly.
# Run: python3 scripts/og/og_image.py og-text.png public/og.jpg   (needs numpy and Pillow)
import sys, numpy as np
from PIL import Image, ImageFilter
W,H=2400,1260
def noise(cell, seed):
    r=np.random.default_rng(seed)
    small=r.random((H//cell+3,W//cell+3)).astype(np.float32)
    im=Image.fromarray(small,mode='F').resize(((W//cell+3)*cell,(H//cell+3)*cell),Image.BICUBIC)
    return np.asarray(im,np.float32)[:H,:W]
def sample(a,xs,ys):
    xs=np.clip(xs,0,W-1.001); ys=np.clip(ys,0,H-1.001)
    x0=xs.astype(int); y0=ys.astype(int); fx=xs-x0; fy=ys-y0
    return (a[y0,x0]*(1-fx)*(1-fy)+a[y0,x0+1]*fx*(1-fy)+a[y0+1,x0]*(1-fx)*fy+a[y0+1,x0+1]*fx*fy)
yy,xx=np.mgrid[0:H,0:W].astype(np.float32)
base=noise(300,1)*0.7+noise(150,2)*0.3
wx=(noise(400,3)-0.5)*600; wy=(noise(400,4)-0.5)*500
f=sample(base,xx+wx,yy+wy)
f=(f-f.min())/(f.max()-f.min())
f=np.asarray(Image.fromarray((f*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(30)),np.float32)/255
f=(f-f.min())/(f.max()-f.min())
stops=[(0.0,(70,12,190)),(0.22,(130,10,170)),(0.42,(200,25,150)),(0.6,(235,35,70)),(0.78,(245,120,95)),(1.0,(248,196,184))]
col=np.zeros((H,W,3),np.float32)
for i in range(len(stops)-1):
    a0,c0=stops[i]; a1,c1=stops[i+1]
    t=np.clip((f-a0)/(a1-a0),0,1)[...,None]; m=((f>=a0)&(f<=a1))[...,None]
    col=np.where(m,np.array(c0)*(1-t)+np.array(c1)*t,col)
# accent blobs entering from the sides
rng=np.random.default_rng(5)
wob=(noise(260,9)-0.5)
def blob(cx,cy,rx,ry):
    d=((xx-cx)/rx)**2+((yy-cy)/ry)**2
    d=d*(1+wob*0.6)
    return np.exp(-d*d*1.6)
alpha=np.maximum(blob(-60,1020,640,520), blob(W+40,220,660,520))
alpha=np.clip(alpha*1.25,0,1)
am=np.asarray(Image.fromarray((alpha*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(30)),np.float32)/255
m=am[...,None]
col=col+rng.normal(0,6,(H,W,1))
col=np.clip(col,0,255)
src, dst = sys.argv[1], sys.argv[2]
txt = np.asarray(Image.open(src).convert('RGB'), np.float32)
# Tinted ink, as on the page: the near-black text multiplies into the glows.
out = (255 * (1 - m) + col * m) * (txt / 255)
img = Image.fromarray(out.astype(np.uint8)).resize((1200, 630), Image.LANCZOS)
img.save(dst, 'JPEG', quality=86, optimize=True, progressive=True)
