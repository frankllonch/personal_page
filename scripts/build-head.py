"""
Builds the head on the home page (components/face.tsx) from one front photo.
Not run by the site build; kept so the model can be rebuilt from another photo.

Needs: numpy, scipy, opencv, and beforehand
  - the photo resized to 768x1024 at /tmp/model/src/photo.jpg
  - its cut-out (rembg, model birefnet-portrait) at /tmp/model/seg/photo.png
  - MediaPipe FaceLandmarker landmarks for it in /tmp/face/pose_photo.json
Writes head.bin and atlas.webp to /tmp/model/out; copy them to
public/head/head.bin and public/head/skin.webp.

The face's relief is the landmarks' depth; everything else is the outline of
the cut-out inflated like a cushion, front and back. The photo, smoothed and
pushed in contrast like a game texture, is projected straight on from the front.
"""
import json, numpy as np, cv2, struct
from scipy.interpolate import griddata
from scipy import ndimage as ndi

W, H = 768, 1024
img = cv2.imread('/tmp/model/src/photo.jpg')
alpha = cv2.imread('/tmp/model/seg/photo.png', cv2.IMREAD_UNCHANGED)[..., 3]
lm = np.array(list(json.load(open('/tmp/face/pose_photo.json')).values())[0]['lm'])
P = np.c_[lm[:, 0]*W, lm[:, 1]*H, -lm[:, 2]*W]          # px, z toward the viewer
# In the photo the head leans back a little and turns a hair to one side, which
# the landmarks record faithfully as a receding chin. Square it up: level the
# two cheeks (234, 454) and take out the tilt the landmarker itself reports.
M = np.array(list(json.load(open('/tmp/face/pose_photo.json')).values())[0]['M'])
P[:, 2] += M[2][1]*(P[:, 1]-P[:, 1].mean())
P[:, 2] += (P[234, 2]-P[454, 2])/(P[454, 0]-P[234, 0])*(P[:, 0]-P[:, 0].mean())

OVAL = [10,338,297,332,284,251,389,356,454,323,361,288,397,365,379,378,400,377,152,148,176,149,150,136,172,58,132,93,234,127,162,21,54,103,67,109]

# ---- silhouette
mask = (alpha > 140).astype(np.uint8)
mask = cv2.erode(mask, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5)))
mask = (cv2.GaussianBlur(mask*255, (0, 0), 3) > 127).astype(np.uint8)      # smooth outline, curls stay as bumps
n, lab, st, _ = cv2.connectedComponentsWithStats(mask); mask = (lab == 1+np.argmax(st[1:, 4])).astype(np.uint8)
YCUT = 985
mask[YCUT:] = 0

# ---- base shape: inflate the silhouette. Pad so the frame edges do not count as outline.
pad = cv2.copyMakeBorder(cv2.copyMakeBorder(mask, 0, 400, 0, 0, cv2.BORDER_REPLICATE), 0, 0, 2, 2, cv2.BORDER_CONSTANT, value=0)   # the cut at the bottom is open; the frame's sides close like an outline
d = cv2.distanceTransform(pad, cv2.DIST_L2, 5)[:H, 2:2+W]
face_w = np.linalg.norm(P[454, :2]-P[234, :2])
R = face_w*0.62                                   # how deep half a head is
dd = np.minimum(d, R)
z0 = np.sqrt(dd*(2*R-dd))                         # quarter circle in from the outline
z0 = cv2.GaussianBlur(z0, (0, 0), 6)*mask

# ---- face relief from the landmarks
gy, gx = np.mgrid[0:H, 0:W]
zf = griddata(P[:, :2], P[:, 2], (gx, gy), method='linear')
oval = np.zeros((H, W), np.uint8); cv2.fillPoly(oval, [P[OVAL, :2].astype(np.int32)], 1)
din = cv2.distanceTransform(oval, cv2.DIST_L2, 5)
def ramp(width):
    r = np.clip(din/(face_w*width), 0, 1); return r*r*(3-2*r)
# The face melts into the head over a wide band at the forehead and temples, but
# along the jaw it must stop dead: a chin is a ledge over the neck, not a slope.
low = np.clip((gy-P[2, 1])/(P[14, 1]-P[2, 1]), 0, 1); low = low*low*(3-2*low)
w = ramp(0.16)*(1-low) + ramp(0.03)*low
zf = np.nan_to_num(zf)
# A nose seen dead-on in a passport photo comes out too proud once it is lit
# from the side. Split the relief into its broad shape and what sticks out of
# it, and take a third off whatever sticks out.
broad = cv2.GaussianBlur(zf, (0, 0), face_w*0.11)
zf = broad + np.where(zf > broad, 0.62, 1.0)*(zf-broad)
FRONT = 0.92
# landmarks measure depth from the middle of the head; lift them so the cheeks meet the base
ring = (din > 2) & (din < 8) & (gy < P[2, 1])
off = np.median((z0*FRONT - zf)[ring])
# the neck sits well behind the chin, and the chest comes forward again
jaw = cv2.GaussianBlur(oval.astype(np.float32), (0, 0), 3)
below = np.clip((gy-P[14, 1])/(face_w*0.12), 0, 1)*(1-jaw)                   # under the mouth line, outside the face
chest = np.clip((gy-(P[152, 1]+face_w*0.45))/(face_w*0.45), 0, 1)
neck = 1 - below*(0.5 - 0.22*chest)
neck = cv2.GaussianBlur(neck.astype(np.float32), (0, 0), 5)
zbase = z0*FRONT*neck
print('R', R, 'face_w', face_w, 'offset', off, 'nose z', zf.max()+off, 'chin z', P[152, 2]+off, 'neck z', zbase[int(P[152, 1]+face_w*0.2), int(P[152, 0])])
zfront = (1-w)*zbase + w*(zf+off)
zfront = cv2.GaussianBlur(zfront, (0, 0), 1.5)
zback = -z0*1.12
np.save('/tmp/model/out/zfront.npy', zfront)

# ---- grid, boundary nodes snapped onto the outline
STEP = 8
xs = np.arange(0, W+1, STEP); ys = np.arange(0, H+1, STEP)
NX, NY = len(xs), len(ys)
inside_d, idx = ndi.distance_transform_edt(1-mask, return_indices=True)   # for outside pixels: nearest inside pixel
node = -np.ones((NY, NX), np.int32)
pos = []; edge = []
mp = np.pad(mask, ((0, 1), (0, 1)))
for j, y in enumerate(ys):
    for i, x in enumerate(xs):
        yy, xx = min(y, H-1), min(x, W-1)
        if mask[yy, xx]:
            node[j, i] = len(pos); pos.append((xx, yy)); edge.append(d[yy, xx] < 1.5)
        elif inside_d[yy, xx] < STEP*1.5:
            node[j, i] = len(pos); pos.append((idx[1][yy, xx], idx[0][yy, xx])); edge.append(True)
pos = np.array(pos, np.float32); edge = np.array(edge)
quads = []
for j in range(NY-1):
    for i in range(NX-1):
        q = [node[j, i], node[j, i+1], node[j+1, i+1], node[j+1, i]]
        if min(q) >= 0: quads.append(q)
quads = np.array(quads)
xi = pos[:, 0].astype(int).clip(0, W-1); yi = pos[:, 1].astype(int).clip(0, H-1)
# the cut at the bottom is not an outline: keep its depth
onout = edge & (pos[:, 1] < YCUT-STEP)
zf_v = np.where(onout, 0, zfront[yi, xi]); zb_v = np.where(onout, 0, zback[yi, xi])
N = len(pos)
V = np.zeros((2*N, 3), np.float32); UV = np.zeros((2*N, 2), np.float32)
V[:N] = np.c_[pos, zf_v]; UV[:N] = np.c_[pos[:, 0]/W*0.5, pos[:, 1]/H]
V[N:] = np.c_[pos, zb_v]; UV[N:] = np.c_[0.5+pos[:, 0]/W*0.5, pos[:, 1]/H]
tris = []
for a, b, c, e in quads:
    tris += [(a, c, b), (a, e, c)]                               # y is down, so this winding faces +z after the flip
    tris += [(N+a, N+b, N+c), (N+a, N+c, N+e)]
tris = np.array(tris, np.uint32)
print('verts', len(V), 'tris', len(tris))
# ---- centre on the head, y up, unit = face width
c = np.array([P[OVAL, 0].mean(), (P[10, 1]+P[152, 1])/2, 0])
V = (V-c)/face_w; V[:, 1] *= -1

# ---- texture: front | back
def game(x):
    """Game-texture look: waxy skin, fewer tones, more colour."""
    for _ in range(4): x = cv2.bilateralFilter(x, 9, 32, 7)
    l = cv2.cvtColor(x, cv2.COLOR_BGR2LAB).astype(np.float32)
    L = l[..., 0]/255
    L = np.clip((L-0.5)*1.22+0.47, 0, 1)                 # contrast, the print is washed out
    l[..., 0] = L*255
    l[..., 1:] = (l[..., 1:]-128)*1.3+128
    x = cv2.cvtColor(np.clip(l, 0, 255).astype(np.uint8), cv2.COLOR_LAB2BGR)
    return x
def padout(x, m, r=4):
    """Colours just inside the outline are carried outward, so the seam never samples the wall."""
    core = cv2.erode(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2*r+1, 2*r+1)))
    _, ii = ndi.distance_transform_edt(1-core, return_indices=True)
    return x[ii[0], ii[1]]
m_full = (alpha > 140).astype(np.uint8)
# The print has a hard dark line drawn under the jaw. Paint it out: anything in a
# band along the jaw that is clearly darker than its surroundings.
JAW = [288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58]
band = np.zeros((H, W), np.uint8)
cv2.polylines(band, [(P[JAW, :2]+[0, 8]).astype(np.int32)], False, 1, 56)
grey = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY).astype(np.float32)
line = ((cv2.medianBlur(img, 31)[..., 1].astype(np.float32) - grey) > 22) & (band > 0)
line = cv2.dilate(line.astype(np.uint8), np.ones((5, 5), np.uint8))
cv2.imwrite('/tmp/model/out/line.png', line*255)
img = cv2.inpaint(img, line, 7, cv2.INPAINT_TELEA)
tex = padout(game(img), m_full, 6)
back = cv2.inpaint(tex, cv2.dilate(oval, np.ones((41, 41), np.uint8)), 9, cv2.INPAINT_TELEA)
hair = np.median(tex[(gy < P[10, 1]-25) & (mask > 0) & (d > 20)], axis=0)
napey = P[13, 1]
t = np.clip((gy-napey+40)/120, 0, 1)[..., None]
dil = cv2.GaussianBlur(cv2.dilate(oval, np.ones((61, 61), np.uint8)).astype(np.float32), (0, 0), 15)[..., None]
back = back*(1-dil*(1-t)) + hair*dil*(1-t)
back = padout(cv2.GaussianBlur(back.astype(np.uint8), (0, 0), 4), m_full, 10)
atlas = np.hstack([tex, back])
a = np.ones((H, W), np.float32)
pass
pass
atlas = np.dstack([atlas, np.hstack([a, a])*255]).astype(np.uint8)
cv2.imwrite('/tmp/model/out/atlas.png', atlas)

# ---- normals, smooth across the seam
fn = np.cross(V[tris[:, 1]]-V[tris[:, 0]], V[tris[:, 2]]-V[tris[:, 0]])
NRM = np.zeros_like(V)
for k in range(3): np.add.at(NRM, tris[:, k], fn)
tw = np.where(onout)[0]
both = NRM[tw] + NRM[N+tw]; NRM[tw] = both; NRM[N+tw] = both
NRM /= np.linalg.norm(NRM, axis=1, keepdims=True)+1e-9

# ---- pack: header, int16 positions, uint16 uvs, int8 normals (padded to 4), uint16 indices
assert len(V) < 65536
scale = np.abs(V).max()
with open('/tmp/model/out/head.bin', 'wb') as f:
    f.write(struct.pack('<IIf', len(V), len(tris)*3, scale))
    f.write((V/scale*32767).astype('<i2').tobytes())
    f.write((UV*65535).astype('<u2').tobytes())
    f.write(np.c_[NRM*127, np.zeros(len(V))].astype('i1').tobytes())
    f.write(tris.astype('<u2').tobytes())
import os; print(os.path.getsize('/tmp/model/out/head.bin'))
cv2.imwrite('/tmp/model/out/atlas.webp', cv2.resize(atlas[..., :3], (1024, 683), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_WEBP_QUALITY, 82])
print(os.path.getsize('/tmp/model/out/atlas.webp'))
