// Raio do Raigeki baseado na animação "Raigeki – Raio realista" enviada.
// Canvas transparente, cinco impactos sequenciais, raio zigue-zague com ramificações,
// núcleo branco/amarelo, halo vermelho/laranja, escurecimento, clarões e faíscas.

export const STRIKE_DELAY_MS = 300;
export const STRIKE_INTERVAL_MS = 380;
export const STRIKE_DURATION_MS = 560;
export const DESIGN_TARGET_SPACING = 124.5;

type Ctx = CanvasRenderingContext2D;
type Point = [number, number];
interface Target { x: number; y: number }
interface Branch { pts: Point[]; w: number; from: number }
interface Strike {
  t: Target; i: number; t0: number; hit: boolean; gen: number; pulse: number;
  base: Point[] | null; main: Point[] | null; br: Branch[];
}
interface Particle { x: number; y: number; vx: number; vy: number; t0: number; life: number }
interface Ring { x: number; y: number; t0: number }
interface Glow extends Ring { rot: number }
interface Layer { canvas: HTMLCanvasElement; ctx: Ctx; owner: Strike | null; gen: number; prog: number; x: number; y: number; w: number; h: number }

const BOLT_MARGIN = 70;
export interface RaigekiOptions {
  width: number; height: number; scale: number; targets: Target[];
  onStrike?: (index: number) => void;
}
type Options = RaigekiOptions & {
  startY: number; interval: number; growTime: number; duration: number;
  flash: number; dim: number;
};

export class RaigekiLightning {
  private o: Options;
  private blur: number;
  private ctx: Ctx;
  private canvas: HTMLCanvasElement;
  private layers: Layer[] = [];
  private strikes: Strike[] = [];
  private parts: Particle[] = [];
  private rings: Ring[] = [];
  private glows: Glow[] = [];
  private flashA = 0;
  private last = 0;
  private raf = 0;

  constructor(canvas: HTMLCanvasElement, o: RaigekiOptions) {
    this.o = { startY: -300, interval: STRIKE_INTERVAL_MS, growTime: 80, duration: STRIKE_DURATION_MS, flash: .24, dim: .10, ...o };
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const k = dpr * o.scale;
    this.blur = k;
    canvas.width = Math.round(o.width * k);
    canvas.height = Math.round(o.height * k);
    this.ctx = canvas.getContext('2d')!;
    this.ctx.setTransform(k, 0, 0, k, 0, 0);
    this.canvas = canvas;
  }

  private reset() {
    this.strikes = []; this.parts = []; this.rings = []; this.glows = [];
    this.flashA = 0; this.layers = [];
  }
  stop() {
    cancelAnimationFrame(this.raf);
    this.reset();
    this.ctx.clearRect(0, 0, this.o.width, this.o.height);
  }
  private R(a: number, b: number) { return a + Math.random() * (b - a); }

  private zigzag(x0: number, y0: number, x1: number, y1: number): Point[] {
    const n = Math.max(6, Math.round((y1 - y0) / 70));
    const vertices: Point[] = [[x0, y0]];
    let sign = Math.random() < .5 ? -1 : 1;
    for (let i = 1; i < n; i++) {
      vertices.push([x0 + sign * this.R(24, 40), y0 + (y1 - y0) * (i / n) + this.R(-9, 9)]);
      sign = -sign;
    }
    vertices.push([x1, y1]);
    const lerp = (a: Point, b: Point, t: number): Point => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    const toward = (a: Point, b: Point) => lerp(a, b, Math.min(.45, 16 / (Math.hypot(b[0] - a[0], b[1] - a[1]) || 1)));
    const points: Point[] = [vertices[0]];
    const seg = (a: Point, b: Point) => { for (let k = 1; k <= 14; k++) points.push(lerp(a, b, k / 14)); };
    let start = vertices[0];
    for (let i = 1; i < vertices.length - 1; i++) {
      const a = toward(vertices[i], vertices[i - 1]), b = toward(vertices[i], vertices[i + 1]);
      seg(start, a);
      for (let k = 1; k <= 10; k++) {
        const t = k / 10, u = 1 - t;
        points.push([u*u*a[0] + 2*u*t*vertices[i][0] + t*t*b[0], u*u*a[1] + 2*u*t*vertices[i][1] + t*t*b[1]]);
      }
      start = b;
    }
    seg(start, vertices[vertices.length - 1]);
    return points;
  }

  private strand(P: Point[], a: number, b: number, dir: number, bulge: number, w: number): Branch {
    const p = P[a], q = P[b], path = this.zigzag(p[0], p[1], q[0], q[1]), m = path.length - 1;
    const pts = path.map((pt, i): Point => [Math.max(10, Math.min(this.o.width - 10, pt[0] + dir * bulge * Math.sin(Math.PI * i / m))), pt[1]]);
    pts[0] = [p[0], p[1]]; pts[m] = [q[0], q[1]];
    return { pts, w, from: b };
  }

  private loop(P: Point[], startIndex: number, endIndex: number): Branch {
    const p = P[startIndex], q = P[endIndex], dir = Math.random() < .5 ? -1 : 1, bulge = this.R(28, 60);
    const at = (k: number): Point => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];
    const m1 = at(.35), m2 = at(.7);
    const clamp = (x: number) => Math.max(10, Math.min(this.o.width - 10, x));
    const vertices: Point[] = [[p[0], p[1]], [clamp(m1[0] + dir * bulge), m1[1]], [clamp(m2[0] + dir * bulge * .45), m2[1]], [q[0], q[1]]];
    const pts: Point[] = [vertices[0]];
    const lerp = (a: Point, b: Point, t: number): Point => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    const toward = (a: Point, b: Point) => lerp(a, b, Math.min(.45, 8 / (Math.hypot(b[0]-a[0], b[1]-a[1]) || 1)));
    const seg = (a: Point, b: Point) => { for (let k=1;k<=5;k++) pts.push(lerp(a,b,k/5)); };
    let start = vertices[0];
    for (let i=1;i<vertices.length-1;i++) {
      const cornerA=toward(vertices[i],vertices[i-1]), cornerB=toward(vertices[i],vertices[i+1]); seg(start,cornerA);
      for(let k=1;k<=6;k++){const t=k/6,u=1-t;pts.push([u*u*cornerA[0]+2*u*t*vertices[i][0]+t*t*cornerB[0],u*u*cornerA[1]+2*u*t*vertices[i][1]+t*t*cornerB[1]]);}
      start=cornerB;
    }
    seg(start,vertices[vertices.length-1]);
    return { pts, w: .95, from: endIndex };
  }

  private build(s: Strike) {
    const { x, y } = s.t;
    if (!s.base) s.base = this.zigzag(x, this.o.startY, x, y);
    const last = s.base.length - 1;
    s.main = s.base;
    s.br = [];
    const first = Math.max(0, s.main.findIndex(p => p[1] >= 30));
    const side = Math.random() < .5 ? -1 : 1;
    s.br.push(this.strand(s.main, first, last, side, this.R(34,52), 1.1));
    s.br.push(this.strand(s.main, first, last, -side, this.R(30,46), .55));
    const count = 2 + Math.floor(this.R(1, 3));
    for (let i=0;i<count;i++) {
      const a=Math.floor(this.R(.18,.72)*last), b=Math.min(last-3,a+Math.floor(this.R(10,24)));
      if(b>a+2) s.br.push(this.loop(s.main,a,b));
    }
  }

  private sub(P: Point[], end: number): Point[] {
    const f=Math.floor(end), out=P.slice(0,f+1);
    if(f<P.length-1){const a=P[f],b=P[f+1],r=end-f;out.push([a[0]+(b[0]-a[0])*r,a[1]+(b[1]-a[1])*r]);}
    return out;
  }
  private path(c: Ctx, P: Point[]) {
    c.beginPath(); P.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1])); c.stroke();
  }
  private taper(c: Ctx, P: Point[], n: number, w0: number, w1: number, color: string) {
    c.strokeStyle=color;
    for(let i=0;i<P.length-1;i+=4){c.lineWidth=w0+(w1-w0)*(i/n);c.beginPath();c.moveTo(P[i][0],P[i][1]);for(let j=i+1;j<=Math.min(i+4,P.length-1);j++)c.lineTo(P[j][0],P[j][1]);c.stroke();}
  }
  private drawFork(c: Ctx, b: Branch, end: number, layer: number) {
    if(end<b.from)return;
    const wb=7*b.w;
    if(layer===0){c.shadowBlur=14*this.blur;c.strokeStyle='rgba(205,40,15,.55)';c.lineWidth=wb*1.8;this.path(c,b.pts);c.shadowBlur=0;}
    else if(layer===1){c.strokeStyle='#ffb52e';c.lineWidth=wb;this.path(c,b.pts);}
    else{c.strokeStyle='#fff4d2';c.lineWidth=Math.max(1.2,wb*.42);this.path(c,b.pts);}
  }
  private layerFor(s: Strike): Layer {
    const i=s.i%2; let layer=this.layers[i];
    if(!layer){const canvas=document.createElement('canvas');layer=this.layers[i]={canvas,ctx:canvas.getContext('2d')!,owner:null,gen:0,prog:0,x:0,y:0,w:0,h:0};}
    return layer;
  }
  private renderBolt(layer: Layer,s: Strike,prog: number) {
    layer.owner=s;layer.gen=s.gen;layer.prog=prog;
    const main=s.main!,k=this.blur;let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;
    for(const P of [main,...s.br.map(b=>b.pts)])for(const [x,y] of P){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);}
    layer.x=Math.max(0,Math.floor((x0-BOLT_MARGIN)*k));layer.y=Math.max(0,Math.floor((y0-BOLT_MARGIN)*k));
    layer.w=Math.max(0,Math.min(this.canvas.width,Math.ceil((x1+BOLT_MARGIN)*k))-layer.x);
    layer.h=Math.max(0,Math.min(this.canvas.height,Math.ceil((y1+BOLT_MARGIN)*k))-layer.y);
    if(layer.canvas.width<layer.w)layer.canvas.width=layer.w;if(layer.canvas.height<layer.h)layer.canvas.height=layer.h;
    const c=layer.ctx;c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,layer.canvas.width,layer.canvas.height);c.setTransform(k,0,0,k,-layer.x,-layer.y);
    c.lineCap='round';c.lineJoin='round';c.shadowColor='#ff5a00';
    const n=main.length-1,end=prog*n,M=this.sub(main,end);
    c.shadowBlur=40*this.blur;c.strokeStyle='rgba(205,35,20,.75)';c.lineWidth=28;this.path(c,M);c.shadowBlur=0;
    for(const b of s.br)this.drawFork(c,b,end,0);
    c.shadowColor='#ff8a00';c.shadowBlur=18*this.blur;c.strokeStyle='rgba(255,140,25,.95)';c.lineWidth=19;this.path(c,M);c.shadowBlur=0;
    this.taper(c,M,n,18,8.5,'#ffd23f');for(const b of s.br)this.drawFork(c,b,end,1);
    this.taper(c,M,n,11,4.5,'#fff6dc');for(const b of s.br)this.drawFork(c,b,end,2);
  }
  private drawBolt(s: Strike,prog: number,alpha: number) {
    const layer=this.layerFor(s);
    if(layer.owner!==s||layer.gen!==s.gen||layer.prog!==prog)this.renderBolt(layer,s,prog);
    if(alpha<=0||!layer.w||!layer.h)return;
    const c=this.ctx;c.save();c.setTransform(1,0,0,1,0,0);c.globalCompositeOperation='lighter';c.globalAlpha=alpha;
    c.drawImage(layer.canvas,0,0,layer.w,layer.h,layer.x,layer.y,layer.w,layer.h);c.restore();
  }
  private impact(s: Strike,now: number) {
    const {x,y}=s.t;this.glows.push({x,y,t0:now,rot:Math.random()*6});this.rings.push({x,y,t0:now});
    for(let i=0;i<44;i++){const a=-Math.PI*this.R(.02,.98),v=this.R(200,520);this.parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,t0:now,life:this.R(300,650)});}
    this.flashA=Math.max(this.flashA,this.o.flash);this.o.onStrike?.(s.i);
  }

  play() {
    this.reset();const now=performance.now();
    this.strikes=this.o.targets.map((t,i)=>({t,i,t0:now+STRIKE_DELAY_MS+i*this.o.interval,hit:false,gen:0,pulse:1,base:null,main:null,br:[]}));
    this.last=now;this.raf=requestAnimationFrame(n=>this.frame(n));
  }
  private frame(now: number) {
    const c=this.ctx,o=this.o,W=o.width,H=o.height,dt=Math.max(0,Math.min(.05,(now-this.last)/1000));this.last=now;
    c.clearRect(0,0,W,H);
    const first=this.strikes[0].t0,end=this.strikes[this.strikes.length-1].t0+o.duration;
    const dimA=o.dim*Math.min(1,Math.max(0,(now-first+200)/200))*Math.min(1,Math.max(0,(end+300-now)/300));
    if(dimA>0){c.fillStyle=`rgba(4,8,38,${dimA})`;c.fillRect(0,0,W,H);}
    for(const s of this.strikes){
      const t=now-s.t0;if(t<0||t>o.duration)continue;
      const prog=Math.min(1,t/o.growTime);
      if(!s.main){this.build(s);s.gen=now;}
      else if(prog>=1&&now-s.gen>55){this.build(s);s.gen=now;s.pulse=t<320&&Math.random()<.35?this.R(.35,.6):1;}
      if(!s.hit&&prog>=1){s.hit=true;this.impact(s,now);}
      const fade=Math.max(0,1-t/o.duration),x=s.t.x;
      c.globalCompositeOperation='lighter';
      const gx=c.createLinearGradient(x-170,0,x+170,0),ca=.26*fade*prog;
      gx.addColorStop(0,'rgba(40,80,255,0)');gx.addColorStop(.38,`rgba(70,110,255,${ca*.8})`);gx.addColorStop(.5,`rgba(255,170,70,${ca})`);gx.addColorStop(.62,`rgba(70,110,255,${ca*.8})`);gx.addColorStop(1,'rgba(40,80,255,0)');
      c.fillStyle=gx;c.fillRect(x-170,0,340,H);
      const og=c.createRadialGradient(x,o.startY,0,x,o.startY,110);og.addColorStop(0,'rgba(255,245,220,.9)');og.addColorStop(1,'rgba(255,110,20,0)');
      c.fillStyle=og;c.globalAlpha=fade;c.beginPath();c.arc(x,o.startY,110,0,7);c.fill();c.globalAlpha=1;c.globalCompositeOperation='source-over';
      const fs=300,a=(t<fs?1:1-(t-fs)/(o.duration-fs))*(t<320?s.pulse:1);this.drawBolt(s,prog,Math.max(0,a));
    }
    c.globalCompositeOperation='lighter';
    this.glows=this.glows.filter(g=>now-g.t0<520);
    for(const g of this.glows){const k=(now-g.t0)/520,r=80+190*k,a=Math.pow(1-k,.7),gr=c.createRadialGradient(g.x,g.y,0,g.x,g.y,r);
      gr.addColorStop(0,`rgba(255,255,245,${a})`);gr.addColorStop(.3,`rgba(255,215,100,${a*.85})`);gr.addColorStop(.6,`rgba(255,110,20,${a*.5})`);gr.addColorStop(1,'rgba(220,40,0,0)');
      c.fillStyle=gr;c.beginPath();c.arc(g.x,g.y,r,0,7);c.fill();c.strokeStyle=`rgba(255,220,120,${a})`;c.lineCap='round';
      const L=200*(1-Math.pow(1-k,3));for(let i=0;i<10;i++){const ang=g.rot+i*Math.PI/5+(i%2?.12:0),len=L*(i%2?.6:1);c.lineWidth=7*a+1.5;c.beginPath();c.moveTo(g.x,g.y);c.lineTo(g.x+Math.cos(ang)*len,g.y+Math.sin(ang)*len*.75);c.stroke();}
    }
    this.rings=this.rings.filter(r=>now-r.t0<480);
    for(const r of this.rings){const k=(now-r.t0)/480,rad=14+160*k;c.strokeStyle=`rgba(255,150,40,${1-k})`;c.lineWidth=2+6*(1-k);c.beginPath();c.ellipse(r.x,r.y+14,rad,rad*.32,0,0,7);c.stroke();}
    this.parts=this.parts.filter(p=>now-p.t0<p.life);c.lineCap='round';
    for(const p of this.parts){const k=(now-p.t0)/p.life;p.vy+=950*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;c.strokeStyle=`rgba(255,190,70,${1-k})`;c.lineWidth=2.6*(1-k)+.6;c.beginPath();c.moveTo(p.x,p.y);c.lineTo(p.x-p.vx*.035,p.y-p.vy*.035);c.stroke();}
    if(this.flashA>0){c.fillStyle=`rgba(255,250,205,${this.flashA})`;c.fillRect(0,0,W,H);this.flashA=Math.max(0,this.flashA-dt*6);}
    c.globalCompositeOperation='source-over';
    if(now>end+300&&!this.parts.length&&!this.glows.length&&!this.rings.length&&this.flashA<=0){c.clearRect(0,0,W,H);return;}
    this.raf=requestAnimationFrame(n=>this.frame(n));
  }
}
