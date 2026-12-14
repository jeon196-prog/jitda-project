from mpl_toolkits.basemap import Basemap
import numpy as np,json, pathlib, math
from shapely.geometry import Polygon,MultiPolygon,box,Point,LineString
from shapely.ops import unary_union
from shapely import contains_xy
BASE=pathlib.Path(__file__).resolve().parents[1]
m=Basemap(projection='laea',lat_0=39.1,lon_0=126.0,width=1250000,height=1530000,resolution='i',area_thresh=7)
print('coast polygons',len(m.coastpolygons))
land=[];lakes=[]
for coords,typ in zip(m.coastpolygons,m.coastpolygontypes):
 p=Polygon(zip(*coords)).buffer(0)
 if typ==1:land.append(p)
 elif typ==2:lakes.append(p)
land=unary_union(land).difference(unary_union(lakes)).intersection(box(0,0,m.xmax,m.ymax))
# Fictional play area, not any ancient or modern national boundary.
clipll=[(120.7,45.2),(130.6,45.2),(132.0,43.3),(131.6,40.5),(130.6,36.0),(129.8,33.0),(124.2,33.0),(123.2,37.5),(120.1,38.2),(119.8,40.8)]
clip=Polygon([m(*p) for p in clipll])
play=land.intersection(clip)
play=max(play.geoms,key=lambda p:p.area) if play.geom_type=='MultiPolygon' else play
# pointy-top hex lattice. Every cell is wholly on mainland; no sea claiming.
SQ3=math.sqrt(3)
def generate_grid(r):
 qs=[];xy=[];shapes=[]
 minx,miny,maxx,maxy=play.bounds
 for j in range(math.floor(miny/(1.5*r))-1,math.ceil(maxy/(1.5*r))+1):
  for q in range(math.floor(minx/(SQ3*r)-j/2)-1,math.ceil(maxx/(SQ3*r)-j/2)+1):
   x=SQ3*r*(q+j/2);y=1.5*r*j
   if not play.contains(Point(x,y)):continue
   p=Polygon([(x+r*math.cos(math.pi/180*(60*k-30)),y+r*math.sin(math.pi/180*(60*k-30))) for k in range(6)])
   if play.covers(p):qs.append((q,j));xy.append((x,y));shapes.append(p)
 # Largest connected component only; tiny capes excluded from claimable cells, not geography.
 lookup={k:i for i,k in enumerate(qs)}
 adj=[[] for _ in qs]
 dirs=[(1,0),(-1,0),(0,1),(0,-1),(1,-1),(-1,1)]
 for i,(q,j) in enumerate(qs):
  for dq,dj in dirs:
   if (q+dq,j+dj) in lookup:adj[i].append(lookup[q+dq,j+dj])
 seen=set();best=[]
 for i in range(len(qs)):
  if i in seen:continue
  comp=[i];seen.add(i)
  for v in comp:
   for w in adj[v]:
    if w not in seen:seen.add(w);comp.append(w)
  if len(comp)>len(best):best=comp
 best.sort(); remap={old:i for i,old in enumerate(best)}
 return np.array([xy[i] for i in best]),[qs[i] for i in best],[[remap[v] for v in adj[i] if v in remap] for i in best],[shapes[i] for i in best]
# R~=6km is an abstraction unit, not a village tile in geographical square km.
r=math.sqrt(play.area/(2.598*5200))
for z in range(3):
 xy,qr,adj,shapes=generate_grid(r);print('grid',r,len(xy));r*=math.sqrt(len(xy)/5050)
xy,qr,adj,shapes=generate_grid(r)
print('final',len(xy),'r',r)
np.savez(BASE/'data'/'grid.npz',xy=xy,qr=qr)
# Balanced recursive spatial cuts; require BOTH resulting polygons to stay connected.
def connected(ids):
 ids=set(ids)
 if not ids:return False
 seen={next(iter(ids))}; stack=list(seen)
 for v in stack:
  for w in adj[v]:
   if w in ids and w not in seen:seen.add(w);stack.append(w)
 return len(seen)==len(ids)

def split(ids,k,depth=0):
 if k==1:
  assert len(ids)>=225
  return [ids]
 k1=k//2; target=round(len(ids)*k1/k)
 choices=[]
 pts=xy[ids]
 for angle in np.linspace(0,np.pi,180,endpoint=False):
  direction=np.array([np.cos(angle),np.sin(angle)])
  projs=pts@direction
  order=np.argsort(projs,kind='stable')
  a=[ids[i] for i in order[:target]];b=[ids[i] for i in order[target:]]
  # Discourage very elongated partitions and long cuts.
  ca=np.cov(xy[a].T);cb=np.cov(xy[b].T)
  score=np.trace(ca)*len(a)+np.trace(cb)*len(b)
  choices.append((score,a,b,angle))
 choices.sort(key=lambda v:v[0])
 for score,a,b,ang in choices:
  if connected(a) and connected(b):
   try:return split(a,k1,depth+1)+split(b,k-k1,depth+1)
   except ValueError:pass
 raise ValueError(f'Cannot split {len(ids)} {k}')
regions=split(list(range(len(xy))),21)
print('region sizes',list(map(len,regions)))
# Stable slot order (north to south). Student assignment is shuffled independently.
regions.sort(key=lambda ids:(-np.mean(xy[ids,1]),np.mean(xy[ids,0])))
W,H=1100,1346.4;scale=W/m.xmax

def pt(x,y):return [round(x*scale,2),round(H-y*scale,2)]
def path(g):
 if g.is_empty:return ''
 if g.geom_type=='Polygon':
  rings=[g.exterior,*g.interiors];return ''.join('M'+'L'.join(f'{x:.2f},{y:.2f}' for x,y in [pt(*p) for p in ring.coords])+'Z' for ring in rings)
 if g.geom_type in ['MultiPolygon','GeometryCollection']:return ''.join(path(v) for v in g.geoms if v.geom_type in ['Polygon','MultiPolygon'])
 if g.geom_type=='LineString':return 'M'+'L'.join(f'{x:.2f},{y:.2f}' for x,y in [pt(*p) for p in g.coords])
 if g.geom_type=='MultiLineString':return ''.join(path(v) for v in g.geoms)
 return ''
slots=[];cells=[];slot_of={}
for s,ids in enumerate(regions):
 pool=set(ids); centroid=xy[ids].mean(axis=0)
 center=min(ids,key=lambda i:np.linalg.norm(xy[i]-centroid))
 # Connectivity-preserving nearest-first fill of a fixed reserved region.
 import heapq
 used={center};order=[];heap=[(0,center)]
 while heap:
  _,v=heapq.heappop(heap);order.append(v)
  for w in adj[v]:
   if w in pool and w not in used:
    used.add(w);heapq.heappush(heap,(np.linalg.norm(xy[w]-xy[center]),w))
 assert len(order)>=225
 for i in order:slot_of[i]=s
 growth=[]
 for n in [81,121,169,225]:
  ids2=order[:n];g=unary_union([shapes[i] for i in ids2])
  # Hex boundaries snapped to 1cm to remove floating-point micro-slivers.
  from shapely import set_precision
  g=unary_union([set_precision(shapes[i],0.01) for i in ids2])
  growth.append({'tiles':n,'d':path(g),'cellIds':ids2})
 slots.append({'slot':s,'center':pt(*xy[center]),'centerGeo':[round(v,4) for v in m(*xy[center],inverse=True)],'reserved':len(ids),'growth':growth})
for i,p in enumerate(shapes):cells.append({'id':i,'slot':slot_of[i],'center':pt(*xy[i]),'neighbors':adj[i]})
# Rivers from the same public geographical dataset; no invented waterways.
segments,_=m._readboundarydata('rivers',False)
riverpaths=[]
for seg in segments:
 l=LineString(seg).intersection(box(0,0,m.xmax,m.ymax))
 if l.length>35000:riverpaths.append(path(l.simplify(900)))
land_path=path(land.simplify(500))
# Unclaimed grid shown only as an optional debug overlay.
from shapely import set_precision
# Use per-cell paths for overlay; tiny file size compared with image assets.
hexpaths=[path(p) for p in shapes]
data={'version':'korea-atlas-1','width':W,'height':H,'hexRadius':round(r*scale,3),'projection':'Lambert azimuthal equal-area; 126E 39.1N','land':land_path,'playArea':path(play.simplify(650)),'rivers':riverpaths,'slots':slots,'cells':cells,'hexPaths':hexpaths,'source':'GSHHG 2.3.6 via Basemap, intermediate coastline; LGPL-3.0-or-later','gameNote':'학급 영토와 배치는 가상입니다. 역사적 최대 영토나 현재 국경을 나타내지 않습니다.'}
# Map labels use real coordinates; regional label extents and mountain symbols are illustrative.
labels=[('동 해',131.05,37.3,'sea'),('서 해',122.1,35.75,'sea'),('남 해',128,33.5,'sea'),('요 동',122,40.6,'region'),('만 주 남 부',125.8,44.25,'region'),('한 반 도',127.2,38.1,'region'),('제주도',126.5,33.15,'small'),('울릉도',130.9,37.5,'small'),('백두산',128.055,41.996,'mount'),('태백산맥',128.9,37.65,'ridge')]
data['labels']=[{'text':t,'p':pt(*m(lo,la)),'type':typ} for t,lo,la,typ in labels]
data['places']=[{'text':t,'p':pt(*m(lo,la))} for t,lo,la in [('서울',126.978,37.566),('평양',125.76,39.04),('경주',129.22,35.86),('국내성 일대',126.19,41.13),('지린 일대',126.55,43.84)]]
data['graticule']=[]
for lon in range(120,134,2):data['graticule'].append(path(LineString([m(lon,float(lat)) for lat in np.linspace(32,46,100)])))
for lat in range(34,46,2):data['graticule'].append(path(LineString([m(float(lon),lat) for lon in np.linspace(118,134,100)])))
data['mountainChains']=[[pt(*m(lo,la)) for lo,la in line] for line in [ [(129.3,35.1),(129.0,36),(128.7,37),(128.4,38),(127.5,39),(127.7,40),(128.05,42),(128.3,43),(129.2,43.8)],[(127.1,36.2),(128,36),(128.7,36.8)],[(126.2,40),(125.6,40.5),(124.9,41.3),(124.2,41.9)],[(122.3,40),(122.8,41),(123.5,41.7)]]]
(BASE/'data'/'atlas.json').write_text(json.dumps(data,ensure_ascii=False,separators=(',',':')))
print('DATA bytes', (BASE/'data'/'atlas.json').stat().st_size,'rivers',len(riverpaths))
# Geometry validation independent of rendering.
from collections import Counter
report={'students':21,'cellCount':len(cells),'capacity':21*225,'radiusProjectionMeters':r,'overlapCells':0,'connectedStages':0,'landCellsValid':True,'equalCellArea':round(shapes[0].area,1),'maxStageNeighborPairs':[]}
maxowner={}
for s in slots:
 for g in s['growth']:
  assert len(g['cellIds'])==g['tiles']; assert connected(g['cellIds']);report['connectedStages']+=1
 for i in s['growth'][-1]['cellIds']:
  assert i not in maxowner;maxowner[i]=s['slot']
pairs=set()
for i,owner in maxowner.items():
 for j in adj[i]:
  if j in maxowner and maxowner[j]!=owner:pairs.add(tuple(sorted((owner,maxowner[j]))))
report['maxStageNeighborPairs']=sorted(pairs)
report['contactPairs']=len(pairs)
(BASE/'data'/'geometry-validation.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
print(report)
