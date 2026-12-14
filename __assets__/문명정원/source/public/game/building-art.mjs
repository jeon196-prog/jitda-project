/* Illustrated isometric miniatures. Ground anchors and bounds are shared with saved town layouts. */
const C = { ink:'#29443f', cream:'#fff0c9', wall:'#e8b977', shade:'#bb854f', wood:'#a76032', dark:'#553b2d', roof:'#23847e', roofLight:'#7cc6ad', roofDark:'#175854', green:'#5e9c51', leaf:'#bbd271', leafDark:'#326b49', water:'#55bfb9', stone:'#819385', stoneLight:'#e6d9af', gold:'#edb539', red:'#c65e45' };
const paint=(value,key='fill')=>/^#[\da-f]{8}$/i.test(value)?`${key}="${value.slice(0,7)}" ${key}-opacity="${(parseInt(value.slice(7),16)/255).toFixed(3)}"`:`${key}="${value}"`;
const poly = (points,fill,stroke=C.ink,sw=.65) => `<polygon points="${(points.match(/[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/gi)||[]).join(' ')}" ${paint(fill)} ${paint(stroke,'stroke')} stroke-width="${sw}"/>`;
const path = (d,fill,stroke='none',sw=1) => `<path d="${d}" ${paint(fill)} ${paint(stroke,'stroke')} stroke-width="${sw}"/>`;
const ellipse = (cx,cy,rx,ry,fill) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" ${paint(fill)}/>`;
const circle = (cx,cy,r,fill,stroke='none',sw=1) => `<circle cx="${cx}" cy="${cy}" r="${r}" ${paint(fill)} ${paint(stroke,'stroke')} stroke-width="${sw}"/>`;
const line = (x1,y1,x2,y2,stroke,sw=1) => `<path d="M${x1} ${y1}L${x2} ${y2}" fill="none" ${paint(stroke,'stroke')} stroke-width="${sw}" stroke-linecap="round"/>`;
const group = (transform,body) => `<g transform="${transform}">${body}</g>`;
const shadow = () => ellipse(3,6,29,8,'#173a342b')+ellipse(0,3,23,5,'#173a344a');
const slab = (w=24,y=0,color=C.stoneLight) =>
  poly(`0,${y-12} ${w},${y} 0,${y+12} ${-w},${y}`,color)+
  poly(`${-w},${y} 0,${y+12} 0,${y+16} ${-w},${y+4}`,C.stone)+
  poly(`0,${y+12} ${w},${y} ${w},${y+4} 0,${y+16}`,'#62796d')+
  line(-w,y,0,y+12,'#fff6d8',1.3)+line(0,y+12,w,y,'#c5c8a7',1)+
  [-.6,-.25,.3,.7].map(f=>line(w*f,y+12-Math.abs(f)*12,w*f,y+16-Math.abs(f)*12,'#4e675b',.9)).join('');
const woodFloor = () => poly('-24,-7 0,-19 24,-7 0,5','#d09b58')+poly('-24,-7 0,5 0,9 -24,-3','#9c6237')+poly('0,5 24,-7 24,-3 0,9','#724b32')+
  [-15,-11,-7,-3,1].map(b=>line(-19-b,-9.5+b*.5,5-b,2.5+b*.5,'#916438',.65)).join('')+
  line(-23,-7,0,5,'#f3c780',1.1)+line(0,5,24,-7,'#bc8248',.9)+circle(-17,-6,.8,'#6e4d34')+circle(15,-5,.8,'#6e4d34');
const roof = (color=C.roof,light=C.roofLight) =>
  path('M-30-32Q-15-22 1-18Q17-23 30-32L29-27Q15-17 1-14Q-15-18-29-27Z',C.dark,C.ink,.9)+
  path('M-31-34Q-25-30-18-36L0-50 18-36Q25-30 31-34L29-29 1-17-29-29Z',color,C.ink,1.1)+
  path('M0-50 18-36Q25-30 31-34L29-29 1-17 0-31Z',C.roofDark)+
  [-24,-18,-12,-6,0,6,12,18,24].map(x=>path(`M${x*.44} ${-49+Math.abs(x)*.3}Q${x*.62} ${-36+Math.abs(x)*.2} ${x} ${-18-Math.abs(x-1)*.43}`,'none',x<1?light:'#398b7c',1.05)).join('')+
  path('M-23-37Q-11-29 1-26Q15-31 24-37M-16-41Q-6-35 1-33Q10-36 17-41','none','#b6e0bd70',.8)+
  path('M-31-34Q-16-23 1-17Q17-24 31-34','none',light,2)+
  [-24,-18,-12,-6,0,6,12,18,24].map(x=>ellipse(x,-18-Math.abs(x-1)*.43,1.7,1.05,'#aad6af')).join('')+
  path('M-12-44 0-51 13-44','none','#d8dbae',2.5)+line(0,-49,1,-30,light,1.7)+
  circle(0,-51,1.6,C.gold);
const walls = () => poly('-20,-30 0,-20 0,1 -20,-9',C.wall)+poly('0,-20 21,-30 21,-9 0,1',C.cream)+
  poly('-20,-30 0,-20 21,-30 21,-25 0,-15 -20,-25','#5a482e52','none')+
  poly('-20,-12 0,-2 21,-12 21,-9 0,1 -20,-9',C.shade)+
  line(0,-20,0,0,C.dark,2.1)+line(-19,-29,-19,-9,C.wood,2)+line(20,-29,20,-9,C.wood,2)+
  line(-19,-26,0,-16,C.wood,1.4)+line(0,-16,20,-26,C.wood,1.4)+line(1,-16,1,-1,'#ffdda3',.9);
const doors = () => poly('4,-16 13,-20.5 13,-5 4,-.5',C.dark)+poly('5,-15 12,-18.5 12,-6 5,-2.5','#d9b77f')+
  poly('5.7,-14.3 11.3,-17.1 11.3,-9.7 5.7,-6.9','#fff0c6')+
  [7.5,9.3].map(x=>line(x,-15.4-(x-7.5)*.5,x,-7.8-(x-7.5)*.5,'#a47e48',.55)).join('')+
  [-11,-8].map(y=>line(5.5,y+1.5,11.5,y-1.5,'#a47e48',.55)).join('')+circle(10.5,-6.8,.8,C.gold)+
  poly('-16,-23 -5,-17.5 -5,-9 -16,-14.5',C.dark)+poly('-15,-21.6 -6,-17.1 -6,-10.6 -15,-15.1','#93b8a0')+
  [-12,-9].map(x=>line(x,-20+(x+12)*.5,x,-13.5+(x+12)*.5,C.wood,.7)).join('')+line(-15,-18.5,-6,-14,C.wood,.7);
const entranceSteps = () => poly('3,1 15,-5 20,-2 8,4','#b8b89a')+poly('8,4 20,-2 20,1 8,7','#6c8375')+line(8,4,20,-2,'#fff2c9',1.2);
const house = () => shadow()+slab(24,-9)+entranceSteps()+walls()+doors()+roof()+
  group('translate(-21 -6)',path('M-3-7H4L3 1Q0 3-3 0Z','#bf7148',C.dark,.7)+ellipse(.5,-7,3.5,1.4,'#edb46e')+path('M0-8q-6-7-6-10q7 0 7 7q0-10 5-12q2 6-3 12',C.green,C.leafDark,.65));
const bush = (x,y,color=C.green) => ellipse(x,y+3,8,3,'#254c4130')+circle(x-3,y,4,color)+circle(x+2,y-2,5,color)+circle(x+5,y+1,3,color)+ellipse(x-1,y-3,3,1.4,C.leaf)+circle(x+5,y-1,1.2,'#c1d68b');
const pine = () => shadow()+path('M-3 2-2-28H3L4 3Z',C.wood)+line(0,-24,1,2,'#d0a368',1.1)+
  path('M0-65 16-42 10-43 23-25 15-26 25-12Q4-1-21-11L-13-25-20-24-7-42-13-40Z','#316a52')+
  path('M0-65-13-40 3-42 13-43Z',C.leaf)+path('M0-45-20-24 1-25 18-27Z',C.green)+path('M0-27-21-11Q-3-3 9-8L20-14Z','#8bb76b')+
  path('M0-61 7-47 1-43ZM1-43 12-29 3-25ZM2-25 15-14 7-8Z','#53875a')+
  path('M-10-43-4-45M-14-27-7-29M-14-13-5-15','none','#c8db934f',1.7)+bush(-9,4,'#6d9b57');
const flower = (x,y,color='#e8a9a0') => line(x,y+8,x,y,C.leafDark,1.4)+ellipse(x-2,y+5,3,1.4,C.leaf)+[[-3,0],[3,0],[0,-3],[0,3]].map(([dx,dy])=>circle(x+dx,y+dy,2.6,color)).join('')+circle(x,y,1.8,C.gold);
const crops = (cotton=false) => shadow()+poly('-26,-2 -3,-15 26,-1 2,13','#a97643')+poly('-26,-2 2,13 2,17 -26,2','#765834')+poly('2,13 26,-1 26,3 2,17','#5e4c30')+
  [-18,-11,-4,3,10,17].map((x,i)=>line(x,-8+i*.33,x+10,0+i*.33,'#d4a162',1.4)+line(x,-6.5+i*.33,x+10,1.5+i*.33,'#855b33',.7)).join('')+
  line(-26,-2,2,13,'#e0b579',1.1)+[-1,0,1].flatMap(row=>[-1,0,1].map(col=>{
  const x=col*11+row*5,y=row*5-col*2-5;
  return line(x,y+5,x,y-7,C.leafDark,1.4)+path(`M${x} ${y+2}q-7-1-6-5q6 0 6 5M${x} ${y}q7-2 7-6q-7 1-7 6`,C.green)+(cotton?circle(x-2,y-7,3.5,'#e9dcc0')+circle(x+2,y-8,3.5,'#fff7df')+circle(x,y-11,3.2,'#fffbed')+circle(x-1,y-12,1.2,'#fffef4'):path(`M${x} ${y-9}q-6 1-2 5q-6 0-2 4M${x} ${y-8}q6 1 2 4q6 0 2 4`,'none','#edbd49',2.5)+line(x-1,y-8,x-2,y-5,'#ffe09a',1));
})).join('');
const smallBooks = (x,y) => group(`translate(${x} ${y})`,[-1,0,1,2].map((i)=>poly(`${i*3},-9 ${i*3+2},-10 ${i*3+2},1 ${i*3},2`,['#83a8a1','#d7ac72','#c68775','#a59bb3'][i+1])).join(''));
const workshop = () => shadow()+slab(26,-8)+
  poly('15,-57 23,-61 23,-25 15,-21','#965d42')+poly('12,-59 20,-63 27,-59 19,-55','#efc58f')+
  [-52,-45,-38].map(y=>line(16,y,23,y-3,'#e3ac78',.9)).join('')+
  ellipse(22,-67,3.4,2.4,'#d8e3d780')+ellipse(19,-73,4.4,3,'#eaf1de65')+
  group('translate(5 -1) scale(.85)',walls()+doors()+roof())+
  poly('-26,-24 -9,-32 4,-25 -13,-17','#cb9456')+poly('-26,-24 -13,-17 -13,-13 -26,-20','#8d5433')+
  line(-25,-22,-25,-2,C.dark,2.2)+line(-12,-16,-12,4,C.wood,2.2)+
  path('M-25-5V-13Q-23-22-17-20Q-10-18-9-10V2Z','#b7774e',C.dark,1)+
  path('M-22-5V-12Q-18-20-14-11V-1Z','#49352c',C.ink,.8)+
  path('M-20-6q-2-5 1-8q1 4 3 3q3 3 1 7Z','#f1aa39')+path('M-18-6q-1-3 1-5l2 5Z','#ffe2a0')+
  poly('1,-2 14,-9 24,-4 11,3','#dba365')+poly('1,-2 11,3 11,7 1,2',C.wood)+poly('11,3 24,-4 24,0 11,7',C.dark)+
  line(4,1,4,8,C.dark,1.8)+line(21,-3,21,3,C.dark,1.8)+
  poly('8,-6 12,-8 18,-5 14,-3','#769b8b')+line(10,-8,15,-14,C.dark,1.7)+line(12,-14,18,-11,'#c0c9ad',3)+
  circle(-4,5,3.1,'#a67844',C.dark,.7)+line(-5,3,-3,7,'#e2bc7d',.7);
const market = () => shadow()+woodFloor()+
  [-22,22].map(x=>line(x,-5,x,-34,C.dark,2.6)).join('')+
  poly('-27,-33 1,-47 29,-33 0,-19','#ffedc4')+
  [0,1,2,3,4].map(i=>poly(`${-27+i*5.6},${-33-i*2.8} ${-27+(i+1)*5.6},${-33-(i+1)*2.8} ${(i+1)*5.6},${-19-(i+1)*2.8} ${i*5.6},${-19-i*2.8}`,i%2?C.red:'#ffebbc',i%2?'#9d4936':'#d8b37f',.6)).join('')+
  poly('-27,-33 0,-19 29,-33 29,-27 0,-13 -27,-27','#b95840')+
  [-22,-12,-2].map(x=>path(`M${x} ${-30+(x+22)*.52}v5q4 5 7 3v-4Z`,'#fff0c6',C.dark,.5)).join('')+
  line(-26,-33,0,-19,'#ffe8b1',1.4)+
  poly('-22,-9 0,2 22,-9 22,-1 0,10 -22,-1',C.wood)+
  poly('-22,-9 0,2 22,-9 0,-20','#d2a161')+
  [-15,-4,8].map((x,i)=>group(`translate(${x} ${-4-Math.abs(x)*.32})`,ellipse(0,0,5.3,2.7,'#8c633b')+ellipse(0,-1,5.3,2.7,'#e0b76f')+[-2,1,3].map((dx,j)=>circle(dx,-3-j%2,2.3,[C.red,C.green,C.gold][i],C.dark,.35)).join(''))).join('')+
  group('translate(24 -16)',line(0,-11,0,-2,C.dark,1.1)+poly('-5,-5 5,-5 5,5 -5,5','#ffe6a1',C.dark,.8)+line(0,-2,0,3,C.wood,.9)+line(-2,0,2,0,C.wood,.9))+
  group('translate(-22 3)',path('M-4-7H4L3 1Q0 3-3 1Z','#d2a15c',C.dark,.7)+ellipse(0,-7,4,1.7,'#f4cd77'));
const palace = () => shadow()+group('translate(0 -7)',slab(29,0))+
  poly('-10,5 11,-5 22,0 1,11','#c9c8a5')+poly('1,11 22,0 22,3 1,14','#6b8172')+
  poly('-25,-34 0,-22 25,-34 25,-8 0,5 -25,-8','#c15c42')+
  poly('0,-22 25,-34 25,-8 0,5','#96432e')+
  [-21,-11,0,11,21].map(x=>line(x,-28-Math.abs(x)*.2,x,3-Math.abs(x)*.5,'#633c2b',2.4)).join('')+
  [-16,-6,6,16].map(x=>poly(`${x},${-20-Math.abs(x)*.5} ${x+5},${-22-Math.abs(x)*.5} ${x+5},${-9-Math.abs(x)*.5} ${x},${-7-Math.abs(x)*.5}`,'#f0c878',C.dark,.7)).join('')+
  poly('-25,-32 0,-20 25,-32 25,-27 0,-15 -25,-27',C.roofDark)+
  line(-25,-29,0,-17,C.roofLight,1.8)+line(0,-17,25,-29,C.roofLight,1.8)+
  group('translate(0 -2) scale(1.07)',roof())+
  group('translate(0 -23) scale(.68)',walls()+poly('-15,-23 0,-16 15,-23 15,-14 0,-7 -15,-14','#b4593c')+roof())+
  poly('-7,-29 0,-32 7,-29 0,-26','#244e48',C.gold,.8)+
  line(0,-30,0,-27,C.gold,1.5)+circle(0,-32,1,C.gold);

function art(kind) {
  if(kind==='ten-story-pagoda')return tenStoryPagoda();
  if(kind==='gwanggaeto-stele')return gwanggaetoStele();
  const extra=extraArt(kind);if(extra)return extra;
  switch (kind) {
    case 'hut': return shadow()+ellipse(0,1,24,11,'#807746')+ellipse(0,-1,23,10,'#c4b374')+
      path('M-20-22 20-22V-3Q0 9-20-3Z','#eab976',C.dark,1)+path('M0-21H20V-3Q9 3 0 4Z','#ba8249')+
      [-16,-12,13,17].map(x=>line(x,-14,x,-3+Math.abs(x)*.04,'#b18b4f',.7)).join('')+
      path('M-6-18Q4-25 11-15V3L-6 0Z','#6c452c',C.dark,.9)+path('M-2-15Q4-20 8-14V1L-2 0Z','#343b2d')+
      line(-5,-14,-5,0,'#ebbd7f',1.3)+ellipse(3,3,8,2,'#e0bd7b')+
      path('M-29-21Q-3-3 30-22L29-17Q-3 2-29-16Z','#79532f',C.dark,.8)+
      path('M0-57Q-8-40-30-21Q-3-5 30-22Q11-39 0-57Z','#c18b37',C.dark,1.1)+
      path('M0-57Q-11-33-30-21Q-13-12-3-13Q-9-29 0-57Z','#f1cb73')+
      [-24,-18,-12,-6,0,6,12,18,24].map(x=>path(`M${x*.15} ${-53+Math.abs(x)*.3}Q${x*.65} ${-34+Math.abs(x)*.1} ${x} ${-15-Math.abs(x)*.19}`,'none',x<0?'#b38742':'#8d622d',1)).join('')+
      path('M-22-28Q-3-14 22-29M-14-38Q0-27 14-38','none','#8d622d',1.7)+
      path('M-22-29Q-3-15 22-30','none','#ffe0a0',.85)+
      [-24,-18,-11,-4,3,10,17,24].map(x=>line(x,-15-Math.abs(x)*.2,x+1,-12-Math.abs(x)*.2,'#eaca7e',1.1)).join('')+
      path('M-30-21Q-3-5 30-22','none','#f4d08a',1.7)+
      path('M-3-52 1-59 5-51','none','#694c2e',1.7)+bush(20,1)+ellipse(-13,5,4,2,'#f1d896')+
      group('translate(-19 1)',path('M-3-7H4L3 0Q0 2-3 0Z','#b77145',C.dark,.7)+ellipse(.5,-7,3.5,1.3,'#e4ad67'));
    case 'farm': return crops();
    case 'cotton': return crops(true);
    case 'tree': return pine();
    case 'pink-tree': return shadow()+path('M-3 3-2-26-12-35-9-37 1-29 11-40 14-38 3-24 4 3Z',C.wood)+circle(-12,-36,13,'#e9b5bc')+circle(12,-39,14,'#e2a4b3')+circle(0,-49,17,'#f5c6cb')+circle(-4,-38,16,'#f1bec2')+circle(18,-32,9,'#efbac2')+circle(-16,-39,4,'#ffe0d9')+circle(4,-55,4,'#ffdfdc')+circle(10,-33,3,'#ffe2dd')+ellipse(16,3,2,1,'#ecc0c5')+ellipse(-13,0,2,1,'#ecc0c5');
    case 'flower': return shadow()+ellipse(0,1,24,10,'#aace9922')+[[-15,-3,'#ecac98'],[-5,3,'#e7be6c'],[5,-5,'#bba8d0'],[16,1,'#e8acb8'],[0,-12,'#f1c779'],[13,-10,'#f0eee1']].map(([x,y,color])=>flower(x,y,color)).join('');
    case 'path': return [-1,0,1].map(i=>group(`translate(${i*13} ${i*7})`,poly('-9,-3 0,-7 10,-2 1,3',i===0?'#ded9bf':'#cbcdb7')+poly('-9,-3 1,3 10,-2 10,0 1,5 -9,-1','#b3bda7'))).join('')+bush(-21,3,'#a4c697');
    case 'pond': return ellipse(0,2,27,12,'#b9c3a3')+ellipse(0,0,25,11,'#8fc9c7')+ellipse(-2,-1,21,8,C.water)+path('M-12-4q8-4 16 0M1 5q7 1 13-2','none','#dbf1df',1.3)+ellipse(12,-3,5,2,C.green)+path('M12-3 16-5 16-1Z','#78b78d')+circle(12,-4,2,'#efb6b3')+ellipse(-5,3,4,1.5,'#deaa7b')+line(-8,3,-11,4,'#deaa7b',2)+ellipse(-24,-2,5,3,C.stoneLight)+ellipse(20,8,5,3,C.stoneLight)+line(-19,-4,-20,-19,C.leafDark,1.4)+line(-16,-4,-13,-17,C.leafDark,1.3)+line(-20,-16,-20,-21,C.wood,2.4);
    case 'dolmen': return shadow()+poly('-17,-28 -7,-29 -5,0 -15,-4','#a0a58d')+poly('-17,-28 -12,-25 -10,-2 -15,-4','#788675')+poly('8,-26 18,-29 15,-3 7,1','#8c9986')+poly('8,-26 12,-23 11,-1 7,1','#b3b99d')+poly('-17,-28 -12,-33 -6,-31 -7,-29',C.stoneLight)+poly('-30,-35 -9,-48 28,-37 27,-28 -2,-17 -29,-25','#9da58d')+poly('-30,-35 -7,-47 28,-37 -2,-26','#e2dfbb')+poly('-30,-35 -2,-26 -2,-17 -29,-25','#98a38a')+poly('-2,-26 28,-37 27,-28 -2,-17','#7e907c')+poly('-24,-34 -8,-43 10,-39 -6,-34','#f1e9c8')+path('M10-40 3-36 5-32M-19-30-14-27-13-23','none','#a3ac91',.8)+line(-15,-35,-5,-35,'#ffefcd',1.2)+bush(20,3,'#7da965')+ellipse(-17,2,3,1.4,'#bed19a');
    case 'house': return house();
    case 'workshop': return workshop();
    case 'well': return shadow()+ellipse(0,-1,17,8,C.stone)+path('M-17-12V-1Q0 10 17-1V-12Z','#c8c6af')+ellipse(0,-12,17,8,C.stoneLight)+ellipse(0,-12,11,5,'#659796')+line(-12,-14,-12,-39,C.wood,3)+line(12,-14,12,-39,C.wood,3)+group('translate(0 -6) scale(.62)',roof())+line(-11,-29,12,-29,C.dark,2)+line(1,-29,1,-11,'#b08b66',1.3)+path('M-4-11 4-11 3-5-3-5Z',C.wood);
    case 'observatory': return shadow()+group('translate(0 -10)',slab(20,0))+path('M-13-11Q-11-39-9-59H9Q11-39 13-11Q0-4-13-11Z','#d9cfb1')+path('M1-58H9Q11-39 13-11L1-7Z','#c1b59a')+[-18,-25,-32,-39,-46,-53].map(y=>path(`M${y<-39?-10:-12} ${y}Q0 ${y+5} ${y<-39?10:12} ${y}`,'none','#b9af96',.8)).join('')+[-1,1].map(i=>line(i*5,-21,i*5,-27,'#b9af96',.7)).join('')+poly('-3,-39 4,-39 4,-31 -3,-31','#6a7c73')+poly('-13,-64 0,-70 13,-64 0,-58',C.stoneLight)+poly('-13,-64 0,-58 13,-64 13,-59 0,-53 -13,-59',C.stone)+line(-6,-65,6,-60,'#b8b097',1.4);
    case 'gate': return shadow()+poly('-27,-27 0,-40 27,-27 27,1 0,14 -27,1',C.stone)+poly('0,-40 27,-27 0,-13 -27,-27',C.stoneLight)+path('M-27-27V1L-6 11V-7Q-6-19 3-14V14L27 1V-27L0-13Z','#dbd0b3')+path('M-6 11V-7Q-6-19 3-14V14Z','#65796b')+poly('9,-19 22,-26 22,-20 9,-13','#c7bda3')+group('translate(0 -18) scale(.83)',walls()+roof())+[-22,-13,14,23].map(x=>line(x,-9,x,-16,'#b3af99',1)).join('');
    case 'market': return market();
    case 'ship': return ellipse(0,6,29,9,C.water)+path('M-28-5Q-1 13 28-5L19 9Q0 20-20 8Z',C.wood)+path('M-28-5Q0-17 28-5Q0 10-28-5Z','#d8af76')+path('M-26 0Q0 14 24 0','none',C.dark,1.2)+line(0,2,0,-69,C.dark,2.1)+path('M-2-62Q-25-48-22-24L-2-28Z',C.cream)+path('M2-64Q25-50 20-25L2-29Z','#e8d9af')+[-50,-40].map(y=>line(2,y,20,y+9,'#cbbd9c',.8)).join('')+poly('0,-68 13,-63 0,-58',C.red)+path('M-19 13q7 3 12 1M9 15q9 0 15-5','none','#d7efe1',1.2);
    case 'pagoda': return shadow()+group('translate(0 -11) scale(1 .62)',slab(25,0))+poly('-12,-27 0,-33 12,-27 12,-11 0,-5 -12,-11','#d3cab0')+poly('-12,-27 0,-33 12,-27 0,-21',C.stoneLight)+[0,1,2].map(i=>{const y=-26-i*16,w=22-i*5;return poly(`${-w},${y-7} 0,${y-15} ${w},${y-7} 0,${y+2}`,C.stoneLight)+poly(`${-w},${y-7} 0,${y+2} ${w},${y-7} ${w},${y-3} 0,${y+6} ${-w},${y-3}`,C.stone)+poly(`${-w*.35},${y-10} 0,${y-13} ${w*.35},${y-10} ${w*.35},${y-4} 0,${y} ${-w*.35},${y-4}`,'#beb79f');}).join('')+line(0,-68,0,-75,'#a8aa91',2)+circle(0,-73,2,C.gold);
    case 'bridge': return ellipse(0,4,28,11,C.water)+path('M-28-2Q0-27 28-2L28 5Q0-18-28 5Z',C.wood)+path('M-28-2Q0-27 28-2L22 7Q0-12-22 7Z','#d5ad78')+[-18,-9,0,9,18].map(x=>line(x-5,3-Math.sqrt(Math.max(0,400-x*x))*.55,x+3,0-Math.sqrt(Math.max(0,400-x*x))*.6,'#a9825a',1)).join('')+path('M-25-7Q0-33 25-7','none',C.wood,2)+[-23,-12,0,12,23].map(x=>line(x,-4-Math.sqrt(Math.max(0,576-x*x))*.6,x,-14-Math.sqrt(Math.max(0,576-x*x))*.6,C.wood,2)).join('')+path('M-25-17Q0-43 25-17','none','#deb789',2.5);
    case 'kiln': return shadow()+slab(27,-7)+path('M-24-3Q-25-37-5-42Q15-44 22-20L24 0Q0 13-24-3Z','#cf9464',C.dark,1.15)+path('M-5-42Q15-44 22-20L24 0Q10 7 6 6Q14-17-5-42Z','#a66a45')+
      path('M-21-29Q-6-39 11-29M-23-21Q-7-31 17-19M-24-12Q-5-22 22-9','none','#8b593d',1.2)+
      [-15,-4,9].map((x,i)=>line(x,-27+i*2,x+1,-33+i*2,'#f4c48b',1)).join('')+
      path('M-19-4V-14Q-11-29-3-14V1Z',C.dark,C.ink,.9)+path('M-16-6Q-20-15-10-21Q-12-10-6-14L-7-3Z','#ed982f')+path('M-13-5q-2-5 2-9q-1 5 3 4l-2 6Z','#ffe5a3')+
      poly('12,-55 20,-59 21,-29 13,-25','#9d6143')+poly('10,-57 18,-61 24,-57 16,-53','#dfb180')+
      [-50,-43,-36].map(y=>line(14,y,20,y-3,'#d7a26d',1)).join('')+
      ellipse(20,-66,4,3,'#e6edda88')+ellipse(16,-73,5,3,'#e6edda55')+
      group('translate(21 3)',path('M-3-13H3L2-9Q8-5 5-1Q0 3-5-1Q-8-5-2-9Z',C.roofLight,C.roofDark,.8)+ellipse(0,-13,3.4,1.3,'#d8e9bc')+line(-3,-3,2,-1,'#d9edc7',.9));
    case 'vase': return shadow()+group('translate(0 -4) scale(1 .65)',slab(25,0))+path('M-8-56H8L6-46Q6-39 17-30Q27-5 0-2Q-27-5-17-30Q-6-39-6-46Z','#8ebdad')+path('M1-56H8L6-46Q6-39 17-30Q27-5 0-2Q15-13 10-30Q1-40 1-56Z','#6ca595')+ellipse(0,-56,9,3,'#a3cdb8')+ellipse(0,-56,6,1.6,'#668e7e')+path('M-8-25q8-13 15 0q-8 13-15 0M-5-24q4-6 9 0q-5 7-9 0','none','#e6ecd1',1.2)+path('M-13-13Q0-7 13-13M-7-47Q0-43 7-47','none','#d4e2bd',1.1)+path('M-11-36q-7 9-5 17','none','#cce3ca',2);
    case 'pavilion': return shadow()+woodFloor()+[-17,17].map(x=>line(x,-33,x,-5,C.wood,3)).join('')+line(0,-20,0,5,C.wood,3)+poly('-18,-14 0,-5 18,-14 18,-11 0,-2 -18,-11',C.wood)+roof()+poly('-15,-9 -4,-4 -4,-1 -15,-6','#c49968');
    case 'school': return house()+group('translate(-19 -2) scale(.42)',walls()+doors()+roof())+poly('-6,-16 5,-20 12,-17 1,-12',C.cream)+line(4,-17,1,-13,'#b49470',.8)+line(-2,-16,1,-14,'#b49470',.8)+bush(23,3);
    case 'library': return shadow()+slab(23,-8)+walls()+poly('3,-18 17,-25 17,-9 3,-2',C.dark)+line(3,-10,17,-17,'#d6bd8f',1.4)+smallBooks(5,-5)+smallBooks(5,-13)+poly('-16,-23 -4,-17 -4,-8 -16,-14','#bd9470')+roof();
    case 'palace': return palace();
    case 'modern-school': return shadow()+poly('-25,-38 4,-50 26,-38 26,-3-3,10-25,-3','#e6d7b4')+poly('-25,-38 4,-50 26,-38-3,-24',C.cream)+poly('-3,-24 26,-38 26,-3-3,10','#fff0cc')+poly('-26,-39 3,-53 28,-39-2,-25','#93aca7')+poly('-26,-39-2,-25 28,-39 28,-35-2,-21-26,-35','#658c8c')+[-15,-6].map(x=>poly(`${x},-27 ${x+5},-24 ${x+5},-14 ${x},-17`,'#8ec0c3')).join('')+[5,15].map(x=>poly(`${x},${-24-(x-5)*.45} ${x+6},${-27-(x-5)*.45} ${x+6},${-17-(x-5)*.45} ${x},${-14-(x-5)*.45}`,'#8ec0c3')).join('')+poly('4,-6 12,-10 12,3 4,7','#769d9c')+circle(2,-39,5,C.cream)+line(2,-42,2,-39,C.dark,1)+line(2,-39,5,-38,C.dark,1)+line(22,-42,22,-65,C.dark,1.5)+poly('22,-65 32,-62 22,-57',C.red);
    case 'museum': return shadow()+slab(28,-8)+poly('-24,-35 0,-47 24,-35 24,-10 0,2 -24,-10','#e1d6b8')+[-17,-7,5,16].map(x=>poly(`${x},${-24-Math.abs(x)*.4} ${x+4},${-26-Math.abs(x)*.4} ${x+4},${-4-Math.abs(x)*.4} ${x},${-2-Math.abs(x)*.4}`,C.cream)).join('')+poly('-27,-35 0,-53 27,-35 0,-22',C.roofLight)+poly('-27,-35 0,-22 27,-35 27,-30 0,-17 -27,-30',C.roof)+poly('-4,-16 4,-20 4,0-4,4',C.dark)+circle(0,-37,4,C.gold)+bush(-23,2)+bush(23,2);
    case 'modern-library': return shadow()+poly('-25,-42 4,-56 26,-43 26,-3-3,11-25,-2','#9cbdbc')+poly('-25,-42 4,-56 26,-43-3,-28','#f6e9c6')+poly('-3,-28 26,-43 26,-3-3,11','#c0dbd3')+poly('-28,-43 3,-59 29,-44-2,-28','#d69b7c')+poly('-28,-43-2,-28 29,-44 29,-40-2,-24-28,-39','#bf866d')+[-20,-13,-6].map((x,i)=>poly(`${x},${-30+i*3} ${x+4},${-28+i*3} ${x+4},${-12+i*3} ${x},${-14+i*3}`,['#efd5a4','#a2bcb8','#bf9dac'][i])).join('')+[3,11,19].map(x=>poly(`${x},${-25-(x-3)*.5} ${x+5},${-28-(x-3)*.5} ${x+5},${-9-(x-3)*.5} ${x},${-6-(x-3)*.5}`,'#7ea8a7')).join('')+line(0,-4,24,-16,'#fff1d1',2)+bush(23,2);
    case 'solar': return shadow()+poly('-25,-1-3,-13 25,0 3,14','#b6cfa1')+[-12,11].map(x=>group(`translate(${x} ${x*.2})`,line(0,-3,0,-22,C.stone,2)+poly('-13,-34 8,-43 15,-22-6,-13','#547e94')+poly('-13,-34 8,-43 15,-22-6,-13','none','#aecad0',1.2)+[-1,0,1].map(i=>line(-10+i*5,-32-i*2.2,-4+i*5,-15-i*2.2,'#a0c2cb',.7)).join('')+line(-10,-28,10,-37,'#a0c2cb',.7)+line(-8,-21,12,-30,'#a0c2cb',.7))).join('')+bush(-18,7);
    case 'lantern': return shadow()+ellipse(0,3,10,5,C.stone)+line(0,1,0,-47,C.wood,3)+poly('-12,-43 0,-49 12,-43 0,-37',C.roofLight)+poly('-10,-41 0,-36 10,-41 10,-25 0,-20-10,-25','#ebd3a2')+poly('0,-36 10,-41 10,-25 0,-20','#ddb987')+line(0,-36,0,-21,C.wood,1)+poly('-11,-26 0,-20 11,-26 11,-23 0,-17-11,-23',C.roof)+line(0,-18,0,-11,C.red,1.4)+path('M-13-43Q0-56 13-43L0-37Z',C.roof)+circle(-3,-29,2,'#fff2c9');
    case 'stage': return shadow()+woodFloor()+line(-20,-7,-20,-43,C.wood,2.5)+line(20,-7,20,-43,C.wood,2.5)+poly('-21,-44 1,-55 22,-43 0,-32','#edd5aa')+poly('-21,-44 0,-32 22,-43 22,-38 0,-27-21,-39',C.red)+path('M-19-39-19-11-7-16-8-32Z','#df9b8b')+path('M19-39 19-11 7-16 8-32Z','#c98784')+ellipse(0,-7,10,5,C.gold)+circle(0,-12,6,'#e9ce9b')+line(0,-12,4,-14,C.wood,1.3);
    case 'flag': return shadow()+ellipse(-3,2,11,5,'#d4d5b9')+line(-3,3,-3,-64,C.wood,2.4)+circle(-3,-66,2.4,C.gold)+path('M-2-62Q10-69 24-57V-35Q10-47-2-41Z','#df9c85')+path('M-2-62Q10-69 24-57V-51Q9-63-2-57Z','#eab19a')+circle(10,-52,4.3,'#fff0c9')+bush(13,1);
    default: return house();
  }
}

function tenStoryPagoda(){
  const marble='#e1dfcc',shade='#a2aba0',dark='#6e8177';
  const tiers=Array.from({length:10},(_,index)=>{
    const y=-20-index*6.1,w=index<3?21-index*1.6:15-(index-3)*.9,body=w*.72;
    const walls=poly(`${-body},${y-3} 0,${y-7} ${body},${y-3} ${body},${y+1} 0,${y+5} ${-body},${y+1}`,marble,C.ink,.45)+
      poly(`0,${y-3} ${body},${y-7} ${body},${y+1} 0,${y+5}`,shade,C.ink,.4);
    const terrace=index<3?poly(`${-w},${y-7} ${-w*.5},${y-9.5} ${-w*.5},${y-12} 0,${y-14} ${w*.5},${y-12} ${w*.5},${y-9.5} ${w},${y-7} ${w*.5},${y-4.5} ${w*.5},${y-2} 0,${y} ${-w*.5},${y-2} ${-w*.5},${y-4.5}`,marble,C.ink,.55):
      poly(`${-w},${y-7} 0,${y-12} ${w},${y-7} 0,${y-2}`,marble,C.ink,.55);
    return `<g class="v9-pagoda-tier" data-tier="${index+1}">${walls}${terrace}${line(-w,y-6,0,y-1,'#fff9e2',.8)}${line(0,y-1,w,y-6,dark,.6)}${index<6?[-.5,0,.5].map(f=>circle(f*body,y-4+Math.abs(f)*2,.65,'#73877c')).join(''):''}</g>`;
  }).join('');
  return shadow()+slab(27,-6,marble)+group('translate(0 -7) scale(.86 .52)',slab(25,0,marble))+tiers+
    line(0,-88,0,-96,dark,1.4)+circle(0,-93,1.9,'#dfbe71')+
    path('M-6-12q6-5 12 0M-8-8q8-4 16 0','none','#8d9e8d',.75);
}

function gwanggaetoStele(){
  return shadow()+slab(25,-4,'#bfc5ae')+poly('-15,-68 -10,-79 8,-81 15,-74 13,-10 0,-4 -14,-12','#919b88',C.ink,1.1)+
    poly('-15,-68 -10,-79 1,-76 0,-4 -14,-12','#bbc0a9',C.ink,.65)+
    poly('1,-76 8,-81 15,-74 13,-10 0,-4','#7a8b7c',C.ink,.65)+
    path('M-13-60-10-54-12-48M7-72l3 5-2 4M-7-19l3 4-1 5','none','#d4d3b6',.9)+
    [-10,-6,-2,4,8].map((x,index)=>[-63,-56,-49,-42,-35,-28,-21].map((y,row)=>
      path(`M${x} ${y+index*.9}h${index<3?2:1.5}m-${index<3?1:0} 0v2m-${index<3?1:1.5} 1h${row%2?1.5:2}`,'none',index<3?'#687968':'#bec4aa',.55)).join('')).join('')+
    bush(-21,5,'#74986d')+bush(21,4,'#8ba36d');
}

function extraArt(kind) {
  switch(kind) {
    case 'bench': return shadow()+line(-18,-3,-18,8,C.dark,3)+line(14,7,14,14,C.dark,3)+poly('-24,-7 -10,-15 24,2 10,10',C.wood)+poly('-24,-7 10,10 24,2 24,6 10,14 -24,-3',C.dark)+line(-20,-8,-20,-25,C.wood,3)+line(15,9,15,-8,C.wood,3)+poly('-23,-27 -18,-30 21,-10 16,-7',C.wall)+poly('-23,-20 -18,-23 21,-3 16,0',C.wood)+bush(22,-2);
    case 'signpost': return shadow()+poly('-2,-4 3,-6 3,-52 -2,-50',C.wood)+poly('-22,-51 16,-51 25,-45 16,-39 -22,-39',C.wall,C.wood,.8)+poly('-17,-35 15,-35 15,-24 -17,-24 -24,-29',C.green,C.leafDark,.8)+line(-14,-46,12,-46,C.dark,1.4)+line(-10,-30,8,-30,C.cream,1.4)+bush(-12,1)+flower(12,-5);
    case 'baskets': return shadow()+[[-13,-7,1],[12,0,.8],[-4,7,.65]].map(([x,y,s])=>group(`translate(${x} ${y}) scale(${s})`,path('M-11-18Q-14-2 0 1 14-2 11-18Z','#bd9462',C.dark,.8)+ellipse(0,-18,11,5,'#d8ba80')+ellipse(0,-18,8,3,'#e7cc83')+line(-10,-12,10,-12,C.wall,.8)+line(-10,-7,10,-7,C.wall,.8)+[-5,0,5].map(i=>line(i,-16,i,0,'#997349',.8)).join(''))).join('');
    case 'flower-arch': return shadow()+line(-19,2,-19,-40,C.wood,3.5)+line(19,2,19,-40,C.wood,3.5)+path('M-20-39Q0-67 20-39','none',C.wood,4)+path('M-20-39Q0-67 20-39','none',C.green,7)+[[-17,-42],[-10,-48],[0,-51],[10,-48],[17,-42]].map(([x,y],i)=>group(`translate(${x} ${y})`,[[-3,0],[3,0],[0,-3],[0,3]].map(([dx,dy])=>circle(dx,dy,3,i%2?C.cream:C.red)).join('')+circle(0,0,2,C.gold))).join('')+bush(-21,1)+bush(21,1)+poly('-9,4 0,0 9,4 0,8',C.stoneLight);
    case 'picnic': return shadow()+line(-12,-8,-12,10,C.dark,3)+line(14,-6,14,10,C.dark,3)+poly('-25,-16 -2,-27 26,-13 3,-1',C.wall,C.wood,.8)+poly('-25,-16 3,-1 26,-13 26,-9 3,3 -25,-12',C.wood)+poly('-23,0 -17,-4 13,11 7,15',C.wood)+line(-21,0,-21,7,C.dark,2)+line(10,12,10,17,C.dark,2)+poly('-4,-21 5,-25 13,-21 4,-17',C.cream,C.roof,.5)+ellipse(-11,-16,3,2,C.roofLight);
    case 'cart': return shadow()+line(17,2,31,-5,C.wood,3)+circle(-17,3,8,C.dark)+circle(-17,3,5,C.wall)+circle(14,13,8,C.dark)+circle(14,13,5,C.wall)+line(-22,3,-12,3,C.wood,1.6)+line(-17,-2,-17,8,C.wood,1.6)+line(9,13,19,13,C.wood,1.6)+line(14,8,14,18,C.wood,1.6)+poly('-23,-10 -3,-20 24,-6 4,4',C.wall)+poly('-23,-10 4,4 4,11 -23,-3',C.wood)+poly('4,4 24,-6 24,1 4,11',C.dark)+poly('-22,-20 -2,-30 25,-16 5,-6',C.green)+poly('-22,-20 5,-6 5,3 -22,-11',C.leafDark)+line(-18,-17,-18,-6,C.wall,1)+line(-8,-12,-8,-1,C.wall,1)+line(3,-7,3,5,C.wall,1);
    case 'display-shelf': return shadow()+poly('-19,-40 1,-50 22,-39 2,-29',C.wall)+poly('-19,-40 2,-29 2,8 -19,-3',C.wood)+poly('2,-29 22,-39 22,-2 2,8',C.dark)+poly('4,-25 19,-32 19,-20 4,-13',C.cream)+poly('4,-10 19,-17 19,-5 4,2',C.wall)+line(-15,-32,-15,-21,C.cream,2)+line(-10,-29,-10,-18,C.red,2)+line(-5,-26,-5,-15,C.roofLight,2)+ellipse(12,-23,4,2,C.roof)+path('M9-24v-7h6v7Z',C.roofLight)+line(-15,-16,-15,-6,C.gold,2)+line(-9,-13,-9,-3,C.cream,2)+line(7,-8,16,-12,C.red,2);
    case 'garden-bell': return shadow()+slab(22,-1)+line(-19,-3,-19,-45,C.wood,3)+line(19,-3,19,-45,C.wood,3)+poly('-24,-48 0,-58 24,-48 0,-40',C.roof)+line(-23,-48,0,-40,C.roofLight,2)+line(0,-40,0,-34,C.gold,2)+path('M-8-30Q-8-36 0-36 8-36 8-30L12-15Q0-10-12-15Z',C.gold,C.dark,.8)+ellipse(0,-15,12,3,'#b59651')+line(0,-15,0,-10,C.wood,1.5)+line(-6,-28,6,-28,C.wall,1)+line(-8,-22,8,-22,C.wall,1)+flower(23,0);
    case 'fountain': return shadow()+ellipse(0,0,26,13,C.stone)+ellipse(0,-4,26,13,C.stoneLight)+ellipse(0,-4,22,10,C.water)+path('M-3-4V-24h6v20Z',C.stone)+ellipse(0,-26,15,7,C.stoneLight)+ellipse(0,-27,12,5,C.water)+path('M0-28q-8-18-13-7M0-28q9-18 14-7M0-27v-17','none','#e3f9ec',1.6)+circle(0,-44,2,'#e3f9ec')+path('M-12-24q-5 10-2 18M12-24q5 10 2 18','none','#d5f5e5',1.4)+bush(23,7);
    default:return '';
  }
}

const solidBuildings = new Set(['hut','house','workshop','well','observatory','gate','market','pagoda','kiln','vase','pavilion','school','library','palace','modern-school','museum','modern-library','stage','garden-bell','display-shelf','gwanggaeto-stele','ten-story-pagoda']);
const levelFoundation = (kind,rank) => rank<2||!solidBuildings.has(kind)?'':
  poly('-30,1 0,-14 30,1 0,16',rank===3?'#ead79a':'#c7c7a5')+
  poly('-30,1 0,16 0,19 -30,4',rank===3?'#b99a60':'#899782')+
  poly('0,16 30,1 30,4 0,19',rank===3?'#8b754d':'#657f70')+
  line(-30,1,0,16,'#fff1bf',1.2)+line(0,16,30,1,'#eee4b5',.9);
const levelGarden = (kind,rank) => rank<2||!solidBuildings.has(kind)?'':
  group('translate(-25 4)',path('M-3-5H3L2 0Q0 2-2 0Z',rank===3?C.gold:C.wood,C.dark,.6)+
    (rank===3?flower(0,-10,'#f9bf80'):path('M0-6q-6-5-4-8q5 0 5 6q0-7 4-9q2 5-3 9',C.green,C.leafDark,.65)))+
  (rank===3?group('translate(25 -1)',line(0,0,0,-16,C.dark,1.3)+poly('-3,-16 0,-18 3,-16 3,-10 0,-8 -3,-10','#f6c765',C.dark,.6)+line(0,-15,0,-10,'#fff0b8',1.1)):'' );

const courtyardFence=(rank=2)=>
  [-25,25].map(x=>line(x,2,x,-13,C.stone,2)+circle(x,-14,2.2,rank===3?C.gold:C.stoneLight)).join('')+
  poly('-29,0-15,7-15,11-29,4',rank===3?'#e9cd8c':'#c3c5a7')+
  poly('15,7 29,0 29,4 15,11',rank===3?'#c29c57':'#849a87')+
  line(-29,-1,-14,6,C.cream,1.3)+line(14,6,29,-1,C.cream,1.3);
const littleLamp=(x,y,color=C.gold)=>group(`translate(${x} ${y})`,line(0,0,0,-19,C.dark,1.7)+poly('-4,-19 0,-22 4,-19 4,-11 0,-8-4,-11',color,C.dark,.7)+line(0,-18,0,-11,C.cream,1));
const roofGallery=(x,y,s,color=C.roof)=>group(`translate(${x} ${y}) scale(${s})`,walls()+doors()+roof(color));
const grainCrates=(x,y)=>group(`translate(${x} ${y})`,poly('-7,-12 1,-16 9,-12 1,-8','#e6be7d')+poly('-7,-12 1,-8 1,1-7,-3',C.wood)+poly('1,-8 9,-12 9,-3 1,1',C.dark)+line(-5,-10,0,-1,'#d9b06e',.8)+line(-5,-3,0,-7,'#d9b06e',.8));
const trimmedRoof=(y,scale=.65)=>group(`translate(0 ${y}) scale(${scale})`,roof('#506b77','#9fc4ba'));

/** Each upgrade changes the silhouette or usable structure, not just a badge.
 * Additions remain inside one tile's existing illustrated bounds and never
 * change its engine footprint, anchor, collision, or saved coordinates.
 */
function levelStructure(kind,rank){
  if(rank===1)return art(kind);
  const roofed=['house','school','library','pavilion','palace'].includes(kind);
  if(roofed){
    return art(kind)+roofGallery(0,-28,rank===3?.8:.62)+(rank===3?roofGallery(0,-50,.55):'');
  }
  if(kind==='hut')return art(kind)+group(`translate(${rank===3?-19:18} 3) scale(.52)`,art('hut'))+
    (rank===3?group('translate(20 2) scale(.52)',art('hut'))+path('M-9-14 0-19 10-14 0-9',C.wood,C.dark,.7):'');
  if(['modern-school','modern-library','museum'].includes(kind)){
    const rise=rank===3?26:13;
    const story=poly(`-24,${-rise-18} 0,${-rise-7} 24,${-rise-18} 24,-5 0,7-24,-5`,'#cfbea1')+
      poly(`0,${-rise-7} 24,${-rise-18} 24,-5 0,7`,'#e4d6b5')+
      [-17,-8,6,15].map(x=>poly(`${x},${-rise-10-Math.abs(x)*.2} ${x+5},${-rise-8-Math.abs(x)*.2} ${x+5},${-4-Math.abs(x)*.2} ${x},${-6-Math.abs(x)*.2}`,'#6b9da4')).join('');
    return story+group(`translate(0 -${rise})`,art(kind))+(rank===3?group('translate(15 -77)',poly('-6,-15 0,-18 6,-15 6,3 0,6-6,3','#c8d4c0')+circle(0,-9,4.5,C.cream,C.dark,.6)+line(0,-12,0,-9,C.dark,1)+line(0,-9,2,-8,C.dark,1)):'');
  }
  if(kind==='workshop'||kind==='kiln')return art(kind)+
    group(`translate(-20 ${rank===3?-27:-17}) scale(.65)`,poly('-5,-39 4,-44 10,-40 10,11 3,15-5,10','#9a6044')+poly('-8,-41 1,-46 13,-42 4,-37','#e6bd88')+[-30,-20,-10].map(y=>line(-4,y,9,y-5,'#e4a775',1.3)).join('')+ellipse(3,-50,5,3,'#dde7d894'))+
    (rank===3?group('translate(17 -5) scale(.6)',workshop())+grainCrates(-22,9):grainCrates(22,5));
  if(kind==='gate')return art(kind)+roofGallery(-19,rank===3?-48:-34,rank===3?.47:.42)+
    (rank===3?roofGallery(20,-47,.47)+line(-16,-49,16,-49,C.gold,2):'');
  if(kind==='observatory')return group(`scale(1 ${rank===3?1.22:1.1})`,art(kind))+
    group(`translate(${rank===3?20:17} -${rank===3?45:33})`,line(0,9,0,-11,C.wood,1.7)+circle(0,-12,8,C.roofLight,C.gold,1.5)+ellipse(0,-12,4,8,'none')+line(-8,-12,8,-12,C.cream,1))+
    (rank===3?littleLamp(-24,2):'');
  if(kind==='pagoda'){
    const stoneTier=(y,w)=>poly(`${-w*.5},${y+1} 0,${y-2} ${w*.5},${y+1} ${w*.5},${y+7} 0,${y+10} ${-w*.5},${y+7}`,'#bec6b1',C.ink,.65)+
      poly(`${-w},${y-5} 0,${y-11} ${w},${y-5} 0,${y+1}`,'#e5dfbd',C.ink,.65)+
      poly(`${-w},${y-5} 0,${y+1} ${w},${y-5} ${w},${y-2} 0,${y+4} ${-w},${y-2}`,'#8fa18d',C.ink,.6);
    return art(kind)+stoneTier(-69,11)+(rank===3?stoneTier(-80,8)+line(0,-90,0,-95,C.gold,1.3)+courtyardFence(rank):'');
  }
  if(kind==='market')return art(kind)+group(`translate(-18 ${rank===3?-15:-7}) scale(.56)`,market())+
    (rank===3?group('translate(19 -9) scale(.5)',market())+grainCrates(-21,10):grainCrates(23,7));
  if(kind==='well')return art(kind)+group('translate(0 -18) scale(.68)',roof())+
    (rank===3?group('translate(0 -31) scale(.48)',roof())+courtyardFence(rank):bush(22,3));
  if(kind==='vase')return art(kind)+courtyardFence(rank)+
    (rank===3?line(-24,-3,-24,-61,C.wood,1.8)+line(24,-3,24,-61,C.wood,1.8)+trimmedRoof(-35,.88):littleLamp(23,-1));
  if(kind==='ten-story-pagoda')return art(kind)+courtyardFence(rank)+
    littleLamp(-25,2)+(rank===3?littleLamp(25,2)+path('M-11 11 0 4 11 11 0 17Z','#f0d89f',C.stone,.8)+bush(-24,-7)+bush(24,-7):'');
  if(kind==='gwanggaeto-stele')return art(kind)+courtyardFence(rank)+
    (rank===3?group('translate(-25 -14) scale(.5)',art('flag'))+group('translate(25 -14) scale(.5)',art('flag')):littleLamp(-24,1));
  if(kind==='tree'||kind==='pink-tree')return group(`scale(${rank===3?1.1:1.04} ${rank===3?1.22:1.12})`,art(kind))+
    (rank===3?group('translate(22 4) scale(.53)',art(kind)):group('translate(15 -27) scale(.3)',house()));
  if(kind==='farm'||kind==='cotton')return art(kind)+courtyardFence(rank)+grainCrates(-22,6)+
    (rank===3?group('translate(22 -11) scale(.42)',art('hut'))+grainCrates(23,9):'');
  if(kind==='flower'||kind==='flower-arch')return art(kind)+
    (kind==='flower'?group(`translate(0 ${rank===3?-4:5}) scale(${rank===3?.86:.58})`,extraArt('flower-arch')):group(`translate(0 ${rank===3?-19:-9}) scale(.74)`,extraArt('flower-arch')))+
    (rank===3?flower(-23,-4,C.cream)+flower(23,-4,'#f2c177'):'');
  if(kind==='pond'||kind==='fountain')return art(kind)+
    (kind==='pond'?group(`translate(0 ${rank===3?-6:1}) scale(${rank===3?.65:.45})`,art('bridge')):group(`translate(0 ${rank===3?-32:-20}) scale(${rank===3?.65:.45})`,extraArt('fountain')))+
    (rank===3?littleLamp(-23,3)+littleLamp(23,3):bush(-22,4));
  if(kind==='path')return poly('-30,-2 0,-17 30,-2 0,13',rank===3?'#e8d4a3':'#c8cebb')+
    [-1,0,1].map(i=>group(`translate(${i*13} ${i*6.5})`,poly('-11,-4 0,-9 11,-4 0,2',rank===3?'#f4e8c9':'#e0e1cb',C.stone,.7))).join('')+
    (rank===3?littleLamp(-25,-2)+flower(24,0,C.red):bush(-24,0));
  if(kind==='dolmen')return art(kind)+courtyardFence(rank)+(rank===3?group('translate(-25 -12) scale(.4)',art('flag'))+group('translate(25 -12) scale(.4)',art('flag')):littleLamp(24,0));
  if(kind==='ship')return art(kind)+line(-17,-4,-17,rank===3?-67:-51,C.dark,1.8)+
    path(`M-16 ${rank===3?-63:-48}Q1 ${rank===3?-52:-35}-16-21Z`,'#e7c275',C.dark,.6)+grainCrates(15,5)+
    (rank===3?line(17,-3,17,-54,C.dark,1.5)+path('M18-51q16 11 0 27Z','#f6e7b6',C.dark,.6):'');
  if(kind==='bridge')return art(kind)+(rank===3?group('translate(0 -8) scale(.65)',art('pavilion')):littleLamp(-22,-4)+littleLamp(22,-4));
  if(kind==='solar')return art(kind)+grainCrates(21,6)+
    (rank===3?group('translate(-19 -17)',line(0,15,0,-45,C.stone,2.8)+circle(0,-39,3,C.cream,C.ink,.7)+path('M0-41-2-63 3-60 2-40ZM-2-39-19-27-21-31-3-41ZM2-38 20-26 16-23 0-36Z','#d6e5d8',C.ink,.7)):group('translate(18 -19) scale(.5)',art('solar')));
  if(kind==='lantern')return art(kind)+line(-17,-34,17,-34,C.wood,2)+littleLamp(-17,-16)+
    (rank===3?littleLamp(17,-16)+trimmedRoof(-25,.65):'');
  if(kind==='stage')return art(kind)+group(`translate(0 ${rank===3?-28:-14}) scale(${rank===3?.7:.54})`,extraArt('flower-arch'))+
    (rank===3?littleLamp(-24,-2)+littleLamp(24,-2):grainCrates(23,5));
  if(kind==='flag')return art(kind)+group(`translate(${rank===3?-20:20} 0) scale(.68)`,art('flag'))+
    (rank===3?group('translate(21 2) scale(.68)',art('flag'))+courtyardFence(rank):'');
  if(kind==='signpost')return art(kind)+poly('-22,-21 19,-21 25,-16 19,-11-22,-11',C.wall,C.dark,.7)+
    (rank===3?trimmedRoof(-33,.7)+littleLamp(22,2):flower(21,-2));
  if(kind==='baskets'||kind==='cart')return line(-19,1,-19,rank===3?-40:-26,C.wood,1.8)+line(20,1,20,rank===3?-40:-26,C.wood,1.8)+art(kind)+
    (rank===3?group('translate(0 -16) scale(.84)',roof('#b9835e','#e1ba7d')):group('translate(0 -10) scale(.58)',roof('#b9835e','#e1ba7d')))+
    (rank===3?grainCrates(-22,6)+grainCrates(23,8):grainCrates(-22,6));
  if(kind==='bench'||kind==='picnic')return art(kind)+
    group(`translate(0 ${rank===3?-11:-3}) scale(${rank===3?.9:.67})`,extraArt('flower-arch'))+
    (rank===3?littleLamp(-24,1)+flower(23,1):flower(23,1));
  if(kind==='display-shelf')return art(kind)+group(`translate(0 ${rank===3?-39:-23}) scale(${rank===3?.83:.72})`,extraArt('display-shelf'))+
    (rank===3?trimmedRoof(-53,.64):'');
  if(kind==='garden-bell')return art(kind)+trimmedRoof(rank===3?-43:-27,rank===3?.6:.5)+
    (rank===3?littleLamp(-24,1)+littleLamp(24,1):littleLamp(-24,1));
  return art(kind)+courtyardFence(rank)+(rank===3?littleLamp(-24,0)+littleLamp(24,0):littleLamp(24,0));
}

export function buildingArt(kind, level = 1) {
  const rank = Math.max(1, Math.min(3, Number.isFinite(Number(level)) ? Math.floor(Number(level)) : 1));
  const marker = rank > 1 ? group('translate(23 -57)',circle(0,0,6.5,'#fff3cf')+path('M0-4 1.2-1.3 4.1-1.2 1.9.7 2.6 3.8 0 2.2-2.6 3.8-1.9.7-4.1-1.2-1.2-1.3Z',C.gold)+(rank===3?circle(5,-5,2,'#db9c56'):'')) : '';
  return `<g class="v9-building-art" data-building-kind="${String(kind).replace(/[^a-z0-9-]/g,'')}" data-building-level="${rank}" stroke-linejoin="round" stroke-linecap="round">${levelFoundation(kind,rank)}<g class="v9-building-structure">${levelStructure(kind,rank)}</g>${levelGarden(kind,rank)}${marker}</g>`;
}

export function buildingSVG(kind, size = 80, level = 1) {
  const dimension = Number.isFinite(Number(size)) ? clampSize(Number(size)) : 80;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${dimension}" height="${dimension}" viewBox="-43 -110 86 130" role="img" aria-label="정원 건물">${buildingArt(kind, level)}</svg>`;
}
const clampSize = value => Math.max(16, Math.min(1024, Math.round(value)));

export default { buildingArt, buildingSVG };
