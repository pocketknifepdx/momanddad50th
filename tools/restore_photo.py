import cv2, numpy as np, sys
src, out, maskout = sys.argv[1:4]
im = cv2.imread(src)
im = im[0:900, :]                      # 4:5 crop, trims the floor strip
# 1) specks: small bright/dark dots in smooth areas only (skips faces' features, wallpaper, bouquet)
g = cv2.cvtColor(im, cv2.COLOR_BGR2GRAY).astype(np.float32)
med = cv2.medianBlur(im, 7)
gm = cv2.cvtColor(med, cv2.COLOR_BGR2GRAY).astype(np.float32)
diff = g - gm
mu = cv2.blur(gm, (21,21)); sd = np.sqrt(np.maximum(cv2.blur(gm*gm,(21,21)) - mu*mu, 0))
smooth = sd < 14
cand = ((np.abs(diff) > 16) & smooth).astype(np.uint8)
n, lab, stats, _ = cv2.connectedComponentsWithStats(cand, 8)
mask = np.zeros_like(cand)
for i in range(1, n):
    if stats[i, cv2.CC_STAT_AREA] <= 30:
        mask[lab == i] = 255
mask = cv2.dilate(mask, np.ones((3,3), np.uint8))
im = cv2.inpaint(im, mask, 3, cv2.INPAINT_TELEA)
cv2.imwrite(maskout, mask)
# 2) very light denoise (keeps film grain and texture)
im = cv2.fastNlMeansDenoisingColored(im, None, 2, 2, 7, 21)
# 3) tone: lift the fade on lightness only, so colors and skin stay true
lab = cv2.cvtColor(im, cv2.COLOR_BGR2LAB).astype(np.float32)
L = lab[...,0]; lo, hi = np.percentile(L, (0.5, 99.7))
L = np.clip((L-lo)/(hi-lo)*255, 0, 255)
x = L/255; L = 255*(x + 0.35*x*(1-x)*(x-0.5)*2)          # gentle S-curve
clahe = cv2.createCLAHE(clipLimit=1.3, tileGridSize=(6,6))
L = clahe.apply(np.clip(L,0,255).astype(np.uint8)).astype(np.float32)
lab[...,0] = L
lab[...,1] = 128 + (lab[...,1]-128)*1.12                 # a touch more color
lab[...,2] = 128 + (lab[...,2]-128)*1.12
im = cv2.cvtColor(np.clip(lab,0,255).astype(np.uint8), cv2.COLOR_LAB2BGR)
# 4) 2x Lanczos upscale + gentle unsharp mask
im = cv2.resize(im, None, fx=2, fy=2, interpolation=cv2.INTER_LANCZOS4)
bl = cv2.GaussianBlur(im, (0,0), 2.0)
im = cv2.addWeighted(im, 1.35, bl, -0.35, 0)
cv2.imwrite(out, im, [cv2.IMWRITE_JPEG_QUALITY, 90])
print('specks fixed:', n-1, 'candidates;', int((mask>0).sum()), 'px masked')
