import { useCanvasState } from 'qoder/canvas';

export const canvasConfig = { shell: { mode: 'full-bleed' as const, padding: 0, background: '#252440', color: '#efe9fa', fontFamily: 'Georgia, "Noto Serif SC", "Microsoft YaHei", serif' } };

type V = [number, number, number];
type Weather = 'sun' | 'rain' | 'night';
type Room = 'home' | 'living' | 'kitchen' | 'bedroom' | 'balcony';
type Shape = { points?: V[]; center?: V; radius?: number; ry?: number; fill: string; stroke?: string; width?: number; opacity?: number; action?: string; depth: number; cls?: string; text?: string; size?: number };
type WorldState = { lamp: boolean; tea: boolean; tv: boolean; flowers: boolean; letter: boolean };
const C = { cream: '#f3dcba', plaster: '#f0d9b8', peach: '#e5a68c', mint: '#87b7a7', deepMint: '#4c897d', wood: '#a96f48', darkWood: '#694a39', pink: '#df9caa', yellow: '#efd194', teal: '#4f8c85', red: '#c76754', ink: '#604e42' };
const rooms: { id: Room; title: string; en: string; subtitle: string; center: V; angle: number; zoom: number }[] = [
  { id: 'home', title: '整间小家', en: 'THE LITTLE HOME', subtitle: '日子很慢，喜欢很长。', center: [0, 65, 20], angle: 32, zoom: 1 },
  { id: 'living', title: '沙发时光', en: 'A SOFT AFTERNOON', subtitle: '沙发留了一半，茶也多泡了一杯。', center: [-130, 55, 40], angle: 25, zoom: 1.7 },
  { id: 'kitchen', title: '小小厨房', en: 'SOMETHING WARM', subtitle: '最动听的情话，是「回来吃饭」。', center: [150, 75, -118], angle: 12, zoom: 1.85 },
  { id: 'bedroom', title: '碎花好梦', en: 'SWEET LITTLE DREAMS', subtitle: '把心事折进信里，把月光留给你。', center: [175, 50, 65], angle: 49, zoom: 1.7 },
  { id: 'balcony', title: '花开阳台', en: 'WHERE FLOWERS GROW', subtitle: '风经过阳台，替你说了声晚安。', center: [0, 38, 232], angle: 10, zoom: 1.65 },
];
const notes: Record<string, { title: string; text: string }> = {
  welcome: { title: '今晚，住进一朵云里。', text: '把世界留在云层下面。这里有一盏暖灯、一只睡着的猫，和不必着急醒来的梦。' },
  lamp: { title: '给晚归的人，留一盏灯。', text: '一盏旧台灯，把普通的傍晚照得像电影。' },
  lampOff: { title: '让窗外的光，慢慢进来。', text: '关掉灯，也没关系。这个家始终是暖的。' },
  tea: { title: '茶泡好了，别急着走。', text: '今天是桂花乌龙。热气升起来的时候，烦恼可以先放一放。' },
  teaOff: { title: '收好茶杯，留住余温。', text: '下次来的时候，我们再泡一壶。' },
  tv: { title: '电视里，又是那场夏天。', text: '旧电视亮起来了，画面里是海、蓝天，还有没说出口的喜欢。' },
  tvOff: { title: '把世界调小一点。', text: '电视关了。只剩下窗外的风，还有猫咪的呼吸。' },
  flowers: { title: '今天也要，好好长大。', text: '给阳台浇了一点水。九重葛开得热闹，薄荷也长出了新叶。' },
  flowersOff: { title: '让花慢慢地开。', text: '不用一直忙碌，陪它们晒一会儿太阳就好。' },
  cat: { title: '小橘正在梦里晒太阳。', text: '摸摸它的脑袋。它翻了个身，又把午后睡长了一点。' },
  letter: { title: '一封没有寄出的信', text: '「等夏天过去，我们就找一个有阳台的小房子。种花，做饭，把唱片一面一面听完。最好，窗外还看得到晚霞。」\n\n1998 年 6 月 · 晴' },
  record: { title: '把这一面，留给好天气。', text: '一段原创的轻柔八音盒旋律。没有人催促，喜欢的歌可以慢慢听。' },
};

function tint(hex: string, amount: number) {
  const n = parseInt(hex.replace('#', ''), 16);
  return '#' + [n >> 16, (n >> 8) & 255, n & 255].map(v => Math.max(0, Math.min(255, Math.round(v * amount))).toString(16).padStart(2, '0')).join('');
}

function dreamColor(hex: string) {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) return hex;
  const n=parseInt(hex.slice(1),16),r=(n>>16)/255,g=((n>>8)&255)/255,b=(n&255)/255;
  const max=Math.max(r,g,b),min=Math.min(r,g,b),delta=max-min,l=(max+min)/2;
  let h=delta===0?0:max===r?((g-b)/delta+6)%6:max===g?(b-r)/delta+2:(r-g)/delta+4;
  h*=60;
  const hue=h>72&&h<174?158:h>=174&&h<242?204:h>=242&&h<305?270:h<18||h>=305?338:h<42?(l<.4?275:321):35;
  const sat=delta===0?.12:Math.min(.54,.18+delta/(1-Math.abs(2*l-1))*.36);
  const lum=Math.min(.96,l*.65+.29);
  const chroma=(1-Math.abs(2*lum-1))*sat,x=chroma*(1-Math.abs((hue/60)%2-1)),m=lum-chroma/2;
  const channels=hue<60?[chroma,x,0]:hue<120?[x,chroma,0]:hue<180?[0,chroma,x]:hue<240?[0,x,chroma]:hue<300?[x,0,chroma]:[chroma,0,x];
  return '#'+channels.map(v=>Math.round((v+m)*255).toString(16).padStart(2,'0')).join('');
}

function buildHome(angle: number, elevation: number, weather: Weather, state: WorldState) {
  const shapes: Shape[] = [];
  const a = angle * Math.PI / 180, e = elevation * Math.PI / 180;
  const depth = (p: V) => (p[0] * Math.sin(a) + p[2] * Math.cos(a)) * Math.cos(e) + p[1] * Math.sin(e);
  const light = weather === 'night' ? 0.96 : weather === 'rain' ? 0.98 : 1;
  const poly = (points: V[], fill: string, action?: string, opts: Partial<Shape> = {}) => {
    const mid: V = [0, 0, 0]; points.forEach(p => { mid[0] += p[0] / points.length; mid[1] += p[1] / points.length; mid[2] += p[2] / points.length; });
    shapes.push({ points, fill: fill.startsWith('#') ? tint(fill, light) : fill, action, depth: depth(mid), ...opts });
  };
  const ball = (p: V, r: number, fill: string, action?: string, opts: Partial<Shape> = {}) => shapes.push({ center: p, radius: r, fill, action, depth: depth(p) + r * 0.12, ...opts });
  const line = (points: V[], color: string, width = 1, opts: Partial<Shape> = {}) => poly(points, 'none', undefined, { stroke: color, width, ...opts });
  const box = (x: number, y: number, z: number, w: number, h: number, d: number, color: string, action?: string, opts: Partial<Shape> = {}) => {
    const x1 = x - w / 2, x2 = x + w / 2, z1 = z - d / 2, z2 = z + d / 2, y2 = y + h;
    const soft = ['#c99058','#dca267','#e8b97a','#dfa96c','#ecc48b','#e7b87d','#7fa397','#d9847f','#eee0bb','#f0dbc0','#d9a5a6','#efe2bf'].includes(color);
    if (soft) {
      const r=Math.min(w/6,d/5,h/3,6),foot:V[]=[],top:V[]=[];
      for(let k=0;k<4;k++) for(let j=0;j<4;j++) {
        const t=(k*90+j*30)*Math.PI/180;
        const cx=k===0||k===3?x2-r:x1+r,cz=k<2?z2-r:z1+r;
        foot.push([cx+Math.cos(t)*r,y+r*.3,cz+Math.sin(t)*r]);
        top.push([cx+Math.cos(t)*r*.82,y2,cz+Math.sin(t)*r*.82]);
      }
      for(let k=0;k<foot.length;k++) { const j=(k+1)%foot.length;poly([foot[k],foot[j],top[j],top[k]],tint(color,.92+.08*Math.sin(k*.39)),action,opts); }
      poly(top,tint(color,1.08),action,opts);
      return;
    }
    poly([[x1,y2,z1],[x2,y2,z1],[x2,y2,z2],[x1,y2,z2]], tint(color,1.1), action, opts);
    if (Math.cos(a) >= 0) poly([[x1,y,z2],[x2,y,z2],[x2,y2,z2],[x1,y2,z2]], color, action, opts);
    else poly([[x2,y,z1],[x1,y,z1],[x1,y2,z1],[x2,y2,z1]], tint(color,0.82), action, opts);
    if (Math.sin(a) >= 0) poly([[x2,y,z2],[x2,y,z1],[x2,y2,z1],[x2,y2,z2]], tint(color,0.85), action, opts);
    else poly([[x1,y,z1],[x1,y,z2],[x1,y2,z2],[x1,y2,z1]], tint(color,0.93), action, opts);
  };
  const cylinder = (x: number, y: number, z: number, r: number, h: number, color: string, action?: string, rTop = r) => {
    const bottom: V[] = [], top: V[] = [];
    for (let i = 0; i < 14; i++) { const t = i / 14 * Math.PI * 2; bottom.push([x + Math.cos(t) * r,y,z + Math.sin(t) * r]); top.push([x + Math.cos(t) * rTop,y+h,z+Math.sin(t)*rTop]); }
    for (let i = 0; i < 14; i++) { const j = (i + 1) % 14; const facing = Math.cos((i+.5)/14*Math.PI*2)*Math.sin(a)+Math.sin((i+.5)/14*Math.PI*2)*Math.cos(a); if (facing>-.1) poly([bottom[i],bottom[j],top[j],top[i]], tint(color, .84 + .18*Math.cos(i/14*Math.PI*2-2)), action); }
    poly(top, tint(color,1.12), action);
  };
  const rug = (x: number, z: number, w: number, d: number, color: string) => {
    box(x,1,z,w,1.3,d,color);
    for(let i=0;i<8;i++) { const px=x-w/2+8+i*(w-16)/7; line([[px,2.6,z-d/2-6],[px,2.6,z-d/2],[px+2,2.6,z-d/2-6]],'#e5cda2',1.3); line([[px,2.6,z+d/2],[px,2.6,z+d/2+6]],'#e5cda2',1.3); }
    poly([[x-w/2+8,2.7,z-d/2+7],[x+w/2-8,2.7,z-d/2+7],[x+w/2-8,2.7,z+d/2-7],[x-w/2+8,2.7,z+d/2-7]],'none',undefined,{stroke:'#ebc5a3',width:1.2});
  };
  const plant = (x: number, y: number, z: number, size = 1, flowering = false) => {
    cylinder(x,y,z,9*size,18*size,C.red,'flowers',13*size);
    cylinder(x,y+18*size,z,13.4*size,3*size,'#d38c6b','flowers');
    cylinder(x,y+21*size,z,11.5*size,0.7,'#654737');
    for(let i=0;i<7;i++) {
      const t=i*2.4, reach=(i%2===0?21:15)*size, high=(29+(i%3)*9)*size;
      const p: V=[x+Math.cos(t)*reach,y+high,z+Math.sin(t)*reach];
      line([[x,y+20*size,z],[x+Math.cos(t)*reach*.5,y+high-8*size,z+Math.sin(t)*reach*.5],p], '#598469', 1.6*size);
      const side=7*size;
      poly([[p[0]-side,p[1]-2*size,p[2]],[p[0],p[1]+11*size,p[2]-4*size],[p[0]+side,p[1]+3*size,p[2]],[p[0],p[1]-5*size,p[2]+6*size]],i%2?'#729477':'#4e8369','flowers');
      line([[p[0],p[1]-4*size,p[2]+4*size],[p[0],p[1]+8*size,p[2]-2*size]],'#aec596',.8);
      if(flowering && i%2===0) {
        for(let j=0;j<5;j++) ball([p[0]+Math.cos(j*1.257)*4*size,p[1]+9*size+Math.sin(j*1.257)*4*size,p[2]+2],4.2*size,state.flowers?'#ee86b0':'#dfa2b1','flowers');
        ball([p[0],p[1]+9*size,p[2]+3],2.2*size,'#f4d290','flowers');
      }
    }
  };
  const cup = (x: number, y: number, z: number, color: string) => { cylinder(x,y,z,6,9,color,'tea'); cylinder(x,y+9,z,4.8,.6,'#895c36','tea'); ball([x+7,y+5,z+1],3.4,color,'tea',{ry:4.5}); if(state.tea) line([[x,y+13,z],[x-3,y+22,z],[x+2,y+30,z],[x,y+37,z]],'#fff6e4',1.5,{cls:'sd-steam',opacity:.8}); };

  box(0,-32,28,626,26,520,'#c49d82');
  box(0,-7,28,634,7,528,'#f2d7b0');
  box(0,-3,-7,586,4,403,'#d2a478');
  shapes.forEach(s => { s.depth -= 200000; });
  for(let z=-188;z<194;z+=26) {
    for(let x=-283;x<285;x+=72) box(x+35,0,z,70,1,24,['#ddb88c','#d8af83','#e2bd92','#d1a079'][(Math.round(x+283)/72+Math.round((z+188)/26))%4]);
  }
  for(let x=-299;x<308;x+=34) for(let z=208;z<286;z+=32) {
    box(x+15,0,z+13,31,1.2,29,((Math.round((x+299)/34)+Math.round((z-208)/32))%2)?'#c6d4b3':'#f0e1bf');
    poly([[x+11,1.3,z+13],[x+15,1.3,z+9],[x+19,1.3,z+13],[x+15,1.3,z+17]],'#c7a26f');
  }
  box(0,0,195,590,7,8,'#e9c792');
  shapes.forEach(s => { s.depth -= 100000; });

  if(Math.cos(a) > .08) {
    box(0,0,-207,594,75,12,'#e8cba7');
    box(-262,75,-207,60,158,12,C.plaster);
    box(137,75,-207,322,158,12,C.plaster);
    box(-132,210,-207,208,23,12,C.plaster);
    box(-132,75,-207,208,8,12,C.plaster);
    box(0,231,-204,604,8,18,'#f7e7c9');
    box(0,3,-198,582,10,5,'#bd9973');
    box(0,71,-198,582,5,5,'#c9a580');
    for(let x=-283;x<294;x+=22) box(x,13,-199,1.2,51,2,'#d3b590');
    box(-132,81,-202,219,7,23,'#9eac91');
    box(-132,201,-202,215,7,16,'#9eac91');
    box(-235,82,-202,7,120,14,'#a2b39a'); box(-29,82,-202,7,120,14,'#a2b39a');
    for(let col=0;col<4;col++) for(let row=0;row<2;row++) poly([[-230+col*50,85+row*55,-206],[-181+col*50,85+row*55,-206],[-181+col*50,137+row*55,-206],[-230+col*50,137+row*55,-206]],['#cadbb6','#e4bb86','#b3d2c5','#d9abb3'][(col+row)%4],undefined,{opacity:.55});
    for(let x=-183;x<-29;x+=51) box(x,84,-197,4,117,6,'#eddfbd');
    box(-132,141,-195,208,4,6,'#eddfbd');
    for(let side=0;side<2;side++) for(let i=0;i<5;i++) {
      const x=side===0?-240+i*6:-46+i*6;
      poly([[x,207,-188],[x+7,207,-188],[x+8,89+(i%2)*3,-179],[x,86,-177]],i%2?'#f3d6ad':'#fff0cd');
    }
    box(-132,213,-185,244,3,3,C.darkWood);
    ball([-256,214,-185],4,'#b19264'); ball([-8,214,-185],4,'#b19264');
    plant(-51,87,-183,.42);
    box(-190,86,-181,17,3,11,'#bc8778');
    box(-190,89,-181,14,5,10,'#e6c682');
    box(49,114,-197,48,63,7,'#8f694c'); box(49,119,-191,39,51,1,'#eee1b8');
    poly([[33,123,-190],[39,145,-190],[51,151,-190],[66,130,-190],[66,123,-190]],'#97b59a');
    ball([55,156,-188],6,'#e5ab6d');
    line([[36,133,-189],[42,144,-189],[49,127,-189]],'#637f6e',1.1);
    box(231,170,-198,44,44,5,'#9b724d'); box(231,174,-194,36,35,1,'#eadeb7');
    ball([231,192,-192],14,'#f4e9c9');
    line([[231,192,-190],[231,201,-190]],'#7a684e',1.5); line([[231,192,-190],[239,190,-190]],'#7a684e',1.5);
  }
  if(Math.sin(a) > .08) {
    box(-295,0,-10,12,232,400,'#eab7a0');
    box(-288,0,-10,3,70,395,'#b5b99b');
    box(-285,69,-10,5,5,395,'#cdd0af');
    box(-286,3,-10,6,10,395,'#9c9e80');
    box(-294,231,-10,20,8,410,'#f6ddbb');
    for(let z=-193;z<192;z+=24) box(-285,12,z,2,52,1,'#a1a98b');
    for(let z=-180;z<185;z+=29) for(let y=93;y<225;y+=27) {
      poly([[-288,y,z],[-288,y+5,z+3],[-288,y+10,z],[-288,y+5,z-3]],'#d79c89');
    }
    box(-283,128,-46,7,66,83,'#996747'); box(-278,133,-46,2,56,72,'#f3dfb7');
    poly([[-276,140,-77],[-276,158,-57],[-276,150,-41],[-276,174,-18],[-276,140,-12]],'#799b87');
    ball([-274,176,-65],8,'#e4b465');
    box(-283,133,106,5,41,31,'#ac784f'); box(-279,137,106,2,33,24,'#f5dfb3');
    line([[-277,148,98],[-277,160,114]],'#c77f72',3);
  }

  rug(-128,37,210,155,'#bb7566');
  for(let i=0;i<5;i++) {
    const x=-204+i*38;
    poly([[x,3,-10],[x+15,3,13],[x,3,37],[x-15,3,13]],i%2?'#dca081':'#edd0a5');
    poly([[x,3,54],[x+15,3,78],[x,3,101],[x-15,3,78]],i%2?'#edd0a5':'#dca081');
  }
  for(const x of [-235,-84]) for(const z of [-126,-69]) cylinder(x,2,z,4,15,C.darkWood);
  box(-160,16,-99,189,23,82,'#c99058');
  box(-160,35,-129,184,57,18,'#dca267');
  box(-160,88,-127,185,7,20,'#e8b97a');
  box(-243,33,-96,20,37,87,'#dfa96c'); box(-77,33,-96,20,37,87,'#dfa96c');
  for(let i=0;i<3;i++) {
    box(-212+i*52,39,-91,49,13,52,'#ecc48b');
    box(-212+i*52,54,-117,48,27,12,'#e7b87d');
    line([[-236+i*52,53,-65],[-189+i*52,53,-65]],'#f7d7a1',1);
  }
  box(-217,55,-98,30,26,13,'#7fa397');
  box(-116,53,-103,33,29,13,'#d9847f');
  for(let i=0;i<4;i++) line([[-133+i*9,55,-95],[-133+i*9,80,-95]],'#f0b0a1',1.8);
  box(-177,54,-84,34,2,42,'#ebd7b1');
  for(let i=0;i<6;i++) line([[-192+i*5,57,-66],[-192+i*5,39,-63]],'#f4e5c6',1);

  for(const x of [-195,-101]) for(const z of [5,55]) box(x,2,z,5,28,5,'#9b6948');
  box(-148,29,30,132,8,82,'#b58057');
  box(-148,37,30,135,3,84,'#d1a176');
  box(-177,40,31,39,2,44,'#efddb7');
  for(let i=0;i<4;i++) line([[-192,42,15+i*7],[-171,42,15+i*7]],'#b49b7a',.6);
  cylinder(-127,40,21,18,2,'#91a89b','tea');
  cylinder(-131,42,17,10,14,'#eee0b6','tea',8);
  ball([-131,57,17],3,'#c59668','tea');
  line([[-122,50,17],[-114,53,17],[-111,59,17]],'#efe0b9',5,{action:'tea'});
  cup(-117,42,34,'#f2deaa'); cup(-143,42,34,'#abc5b0');
  cylinder(-157,40,5,10,1,'#e9c998');
  ball([-160,43,4],4,'#c7804e'); ball([-153,43,7],4,'#d29155');
  cylinder(-195,40,7,4,11,'#b4beb0');
  line([[-195,51,7],[-195,68,6]],'#6c936c',1);
  for(let j=0;j<5;j++) ball([-195+Math.cos(j*1.257)*3,68+Math.sin(j*1.257)*3,7],2.5,'#eaa2a5');

  for(const x of [-238,-170]) for(const z of [122,151]) box(x,1,z,4,12,4,'#7f583b');
  box(-204,13,137,94,39,44,'#a67753');
  box(-204,53,137,99,5,47,'#c29668');
  box(-231,23,160,27,19,1,'#6e5141'); box(-190,23,160,43,19,1,'#c29268');
  box(-190,31,162,14,2,2,'#e1be85');
  box(-202,58,131,72,53,34,'#754f3a','tv');
  box(-208,64,149,52,40,4,'#51483c','tv');
  box(-208,68,152,45,32,1,state.tv?'#9ecacc':'#717a69','tv');
  if(state.tv) {
    poly([[-230,69,153],[-187,69,153],[-187,79,153],[-230,78,153]],'#679caa','tv');
    poly([[-230,69,154],[-230,76,154],[-213,75,154],[-203,73,154],[-187,74,154],[-187,69,154]],'#edc789','tv');
    ball([-196,92,153],5,'#f5d798','tv');
    for(let y=70;y<100;y+=3) line([[-229,y,154],[-187,y,154]],'#fff5cb',.5,{opacity:.2});
  }
  ball([-174,94,151],3,'#d3bc88','tv'); ball([-174,82,151],3,'#d3bc88','tv');
  for(let y=67;y<76;y+=3) line([[-179,y,152],[-170,y,152]],'#483c31',.8);
  line([[-202,111,130],[-219,130,130]],'#6b6653',1.6); line([[-202,111,130],[-184,133,130]],'#6b6653',1.6);

  cylinder(-265,1,-151,16,5,'#947955','lamp');
  cylinder(-265,6,-151,2.4,124,'#b09560','lamp');
  cylinder(-265,129,-151,26,28,state.lamp?'#f9d991':'#d5c69d','lamp',12);
  ball([-265,131,-149],9,state.lamp?'#ffe9b0':'#cbbd9b','lamp',{opacity:.8});
  if(state.lamp) ball([-265,136,-149],48,'url(#sd-glow)',undefined,{opacity:.65});
  plant(-266,1,179,1.3);
  plant(-268,1,-13,.95);

  box(144,1,-168,223,65,59,C.mint);
  box(144,64,-164,228,7,66,'#ede1be');
  for(let i=0;i<4;i++) {
    const x=63+i*54;
    box(x,9,-137,46,47,3,'#83ac98');
    poly([[x-19,13,-134],[x+19,13,-134],[x+19,50,-134],[x-19,50,-134]],'none',undefined,{stroke:'#669482',width:1});
    box(x,49,-132,13,2,3,'#d1b371');
  }
  if(Math.cos(a)>.08) {
    for(let x=40;x<255;x+=18) for(let y=75;y<124;y+=16) box(x,y,-197,16.8,14.8,1,((x+y)%3===0)?'#d6dac0':'#eee4c9');
    box(145,127,-184,160,57,33,'#a4bfa1');
    for(let i=0;i<3;i++) {
      box(92+i*53,131,-166,45,49,2,'#b0c8ad');
      box(108+i*53,149,-163,2,10,3,'#b3985b');
      poly([[75+i*53,139,-164],[107+i*53,139,-164],[107+i*53,171,-164],[75+i*53,171,-164]],'#d0d9b6',undefined,{opacity:.65});
    }
  }
  box(86,72,-164,59,1,38,'#939e91'); box(86,73,-164,47,1,28,'#727e74');
  box(86,74,-161,36,1,18,'#a7bdb0');
  line([[86,72,-185],[86,97,-185],[95,103,-185],[101,96,-185],[101,91,-178]],'#bfc1a6',3);
  box(175,72,-162,61,2,39,'#ddd9bc');
  cylinder(161,74,-165,11,1,'#5e6054'); cylinder(192,74,-165,10,1,'#5e6054');
  cylinder(161,76,-164,11,13,'#bb6d56'); cylinder(161,89,-164,12,2,'#d08b6a'); ball([161,94,-164],3,'#6f5840');
  line([[149,83,-164],[144,83,-164]],'#6b5844',3); line([[173,83,-164],[178,83,-164]],'#6b5844',3);
  box(236,71,-160,19,3,31,'#bb9364');
  cylinder(236,74,-169,7,15,'#e1c77f');
  for(let i=0;i<3;i++) line([[232+i*4,84,-169],[230+i*5,105,-169]],'#9c7850',2);
  plant(40,72,-178,.43);
  box(272,1,-156,44,116,62,'#ede1af');
  box(272,78,-123,39,36,3,'#f2e8be'); box(272,7,-123,39,67,3,'#eee1b1');
  box(256,89,-119,3,15,3,'#b39a68'); box(256,47,-119,3,19,3,'#b39a68');
  box(273,47,-119,14,18,1,'#f2edd3');
  ball([273,63,-117],2,'#d48973');
  line([[269,53,-117],[278,53,-117]],'#abaf88',.8);
  cylinder(270,117,-159,14,13,'#b6a87e');

  cylinder(54,1,-51,29,3,'#cbb786'); cylinder(54,4,-51,4,42,'#9f8559'); cylinder(54,45,-51,45,6,'#d1af77');
  for(let i=0;i<3;i++) cylinder(54,51,-51,23-i*5,1,['#eee1bc','#d4b388','#efe5cc'][i]);
  ball([49,57,-53],6,'#de9b54'); ball([59,57,-48],6,'#dfad55'); ball([53,62,-48],5,'#d27d4e');
  for(const x of [8,100]) {
    box(x,22,-48,24,4,28,'#95ad95');
    for(const dx of [-8,8]) for(const dz of [-10,10]) box(x+dx,1,-48+dz,3,23,3,'#a08052');
    box(x,27,-62,26,31,4,'#a6bca0');
    for(let i=0;i<3;i++) box(x-8+i*8,31,-59,1,20,1,'#d4d5b0');
  }

  box(120,1,4,8,107,102,'#d7ba92');
  box(119,16,4,11,3,100,'#c1a17a'); box(119,49,4,11,3,100,'#c1a17a'); box(119,80,4,11,3,100,'#c1a17a');
  for(let i=0;i<6;i++) box(118,19,-34+i*8,14,21+(i%3)*3,6,['#ad7b6f','#a5b097','#d7b57c'][i%3]);
  plant(119,107,-23,.46);
  box(119,52,17,15,23,28,'#d0a77c');

  rug(206,104,139,163,'#9cafa0');
  for(const x of [162,252]) for(const z of [23,142]) box(x,1,z,5,16,5,'#a38055');
  box(207,14,80,107,17,141,'#b58b5b');
  box(207,29,80,105,17,140,'#efe2bf');
  box(207,16,9,111,72,9,'#b38b60');
  box(207,57,9,105,27,11,'#c49c6b');
  for(let i=0;i<7;i++) box(163+i*14,36,15,3,41,2,'#dfc293');
  box(207,46,101,106,5,97,'#d9a5a6');
  box(207,47,54,106,6,13,'#f1d8b6');
  box(207,25,149,104,23,3,'#d4a0a4');
  for(let x=169;x<259;x+=19) for(let z=67;z<146;z+=21) {
    ball([x,53,z],2.8,'#f7dfbd'); ball([x+3,53,z+2],2,'#e9c398');
    line([[x,53,z],[x+4,53,z+6]],'#8f9e82',.8);
  }
  box(181,46,32,40,9,29,'#eee0bb'); box(232,46,32,40,9,29,'#f0dbc0');
  for(let i=0;i<4;i++) line([[164+i*10,56,19],[164+i*10,56,45]],'#dbc79e',.65);
  box(277,1,44,32,34,37,'#a68259'); box(277,35,44,35,4,40,'#c2a174');
  box(277,16,64,25,15,1,'#c5a475'); ball([277,25,66],2,'#ead09a');
  cylinder(277,39,43,8,3,'#ad985e','lamp'); cylinder(277,42,43,2,15,'#ac945c','lamp');
  cylinder(277,55,43,14,17,state.lamp?'#f5d397':'#cbbb9c','lamp',8);
  if(state.lamp) ball([277,62,43],31,'url(#sd-glow)',undefined,{opacity:.55});
  box(268,40,53,17,1,10,'#efe7cb','letter');
  line([[260,42,50],[268,42,55],[276,42,50]],'#b0a381',.6,{action:'letter'});
  box(243,53,107,27,2,36,'#b17d6d','letter'); box(243,55,107,23,1,32,'#eee3c2','letter');
  line([[233,57,95],[251,57,95],[242,57,103],[233,57,95]],'#bd9b80',.8,{action:'letter'});
  cylinder(154,2,165,20,18,'#bc9c6d',undefined,24);
  for(let i=0;i<5;i++) cylinder(154,4+i*3,165,21+i*.4,.8,'#d0b583');
  ball([154,21,165],17,'#eee2c3',undefined,{ry:6});

  for(let x=-299;x<=310;x+=61) box(x,1,285,4,52,4,'#8b9f8a');
  box(4,53,285,616,4,6,'#749886'); box(4,22,285,616,3,4,'#a0ad91');
  for(let x=-283;x<300;x+=20) box(x,4,285,2,48,2,'#a0ad91');
  for(const x of [-308,310]) { box(x,52,240,4,4,89,'#749886'); for(let z=200;z<285;z+=20) box(x,2,z,2,51,2,'#99ac94'); }
  plant(-269,2,246,1.12,true); plant(-221,2,258,.63,true); plant(266,2,253,1.15,true); plant(215,2,263,.64); plant(294,2,211,.65);
  box(-170,1,254,53,18,33,'#ae8862');
  for(let x=-190;x<-146;x+=11) box(x,2,272,2,16,1,'#d1af7e');
  for(let i=0;i<4;i++) plant(-187+i*11,19,252,.34,i%2===0);
  cylinder(-61,1,246,21,3,'#a5895f'); cylinder(-61,4,246,3,36,'#a48a61'); cylinder(-61,40,246,33,4,'#d9bc86');
  cup(-56,44,247,'#e8c69b'); box(-70,44,240,21,2,24,'#a7b4a0');
  for(const x of [-116,-8]) {
    box(x,21,238,27,4,29,'#caac78');
    for(const dx of [-9,9]) for(const dz of [-10,10]) box(x+dx,1,238+dz,2.5,21,2.5,'#ad9062');
    box(x,25,224,27,23,3,'#d9bd8c');
    for(let i=0;i<3;i++) box(x-8+i*8,28,226,1,17,1,'#ac9065');
  }
  cylinder(116,1,233,30,5,'#caa66f','cat');
  cylinder(116,6,233,26,2,'#e6c898','cat');
  ball([115,16,233],20,'#d8a268','cat',{ry:12}); ball([132,20,238],11,'#dfad73','cat');
  poly([[124,25,240],[125,37,239],[132,29,239]],'#dcaa70','cat'); poly([[134,29,239],[142,36,237],[141,24,239]],'#dcaa70','cat');
  line([[126,20,246],[130,19,247]],'#866144',.9,{action:'cat'}); line([[136,19,246],[140,20,245]],'#866144',.9,{action:'cat'});
  line([[98,15,240],[96,21,249],[105,23,255],[116,22,252]],'#c8935d',5,{action:'cat'});
  for(let i=0;i<3;i++) line([[106+i*6,26,233],[109+i*6,24,239]],'#bb8555',2,{action:'cat'});
  box(53,1,266,27,3,15,'#b3ac8b','flowers');
  cylinder(54,4,263,8,13,'#789e8f','flowers');
  line([[61,9,263],[71,17,263],[75,19,263]],'#789e8f',4,{action:'flowers'});
  if(state.flowers) for(let i=0;i<12;i++) ball([229+(i*17)%57,22+(i*13)%53,240+(i*7)%18],1.4,'#c2e8db',undefined,{cls:'sd-droplet'});

  for(const x of [-302,305]) cylinder(x,1,196,2,175,'#a3a487');
  const cable: V[]=[];
  for(let i=0;i<=24;i++) cable.push([-302+i*25.3,177-25*Math.sin(i/24*Math.PI),196]);
  line(cable,'#778875',1.2);
  for(let i=0;i<12;i++) {
    const x=-284+i*51, y=177-25*Math.sin((x+302)/607*Math.PI);
    line([[x,y,196],[x,y-8,196]],'#778875',1);
    ball([x,y-11,196],3.4,weather==='night'||state.lamp?'#ffe5a3':'#efd4a3');
    if(weather==='night') ball([x,y-11,196],11,'url(#sd-glow)',undefined,{opacity:.75});
  }
  if(weather==='sun') {
    poly([[-210,2,-165],[-42,2,-165],[29,2,-16],[-139,2,-16]],'#ffefae',undefined,{opacity:.14});
    for(let i=0;i<3;i++) line([[-196+i*53,3,-161],[-128+i*53,3,-19]],'#f9e1a3',2,{opacity:.34});
  }
  const blossomTree = (x:number,z:number,height:number) => {
    line([[x,0,z],[x-3,height*.52,z+2],[x+8,height*.83,z]],'#8d638d',5);
    for(let i=0;i<12;i++) {
      const t=i*2.4,p:V=[x+Math.cos(t)*(12+i%4*7),height+Math.sin(i*1.7)*17,z+Math.sin(t)*(12+i%3*7)];
      line([[x,height*.52,z],[p[0],p[1]-10,p[2]]],'#ad81a1',2);
      ball(p,17+i%4*3,i%3===0?'#e0bbed':i%3===1?'#f3b9d2':'#f7cedd','flowers',{ry:14+i%4*3});
      if(i%3===0) ball([p[0]+6,p[1]+7,p[2]+4],2.5,'#fff0c5');
    }
  };
  blossomTree(-307,-169,219);
  blossomTree(317,175,115);
  for(let i=0;i<7;i++) {
    const x=-233+i*75,z=285,y=-29-(i%3)*12;
    line([[x,-18,z],[x,y-14,z]],'#d2b4cb',.8);
    ball([x,y-18,z],3.8,'#ffe9ae');
    ball([x,y-18,z],15,'url(#sd-glow)',undefined,{opacity:.65});
  }
  return shapes.sort((a,b)=>a.depth-b.depth);
}

let musicContext: any = null;
let musicSource: any = null;
function switchMusic(on: boolean) {
  if(!on) { if(musicSource) { try { musicSource.stop(); } catch {} musicSource=null; } if(musicContext) void musicContext.suspend(); return true; }
  const AudioCtor = (globalThis as any).AudioContext || (globalThis as any).webkitAudioContext;
  if(!AudioCtor) return false;
  try {
    if(!musicContext) musicContext = new AudioCtor();
    void musicContext.resume();
    const rate=musicContext.sampleRate, duration=25.6;
    const buffer=musicContext.createBuffer(2,Math.ceil(rate*duration),rate);
    const melody=[76,79,83,79,74,78,81,78,72,76,79,76,74,71,67,71,76,79,83,86,81,78,74,78,79,76,72,76,74,71,67,74];
    const chords=[[48,55,60,64],[50,57,62,66],[45,52,57,60],[43,50,55,59]];
    const addNote=(midi:number,start:number,len:number,volume:number,pan:number)=>{
      const frequency=440*Math.pow(2,(midi-69)/12);
      const samples=Math.floor(Math.min(len,duration-start)*rate);
      for(let ch=0;ch<2;ch++) { const out=buffer.getChannelData(ch), stereo=ch===0?1-pan*.3:1+pan*.3;
        for(let j=0;j<samples;j++) { const t=j/rate, env=Math.min(1,t/.013)*Math.exp(-t*3.7/len)*Math.min(1,(len-t)/.08); const v=Math.sin(2*Math.PI*frequency*t)+.28*Math.sin(2*Math.PI*frequency*2*t)*Math.exp(-t*3)+.09*Math.sin(2*Math.PI*frequency*3*t); const index=Math.floor(start*rate)+j; out[index]+=v*env*volume*stereo; if(index+Math.floor(.22*rate)<out.length) out[index+Math.floor(.22*rate)]+=v*env*volume*.14; }
      }
    };
    melody.forEach((m,i)=>addNote(m,i*.8,1.45,.075,Math.sin(i)*.7));
    for(let i=0;i<32;i++) addNote(chords[Math.floor(i/8)][i%4],i*.8,2.1,.035,-.3);
    const source=musicContext.createBufferSource(); source.buffer=buffer; source.loop=true;
    const gain=musicContext.createGain(); gain.gain.value=.65; source.connect(gain); gain.connect(musicContext.destination); source.start(); musicSource=source; return true;
  } catch { return false; }
}

function Icon({name,size=20}:{name:string;size?:number}) {
  const paths: Record<string,string>={ sun:'M12 3v2m0 14v2M3 12h2m14 0h2M5.6 5.6 7 7m10 10 1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0',rain:'M6 14a4 4 0 1 1 1-7 5 5 0 0 1 9.7 1.3A3 3 0 1 1 18 14M8 17l-1 3m6-3-1 3m6-3-1 3',night:'M20 14A8.5 8.5 0 0 1 10 4a8.5 8.5 0 1 0 10 10',home:'m3 10 9-7 9 7M5 9v11h14V9M9 20v-7h6v7',living:'M5 12V7a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v5M4 11a2 2 0 0 1 2 2v2h12v-2a2 2 0 0 1 4 0v5H2v-5a2 2 0 0 1 2-2m0 7v3m16-3v3',kitchen:'M4 5h16v14H4zM4 10h16M8 15h2m4 0h2M8 3v2m8-2v2',bedroom:'M3 19V9m18 10V9M3 16h18M5 12V6h14v6M3 12h18v4H3M7 10V8h4v2m2 0V8h4v2',balcony:'M12 21v-9M12 15C3 16 3 8 3 8c8-1 9 7 9 7m0-3c0-8 8-8 8-8s2 8-8 8M8 21h8',lamp:'m7 4-3 10h16L17 4ZM12 14v7m-4 0h8',tea:'M4 7h13v8a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5Zm13 2h2a3 3 0 1 1 0 6h-2M7 2v2m4-2v2m4-2v2',flowers:'M12 20v-8m0 4c-7 0-7-5-7-5m7 7c7 0 7-5 7-5M9 6a3 3 0 1 1 6 0 3 3 0 1 1 1 5 3 3 0 0 1-8 0 3 3 0 1 1 1-5',tv:'M4 7h16v13H4zM8 3l4 4 4-4M7 10h8v7H7m10-5h1m-1 3h1',letter:'M3 5h18v14H3Zm0 0 9 8 9-8',cat:'M5 11 4 3l6 4h4l6-4-1 8a7 7 0 1 1-14 0M8 12h1m6 0h1m-5 3 1 1 1-1',reset:'M4 10a8 8 0 1 1 0 6M4 4v6h6',expand:'M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5',music:'M9 18V5l11-2v13M9 8l11-2M9 18a3 3 0 1 1-3-3c1.7 0 3 1 3 3m11-2a3 3 0 1 1-3-3c1.7 0 3 1 3 3',sound:'M4 9v6h4l5 4V5L8 9Zm12-1a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14',arrow:'m9 5 7 7-7 7',rotate:'M4 9a8 8 0 0 1 14-4l2 3m0-5v5h-5M20 15a8 8 0 0 1-14 4l-2-3m0 5v-5h5'};
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]||paths.home}/></svg>;
}

function DreamCloud({x,y,size=1,opacity=1}:{x:number;y:number;size?:number;opacity?:number}) {
  return <g transform={`translate(${x} ${y}) scale(${size})`} opacity={opacity}>
    <ellipse cx="0" cy="16" rx="100" ry="22" fill="url(#dm-cloud-shadow)"/>
    <ellipse cx="-47" cy="2" rx="37" ry="25" fill="url(#dm-cloud)"/>
    <ellipse cx="-7" cy="-15" rx="46" ry="37" fill="url(#dm-cloud)"/>
    <ellipse cx="40" cy="-7" rx="35" ry="29" fill="url(#dm-cloud)"/>
    <ellipse cx="69" cy="8" rx="31" ry="21" fill="url(#dm-cloud)"/>
    <ellipse cx="5" cy="16" rx="81" ry="24" fill="url(#dm-cloud-front)"/>
  </g>;
}

export default function CloudDreamHome() {
  const [weather,setWeather]=useCanvasState<Weather>('dream-weather','night');
  const [room,setRoom]=useCanvasState<Room>('dream-room','home');
  const [angle,setAngle]=useCanvasState<number>('dream-angle',32);
  const [elevation,setElevation]=useCanvasState<number>('dream-elevation',29);
  const [zoom,setZoom]=useCanvasState<number>('dream-zoom',1);
  const [world,setWorld]=useCanvasState<WorldState>('dream-world',{lamp:true,tea:false,tv:false,flowers:false,letter:false});
  const [note,setNote]=useCanvasState<string>('dream-note','welcome');
  const [music,setMusic]=useCanvasState<boolean>('dream-music',false);
  const [visited,setVisited]=useCanvasState<string[]>('dream-visited',[]);
  const [help,setHelp]=useCanvasState<boolean>('dream-help',false);
  const [focus,setFocus]=useCanvasState<boolean>('dream-focus',false);
  const [audioError,setAudioError]=useCanvasState<boolean>('dream-audio-error',false);
  const active=rooms.find(r=>r.id===room)||rooms[0];
  const a=angle*Math.PI/180,e=elevation*Math.PI/180;
  const scale=.88*zoom;
  const projection=(p:V):[number,number]=>{
    const dx=p[0]-active.center[0],dy=p[1]-active.center[1],dz=p[2]-active.center[2];
    return [570+(dx*Math.cos(a)-dz*Math.sin(a))*scale,355+((dx*Math.sin(a)+dz*Math.cos(a))*Math.sin(e)-dy*Math.cos(e))*scale];
  };
  const shapes=buildHome(angle,elevation,weather,world);
  const materials=[...new Set(shapes.map(s=>s.fill).filter(c=>c.startsWith('#')))];
  const material=(color:string)=>color.startsWith('#')?`url(#dm-m-${color.slice(1)})`:color;
  const [stardust,setStardust]=useCanvasState<boolean>('dream-stardust',true);
  const goRoom=(id:Room)=>{ const next=rooms.find(r=>r.id===id)!;setRoom(id);setAngle(next.angle);setZoom(next.zoom); };
  const interact=(id:string)=>{
    if(!visited.includes(id)) setVisited([...visited,id]);
    if(id==='cat') { setNote('cat');return; }
    if(id==='record') { const next=!(music&&musicContext?.state==='running'); const ok=switchMusic(next); setMusic(next&&ok); setAudioError(!ok);setNote('record');return; }
    if(id==='letter') {setWorld({...world,letter:true});setNote('letter');return;}
    if(id==='lamp'||id==='tea'||id==='tv'||id==='flowers') { const next=!world[id];setWorld({...world,[id]:next});setNote(next?id:id+'Off'); }
  };
  const hotspots:{id:string;p:V;label:string}[]=[{id:'lamp',p:[-266,169,-150],label:'留一盏灯'},{id:'tea',p:[-120,65,30],label:'泡一壶茶'},{id:'tv',p:[-202,131,135],label:'打开老电视'},{id:'flowers',p:[266,80,250],label:'给花浇水'},{id:'letter',p:[243,72,109],label:'读一封旧信'},{id:'cat',p:[126,44,238],label:'摸摸小橘'}];
  const actualMusic=music&&!!musicContext&&musicContext.state==='running';
  const n=notes[note]||notes.welcome;
  return <main className={`sd-home dm-home sd-${weather}${focus?' sd-focus':''}`}>
    <style>{`
      .sd-home{--ink:#605447;--muted:#a19482;--paper:#faf5e9;--accent:#7c957e;position:relative;overflow:hidden;min-height:850px;color:var(--ink);background:#f8f3e8;font-family:"Microsoft YaHei","PingFang SC",sans-serif;isolation:isolate;font-size:13px}
      .sd-home *{box-sizing:border-box}.sd-home button{font:inherit;color:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}.sd-home button:focus-visible,.sd-home input:focus-visible,.sd-world:focus-visible{outline:2px solid #7e9886;outline-offset:5px}.sd-home button{transition:background .2s,color .2s,transform .2s}.sd-home button:hover{transform:translateY(-2px)}.sd-home button:active{transform:translateY(0)}
      .sd-header{position:relative;z-index:4;display:flex;align-items:center;justify-content:space-between;padding:28px 40px 20px;border-bottom:1px solid #e5decc;background:#f9f5ebe8;gap:18px}.sd-brand{display:flex;align-items:center;gap:13px}.sd-logo{height:44px;width:44px;border:1px solid #a7b29b;border-radius:50%;display:grid;place-items:center;color:#7e9178}.sd-brand-title{font-family:Georgia,"Noto Serif SC","SimSun",serif;font-size:24px;letter-spacing:5px;color:#6d765c;font-weight:bold}.sd-brand-small{font-size:8px;letter-spacing:3px;margin-top:5px;color:#9c9c84}.sd-header-note{display:flex;align-items:center;gap:24px;font-size:11px;letter-spacing:2px;color:#978b78}.sd-header-note span:first-child{padding:7px 13px;border:1px solid #c4c5aa;border-radius:30px;color:#849076}.sd-header-note span:last-child{font-family:Georgia,serif;font-style:italic;letter-spacing:1px;font-size:13px}
      .sd-stage{position:relative;height:650px;overflow:hidden;background:linear-gradient(180deg,#f5e6d4 0%,#f1dfcc 43%,#e9ddc1 77%,#eee5d2 100%);transition:background 1s}.sd-rain .sd-stage{background:linear-gradient(180deg,#b8c8c6,#d8d4c8 56%,#e3dece)}.sd-night .sd-stage{background:linear-gradient(180deg,#424c68 0%,#8b7c91 48%,#cab1a1 100%)}
      .sd-intro{position:absolute;top:28px;left:40px;z-index:3;pointer-events:none}.sd-eyebrow{font-family:Georgia,serif;font-size:9px;letter-spacing:3.5px;color:#9c9d81}.sd-intro h1{font-family:Georgia,"Noto Serif SC","SimSun",serif;font-size:27px;line-height:1.5;font-weight:400;letter-spacing:3px;margin:10px 0 7px;color:#776b56}.sd-intro p{font-size:11px;letter-spacing:2px;color:#ac9982;margin:0}.sd-night .sd-intro h1{color:#f8e4c5}.sd-night .sd-intro p,.sd-night .sd-eyebrow{color:#d0c5b7}
      .sd-weather{position:absolute;right:38px;top:30px;z-index:5;display:flex;gap:4px;padding:5px;background:#fbf7eccc;border:1px solid #f9f3e4;border-radius:40px;backdrop-filter:blur(12px);box-shadow:0 5px 16px #a2866420}.sd-weather button{border:0;background:none;border-radius:30px;display:flex;align-items:center;gap:7px;font-size:11px;padding:9px 13px}.sd-weather button[aria-pressed=true]{background:#87957d;color:#fff9e9}.sd-weather button:not([aria-pressed=true]):hover{background:#e6e3d3}
      .sd-nav{position:absolute;top:200px;left:34px;z-index:5;display:flex;flex-direction:column;gap:10px}.sd-nav button{display:flex;align-items:center;gap:11px;border:1px solid transparent;background:#fbf8ef91;border-radius:13px;padding:12px 13px;font-size:11px;letter-spacing:1px;text-align:left;backdrop-filter:blur(8px)}.sd-nav button[aria-pressed=true]{background:#fdf9ec;color:#64836b;border-color:#d8d9bd;box-shadow:0 4px 15px #896c4520}.sd-nav .sd-room-index{font-family:Georgia,serif;font-size:9px;color:#aaaf90;margin-left:10px}.sd-nav button:not([aria-pressed=true]){color:#9b907e}.sd-night .sd-nav button{background:#f9f2e1ba}
      .sd-world{width:100%;height:100%;position:absolute;left:0;top:24px;touch-action:none;cursor:grab;overflow:visible}.sd-world:active{cursor:grabbing}.sd-world .sd-hotspot{cursor:pointer;outline:none}.sd-hotspot circle{transition:r .2s,fill .2s}.sd-hotspot:hover .sd-hotspot-ring,.sd-hotspot:focus .sd-hotspot-ring{r:14;fill:#fdf5d9}.sd-hotspot-label{opacity:0;transition:opacity .2s;pointer-events:none}.sd-hotspot:hover .sd-hotspot-label,.sd-hotspot:focus .sd-hotspot-label{opacity:1}.sd-object{cursor:pointer}.sd-object:hover{filter:brightness(1.08)}
      .sd-corner{position:absolute;bottom:28px;left:40px;z-index:4;pointer-events:none}.sd-location{font-family:Georgia,serif;font-size:9px;letter-spacing:2.5px;color:#8e987c}.sd-caption{font-family:"SimSun",serif;margin-top:8px;font-size:14px;letter-spacing:1.8px;color:#8c785e}.sd-night .sd-location,.sd-night .sd-caption{color:#eee1c9}.sd-controls{position:absolute;right:36px;bottom:28px;z-index:5;display:flex;align-items:center;gap:7px;background:#fcf9efdb;padding:7px;border:1px solid #fff6e4;border-radius:28px;box-shadow:0 5px 12px #7e67481a}.sd-controls button{width:30px;height:30px;display:grid;place-items:center;border:0;background:transparent;border-radius:50%;font-size:21px;font-family:Georgia,serif}.sd-controls button:hover{background:#e6e7d5}.sd-controls .sd-control-sep{width:1px;height:18px;background:#d8d2bf;margin:0 3px}.sd-zoom-value{font-size:9px;min-width:29px;text-align:center;color:#8c8d74}.sd-drag-hint{position:absolute;bottom:85px;left:50%;transform:translateX(-50%);display:flex;gap:7px;align-items:center;pointer-events:none;color:#9a8c73;font-size:10px;letter-spacing:1.5px;background:#f7f0dfb8;padding:7px 14px;border-radius:30px;white-space:nowrap}.sd-night .sd-drag-hint{background:#faf1dbbd}
      .sd-bottom{display:grid;grid-template-columns:1.1fr 1.5fr .9fr;position:relative;z-index:5;border-top:1px solid #e6ddc6;padding:25px 38px 23px;gap:30px;background:#faf6eb}.sd-player{display:flex;align-items:center;gap:16px}.sd-record{flex:0 0 62px;height:62px;border-radius:50%;background:repeating-radial-gradient(circle at center,#55564b 0,#55564b 1px,#48493f 2px,#48493f 3px);border:3px solid #e9e2ce;position:relative;display:grid;place-items:center;box-shadow:2px 3px 7px #86704e23}.sd-record:before{content:"";width:23px;height:23px;background:#c4aa77;border-radius:50%;border:7px solid #d9c693}.sd-record:after{content:"";position:absolute;width:4px;height:4px;border-radius:50%;background:#67624e}.sd-spinning{animation:sd-turn 9s linear infinite}.sd-player-copy strong{font-size:12px;font-weight:400;letter-spacing:2px}.sd-player-copy small{display:block;font-family:Georgia,serif;font-size:9px;letter-spacing:1px;color:#a99c86;margin-top:7px}.sd-audio-toggle{border:1px solid #d6d7bc;border-radius:50%;background:#f1f0dd;height:30px;width:30px;display:grid;place-items:center;margin-left:auto;flex-shrink:0;color:#86927b!important}.sd-audio-toggle svg{margin-left:1px}.sd-note{border-left:1px solid #e5ddc9;border-right:1px solid #e5ddc9;padding:0 27px;align-self:center}.sd-note small{display:block;font-family:Georgia,serif;letter-spacing:2px;font-size:8px;color:#9eaa8a;margin-bottom:7px}.sd-note strong{font-family:"SimSun",serif;letter-spacing:1.8px;font-size:15px;font-weight:400;line-height:1.5}.sd-note p{font-size:10px;line-height:1.9;color:#a69982;margin:5px 0 0}.sd-collection{align-self:center}.sd-collection-title{font-size:10px;letter-spacing:1.5px;display:flex;justify-content:space-between;color:#9f9680}.sd-collection-title span:last-child{font-family:Georgia,serif;color:#788b72}.sd-mini-actions{display:flex;gap:6px;margin-top:11px;flex-wrap:wrap}.sd-mini-actions button{border:1px solid #e4decb;background:transparent;height:28px;width:28px;display:grid;place-items:center;border-radius:8px;color:#aeaa93}.sd-mini-actions button.sd-found{border-color:#b4bea0;background:#e7ecd9;color:#7e9777}.sd-mini-actions button:hover{background:#e9e7d8}.sd-footer{padding:11px 38px 13px;display:flex;justify-content:space-between;font-size:8px;letter-spacing:1.8px;color:#aca58e;background:#f5f0e4;border-top:1px solid #ebe4d3}.sd-footer button{border:0;background:none;padding:0;color:#969f82;font-size:9px;letter-spacing:1px}.sd-footer span:last-child{font-family:Georgia,serif;font-style:italic;letter-spacing:.6px}
      .sd-steam{animation:sd-steam 3s ease-in-out infinite}.sd-droplet{animation:sd-drip 1.5s ease-in-out infinite}.sd-rain-line{animation:sd-rain 1.2s linear infinite}.sd-cloud{animation:sd-cloud 22s ease-in-out infinite alternate}.sd-sparkle{animation:sd-spark 4s ease-in-out infinite}.sd-pulse{animation:sd-pulse 3s ease-in-out infinite;transform-box:fill-box;transform-origin:center}.sd-bird{animation:sd-cloud 12s ease-in-out infinite alternate}.sd-night .sd-city{opacity:.48}.sd-rain .sd-city{opacity:.23}
      .sd-dialog-backdrop{position:absolute;z-index:20;inset:0;background:#63544047;backdrop-filter:blur(5px);display:flex;align-items:center;justify-content:center;padding:24px}.sd-dialog{position:relative;width:min(420px,100%);padding:40px 36px;background:#faf1d9;color:#77654c;box-shadow:0 22px 70px #4f382b33;border:1px solid #fff7e5;transform:rotate(-1deg)}.sd-dialog:before{content:"";position:absolute;width:90px;height:25px;background:#bcc7aa80;left:50%;top:-10px;transform:translateX(-50%) rotate(3deg)}.sd-dialog h2{font-family:"SimSun",serif;font-size:21px;font-weight:400;letter-spacing:3px;margin:12px 0 22px}.sd-dialog p{font-family:"SimSun",serif;white-space:pre-line;line-height:2.3;font-size:15px;letter-spacing:1px}.sd-dialog button.sd-close{position:absolute;top:12px;right:12px;background:none;border:0;font-size:23px;color:#a39070}.sd-dialog .sd-dialog-foot{font-size:9px;letter-spacing:2px;color:#a99a7d;padding-top:12px;border-top:1px solid #d9ccb1}.sd-help-row{display:flex;gap:14px;margin:18px 0;align-items:center;font-size:12px;line-height:1.7}.sd-help-row svg{flex-shrink:0;color:#8c9e7d}.sd-help-hint{font-size:10px!important;color:#a4967e;line-height:1.8!important;font-family:inherit!important}.sd-focus .sd-header,.sd-focus .sd-bottom,.sd-focus .sd-footer,.sd-focus .sd-intro,.sd-focus .sd-nav{display:none}.sd-focus .sd-stage{height:900px}.sd-focus{min-height:900px}.sd-angles{display:flex;gap:10px;align-items:center;margin-top:9px;font-size:10px;color:#a3967d}.sd-angles input{width:140px;accent-color:#899a7d;cursor:pointer}
      .dm-home{--ink:#e9dff0;--muted:#beb1cd;--paper:#39324c;--accent:#d9b8d6;background:#29263e;color:var(--ink)}
      .dm-home .sd-header{background:linear-gradient(110deg,#363049,#292a43);border-color:#ffffff12;padding-top:24px;padding-bottom:21px}.dm-home .sd-logo{border-color:#c8aedc66;color:#efdae2;box-shadow:inset 0 0 18px #e5ccff0b,0 0 20px #d5b5ed0c}.dm-home .sd-brand-title{color:#f4e8e5;font-weight:400;letter-spacing:6px}.dm-home .sd-brand-small{color:#a898b4;font-size:8px;letter-spacing:2.5px}.dm-home .sd-header-note{color:#b6a7c3}.dm-home .sd-header-note span:first-child{border-color:#bda2c738;color:#cfb8d1}.dm-home .sd-header-note span:last-child{color:#bdb2cd}
      .dm-home .sd-stage{background:linear-gradient(180deg,#bfa2d4 0%,#dbaec9 43%,#ecc9c8 78%,#d5b7d2 100%)}.dm-home.sd-rain .sd-stage{background:linear-gradient(180deg,#6f778e 0%,#9fa9ba 55%,#beb5cf 100%)}.dm-home.sd-night .sd-stage{background:radial-gradient(ellipse at 74% 15%,#c396bd24,transparent 48%),linear-gradient(180deg,#373450 0%,#625478 40%,#907896 76%,#a88b9f 100%)}
      .dm-home .sd-intro{top:35px}.dm-home .sd-eyebrow{color:#d3bddc;font-size:8px;letter-spacing:3.2px}.dm-home .sd-intro h1{color:#fff0e7;font-size:29px;letter-spacing:3px;text-shadow:0 2px 23px #ffe5f12b;margin-top:12px}.dm-home .sd-intro p{color:#e1cedf;letter-spacing:3px;font-size:11px}.dm-home.sd-sun .sd-intro h1{color:#fff4ed;text-shadow:0 1px 22px #8b5c8855}.dm-home.sd-sun .sd-eyebrow{color:#755d83}.dm-home.sd-sun .sd-intro p{color:#765e80}.dm-edition{font-size:9px;letter-spacing:1.6px;color:#cdbbd7;margin-top:20px;display:flex;align-items:center;gap:8px}.dm-edition span{display:block;width:4px;height:4px;background:#f6dbc2;border-radius:50%;box-shadow:0 0 8px #f6dbc2}.sd-sun .dm-edition{color:#806586}
      .dm-home .sd-weather{background:#51445c49;border:1px solid #ffedfa33;box-shadow:0 8px 28px #29243b13;backdrop-filter:blur(18px);padding:5px}.dm-home .sd-weather button{color:#ebdcea}.dm-home .sd-weather button[aria-pressed=true]{background:linear-gradient(135deg,#f0d5df,#dac7e8);color:#735b83;box-shadow:0 2px 13px #dcc7e520}.dm-home .sd-weather button:not([aria-pressed=true]):hover{background:#f8e6fc18}
      .dm-home .sd-nav{gap:10px}.dm-home .sd-nav button{background:#53455e26;border:1px solid #f7e8ff14;color:#e1d0e5!important;padding:12px 13px}.dm-home .sd-nav button[aria-pressed=true]{background:linear-gradient(135deg,#f4e6edeb,#ded7eeeb);color:#7e688e!important;border-color:#fff1fa60;box-shadow:0 8px 22px #38274216}.dm-home .sd-nav button:not([aria-pressed=true]):hover{background:#f7ecff18}.dm-home .sd-nav .sd-room-index{color:#b9a4c4}.dm-home .sd-nav button[aria-pressed=true] .sd-room-index{color:#9e83ad}
      .dm-home .sd-controls{background:#4e415750;backdrop-filter:blur(18px);border-color:#fceeff3d;box-shadow:0 6px 22px #48324920;color:#faeaf8}.dm-home .sd-controls button:hover{background:#f8eaff20}.dm-home .sd-controls button[aria-pressed=true]{color:#ffe6b1;background:#f6dfec1f}.dm-home .sd-control-sep{background:#f7e8ff30}.dm-home .sd-zoom-value{color:#f4e7f5}.dm-home .sd-drag-hint{background:#eee2f01b;color:#f3e5f1;border:1px solid #faefff24;backdrop-filter:blur(8px);font-size:9px}.dm-home .sd-location{color:#dac8df;font-size:8px}.dm-home .sd-caption{color:#f2dceb;font-size:13px}.dm-home .sd-angles{color:#d5bcd8;pointer-events:auto}.dm-home .sd-angles input{accent-color:#d4b6d8}.dm-home.sd-sun .sd-caption,.dm-home.sd-sun .sd-location,.dm-home.sd-sun .sd-angles{color:#80638c}
      .dm-home .sd-bottom{background:linear-gradient(115deg,#373049,#2e2c45);border-color:#f3d9ff18;padding-top:25px;padding-bottom:25px}.dm-home .sd-record{background:repeating-radial-gradient(circle at center,#8b769c 0,#8b769c 1px,#756484 2px,#756484 3px);border:3px solid #4c425c;box-shadow:0 0 28px #c39ed818}.dm-home .sd-record:before{background:#bfa0c8;border-color:#e5c9d7}.dm-home .sd-record:after{background:#8c729b}.dm-home .sd-player-copy strong{color:#e8dce9}.dm-home .sd-player-copy small{color:#b6a0bf;letter-spacing:1.2px}.dm-home .sd-audio-toggle{border-color:#ac8fba55;background:#b496c322;color:#dac0df!important}.dm-home .sd-note{border-color:#cbb1d51f}.dm-home .sd-note small{color:#b39dc3;letter-spacing:2.7px}.dm-home .sd-note strong{color:#f1e1eb;letter-spacing:2px}.dm-home .sd-note p{color:#b6a4bf}.dm-home .sd-collection-title{color:#bba5c6}.dm-home .sd-collection-title span:last-child{color:#dfc5d9}.dm-home .sd-mini-actions button{color:#bba4c7;border-color:#ab8fba40;border-radius:50%;width:29px;height:29px}.dm-home .sd-mini-actions button.sd-found{border-color:#dab6da80;background:#c49fc629;color:#f0cfea}.dm-home .sd-mini-actions button:hover{background:#c49fc638}.dm-home .sd-footer{background:#25243a;border-color:#b899c51c;color:#9886aa}.dm-home .sd-footer button{color:#c1a6cd}
      .dm-home .sd-hotspot-ring{fill:#fff0f3;stroke:#c3a7d0;opacity:.88}.dm-home .sd-hotspot>path{stroke:#9a78aa}.dm-home .sd-hotspot-label rect{fill:#f6e8f3}.dm-home .sd-hotspot-label text{fill:#80618f}.dm-home .sd-hotspot:hover .sd-hotspot-ring{fill:#fff4fc}.dm-home .sd-hotspot>circle:first-child{fill:#e3c3ef}.dm-home .sd-object:hover{filter:brightness(1.13)}
      .dm-home .sd-dialog-backdrop{background:#30253e77;backdrop-filter:blur(12px)}.dm-home .sd-dialog{border-radius:3px;background:linear-gradient(135deg,#faf0e9,#f5e5ed);color:#876682;border-color:#fff6ee;box-shadow:0 25px 90px #261b4533}.dm-home .sd-dialog:before{background:#d8c1e480}.dm-home .sd-dialog .sd-eyebrow{color:#ab88ae}.dm-home .sd-dialog-foot{border-color:#d8bbd6;color:#a386aa}.dm-home .sd-help-row svg{color:#ae8ab4}.dm-home .sd-help-hint{color:#9e83a6}.dm-home .sd-close{color:#ad8cb0}
      .dm-island{animation:dm-float 9s ease-in-out infinite;transform-origin:570px 355px}.dm-cloud-drift{animation:dm-drift 28s ease-in-out infinite alternate}.dm-firefly{animation:dm-glimmer 5s ease-in-out infinite}.dm-shooting-star{animation:dm-shoot 16s linear infinite}.dm-home button:focus-visible,.dm-home input:focus-visible,.dm-home .sd-world:focus-visible{outline-color:#e8c7ef}
      @keyframes dm-float{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}@keyframes dm-drift{from{transform:translateX(-16px)}to{transform:translateX(18px)}}@keyframes dm-glimmer{0%,100%{opacity:.18;transform:translateY(2px)}50%{opacity:.95;transform:translateY(-9px)}}@keyframes dm-shoot{0%,82%,100%{opacity:0;transform:translate(0,0)}84%{opacity:.8}90%{opacity:0;transform:translate(-145px,80px)}}
      @media(max-width:800px){.dm-home .sd-intro{top:24px}.dm-home .sd-intro h1{font-size:24px}.dm-edition{margin-top:13px}.dm-home .sd-nav button{padding:9px 10px}.dm-home .sd-bottom{padding:22px}.dm-home .sd-collection{border-color:#cbb1d51f}.dm-home .sd-caption{font-size:11px}.dm-home .sd-weather{top:134px}.dm-home .sd-intro .sd-eyebrow{font-size:7px}.dm-home .sd-nav{gap:5px}}
      @media(max-width:480px){.dm-home .sd-stage{height:620px}.dm-home .sd-world{top:37px;height:87%}.dm-home .sd-brand-title{font-size:21px;letter-spacing:4px}.dm-home .sd-brand-small{font-size:6px;letter-spacing:1.7px}.dm-home .sd-header{padding:20px 21px}.dm-home .sd-header-note span:first-child{font-size:8px;padding:7px 8px}.dm-home .sd-intro h1{font-size:23px}.dm-home .sd-weather button{padding:9px 11px;font-size:10px}.dm-home .sd-nav button{padding:9px 8px}.dm-home .sd-controls{gap:0;bottom:55px}.dm-home .sd-zoom-value{font-size:8px}.dm-home .sd-note{border-color:#cbb1d51f}.dm-home .sd-mini-actions button{width:27px;height:27px}.dm-home .sd-drag-hint{font-size:8px;letter-spacing:.7px}}
      @keyframes sd-turn{to{transform:rotate(360deg)}}@keyframes sd-steam{0%,100%{opacity:.15;transform:translateY(0)}50%{opacity:.85;transform:translateY(-5px)}}@keyframes sd-drip{0%,100%{opacity:.2}50%{opacity:1}}@keyframes sd-rain{from{transform:translate(0,-40px)}to{transform:translate(-12px,90px)}}@keyframes sd-cloud{from{transform:translateX(-9px)}to{transform:translateX(13px)}}@keyframes sd-spark{0%,100%{opacity:.15}50%{opacity:.8}}@keyframes sd-pulse{0%,100%{opacity:.3;transform:scale(.9)}50%{opacity:.65;transform:scale(1.2)}}
      @media(min-width:1400px){.sd-stage{height:730px}.sd-intro{top:36px}.sd-nav{top:225px}.sd-world{top:18px}.sd-home{min-height:930px}}
      @media(max-width:800px){.sd-header{padding:21px 22px 17px}.sd-header-note{gap:10px}.sd-header-note span:last-child{display:none}.sd-stage{height:630px}.sd-intro{left:23px;top:27px}.sd-intro h1{font-size:23px;letter-spacing:2px}.sd-weather{right:22px;top:120px}.sd-weather button{padding:8px 10px}.sd-nav{top:auto;bottom:96px;left:50%;transform:translateX(-50%);flex-direction:row;gap:5px;white-space:nowrap}.sd-nav button{padding:9px 10px;gap:6px;font-size:10px}.sd-room-index{display:none}.sd-world{top:15px;height:91%}.sd-drag-hint{bottom:153px}.sd-corner{left:23px;bottom:29px}.sd-caption{font-size:11px;max-width:230px;line-height:1.7}.sd-controls{right:22px;bottom:29px}.sd-bottom{grid-template-columns:1fr 1.2fr;padding:22px;gap:20px}.sd-note{border-right:0;padding:0 0 0 20px}.sd-collection{grid-column:1/-1;display:flex;align-items:center;gap:20px;border-top:1px solid #e8dfcc;padding-top:15px}.sd-collection-title{gap:20px}.sd-mini-actions{margin:0;gap:8px}.sd-footer{padding:12px 22px}.sd-footer span:last-child{display:none}.sd-record{flex-basis:50px;height:50px}.sd-player{gap:10px}.sd-player-copy strong{font-size:11px;letter-spacing:1px}.sd-player-copy small{font-size:8px}.sd-angles{display:none}}
      @media(max-width:480px){.sd-brand-title{font-size:21px}.sd-header-note span:first-child{font-size:9px;padding:7px 9px}.sd-logo{width:38px;height:38px}.sd-stage{height:600px}.sd-world{top:22px;height:88%}.sd-intro h1{font-size:22px}.sd-weather{top:120px;right:19px}.sd-nav button{padding:9px 8px}.sd-nav button svg{display:none}.sd-drag-hint{bottom:158px;font-size:9px}.sd-controls{right:16px;bottom:57px;padding:4px;gap:2px}.sd-corner{bottom:19px}.sd-caption{max-width:100%;font-size:11px}.sd-location{display:none}.sd-bottom{grid-template-columns:1fr;padding:18px 22px;gap:18px}.sd-player{max-width:100%}.sd-player-copy{flex:1}.sd-note{padding:0;border:0;border-top:1px solid #e8dfcc;padding-top:16px}.sd-note p{font-size:11px}.sd-collection{gap:12px;flex-wrap:wrap}.sd-collection-title{font-size:9px}.sd-mini-actions{gap:5px}.sd-mini-actions button{width:27px;height:27px}.sd-footer{font-size:7px;letter-spacing:1px}.sd-focus .sd-stage{height:760px}}
      @media(prefers-reduced-motion:reduce){.sd-home *{animation:none!important;transition:none!important}}
    `}</style>
    <header className="sd-header">
      <div className="sd-brand"><div className="sd-logo"><Icon name="home" size={24}/></div><div><div className="sd-brand-title">云朵来信</div><div className="sd-brand-small">A HOME ABOVE THE CLOUDS</div></div></div>
      <div className="sd-header-note"><span>梦境特别篇 · No. 02</span><span>Somewhere between a wish and a dream.</span></div>
    </header>
    <section className="sd-stage" aria-label="可旋转参观的立体复古小家">
      <div className="sd-intro"><div className="sd-eyebrow">SOMEWHERE, SOFTLY DREAMING</div><h1>把家，安放在云上。</h1><p>月亮很近，世界很轻。</p><div className="dm-edition"><span/>一场不急着醒来的梦</div></div>
      <div className="sd-weather" aria-label="天气与时光">{([{id:'sun',label:'玫瑰暮光'},{id:'rain',label:'薄雾听雨'},{id:'night',label:'星河夜色'}] as const).map(w=><button key={w.id} onClick={()=>setWeather(w.id)} aria-pressed={weather===w.id}><Icon name={w.id} size={17}/>{w.label}</button>)}</div>
      <nav className="sd-nav" aria-label="参观房间">{rooms.map((r,i)=><button key={r.id} onClick={()=>goRoom(r.id)} aria-pressed={room===r.id}><Icon name={r.id} size={17}/><span>{r.title}</span><span className="sd-room-index">0{i+1}</span></button>)}</nav>
      <svg className="sd-world" viewBox="0 0 1080 650" role="img" aria-label={`${active.title}，${weather==='sun'?'暖阳':weather==='rain'?'下雨':'夜晚'}。拖动旋转，上下拖动改变俯视角度，方向键也可操作。`} tabIndex={0}
        onPointerDown={(ev:any)=>{ if(ev.target.closest('[data-action]'))return;ev.currentTarget.setPointerCapture(ev.pointerId);ev.currentTarget.dataset.dragX=String(ev.clientX);ev.currentTarget.dataset.dragY=String(ev.clientY); }}
        onPointerMove={(ev:any)=>{const target=ev.currentTarget;if(!target.hasPointerCapture(ev.pointerId))return;const dx=ev.clientX-Number(target.dataset.dragX),dy=ev.clientY-Number(target.dataset.dragY);target.dataset.dragX=String(ev.clientX);target.dataset.dragY=String(ev.clientY);setAngle(v=>(v+dx*.38+360)%360);setElevation(v=>Math.max(12,Math.min(65,v+dy*.17)));}}
        onPointerUp={(ev:any)=>{if(ev.currentTarget.hasPointerCapture(ev.pointerId))ev.currentTarget.releasePointerCapture(ev.pointerId);}}
        onPointerCancel={(ev:any)=>{if(ev.currentTarget.hasPointerCapture(ev.pointerId))ev.currentTarget.releasePointerCapture(ev.pointerId);}}
        onKeyDown={(ev:any)=>{if(ev.key==='ArrowLeft'||ev.key==='ArrowRight'){ev.preventDefault();setAngle(v=>(v+(ev.key==='ArrowLeft'?-8:8)+360)%360);}if(ev.key==='ArrowUp'||ev.key==='ArrowDown'){ev.preventDefault();setElevation(v=>Math.max(12,Math.min(65,v+(ev.key==='ArrowUp'?4:-4))));}if(ev.key==='Home'){ev.preventDefault();goRoom('home');setElevation(29);}}}>
        <defs>
          <radialGradient id="sd-glow"><stop offset="0" stopColor="#fff1be" stopOpacity=".95"/><stop offset=".22" stopColor="#ffd898" stopOpacity=".5"/><stop offset="1" stopColor="#ffccbb" stopOpacity="0"/></radialGradient>
          <radialGradient id="dm-cloud" cx="35%" cy="18%" r="80%"><stop stopColor="#fff8f6"/><stop offset=".45" stopColor={weather==='sun'?'#f6d9e5':'#e5daf3'}/><stop offset="1" stopColor={weather==='sun'?'#d6b4d7':'#a9a0d1'}/></radialGradient>
          <radialGradient id="dm-cloud-front" cx="48%" cy="0%" r="90%"><stop stopColor={weather==='sun'?'#fbe4ee':'#eae2f7'}/><stop offset=".5" stopColor={weather==='sun'?'#eed2e2':'#d7cbee'}/><stop offset="1" stopColor={weather==='sun'?'#d6b4d7':'#a99dcb'}/></radialGradient>
          <radialGradient id="dm-cloud-shadow"><stop stopColor="#9a81b5" stopOpacity=".3"/><stop offset="1" stopColor="#9880b7" stopOpacity="0"/></radialGradient>
          <radialGradient id="dm-aura"><stop stopColor={weather==='sun'?'#fff1df':'#d9b0f1'} stopOpacity=".4"/><stop offset=".5" stopColor="#dabbe9" stopOpacity=".1"/><stop offset="1" stopColor="#ba9add" stopOpacity="0"/></radialGradient>
          <linearGradient id="dm-moon" x1="10%" y1="0%" x2="85%" y2="100%"><stop stopColor="#fff9de"/><stop offset="1" stopColor="#f5d2bc"/></linearGradient>
          <filter id="dm-bloom" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="6"/><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter>
          <filter id="dm-clay" x="-10%" y="-10%" width="120%" height="130%"><feDropShadow dx="0" dy="9" stdDeviation="7" floodColor="#614467" floodOpacity=".18"/></filter>
          {materials.map(color=><linearGradient key={color} id={`dm-m-${color.slice(1)}`} x1="0%" y1="0%" x2="85%" y2="100%"><stop stopColor={tint(dreamColor(color),1.06)}/><stop offset=".48" stopColor={dreamColor(color)}/><stop offset="1" stopColor={tint(dreamColor(color),.93)}/></linearGradient>)}
          {materials.map(color=><radialGradient key={color} id={`dm-b-${color.slice(1)}`} cx="30%" cy="20%" r="80%"><stop stopColor={tint(dreamColor(color),1.12)}/><stop offset=".42" stopColor={dreamColor(color)}/><stop offset="1" stopColor={tint(dreamColor(color),.87)}/></radialGradient>)}
        </defs>
        <g pointerEvents="none" aria-hidden="true">
          <ellipse cx="652" cy="235" rx="455" ry="350" fill="url(#dm-aura)"/>
          <ellipse cx="597" cy="307" rx="451" ry="173" fill="none" stroke="#f2deed" strokeWidth=".8" opacity=".12" transform="rotate(-22 597 307)"/>
          <ellipse cx="597" cy="307" rx="461" ry="181" fill="none" stroke="#f2deed" strokeWidth=".4" opacity=".13" transform="rotate(-22 597 307)"/>
          {weather==='sun'?<g><circle cx="843" cy="99" r="52" fill="url(#dm-moon)" opacity=".93"/><circle cx="843" cy="99" r="90" fill="url(#sd-glow)" opacity=".45"/></g>:<g transform="translate(837 100)"><circle r="108" fill="url(#sd-glow)" opacity=".2"/><path d="M28 -46 A55 55 0 1 0 28 46 A45 45 0 0 1 28 -46Z" fill="url(#dm-moon)" filter="url(#dm-bloom)"/><path d="m68-20 2 7 7 2-7 2-2 7-2-7-7-2 7-2Z" fill="#ffedcc"/><path d="m-58 43 2 5 5 2-5 2-2 5-2-5-5-2 5-2Z" fill="#ffedcc"/></g>}
          {Array.from({length:68},(_,i)=>{const x=31+(i*157)%1020,y=18+(i*79)%493;return i%7===0?<path key={i} d={`M${x} ${y-4}q0 4 4 4-4 0-4 4 0-4-4-4 4 0 4-4`} fill="#fff1d3" opacity=".68" className="sd-sparkle" style={{animationDelay:`-${i*.31}s`}}/>:<circle key={i} cx={x} cy={y} r={i%3===0?1.4:.7} fill="#f5e8f9" opacity=".45" className="sd-sparkle" style={{animationDelay:`-${i*.31}s`}}/>;})}
          <g className="sd-cloud"><DreamCloud x={103} y={270} size={1.25} opacity={.65}/><DreamCloud x={974} y={272} size={.87} opacity={.72}/><DreamCloud x={700} y={92} size={.52} opacity={.55}/><DreamCloud x={250} y={115} size={.32} opacity={.27}/></g>
          <g className="dm-cloud-drift"><DreamCloud x={32} y={490} size={1.4} opacity={.35}/><DreamCloud x={973} y={487} size={1.7} opacity={.47}/><DreamCloud x={506} y={588} size={2.5} opacity={.26}/></g>
          <path className="dm-shooting-star" d="m918 157-83 47" stroke="#f9e7f5" strokeWidth="1.2" strokeLinecap="round" opacity="0"/>
        </g>
        <g className="dm-island">
        <g pointerEvents="none" className="dm-cloud-foundation">{[[-215,-57,-148,1.08],[-295,-45,95,1.07],[1,-61,-67,1.82],[224,-53,-110,1.14],[287,-52,79,1.05],[-189,-60,210,1.08],[-41,-61,228,1.08],[132,-58,230,1.07],[260,-52,229,.92]].map((c,i)=>{const [x,y]=projection([c[0],c[1],c[2]]);return <DreamCloud key={i} x={x} y={y} size={c[3]*scale}/>;})}</g>
        <g aria-hidden="true" filter="url(#dm-clay)">{shapes.map((s,i)=>{
          const common={key:i,fill:material(s.fill),opacity:s.opacity??1,stroke:s.stroke?dreamColor(s.stroke):undefined,strokeWidth:s.width??.5,strokeLinejoin:'round' as const,className:[s.cls,s.action?'sd-object':''].filter(Boolean).join(' '),'data-action':s.action,onClick:s.action?()=>interact(s.action!):undefined};
          if(s.points) return <polygon {...common} points={s.points.map(p=>projection(p).map(n=>n.toFixed(2)).join(',')).join(' ')} stroke={s.stroke?dreamColor(s.stroke):dreamColor(s.fill)}/>;
          const [x,y]=projection(s.center!);return <ellipse {...common} fill={s.fill.startsWith('#')?`url(#dm-b-${s.fill.slice(1)})`:s.fill} cx={x} cy={y} rx={(s.radius??1)*scale} ry={(s.ry??s.radius??1)*scale}/>;
        })}</g>
        {world.lamp&&<g pointerEvents="none" className="dm-light-pools">{([[-214,62,-84],[-112,52,22],[221,48,98]] as V[]).map((p,i)=>{const [x,y]=projection(p);return <ellipse key={i} cx={x} cy={y} rx={86*scale} ry={52*scale} fill="url(#sd-glow)" opacity=".17"/>;})}</g>}
        <g pointerEvents="none" className="dm-front-mist">{[[-211,-54,286,.49],[-55,-62,293,.56],[97,-55,293,.47],[253,-49,285,.44]].map((c,i)=>{const [x,y]=projection([c[0],c[1],c[2]]);return <DreamCloud key={i} x={x} y={y} size={c[3]*scale} opacity={.86}/>;})}</g>
        {stardust&&<g className="dm-fireflies" pointerEvents="none">{Array.from({length:28},(_,i)=>{const [x,y]=projection([-292+(i*83)%590,18+(i*37)%176,-153+(i*97)%458]);return <g key={i} className="dm-firefly" style={{animationDelay:`-${i*.39}s`,animationDuration:`${4+i%4}s`}}><circle cx={x} cy={y} r="9" fill="url(#sd-glow)"/><circle cx={x} cy={y} r="1.35" fill={i%3?'#fff0b3':'#eec7f6'}/></g>;})}</g>}
        {weather==='rain'&&<g opacity=".35" pointerEvents="none">{Array.from({length:48},(_,i)=><line key={i} x1={40+(i*149)%1020} y1={(i*97)%555} x2={34+(i*149)%1020} y2={(i*97)%555+22} stroke="#e8f5e9" strokeWidth="1.1" className="sd-rain-line" style={{animationDelay:`-${i*.09}s`}}/>)}</g>}
        {hotspots.map(h=>{const [x,y]=projection(h.p);if(x<160||x>970||y<90||y>540)return null;return <g key={h.id} className="sd-hotspot" data-action={h.id} transform={`translate(${x},${y})`} role="button" tabIndex={0} aria-label={h.label} onClick={()=>interact(h.id)} onKeyDown={(ev:any)=>{if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();ev.stopPropagation();interact(h.id);}}}><circle r="16" fill="#f9efd5" opacity=".3" className="sd-pulse"/><circle className="sd-hotspot-ring" r="10" fill="#fdf8e9" stroke="#a5ac8b" strokeWidth="1"/><path d={visited.includes(h.id)?'m-4 0 3 3 5-6':'M-3 0h6M0-3v6'} stroke="#819078" strokeWidth="1.3" fill="none" strokeLinecap="round"/><g className="sd-hotspot-label"><rect x="-45" y="-39" width="90" height="22" rx="11" fill="#fcf6e7"/><text textAnchor="middle" y="-24" fontSize="10" fill="#7f836a" fontFamily="Microsoft YaHei,sans-serif">{h.label}</text></g></g>;})}
        </g>
      </svg>
      <div className="sd-drag-hint"><Icon name="rotate" size={13}/>拖动环视 · 点击小圆点，发现生活的小事</div>
      <div className="sd-corner"><div className="sd-location">{active.en} / ABOVE THE CLOUDS</div><div className="sd-caption">{active.subtitle}</div><div className="sd-angles"><span>环视</span><input aria-label="旋转视角" type="range" min="0" max="360" value={(angle+360)%360} onChange={(ev:any)=>setAngle(Number(ev.target.value))}/></div></div>
      <div className="sd-controls" aria-label="视角控制"><button title="缩小" aria-label="缩小" onClick={()=>setZoom(v=>Math.max(.65,+(v-.15).toFixed(2)))}>−</button><span className="sd-zoom-value">{Math.round(zoom*100)}%</span><button title="放大" aria-label="放大" onClick={()=>setZoom(v=>Math.min(2.5,+(v+.15).toFixed(2)))}>+</button><span className="sd-control-sep"/><button title="梦境微光" aria-label="梦境微光" aria-pressed={stardust} onClick={()=>setStardust(!stardust)}><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4"><path d="M12 3c0 6-3 9-9 9 6 0 9 3 9 9 0-6 3-9 9-9-6 0-9-3-9-9Z"/></svg></button><button title="回到全景" aria-label="回到全景" onClick={()=>{goRoom('home');setElevation(29);}}><Icon name="reset" size={16}/></button><button title={focus?'退出沉浸':'沉浸参观'} aria-label={focus?'退出沉浸':'沉浸参观'} aria-pressed={focus} onClick={()=>setFocus(!focus)}><Icon name="expand" size={16}/></button></div>
    </section>
    <section className="sd-bottom" aria-label="音乐与家的小事">
      <div className="sd-player"><button className={`sd-record${actualMusic?' sd-spinning':''}`} onClick={()=>interact('record')} aria-label={actualMusic?'暂停唱片':'播放原创唱片'} title="播放 / 暂停原创轻音乐"/><div className="sd-player-copy"><strong>云上的晚安八音盒。</strong><small>{audioError?'浏览器暂不支持音频':actualMusic?'NOW PLAYING · 原创八音盒':'DREAM TAPE · 星星慢慢睡'}</small></div><button className="sd-audio-toggle" onClick={()=>interact('record')} aria-label={actualMusic?'暂停音乐':'播放音乐'} aria-pressed={actualMusic}>{actualMusic?<svg width="12" height="13" viewBox="0 0 12 13"><path d="M3 2v9m6-9v9" stroke="currentColor" strokeWidth="2.5"/></svg>:<svg width="13" height="13" viewBox="0 0 13 13"><path d="m4 2 7 4.5L4 11Z" fill="currentColor"/></svg>}</button></div>
      <div className="sd-note" aria-live="polite"><small>A SMALL MOMENT</small><strong>{n.title}</strong><p>{note==='letter'?'那年夏天的心事，藏在床头的一页信纸里。':n.text}</p></div>
      <div className="sd-collection"><div className="sd-collection-title"><span>收集家的小温柔</span><span>{visited.length} / 7</span></div><div className="sd-mini-actions">{[{id:'lamp',title:'开关暖灯'},{id:'tea',title:'泡茶 / 收茶'},{id:'tv',title:'开关电视'},{id:'flowers',title:'浇花'},{id:'letter',title:'读旧信'},{id:'cat',title:'摸摸猫咪'},{id:'record',title:'播放 / 暂停音乐'}].map(h=><button key={h.id} title={h.title} aria-label={h.title} onClick={()=>interact(h.id)} className={visited.includes(h.id)?'sd-found':''}><Icon name={h.id==='record'?'music':h.id} size={15}/></button>)}</div></div>
    </section>
    <footer className="sd-footer"><span>云朵来信 · 原创梦境微缩小家 · DREAM EDITION</span><button onClick={()=>setHelp(true)}>参观小贴士 ↗</button><span>May your dreams be softer than the clouds.</span></footer>
    {(world.letter||help)&&<div className="sd-dialog-backdrop" onClick={()=>{setWorld({...world,letter:false});setHelp(false);}}><section className="sd-dialog" role="dialog" aria-modal="true" aria-label={help?'参观小贴士':'一封没有寄出的信'} onClick={(ev:any)=>ev.stopPropagation()} onKeyDown={(ev:any)=>{if(ev.key==='Escape'){setHelp(false);setWorld({...world,letter:false});}if(ev.key==='Tab'){ev.preventDefault();ev.currentTarget.querySelector('button')?.focus();}}}><button autoFocus className="sd-close" aria-label="关闭" onClick={()=>{setWorld({...world,letter:false});setHelp(false);}}>×</button>{help?<><div className="sd-eyebrow">WELCOME, TAKE YOUR TIME</div><h2>不赶时间，慢慢逛。</h2><div className="sd-help-row"><Icon name="rotate"/>左右拖动环视，上下拖动改变俯视角度。<br/>也可以聚焦场景后使用方向键。</div><div className="sd-help-row"><Icon name="home"/>点击房间名称靠近参观，使用 + / − 调整距离。<br/>小圆点与下方图标都可以互动。</div><div className="sd-help-row"><Icon name="music"/>唱片需点击播放；支持暂停，不会自动出声。</div><div className="sd-help-row"><Icon name="sun"/>切换晴、雨、夜，看看同一个家的不同心情。</div><p className="sd-help-hint">这是可旋转的立体微缩场景，以房间特写方式参观；并非第一人称行走游戏。旋转到背面时，遮挡视线的外墙会自动隐藏。</p></>:<><div className="sd-eyebrow">A LETTER FROM THE SUMMER OF 1998</div><h2>{notes.letter.title}</h2><p>{notes.letter.text}</p></>}<div className="sd-dialog-foot">愿平凡的每一天，都有一点点喜欢。</div></section></div>}
  </main>;
}
