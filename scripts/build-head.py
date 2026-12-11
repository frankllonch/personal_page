"""
Builds the head on the home page (components/face.tsx).
Not run by the site build; kept so the model can be rebuilt.

The front photo is the main reference: the outline, the face's relief (face
landmarks) and the skin of everything that faces the camera come from it. A
phone video of the head turning fills in what one photo cannot show: the side
profile gives the true depth of the skull, nape, neck and chin, and four of its
frames paint the sides of the head.

Needs numpy, scipy, opencv, and beforehand (see the paths below)
  - the photo resized to 768x1024, its cut-out (rembg, birefnet-portrait) and
    its MediaPipe FaceLandmarker result
  - the video frames named in VIEWS at full size, their cut-outs and landmarks
Writes head.bin and atlas.webp to /tmp/model/out; copy them to
public/head/head.bin and public/head/skin.webp.

Space: photo pixels. x to the right, y down, z toward the camera, z = 0 on the
plane of the photo's outline (roughly the ears).
"""
import json, struct, os, sys
import numpy as np, cv2
from scipy.interpolate import griddata
from scipy import ndimage as ndi

W, H = 768, 1024
OUT = '/tmp/model/out'
img = cv2.imread('/tmp/model/src/photo.jpg')
alpha = cv2.imread('/tmp/model/seg/photo.png', cv2.IMREAD_UNCHANGED)[..., 3]
photo_pose = list(json.load(open('/tmp/face/pose_photo.json')).values())[0]
video_pose = json.load(open('/tmp/face/pose_video.json'))
# name, how far the head is turned in it (degrees, negative = his left side shows), or None to fit it from landmarks
VIEWS = [('f125', None), ('f205', None), ('f068', float(os.environ.get('YAW_L', -80))), ('f233', float(os.environ.get('YAW_R', 68)))]
PROFILE = 'f068'

lm = np.array(photo_pose['lm'])
P = np.c_[lm[:, 0]*W, lm[:, 1]*H, -lm[:, 2]*W]
# In the photo the head leans back a little and turns a hair to one side, which
# the landmarks record faithfully as a receding chin. Square it up: level the
# two cheeks (234, 454) and take out the tilt the landmarker itself reports.
M = np.array(photo_pose['M'])
P[:, 2] += M[2][1]*(P[:, 1]-P[:, 1].mean())
P[:, 2] += (P[234, 2]-P[454, 2])/(P[454, 0]-P[234, 0])*(P[:, 0]-P[:, 0].mean())

OVAL = [10,338,297,332,284,251,389,356,454,323,361,288,397,365,379,378,400,377,152,148,176,149,150,136,172,58,132,93,234,127,162,21,54,103,67,109]
JAW = [288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58]
face_w = np.linalg.norm(P[454, :2]-P[234, :2])
CX = (P[234, 0]+P[454, 0])/2                       # the head turns about a vertical axis through here
EYE_Y = (P[33, 1]+P[263, 1])/2
MOUTH_Y = (P[61, 1]+P[291, 1])/2
gy, gx = np.mgrid[0:H, 0:W]
sm = lambda t: t*t*(3-2*t)

# ---------------------------------------------------------------- outline
mask = (alpha > 140).astype(np.uint8)
m_full = mask.copy()
mask = cv2.erode(mask, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5)))
mask = (cv2.GaussianBlur(mask*255, (0, 0), 3) > 127).astype(np.uint8)      # smooth outline, curls stay as bumps
n, lab, st, _ = cv2.connectedComponentsWithStats(mask); mask = (lab == 1+np.argmax(st[1:, 4])).astype(np.uint8)
YCUT = 985
mask[YCUT:] = 0

# Inflate the outline: a quarter circle in from the edge. The cut at the bottom
# is open; the frame's sides close like an outline.
pad = cv2.copyMakeBorder(cv2.copyMakeBorder(mask, 0, 400, 0, 0, cv2.BORDER_REPLICATE), 0, 0, 2, 2, cv2.BORDER_CONSTANT, value=0)
d = cv2.distanceTransform(pad, cv2.DIST_L2, 5)[:H, 2:2+W]
R = face_w*0.62
dd = np.minimum(d, R)
z0 = np.sqrt(dd*(2*R-dd))
z0 = cv2.GaussianBlur(z0, (0, 0), 6)*mask

# ---------------------------------------------------------------- face relief
zf = griddata(P[:, :2], P[:, 2], (gx, gy), method='linear')
oval = np.zeros((H, W), np.uint8); cv2.fillPoly(oval, [P[OVAL, :2].astype(np.int32)], 1)
din = cv2.distanceTransform(oval, cv2.DIST_L2, 5)
zf = np.nan_to_num(zf)
# A nose seen dead-on in a passport photo comes out too proud once it is lit
# from the side: take a third off whatever sticks out of the face's broad shape.
broad = cv2.GaussianBlur(zf, (0, 0), face_w*0.11)
zf = broad + np.where(zf > broad, 0.62, 1.0)*(zf-broad)
# landmarks measure depth from the middle of the head; lift them so the cheeks sit on the inflated outline
ring = (din > 2) & (din < 8) & (gy < P[2, 1])
off = np.median((z0*0.92 - zf)[ring])
zface = zf + off
nose = np.unravel_index(np.argmax(zface*oval), zface.shape)          # (y, x) of the nose tip
print('face_w %.0f  nose tip z %.0f at y %d' % (face_w, zface[nose], nose[0]))

# ---------------------------------------------------------------- the video's views
def load_view(name):
    rgb = cv2.imread(f'/tmp/face/views/{name}.jpg')
    a = cv2.imread(f'/tmp/face/viewseg/{name}.png', cv2.IMREAD_UNCHANGED)[..., 3]
    l = np.array(video_pose[name]['lm'])[:, :2]*[rgb.shape[1], rgb.shape[0]]
    return rgb, a, l

def side_fit(name, yaw):
    """A view too far round for landmarks to be trusted in depth: size and height
    from the eye and mouth lines, sideways position from the tip of the nose."""
    rgb, a, l = load_view(name)
    th = np.radians(yaw)
    s = ((l[61, 1]+l[291, 1])/2 - (l[33, 1]+l[263, 1])/2)/(MOUTH_Y-EYE_Y)
    v0 = (l[33, 1]+l[263, 1])/2 - s*EYE_Y
    rows = slice(int(v0+s*(nose[0]-12)), int(v0+s*(nose[0]+12)))
    cols = np.where((a[rows] > 128).any(0))[0]
    u_nose = cols[0] if yaw < 0 else cols[-1]
    xr = (nose[1]-CX)*np.cos(th) + zface[nose]*np.sin(th)
    A = s*np.array([[np.cos(th), 0, np.sin(th)], [0, 1, 0]])
    t = np.array([u_nose - s*xr - A[0, 0]*CX, v0])
    return A, t

def landmark_fit(name):
    """A view near the front: an affine camera fitted to the landmarks."""
    rgb, a, l = load_view(name)
    X = np.c_[P[:, :2], P[:, 2]+off, np.ones(len(P))]
    sol = np.linalg.lstsq(X, l, rcond=None)[0]
    return sol[:3].T, sol[3]

cams = {}
for name, yaw in VIEWS:
    A, t = landmark_fit(name) if yaw is None else side_fit(name, yaw)
    dirn = np.cross(A[0], A[1]); dirn /= np.linalg.norm(dirn)          # from the head toward that camera
    cams[name] = (A, t, dirn)
    print(name, 'scale %.2f' % np.linalg.norm(A[1]), 'looks from', np.round(dirn, 2), 'yaw %.0f' % np.degrees(np.arctan2(-dirn[0], dirn[2])))

# ---------------------------------------------------------------- the side profile
# Read the front and back edge of the head off the profile frame, row by row.
A, t, _ = cams[PROFILE]
_, pa, _ = load_view(PROFILE)
s = np.linalg.norm(A[1]); sin = A[0, 2]/s
F = np.full(H, np.nan); B = np.full(H, np.nan)
for y in range(H):
    v = int(round(t[1] + s*y))
    if 0 <= v < pa.shape[0]:
        cols = np.where(pa[v] > 128)[0]
        if len(cols) > 20:
            # u = t0 + A00*x + A02*z with x on the axis
            zs = (cols[[0, -1]] - t[0] - A[0, 0]*CX)/A[0, 2]
            F[y], B[y] = zs.max(), zs.min()
ok = ~np.isnan(F)
first, last = np.where(ok)[0][[0, -1]]
print('profile covers rows', first, last, ' depth at eye row: front %.0f back %.0f' % (F[int(EYE_Y)], B[int(EYE_Y)]))
# the profile frame is cut off at the bottom before the photo is: carry the last rows down, and the first up
F[last:] = F[last-10:last].mean(); B[last:] = B[last-10:last].mean()
F[:first] = F[first]; B[:first] = B[first]
F = ndi.gaussian_filter1d(F, 5); B = ndi.gaussian_filter1d(B, 8)

# ---------------------------------------------------------------- put the head together
# The head is a stack of rings, one every few rows. Each ring is as wide as the
# photo's outline at that height and as deep as the video's profile, and is an
# ellipse in between. On the front of it sits the face from the landmarks.
zc = np.where(oval.any(1), (zface*oval).max(1), np.nan)               # the landmarks' own profile
facerows = (np.arange(H) > P[10, 1]) & (np.arange(H) < P[152, 1])
# Where the landmarks' profile and the real one disagree in the large (slope of
# the forehead, how far the mouth and chin sit forward), believe the video.
corr = np.where(facerows & ~np.isnan(zc), F-zc, 0)
corr = ndi.gaussian_filter1d(corr, face_w*0.07)
corr -= corr[nose[0]]                                                 # the nose tip stays where it is
zface = zface + corr[:, None]*np.exp(-((gx-CX)**2)/(2*(face_w*0.25)**2))
print('profile correction: forehead %+.0f  mouth %+.0f  chin %+.0f' % (corr[int(P[10, 1])+10], corr[int(MOUTH_Y)], corr[int(P[152, 1])-5]))
Fbase = np.minimum(F, ndi.gaussian_filter1d(F, 28))                     # shaves the nose and lips off, keeps the ledge under the chin
Fbase = ndi.gaussian_filter1d(Fbase, 9)

# widths, row by row, from the photo's outline. Across the ears the skull runs
# straight from the temple to the jaw, and what the outline has beyond that is ear.
def extents(m):
    l = np.full(H, np.nan); r = np.full(H, np.nan)
    for y in range(H):
        c = np.where(m[y])[0]
        if len(c): l[y], r[y] = c[0], c[-1]+1
    return l, r
fl, fr = extents(mask)
top = int(np.where(~np.isnan(fl))[0][0])
print('outline top row', top, 'profile top row', first)
def smooth_rows(a, sig):
    a = a.copy(); a[:top] = a[top]; a[YCUT:] = a[YCUT-1]
    return ndi.gaussian_filter1d(a, sig)
EAR0, EAR1 = int(P[105, 1]-20), int(MOUTH_Y+10)
def skull_of(full):
    sk = full.copy()
    sk[EAR0:EAR1] = np.interp(np.arange(EAR0, EAR1), [EAR0, EAR1], [full[EAR0-6:EAR0].mean(), full[EAR1:EAR1+6].mean()])
    return np.minimum(sk, full)
wL = smooth_rows(CX-fl, 3); wR = smooth_rows(fr-CX, 3)
aL = ndi.gaussian_filter1d(skull_of(wL), 4); aR = ndi.gaussian_filter1d(skull_of(wR), 4)
earL = np.clip(wL-aL, 0, None); earR = np.clip(wR-aR, 0, None)
earL[:EAR0-10] = 0; earL[EAR1+10:] = 0; earR[:EAR0-10] = 0; earR[EAR1+10:] = 0
# the crown closes: width runs to nothing over the last rows above the skull's top
dome = np.clip((np.arange(H)-(top-10))/10.0, 0, 1)**0.5
aL *= dome; aR *= dome; earL *= dome; earR *= dome

def ramp(width):
    return sm(np.clip((din-14)/(face_w*width), 0, 1))                  # the outermost landmarks wrap round the head and are not to be trusted
# The face melts into the head over a wide band at the forehead and temples, but
# along the jaw it must stop dead: a chin is a ledge over the neck, not a slope.
low = sm(np.clip((gy-P[2, 1])/(P[14, 1]-P[2, 1]), 0, 1))
w = (ramp(0.16)*(1-low) + ramp(0.03)*low).astype(np.float32)

STEP = 8
K = 128
rows = np.arange(top-10, YCUT+1, STEP)
tt = np.arange(K)/K
phi = 2*np.pi*tt + 0.45*np.cos(2*np.pi*tt)                              # 0 = his left side, pi/2 = front; rings are denser across the face
cph, sph = np.cos(phi), np.sin(phi)
def wrapd(a): return (a+np.pi) % (2*np.pi) - np.pi
EAR_AT, EAR_W = 0.14, 0.13                                               # ears: a narrow fin a little behind the widest point
finR = np.exp(-(wrapd(phi+EAR_AT)/EAR_W)**2); finL = np.exp(-(wrapd(phi-np.pi-EAR_AT)/EAR_W)**2)
V = np.zeros((len(rows), K, 3), np.float32)
for r, y in enumerate(rows):
    y = int(y)
    x = CX + np.where(cph >= 0, aR[y], aL[y])*cph + earR[y]*finR - earL[y]*finL
    mid = (Fbase[y]+B[y])/2; half = max((Fbase[y]-B[y])/2, 2)*dome[y]
    z = mid + half*sph
    V[r] = np.c_[x, np.full(K, y), z]
# the face goes on the front
vx = V[..., 0].clip(0, W-1); vy = V[..., 1].clip(0, H-1)
wv = cv2.remap(w, vx, vy, cv2.INTER_LINEAR)*(sph > 0)[None, :]
zv = cv2.remap(zface.astype(np.float32), vx, vy, cv2.INTER_LINEAR)
V[..., 2] = (1-wv)*V[..., 2] + wv*zv
NR = len(rows)
V = V.reshape(-1, 3)
apex = len(V); V = np.vstack([V, [[CX, rows[0]-3, (Fbase[int(rows[0])]+B[int(rows[0])])/2]]]).astype(np.float32)
tris = []
for r in range(NR-1):
    for k in range(K):
        a, b, c, e = r*K+k, r*K+(k+1) % K, (r+1)*K+(k+1) % K, (r+1)*K+k
        tris += [(a, b, c), (a, c, e)]
for k in range(K): tris.append((apex, (k+1) % K, k))
tris = np.array(tris, np.int64)
fn = np.cross(V[tris[:, 1]]-V[tris[:, 0]], V[tris[:, 2]]-V[tris[:, 0]])
cen = V[tris].mean(1) - [CX, 0, 0]; cen[:, 1] = 0
if (fn*cen).sum() < 0: tris = tris[:, [0, 2, 1]]; fn = -fn              # normals point out of the head
NRM = np.zeros_like(V)
for k in range(3): np.add.at(NRM, tris[:, k], fn)
NRM /= np.linalg.norm(NRM, axis=1, keepdims=True)+1e-9
fnn = fn/(np.linalg.norm(fn, axis=1, keepdims=True)+1e-9)

# Four charts, by which way a triangle faces: front and back are seen along z,
# the two sides along x. Each chart is a panel of the texture, W x H.
ZMIN = float(np.floor(V[:, 2].min()))-4
ZS = (W-8)/(V[:, 2].max()-ZMIN+8)                                      # side panels: z across, y down
side = np.abs(fnn[:, 0]) > np.maximum(np.abs(fnn[:, 2]), 0.6)
chart = np.where(side, np.where(fnn[:, 0] > 0, 2, 3), np.where(fnn[:, 2] > 0, 0, 1))
def chart_xy(c, p):
    """Texture pixel inside its own panel for points p of chart c."""
    if c < 2: return p[:, :2]
    return np.c_[(p[:, 2]-ZMIN)*ZS+4, p[:, 1]]
# vertices are split where charts meet
key = {}; vsrc = []; vchart = []; idxs = np.zeros_like(tris)
for ti, (tri, c) in enumerate(zip(tris, chart)):
    for k, v in enumerate(tri):
        kk = (int(v), int(c))
        if kk not in key: key[kk] = len(vsrc); vsrc.append(v); vchart.append(c)
        idxs[ti, k] = key[kk]
vsrc = np.array(vsrc); vchart = np.array(vchart)
FV = V[vsrc]; FN = NRM[vsrc]
PIX = np.zeros((len(FV), 2), np.float32)
for c in range(4):
    sel = vchart == c
    PIX[sel] = chart_xy(c, FV[sel])
print('verts', len(FV), 'tris', len(idxs), 'side tris', int(side.sum()))

# ---------------------------------------------------------------- bake the skin
def raster(c):
    """Position and normal of the surface under every pixel of panel c."""
    posm = np.zeros((H, W, 3), np.float32); nrm = np.zeros((H, W, 3), np.float32); hit = np.zeros((H, W), bool)
    for tri in idxs[chart == c]:
        p = PIX[tri]
        x0, y0 = np.floor(p.min(0)).astype(int); x1, y1 = np.ceil(p.max(0)).astype(int)
        x0, y0, x1, y1 = max(x0, 0), max(y0, 0), min(x1, W-1), min(y1, H-1)
        if x1 < x0 or y1 < y0: continue
        qx, qy = np.meshgrid(np.arange(x0, x1+1), np.arange(y0, y1+1))
        den = (p[1, 1]-p[2, 1])*(p[0, 0]-p[2, 0]) + (p[2, 0]-p[1, 0])*(p[0, 1]-p[2, 1])
        if abs(den) < 1e-6: continue
        l0 = ((p[1, 1]-p[2, 1])*(qx-p[2, 0]) + (p[2, 0]-p[1, 0])*(qy-p[2, 1]))/den
        l1 = ((p[2, 1]-p[0, 1])*(qx-p[2, 0]) + (p[0, 0]-p[2, 0])*(qy-p[2, 1]))/den
        l2 = 1-l0-l1
        inside = (l0 >= -0.02) & (l1 >= -0.02) & (l2 >= -0.02)
        if not inside.any(): continue
        L = np.stack([l0, l1, l2], -1)[inside]
        posm[qy[inside], qx[inside]] = L @ FV[tri]
        nrm[qy[inside], qx[inside]] = L @ FN[tri]
        hit[qy[inside], qx[inside]] = True
    nrm /= np.linalg.norm(nrm, axis=2, keepdims=True)+1e-9
    return posm, nrm, hit

def lab_stats(bgr, m):
    l = cv2.cvtColor(bgr, cv2.COLOR_BGR2LAB).astype(np.float32)[m > 0]
    return l.mean(0), l.std(0)

# The print has a hard dark line drawn under the jaw. Paint it out: anything in a
# band along the jaw that is clearly darker than its surroundings.
band = np.zeros((H, W), np.uint8)
cv2.polylines(band, [(P[JAW, :2]+[0, 8]).astype(np.int32)], False, 1, 56)
grey = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY).astype(np.float32)
line = ((cv2.medianBlur(img, 31)[..., 1].astype(np.float32) - grey) > 22) & (band > 0)
img = cv2.inpaint(img, cv2.dilate(line.astype(np.uint8), np.ones((5, 5), np.uint8)), 7, cv2.INPAINT_TELEA)

# The video was shot in hard evening sun, the photo in flat light: pull each
# frame's colours to the photo's, measured on the face.
pm, ps = lab_stats(img, cv2.erode(oval, np.ones((25, 25), np.uint8)))
frames = {}
for name, _ in VIEWS:
    rgb, a, l = load_view(name)
    fm = np.zeros(a.shape, np.uint8); cv2.fillConvexPoly(fm, cv2.convexHull(l[OVAL].astype(np.int32)), 1)
    fm = cv2.erode(fm & (a > 200).astype(np.uint8), np.ones((31, 31), np.uint8))
    vm, vs = lab_stats(rgb, fm)
    labv = cv2.cvtColor(rgb, cv2.COLOR_BGR2LAB).astype(np.float32)
    labv[..., 0] = (labv[..., 0]-vm[0])/vs[0]*ps[0]*0.8 + pm[0]              # lightness to the photo's range, a little flatter than the sun gave it
    lit = np.clip(labv[..., :1]/pm[0], 0, 1)**1.5
    labv[..., 1:] = 128 + (labv[..., 1:]-128 + (pm-vm)[1:])*lit            # and its colour cast, fading out in the dark so hair stays hair-coloured
    frames[name] = (cv2.cvtColor(np.clip(labv, 0, 255).astype(np.uint8), cv2.COLOR_LAB2BGR).astype(np.float32),
                    cv2.erode(a, np.ones((9, 9), np.uint8)).astype(np.float32)/255)

# colours just inside the photo's outline are carried outward, so nothing ever samples the wall behind
core = cv2.erode(m_full, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (13, 13)))
_, ci = ndi.distance_transform_edt(1-core, return_indices=True)
img_out = img[ci[0], ci[1]].astype(np.float32)
SHIRT_Y = P[152, 1] + face_w*0.30                                       # below here the photo wears a tshirt and the video does not
panels = []; holes = []
for c in range(4):
    posm, nrm, hit = raster(c)
    acc = np.zeros((H, W, 3), np.float32); wsum = np.zeros((H, W), np.float32)
    # the photo: everything that faces the camera
    px = np.clip(posm[..., 0], 0, W-1).astype(np.float32); py = np.clip(posm[..., 1], 0, H-1).astype(np.float32)
    col = cv2.remap(img_out, px, py, cv2.INTER_LINEAR)
    # which way the surface faces round the head; a brow or a crown that tilts up still faces front
    nz = np.clip(nrm[..., 2]/np.maximum(np.hypot(nrm[..., 0], nrm[..., 2]), 1e-3), 0, 1)
    wp = 4*nz**4 + 1e-4*(nz > 0)
    out_r = np.hypot(posm[..., 0]-CX, posm[..., 2])                       # how far from the neck's axis
    shirt = np.maximum(sm(np.clip((posm[..., 1]-SHIRT_Y)/40, 0, 1)),
                       sm(np.clip((posm[..., 1]-(P[152, 1]+face_w*0.06))/30, 0, 1))*sm(np.clip((out_r-face_w*0.46)/30, 0, 1)))   # and over the shoulders it starts higher
    wp = np.where(shirt > 0, np.maximum(wp, shirt), wp)   # the bust is the photo's alone, stretched round
    acc += col*wp[..., None]; wsum += wp
    for name, _ in VIEWS:
        A, t, dirn = cams[name]
        fr, fa = frames[name]
        u = (posm @ A[0] + t[0]).astype(np.float32); v = (posm @ A[1] + t[1]).astype(np.float32)
        col = cv2.remap(fr, u, v, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
        seen = cv2.remap(fa, u, v, cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=0)
        seen *= (v < fr.shape[0]-6) & (u > 5) & (u < fr.shape[1]-6)
        wv = np.clip(nrm @ dirn, 0, 1)**3*seen*(1-sm(np.clip((nz-0.5)/0.3, 0, 1)))*(1-shirt)
        acc += col*wv[..., None]; wsum += wv
    good = hit & (wsum > 0.02)
    panels.append(np.where(good[..., None], acc/np.maximum(wsum, 1e-6)[..., None], 0)); holes.append((hit, good, posm))

# What nothing saw (the back, mostly): hair above the nape, skin below it,
# carried in from the nearest thing that was seen at that height.
out = []
for c, (pan, (hit, good, posm)) in enumerate(zip(panels, holes)):
    if good.any():
        _, ii = ndi.distance_transform_edt(~good, return_indices=True)
        near = pan[ii[0], ii[1]]
    else:
        near = np.zeros_like(pan)
    if c == 1:
        hair = np.median(panels[2][holes[2][1] & (gy < EYE_Y-60)], axis=0)    # hair as the side view saw it
        napey = MOUTH_Y
        hy = sm(np.clip((napey+30-gy)/90, 0, 1))[..., None]             # 1 in the hair, 0 on the neck
        dist = ndi.distance_transform_edt(~good)
        far = sm(np.clip(dist/60, 0, 1))[..., None]
        fill = near*(1-far*hy) + hair*far*hy
        fill = cv2.GaussianBlur(fill.astype(np.float32), (0, 0), 3)
        pan = np.where(good[..., None], pan, fill)
    else:
        pan = np.where(good[..., None], pan, near)
    out.append(pan)

def game(x):
    """Game-texture look: waxy skin, fewer tones, more colour."""
    for _ in range(4): x = cv2.bilateralFilter(x, 9, 32, 7)
    l = cv2.cvtColor(x, cv2.COLOR_BGR2LAB).astype(np.float32)
    L = np.clip((l[..., 0]/255-0.5)*1.22+0.47, 0, 1)                    # contrast: the print is washed out
    l[..., 0] = L*255
    teal = np.clip((129-l[..., 1])/5, 0, 1)*np.clip((0.62-L)/0.1, 0, 1)      # greenish and dark is hair that caught the sky: take the colour out
    l[..., 1:] = 128 + (l[..., 1:]-128)*(1-0.85*teal[..., None])
    l[..., 1:] = (l[..., 1:]-128)*1.3*np.clip(L[..., None]/0.5, 0.15, 1)**1.5+128   # the dark keeps little colour: hair is nearly black, not teal
    return cv2.cvtColor(np.clip(l, 0, 255).astype(np.uint8), cv2.COLOR_LAB2BGR)

atlas = np.hstack([game(np.clip(p, 0, 255).astype(np.uint8)) for p in out])
cv2.imwrite(f'{OUT}/atlas.png', atlas)
cv2.imwrite(f'{OUT}/atlas.webp', cv2.resize(atlas, (2048, 683), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_WEBP_QUALITY, 84])

# ---------------------------------------------------------------- pack
UV = np.c_[(PIX[:, 0]+vchart*W)/(4*W), PIX[:, 1]/H]
c0 = np.array([CX, (P[10, 1]+P[152, 1])/2, 0])
Vn = (FV-c0)/face_w; Vn[:, 1] *= -1                                    # unit = face width, y up
Nn = FN*[1, -1, 1]
I = idxs[:, [0, 2, 1]]                                                 # flipping y flips the winding
assert len(Vn) < 65536
scale = np.abs(Vn).max()
with open(f'{OUT}/head.bin', 'wb') as f:
    f.write(struct.pack('<IIf', len(Vn), I.size, scale))
    f.write((Vn/scale*32767).astype('<i2').tobytes())
    f.write((UV*65535).astype('<u2').tobytes())
    f.write(np.c_[Nn*127, np.zeros(len(Vn))].astype('i1').tobytes())
    f.write(I.astype('<u2').tobytes())
print('head.bin', os.path.getsize(f'{OUT}/head.bin'), 'atlas.webp', os.path.getsize(f'{OUT}/atlas.webp'))
