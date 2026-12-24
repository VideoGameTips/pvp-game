// 🎨 HOW THE WRAPS ARE PAINTED: each draws one square tile of N pixels that repeats without a seam. Fetched with the guns (packs.js).
//
//   pattern(g, N, c, r, look)     g: the canvas, c: the wrap's colours, r(): its own random numbers, always the same ones, look: its row
//
// Which wrap wears which pattern, in what colours and with what finish: WS_LOOKS in game.js, and collection-wraps.js for the designer wraps.

// Draw the same thing nine times, one tile apart each way, so whatever pokes past an edge comes back in on the other
// side and the texture repeats without a seam.
function _wsTile(g, N, fn) { for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) { g.save(); g.translate(ox, oy); fn(); g.restore(); } }
function _wsLine(g, points, color, width, close = false) {
  g.beginPath();
  points.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y));
  if (close) g.closePath();
  g.strokeStyle = color; g.lineWidth = width; g.stroke();
}
function _wsClayCells(N, r) {
  const step = N / 8, sites = [];
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) sites.push([(x + .14 + .72 * r()) * step, (y + .14 + .72 * r()) * step]);
  const neighbors = [-N, 0, N].flatMap(dx => [-N, 0, N].flatMap(dy => sites.map(([x,y]) => [x+dx,y+dy])));
  // Clip each cell against its neighbors' bisectors, including across the repeat.
  return sites.map(([x,y]) => {
    let poly = [[x-step*2,y-step*2],[x+step*2,y-step*2],[x+step*2,y+step*2],[x-step*2,y+step*2]];
    for (const [a,b] of neighbors) {
      const dx=a-x, dy=b-y, d=dx*dx+dy*dy;
      if (!d || d>16*step*step) continue;
      const cut = ([u,v]) => (u-x)*dx+(v-y)*dy-d/2;
      poly=poly.flatMap((p,i) => {
        const q=poly[(i+1)%poly.length], f=cut(p), h=cut(q);
        const out=f<=0?[p]:[];
        if ((f<=0)!==(h<=0)) { const t=f/(f-h); out.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t]); }
        return out;
      });
    }
    return poly.flatMap(([a,b],i) => {
      const [x1,y1] = poly[(i+1)%poly.length];
      return [[a,b], [(a+x1)/2+Math.sin((a+x1)*Math.PI/N*2)*2, (b+y1)/2+Math.cos((b+y1)*Math.PI/N*2)*2]];
    });
  });
}
Object.assign(WS_PATTERNS, {
  oilFilm(g, N, c) {
    const img=g.createImageData(N,N), tau=2*Math.PI, shades=c.map(s=>parseInt(s.slice(1),16));
    for(let y=0;y<N;y++) for(let x=0;x<N;x++){
      const u=x/N*tau,v=y/N*tau;
      const f=Math.sin(u+1.6*Math.sin(v))+.48*Math.cos(v*2-u)+.25*Math.sin(u*3+v);
      const band=(f*3.45+20)%shades.length, k=Math.floor(band), mix=band-k;
      const ink=.12+.76*Math.pow(Math.max(0,Math.cos(f*5.1+.4)),2);
      const j=(y*N+x)*4;
      for(let t=0;t<3;t++){
        const shift=(2-t)*8,a=(shades[k]>>shift)&255,b=(shades[(k+1)%shades.length]>>shift)&255;
        img.data[j+t]=7+(a+(b-a)*mix)*ink;
      }
      img.data[j+3]=255;
    }
    g.putImageData(img,0,0);
  },
  porcelainInk(g,N,c) {
    g.fillStyle=c[0];g.fillRect(0,0,N,N);
    for(const y of [5,10,N-10,N-5]) _wsLine(g,[[0,y],[N,y]],y===10||y===N-10?c[2]:c[1],1);
    g.save();g.translate(N/2,N/2);
    const body=[];
    for(let i=0;i<=48;i++){
      const a=i/48*Math.PI*2.15,r=68-i*.93;
      body.push([Math.cos(a)*r,Math.sin(a)*r]);
    }
    _wsLine(g,body,c[1],10);
    _wsLine(g,body,c[3],3.5);
    for(let i=2;i<45;i+=2){
      const [x,y]=body[i], [a,b]=body[i+1];
      g.save();g.translate(x,y);g.rotate(Math.atan2(b-y,a-x));g.strokeStyle=c[0];g.lineWidth=.9;
      g.beginPath();g.arc(0,0,3.5,-1.15,1.15);g.stroke();g.restore();
      if(i%10===2){_wsLine(g,[[x,y],[x+12,y+10],[x+21,y+4],[x+23,y-2]],c[1],2);_wsLine(g,[[x+17,y+6],[x+24,y+11]],c[1],1.3);}
    }
    const [hx,hy]=body[0];
    g.fillStyle=c[1];g.beginPath();g.moveTo(hx-8,hy+9);g.lineTo(hx-3,hy-14);g.lineTo(hx+3,hy-7);g.lineTo(hx+17,hy-8);g.lineTo(hx+26,hy-15);g.lineTo(hx+28,hy-6);g.lineTo(hx+14,hy+3);g.closePath();g.fill();
    g.fillStyle=c[0];g.fillRect(hx+7,hy-6,3,2);
    for(const [x,y] of [[-89,-79],[76,-74],[-90,65],[79,69],[-27,-91],[17,84]]){
      g.save();g.translate(x,y);
      _wsLine(g,[[0,0],[-10,16],[-23,22]],c[1],1.4);
      for(let i=0;i<5;i++){g.rotate(Math.PI*.4);g.fillStyle=c[3];g.strokeStyle=c[1];g.lineWidth=1;g.beginPath();g.ellipse(0,8,4,7,0,0,7);g.fill();g.stroke();}
      g.fillStyle=c[2];g.beginPath();g.arc(0,0,2.4,0,7);g.fill();g.restore();
    }
    g.restore();
  },
  terrainInk(g,N,c) {
    g.fillStyle=c[0];g.fillRect(0,0,N,N);
    // Periodic, warped isolines keep the copper index lines aligned at the tile seams.
    for(let i=-48;i<144;i++){
      const pts=[];
      for(let x=0;x<=N;x+=2){
        const u=x/N*Math.PI*2, v=i/96*Math.PI*2;
        pts.push([x,i*N/96+17*Math.sin(u+v)+6*Math.sin(u*2-v*2)+3*Math.cos(u*3+v*3)]);
      }
      _wsLine(g,pts,i%12===0?c[2]:c[1],i%12===0?1.05:.47);
    }
  },
  securityFoil(g,N,c,r) {
    const grad=g.createLinearGradient(0,0,N,N);
    c.forEach((s,i)=>grad.addColorStop(i/(c.length-1),s));g.fillStyle=grad;g.fillRect(0,0,N,N);
    for(let y=0;y<N;y+=8) for(let x=0;x<N;x+=8) _wsLine(g,[[x,y+4],[x+4,y],[x+8,y+4],[x+4,y+8]],'#374861',.32,true);
    for(const [x,y] of [[64,64],[192,192]]){
      for(let i=0;i<9;i++){
        const pts=[];
        for(let j=0;j<140;j++){
          const a=j/140*Math.PI*2, R=29+i*1.25+4*Math.sin(a*14+i*.42);
          pts.push([x+Math.cos(a)*R,y+Math.sin(a)*R]);
        }
        _wsLine(g,pts,i%2?'#253f59':'#e5f2f0',.75,true);
      }
      g.fillStyle='#253f59';g.font='bold 9px monospace';g.textAlign='center';g.fillText('ARENA',x,y-1);g.font='6px monospace';g.fillText('VOID SEAL',x,y+9);
    }
    g.textAlign='left';g.font='6px monospace';g.fillStyle='#283955';
    for(let i=0;i<12;i++) g.fillText('PVP-'+Math.floor(r()*900000+100000)+'  /  SPECIMEN',i%2?135:9,15+i*20);
  },
  sunbaked(g,N,c,r) {
    const cells=_wsClayCells(N,r), tones=c.slice(2);
    g.fillStyle=c[1];g.fillRect(0,0,N,N);
    for(const pts of cells){
      const tone=tones[Math.floor(r()*tones.length)], [x,y]=pts[0];
      _wsTile(g,N,()=>{
        const dust=g.createLinearGradient(x,y,x+28,y+36);dust.addColorStop(0,tone);dust.addColorStop(1,c[0]);
        g.fillStyle=dust;g.beginPath();pts.forEach(([u,v],i)=>i?g.lineTo(u,v):g.moveTo(u,v));g.closePath();g.fill();
        _wsLine(g,pts,c[3],3.1,true);_wsLine(g,pts,c[1],1.5,true);
      });
    }
    for(let i=0;i<3300;i++){g.fillStyle=i%3?'#44302118':'#fff0c04a';g.fillRect(r()*N,r()*N,1+r(),1+r());}
  },
  packetError(g,N,c,r) {
    g.fillStyle=c[0];g.fillRect(0,0,N,N);
    for(let i=0;i<42;i++){
      const x=Math.floor(r()*64)*4,y=Math.floor(r()*64)*4,w=(2+Math.floor(r()*16))*4,h=(1+Math.floor(r()*4))*4;
      const color=c[1+i%2];
      _wsTile(g,N,()=>{
        g.fillStyle=c[3];g.fillRect(x-12,y,w+20,h);
        g.fillStyle=color;g.fillRect(x,y,w,h);
        g.fillStyle=c[0];for(let j=0;j<h;j+=4) g.fillRect(x+(j*3)%w,y+j,w,1);
      });
    }
    for(let i=0;i<142;i++){g.fillStyle=c[1+i%3];g.fillRect(Math.floor(r()*64)*4,Math.floor(r()*64)*4,2,2);}
  },
  starChart(g,N,c,r) {
    g.fillStyle=c[0];g.fillRect(0,0,N,N);
    for(let i=0;i<=N;i+=16){_wsLine(g,[[i,0],[i,N]],c[2],.35);_wsLine(g,[[0,i],[N,i]],c[2],.35);}
    for(let i=0;i<100;i++){g.fillStyle=i%4?c[2]:c[1];g.fillRect(r()*N,r()*N,.5+i%3*.45,.5+i%3*.45);}
    for(const [x,y] of [[67,75],[181,181]]){
      g.strokeStyle=c[1];g.lineWidth=.85;
      for(let i=0;i<3;i++){g.beginPath();g.ellipse(x,y,23+i*12,10+i*9,i*.61-.7,0,7);g.stroke();}
      const pts=[[x-37,y+21],[x-16,y+10],[x,y],[x+19,y-15],[x+37,y-21],[x+45,y-6]];
      _wsLine(g,pts,c[1],1);
      for(const [u,v] of pts){_wsLine(g,[[u-3,v],[u+3,v]],c[3],1);_wsLine(g,[[u,v-3],[u,v+3]],c[3],1);}
      g.fillStyle=c[1];g.font='7px monospace';g.fillText(x<100?'RA 06H / +23':'RA 19H / -41',x-28,y+47);
    }
  },
  leadedGlass(g,N,c,r) {
    g.fillStyle=c[0];g.fillRect(0,0,N,N);
    for(let cy=32;cy<N;cy+=64) for(let cx=32;cx<N;cx+=64){
      const ring=Array.from({length:8},(_,i)=>[cx+Math.cos(i*Math.PI/4)*29,cy+Math.sin(i*Math.PI/4)*29]);
      const core=ring.map(([x,y])=>[cx+(x-cx)*.41,cy+(y-cy)*.41]);
      for(let i=0;i<8;i++){
        const j=(i+1)%8, pts=[core[i],ring[i],ring[j],core[j]];
        const grad=g.createLinearGradient(...ring[i],...core[j]);grad.addColorStop(0,c[1+(i+Math.floor(r()*2))%4]);grad.addColorStop(1,c[5]);
        g.fillStyle=grad;g.beginPath();pts.forEach(([x,y],k)=>k?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fill();
        _wsLine(g,pts,c[0],2.6,true);
      }
      g.fillStyle=c[3];g.beginPath();core.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fill();_wsLine(g,core,c[0],2.6,true);
      _wsLine(g,[[cx-5,cy],[cx+5,cy],[cx,cy-5],[cx,cy+5]],c[5],.9);
      g.fillStyle=c[4];g.fillRect(cx-31,cy-31,4,4);g.fillRect(cx+27,cy+27,4,4);
    }
  },
  camo(g, N, c, r) {   // blotches of the other colours over the first
    g.fillStyle = c[0]; g.fillRect(0, 0, N, N);
    for (let k = 1; k < c.length; k++) for (let i = 0; i < 20; i++) {
      g.fillStyle = c[k]; g.beginPath();
      const cx = r() * N, cy = r() * N, R = 14 + r() * 26, pts = 9;
      for (let j = 0; j < pts; j++) { const a = j / pts * 6.283, rr = R * (0.55 + r() * 0.6); const x = cx + Math.cos(a) * rr * 1.5, y = cy + Math.sin(a) * rr; j ? g.lineTo(x, y) : g.moveTo(x, y); }
      g.closePath(); g.fill();
    }
  },
  stripes(g, N, c, r) {   // diagonal bands, a clean repeat
    g.fillStyle = c[0]; g.fillRect(0, 0, N, N); g.fillStyle = c[1];
    for (let i = -N; i < N * 2; i += 64) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 32, 0); g.lineTo(i + 32 - N, N); g.lineTo(i - N, N); g.closePath(); g.fill(); }
  },
  weave(g, N, c, r) {   // 2x2 twill: the carbon-fibre look is the light catching alternate cells
    g.fillStyle = c[0]; g.fillRect(0, 0, N, N);
    const S = 16;
    for (let y = 0; y < N / S; y++) for (let x = 0; x < N / S; x++) {
      const up = ((x + y) >> 1) % 2 === 0, gr = up ? g.createLinearGradient(x * S, y * S, x * S + S, y * S) : g.createLinearGradient(x * S, y * S, x * S, y * S + S);
      gr.addColorStop(0, c[0]); gr.addColorStop(0.5, c[1]); gr.addColorStop(1, c[0]); g.fillStyle = gr; g.fillRect(x * S, y * S, S - 1, S - 1);
    }
  },
  dots(g, N, c, r) {   // offset polka dots
    g.fillStyle = c[0]; g.fillRect(0, 0, N, N); g.fillStyle = c[1];
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.beginPath(); g.arc(x * 32 + (y % 2) * 16 + 16, y * 32 + 16, 9, 0, 6.3); g.fill(); }
  },
  lattice(g, N, c, r) {   // diamond lattice with a stud at every crossing
    g.fillStyle = c[0]; g.fillRect(0, 0, N, N); g.strokeStyle = c[1]; g.lineWidth = 4;
    for (let i = -N; i < N * 2; i += 64) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + N, N); g.moveTo(i + N, 0); g.lineTo(i, N); g.stroke(); }
    g.fillStyle = c[1];
    for (let y = 0; y <= N; y += 64) for (let x = 0; x <= N; x += 64) { g.beginPath(); g.arc(x, y, 7, 0, 6.3); g.fill(); }
  },
  filigree(g, N, c, r) {   // engraved overlapping rings: scrollwork
    g.fillStyle = c[0]; g.fillRect(0, 0, N, N); g.strokeStyle = c[1]; g.lineWidth = 3;
    for (let y = 0; y <= N; y += 32) for (let x = 0; x <= N; x += 32) { g.beginPath(); g.arc(x, y, 22, 0, 6.3); g.stroke(); g.beginPath(); g.arc(x + 16, y + 16, 9, 0, 6.3); g.stroke(); }
  },
  bands(g, N, c, r) {   // flame-like: vertical gradient, tongues rising through it
    const gr = g.createLinearGradient(0, N, 0, 0); gr.addColorStop(0, c[0]); gr.addColorStop(0.55, c[1]); gr.addColorStop(1, c[2] || c[1]);
    g.fillStyle = gr; g.fillRect(0, 0, N, N); g.fillStyle = c[2] || c[0];
    for (let i = 0; i < 9; i++) { const x = (i + r() * 0.6) * (N / 9), h = 60 + r() * 120; g.beginPath(); g.moveTo(x - 14, N); g.quadraticCurveTo(x, N - h * 0.6, x + (r() - 0.5) * 20, N - h); g.quadraticCurveTo(x + 6, N - h * 0.5, x + 16, N); g.closePath(); g.globalAlpha = 0.55; g.fill(); }
    g.globalAlpha = 1;
  },
  waves(g, N, c, r) {
    g.fillStyle = c[0]; g.fillRect(0, 0, N, N);
    for (let k = 0; k < 12; k++) { g.strokeStyle = k % 3 ? c[1] : (c[2] || c[1]); g.lineWidth = 3; g.beginPath(); for (let x = 0; x <= N; x += 8) { const y = k * 22 + Math.sin(x / N * 12.566 + k) * 9; x ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
  },
  grid(g, N, c, r) {   // circuit grid
    g.fillStyle = c[0]; g.fillRect(0, 0, N, N); g.strokeStyle = c[1]; g.lineWidth = 3;
    for (let i = 0; i <= N; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, N); g.moveTo(0, i); g.lineTo(N, i); g.stroke(); }
    g.fillStyle = c[1]; for (let i = 0; i < 14; i++) g.fillRect(Math.floor(r() * 8) * 32 - 5, Math.floor(r() * 8) * 32 - 5, 10, 10);
  },
  cracks(g, N, c, r) {   // veins through dark stone
    g.fillStyle = c[0]; g.fillRect(0, 0, N, N); g.strokeStyle = c[1]; g.lineWidth = 3; g.lineJoin = 'round';
    for (let k = 0; k < 9; k++) { let x = r() * N, y = r() * N, a = r() * 6.28; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 12; j++) { a += (r() - 0.5) * 1.3; x += Math.cos(a) * 14; y += Math.sin(a) * 14; g.lineTo(x, y); } g.stroke(); }
  },
  speckle(g, N, c, r) {   // grit and rust
    g.fillStyle = c[0]; g.fillRect(0, 0, N, N);
    for (let k = 1; k < c.length; k++) for (let i = 0; i < 260; i++) { g.fillStyle = c[k]; const s = 1.5 + r() * 4; g.fillRect(r() * N, r() * N, s, s); }
    g.fillStyle = c[1] || c[0]; for (let i = 0; i < 10; i++) { g.globalAlpha = 0.25; g.beginPath(); g.arc(r() * N, r() * N, 14 + r() * 24, 0, 6.3); g.fill(); } g.globalAlpha = 1;
  },
  hammered(g, N, c, r) {   // beaten metal, patina in the dents
    g.fillStyle = c[0]; g.fillRect(0, 0, N, N);
    for (let i = 0; i < 90; i++) { const x = r() * N, y = r() * N, R = 9 + r() * 12, gr = g.createRadialGradient(x - R * 0.3, y - R * 0.3, 1, x, y, R); gr.addColorStop(0, c[1]); gr.addColorStop(1, r() < 0.2 ? c[2] : c[0]); g.fillStyle = gr; g.globalAlpha = 0.8; g.beginPath(); g.arc(x, y, R, 0, 6.3); g.fill(); }
    g.globalAlpha = 1;
  },
  code(g, N, c, r) {   // columns of falling glyphs
    g.fillStyle = c[0]; g.fillRect(0, 0, N, N);
    for (let x = 0; x < N; x += 16) { let y = r() * N; const len = 4 + (r() * 10 | 0); for (let j = 0; j < len; j++) { g.fillStyle = c[1]; g.globalAlpha = 1 - j / len; if (r() > 0.25) g.fillRect(x + 2, (y + j * 12) % N, 9, 9); } }
    g.globalAlpha = 1;
  },
  pixels(g, N, c, r, look) {   // a picture drawn by hand in the Skin Pixelizer: sixteen by sixteen, hard-edged
    const px = (look && look.px) || [], s = N / 16;
    for (let i = 0; i < 256; i++) { g.fillStyle = px[i] || '#808080'; g.fillRect((i & 15) * s, (i >> 4) * s, s, s); }
  },
  facets(g, N, c, r) {   // cut crystal
    g.fillStyle = c[0]; g.fillRect(0, 0, N, N);
    for (let y = 0; y < N; y += 32) for (let x = 0; x < N; x += 32) for (const t of [0, 1]) {
      g.fillStyle = r() < 0.5 ? c[0] : c[1]; g.globalAlpha = 0.35 + r() * 0.65; g.beginPath();
      if (t) { g.moveTo(x, y); g.lineTo(x + 32, y); g.lineTo(x + 32, y + 32); } else { g.moveTo(x, y); g.lineTo(x + 32, y + 32); g.lineTo(x, y + 32); }
      g.closePath(); g.fill();
    }
    g.globalAlpha = 1;
  },
  // ── second batch ──
  lava(g, N, c, r) {   // rivers of magma through cooled crust. c[1] is the light; c[2] is the heat bleeding into the rock
    g.fillStyle = c[0]; g.fillRect(0, 0, N, N); g.lineCap = 'butt'; g.lineJoin = 'round';   // butt ends: the copy a tile over meets this one square, no doubled glow at the seam
    const rivers = [];
    for (let k = 0; k < 5; k++) rivers.push({ y: (k + 0.5) * N / 5, ph: r() * 6.283, am: 8 + r() * 14, f: 1 + (r() * 2 | 0), w: 6 + r() * 8 });
    _wsTile(g, N, () => {
      for (const v of rivers) {
        const path = () => { g.beginPath(); for (let x = 0; x <= N; x += 4) { const y = v.y + Math.sin(x / N * 6.283 * v.f + v.ph) * v.am; x ? g.lineTo(x, y) : g.moveTo(x, y); } };
        g.globalAlpha = 0.5; g.strokeStyle = c[2] || c[1]; g.lineWidth = v.w + 10; path(); g.stroke();
        g.globalAlpha = 1; g.strokeStyle = c[1]; g.lineWidth = v.w; path(); g.stroke();
        g.strokeStyle = 'rgba(255,240,190,0.6)'; g.lineWidth = Math.max(1.5, v.w * 0.35); path(); g.stroke();
      }
    });
  },
  galaxy(g, N, c, r) {   // c[0] the void, c[1] the stars (they glow), c[2...] the clouds
    g.fillStyle = c[0]; g.fillRect(0, 0, N, N);
    const clouds = [], stars = [], tints = Math.max(1, c.length - 2);
    for (let i = 0; i < 7; i++) clouds.push({ x: r() * N, y: r() * N, R: 50 + r() * 60, col: c[2 + i % tints] || c[0] });
    for (let i = 0; i < 80; i++) stars.push({ x: r() * N, y: r() * N, s: 0.8 + r() * 1.8, a: 0.4 + r() * 0.6 });
    const sparks = []; for (let i = 0; i < 6; i++) sparks.push({ x: r() * N, y: r() * N, s: 5 + r() * 6 });
    _wsTile(g, N, () => {
      for (const cl of clouds) {
        const gr = g.createRadialGradient(cl.x, cl.y, 0, cl.x, cl.y, cl.R); gr.addColorStop(0, cl.col); gr.addColorStop(1, 'rgba(0,0,0,0)');
        g.globalAlpha = 0.7; g.fillStyle = gr; g.fillRect(cl.x - cl.R, cl.y - cl.R, cl.R * 2, cl.R * 2);
      }
      g.fillStyle = c[1];
      for (const st of stars) { g.globalAlpha = st.a; g.beginPath(); g.arc(st.x, st.y, st.s, 0, 6.3); g.fill(); }
      g.globalAlpha = 1;
      for (const sp of sparks) { g.fillRect(sp.x - sp.s, sp.y - 0.8, sp.s * 2, 1.6); g.fillRect(sp.x - 0.8, sp.y - sp.s, 1.6, sp.s * 2); }
    });
    g.globalAlpha = 1;
  },
  lightning(g, N, c, r) {   // dark cloud, bolts of c[1] with a halo; each bolt ends where it began so the seam hides
    const gr = g.createLinearGradient(0, 0, N, 0); gr.addColorStop(0, c[0]); gr.addColorStop(0.5, c[2] || c[0]); gr.addColorStop(1, c[0]);
    g.fillStyle = gr; g.fillRect(0, 0, N, N); g.lineCap = 'round'; g.lineJoin = 'round';
    const bolts = [];
    for (let k = 0; k < 5; k++) {
      const n = 14, x0 = r() * N, pts = [];
      let x = x0;
      for (let i = 0; i <= n; i++) { pts.push([x, i / n * N]); x += (r() - 0.5) * 46; }
      const drift = pts[n][0] - x0;
      for (let i = 0; i <= n; i++) pts[i][0] -= drift * i / n;
      const forks = [];
      for (let j = 0; j < 2; j++) { const at = pts[2 + (r() * (n - 4) | 0)]; let fx = at[0], fy = at[1]; const f = [[fx, fy]]; const dir = r() < 0.5 ? -1 : 1; for (let i = 0; i < 3; i++) { fx += dir * (8 + r() * 14); fy += 10 + r() * 14; f.push([fx, fy]); } forks.push(f); }
      bolts.push({ pts, forks });
    }
    _wsTile(g, N, () => {
      const stroke = (pts) => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); };
      for (const b of bolts) {
        g.globalAlpha = 0.35; g.strokeStyle = c[1]; g.lineWidth = 11; stroke(b.pts);
        g.globalAlpha = 1; g.lineWidth = 3.4; stroke(b.pts); for (const f of b.forks) { g.lineWidth = 2; stroke(f); }
        g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 1.2; stroke(b.pts);
      }
    });
  },
  scales(g, N, c, r) {   // overlapping scales, each lit along its upper rim
    g.fillStyle = c[0]; g.fillRect(0, 0, N, N);
    const W = 32, H = 16, R = 19;
    for (let row = -1; row <= N / H; row++) for (let col = -1; col <= N / W; col++) {
      const cx = col * W + ((row & 1) ? W / 2 : 0) + W / 2, cy = row * H + H / 2;
      const gr = g.createRadialGradient(cx, cy + 5, 2, cx, cy, R);
      gr.addColorStop(0, c[2] || c[1]); gr.addColorStop(1, c[0]);
      g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, R, 0, 6.3); g.fill();
      g.strokeStyle = c[1]; g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, R - 1, 3.5, 5.9); g.stroke();
    }
  },
  spectrum(g, N, c, r, look) {   // a whole turn of hue along the diagonal, so the repeat has no seam. look.steps: bands, not a blend
    const sat = look.sat || 100, lit = look.lit || 55, n = look.steps || N / 2;
    for (let i = 0; i < n; i++) {
      const s0 = i * N / n, s1 = (i + 1) * N / n + 1;
      g.fillStyle = `hsl(${Math.round(i / n * 360)},${sat}%,${lit}%)`;
      g.beginPath(); g.moveTo(s0, 0); g.lineTo(s1, 0); g.lineTo(0, s1); g.lineTo(0, s0); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(N, s0); g.lineTo(N, s1); g.lineTo(s1, N); g.lineTo(s0, N); g.closePath(); g.fill();
    }
  },
  checker(g, N, c, r) {   // the chequered flag
    const S = N / 8;
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = (x + y) & 1 ? c[1] : c[0]; g.fillRect(x * S, y * S, S, S); }
  },
  hex(g, N, c, r) {   // honeycomb plate: lit seams, a few cells shaded darker
    g.fillStyle = c[0]; g.fillRect(0, 0, N, N);
    const cols = 4, rows = 6, W = N / cols, H = N / rows, ry = H / 1.5, shade = [];
    for (let i = 0; i < cols * rows; i++) shade.push(r() < 0.3);
    for (let row = -1; row <= rows; row++) for (let col = -1; col <= cols; col++) {
      const cx = col * W + (((row % 2) + 2) % 2) * W / 2 + W / 2, cy = row * H + H / 2;
      const pts = [[cx, cy - ry], [cx + W / 2, cy - ry / 2], [cx + W / 2, cy + ry / 2], [cx, cy + ry], [cx - W / 2, cy + ry / 2], [cx - W / 2, cy - ry / 2]];
      g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath();
      if (shade[(((row % rows) + rows) % rows) * cols + (((col % cols) + cols) % cols)]) { g.fillStyle = c[2] || c[0]; g.fill(); }
      g.strokeStyle = c[1]; g.lineWidth = 3; g.stroke();
    }
  },
  circuit(g, N, c, r) {   // printed traces: straight runs, 45-degree jogs, a round pad at each end, a few chips
    g.fillStyle = c[0]; g.fillRect(0, 0, N, N);
    const S = 32, runs = [], chips = [];
    for (let i = 0; i < 10; i++) {
      let x = (r() * 8 | 0) * S, y = (r() * 8 | 0) * S; const pts = [[x, y]];
      for (let j = 0; j < 4; j++) {
        const len = S * (1 + (r() * 3 | 0)) * (r() < 0.5 ? 1 : -1);
        if (r() < 0.5) x += len; else y += len;
        pts.push([x, y]);
        if (r() < 0.4) { const d = S / 2 * (r() < 0.5 ? 1 : -1); x += d; y += d; pts.push([x, y]); }
      }
      runs.push(pts);
    }
    for (let i = 0; i < 4; i++) chips.push({ x: (r() * 7 | 0) * S + 4, y: (r() * 7 | 0) * S + 4, w: S + 20, h: S - 6 });
    _wsTile(g, N, () => {
      for (const ch of chips) { g.fillStyle = c[2] || c[0]; g.fillRect(ch.x, ch.y, ch.w, ch.h); g.strokeStyle = c[1]; g.lineWidth = 2; g.strokeRect(ch.x, ch.y, ch.w, ch.h); for (let k = 0; k < 4; k++) { g.fillStyle = c[1]; g.fillRect(ch.x + 6 + k * 12, ch.y - 4, 5, 4); g.fillRect(ch.x + 6 + k * 12, ch.y + ch.h, 5, 4); } }
      g.strokeStyle = c[1]; g.fillStyle = c[1]; g.lineWidth = 5; g.lineCap = 'round'; g.lineJoin = 'round';
      for (const pts of runs) {
        g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke();
        for (const q of [pts[0], pts[pts.length - 1]]) { g.beginPath(); g.arc(q[0], q[1], 8.5, 0, 6.3); g.fill(); g.fillStyle = c[0]; g.beginPath(); g.arc(q[0], q[1], 3, 0, 6.3); g.fill(); g.fillStyle = c[1]; }
      }
    });
  },
  digicam(g, N, c, r) {   // square blocks that clump: reads as camo, not as noise
    const S = 16, n = N / S, cell = [];
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const left = x ? cell[y * n + x - 1] : -1, up = y ? cell[(y - 1) * n + x] : -1, roll = r();
      cell.push(roll < 0.38 && left >= 0 ? left : roll < 0.7 && up >= 0 ? up : (r() * c.length) | 0);
    }
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { g.fillStyle = c[cell[y * n + x]]; g.fillRect(x * S, y * S, S, S); }
  },
  tiger(g, N, c, r) {   // wavy black stripes that swell and thin, over a coat with pale patches
    g.fillStyle = c[0]; g.fillRect(0, 0, N, N);
    const patches = [], bars = [];
    for (let i = 0; i < 9; i++) patches.push({ x: r() * N, y: r() * N, R: 18 + r() * 24 });
    for (let k = 0; k < 7; k++) bars.push({ x: (k + 0.2 + r() * 0.6) * N / 7, f: 1 + (r() * 2 | 0), ph: r() * 6.283, am: 8 + r() * 12, g2: 1 + (r() * 3 | 0), ph2: r() * 6.283 });
    _wsTile(g, N, () => {
      g.fillStyle = c[2] || c[0]; g.globalAlpha = 0.5;
      for (const p of patches) { g.beginPath(); g.ellipse(p.x, p.y, p.R * 1.4, p.R * 0.7, 0.6, 0, 6.3); g.fill(); }
      g.globalAlpha = 1; g.fillStyle = c[1];
      for (const b of bars) {
        const L = [], R = [];
        for (let y = -8; y <= N + 8; y += 8) {
          const cx = b.x + Math.sin(y / N * 6.283 * b.f + b.ph) * b.am, w = 9 + 7 * Math.sin(y / N * 6.283 * b.g2 + b.ph2);
          L.push([cx - w / 2, y]); R.push([cx + w / 2, y]);
        }
        g.beginPath(); L.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); R.reverse().forEach(([x, y]) => g.lineTo(x, y)); g.closePath(); g.fill();
      }
    });
  },
  dazzle(g, N, c, r) {   // WW1 dazzle paint: bold stripes, a different angle in every block, built to confuse the eye
    const B = N / 4;
    for (let by = 0; by < 4; by++) for (let bx = 0; bx < 4; bx++) {
      const ang = (r() * 4 | 0) * Math.PI / 4, w = 9 + (r() * 3 | 0) * 4, off = r() * w * 4;
      g.save(); g.beginPath(); g.rect(bx * B, by * B, B, B); g.clip();
      g.fillStyle = c[0]; g.fillRect(bx * B, by * B, B, B);
      g.translate(bx * B + B / 2, by * B + B / 2); g.rotate(ang);
      const pal = [c[0], c[1], c[0], c[2] || c[1]];
      for (let i = -12, k = 0; i < 12; i++, k++) { g.fillStyle = pal[k & 3]; g.fillRect(-B, i * w + off % w - w * 6, B * 2, w); }
      g.restore();
    }
  },
  glitch(g, N, c, r) {   // torn scanlines, bars knocked sideways, a colour split
    g.fillStyle = c[0]; g.fillRect(0, 0, N, N);
    const bars = [];
    for (let i = 0; i < 24; i++) bars.push({ x: r() * N, y: r() * N, w: 30 + r() * 150, h: 3 + r() * 16, col: i % 3 ? c[1] : (c[2] || c[1]), a: 0.55 + r() * 0.45 });
    _wsTile(g, N, () => { for (const b of bars) { g.globalAlpha = b.a; g.fillStyle = b.col; g.fillRect(b.x, b.y, b.w, b.h); } });
    g.globalAlpha = 0.25; g.fillStyle = '#000'; for (let y = 0; y < N; y += 4) g.fillRect(0, y, N, 1.5);
    g.globalAlpha = 1;
  },
  skulls(g, N, c, r) {   // an eight-by-eight skull, stamped in staggered rows
    g.fillStyle = c[0]; g.fillRect(0, 0, N, N);
    const bmp = ['00111100', '01111110', '10011001', '10011001', '11100111', '01111110', '01011010', '00100100'], P = 3.4;
    g.fillStyle = c[1];
    _wsTile(g, N, () => {
      for (let row = 0; row < 8; row++) for (let col = 0; col < 8; col++) {
        const ox = col * 32 + (row & 1) * 16 + (32 - 8 * P) / 2, oy = row * 32 + (32 - 8 * P) / 2;
        for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) if (bmp[y][x] === '1') g.fillRect(ox + x * P, oy + y * P, P + 0.4, P + 0.4);
      }
    });
  },
  hearts(g, N, c, r) {   // hearts in staggered rows
    g.fillStyle = c[0]; g.fillRect(0, 0, N, N);
    const s = 19;
    _wsTile(g, N, () => {
      for (let row = 0; row < 4; row++) for (let col = 0; col < 4; col++) {
        const cx = col * 64 + (row & 1) * 32 + 32, cy = row * 64 + 32;
        g.fillStyle = (row + col) & 1 ? (c[2] || c[1]) : c[1];
        g.beginPath(); g.moveTo(cx, cy + s * 0.9);
        g.bezierCurveTo(cx - s * 1.3, cy - s * 0.2, cx - s * 0.7, cy - s * 1.1, cx, cy - s * 0.4);
        g.bezierCurveTo(cx + s * 0.7, cy - s * 1.1, cx + s * 1.3, cy - s * 0.2, cx, cy + s * 0.9);
        g.fill();
      }
    });
  },
  stars(g, N, c, r) {   // five-pointed stars, staggered, with a speck of c[2] between them
    g.fillStyle = c[0]; g.fillRect(0, 0, N, N);
    _wsTile(g, N, () => {
      for (let row = 0; row < 4; row++) for (let col = 0; col < 4; col++) {
        const cx = col * 64 + (row & 1) * 32 + 32, cy = row * 64 + 32;
        g.fillStyle = c[1]; g.beginPath();
        for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i & 1 ? 8.5 : 21; g[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); }
        g.closePath(); g.fill();
        g.fillStyle = c[2] || c[1]; g.beginPath(); g.arc(cx + 32, cy, 3, 0, 6.3); g.fill();
      }
    });
  },
  bubbles(g, N, c, r) {   // rising soap bubbles: a thin rim, a faint fill, a glint
    g.fillStyle = c[0]; g.fillRect(0, 0, N, N);
    const bs = [];
    for (let i = 0; i < 24; i++) bs.push({ x: r() * N, y: r() * N, R: 6 + r() * 20 });
    _wsTile(g, N, () => {
      for (const b of bs) {
        g.globalAlpha = 0.16; g.fillStyle = c[2] || c[1]; g.beginPath(); g.arc(b.x, b.y, b.R, 0, 6.3); g.fill();
        g.globalAlpha = 1; g.strokeStyle = c[1]; g.lineWidth = 2.4; g.beginPath(); g.arc(b.x, b.y, b.R, 0, 6.3); g.stroke();
        g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 2; g.beginPath(); g.arc(b.x, b.y, b.R * 0.65, 3.6, 4.5); g.stroke();
      }
    });
  },
  error(g, N, c, r) {   // a crashed terminal: black, a dim field of 0s and 1s, and errors popping up somewhere new each repaint
    g.fillStyle = c[0]; g.fillRect(0, 0, N, N); g.textBaseline = 'top';
    const rb = _wsRng('error-field');   // the quiet layer keeps its own generator, so it stays where it is while the pop-ups move
    g.font = 'bold 12px monospace'; g.fillStyle = c[2] || c[1]; g.globalAlpha = 0.45;
    for (let y = 0; y < N; y += 16) for (let x = 0; x < N; x += 14) if (rb() < 0.55) g.fillText(rb() < 0.5 ? '0' : '1', x, y);
    g.globalAlpha = 1;
    const WORDS = ['ERROR', 'FATAL', 'FAIL', 'NULL', '0xDEAD', 'ERR 404', 'PANIC', 'NaN', 'SEGFAULT', 'X_X', 'ABORT', 'BSOD'], pops = [];
    for (let i = 0; i < 9; i++) pops.push({ k: 0, x: r() * N, y: r() * N, s: 12 + (r() * 10 | 0), a: 0.7 + r() * 0.3, t: Array.from({ length: 3 + (r() * 6 | 0) }, () => (r() < 0.5 ? '0' : '1')).join('') });
    for (let i = 0; i < 5; i++) pops.push({ k: 1, x: r() * N, y: r() * N, s: 14 + (r() * 12 | 0), a: 1, t: WORDS[(r() * WORDS.length) | 0] });
    for (let i = 0; i < 2; i++) pops.push({ k: 2, x: r() * N, y: r() * N, s: 1 + r() * 0.5, a: 1, t: '' });
    _wsTile(g, N, () => {
      for (const p of pops) {
        g.globalAlpha = p.a;
        if (p.k === 2) {   // a little dialog box with a title bar and a close button
          const w = 70 * p.s, h = 38 * p.s;
          g.fillStyle = c[0]; g.fillRect(p.x, p.y, w, h);
          g.fillStyle = c[1]; g.fillRect(p.x, p.y, w, 10 * p.s);
          g.strokeStyle = c[1]; g.lineWidth = 2; g.strokeRect(p.x, p.y, w, h);
          g.fillStyle = c[0]; g.font = 'bold ' + Math.round(9 * p.s) + 'px monospace'; g.fillText('X', p.x + w - 11 * p.s, p.y + 1);
          g.fillStyle = c[1]; g.font = 'bold ' + Math.round(20 * p.s) + 'px monospace'; g.fillText('!', p.x + 7 * p.s, p.y + 12 * p.s);
          g.font = 'bold ' + Math.round(11 * p.s) + 'px monospace'; g.fillText('ERROR', p.x + 24 * p.s, p.y + 18 * p.s);
        } else {
          g.fillStyle = c[1]; g.font = 'bold ' + p.s + 'px monospace'; g.fillText(p.t, p.x, p.y);
        }
      }
      g.globalAlpha = 1;
    });
  },
});
// ── 🌌 Contract wraps ───────────────────────────────────────────────────────────────────────────────────
// Eight wraps that are not for sale: each is earned by finishing a contract (see CONTRACTS). Same rules as the
// rest: c[0] is the ground, c[1] is the colour that also glows, the others are tones that stay dark in the glow
// layer, and every tile repeats without a seam.
Object.assign(WS_PATTERNS, {
  darkmatter(g, N, c, r) {   // the void; haze you cannot quite see; rings bent round things that are not there; threads of light
    g.fillStyle = c[0]; g.fillRect(0, 0, N, N);
    const haze = [], rings = [], strands = [], stars = [], holes = [];
    for (let i = 0; i < 9; i++) haze.push({ x: r() * N, y: r() * N, R: 40 + r() * 70, col: c[2 + (i % 2)] || c[2] || c[0] });
    for (let i = 0; i < 4; i++) rings.push({ x: r() * N, y: r() * N, R0: 16 + r() * 20, n: 5 + (r() * 4 | 0), step: 9 + r() * 7, a0: r() * 6.28 });
    for (let i = 0; i < 7; i++) strands.push({ x: r() * N, y: r() * N, a: r() * 6.28, len: 60 + r() * 90, bend: (r() - 0.5) * 1.6 });
    for (let i = 0; i < 70; i++) stars.push({ x: r() * N, y: r() * N, s: 0.6 + r() * 1.4, a: 0.35 + r() * 0.65 });
    for (let i = 0; i < 4; i++) holes.push({ x: r() * N, y: r() * N, R: 16 + r() * 22 });
    _wsTile(g, N, () => {
      for (const h of haze) {
        const gr = g.createRadialGradient(h.x, h.y, 0, h.x, h.y, h.R); gr.addColorStop(0, h.col); gr.addColorStop(1, 'rgba(0,0,0,0)');
        g.globalAlpha = 0.75; g.fillStyle = gr; g.fillRect(h.x - h.R, h.y - h.R, h.R * 2, h.R * 2);
      }
      g.lineWidth = 2;
      for (const q of rings) for (let k = 0; k < q.n; k++) {
        g.globalAlpha = Math.max(0.1, 0.5 - k * 0.07); g.strokeStyle = k % 2 ? (c[3] || c[2] || c[1]) : (c[2] || c[1]);
        g.beginPath(); g.arc(q.x, q.y, q.R0 + k * q.step, q.a0 + k * 0.9, q.a0 + k * 0.9 + 2.2 + (k % 3) * 0.7); g.stroke();
      }
      for (const v of holes) {
        const gr = g.createRadialGradient(v.x, v.y, 0, v.x, v.y, v.R); gr.addColorStop(0, '#000'); gr.addColorStop(0.7, 'rgba(0,0,0,0.9)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
        g.globalAlpha = 1; g.fillStyle = gr; g.fillRect(v.x - v.R, v.y - v.R, v.R * 2, v.R * 2);
      }
      g.lineCap = 'round';
      for (const s of strands) {
        const ex = s.x + Math.cos(s.a) * s.len, ey = s.y + Math.sin(s.a) * s.len;
        const mx = (s.x + ex) / 2 + Math.cos(s.a + 1.57) * s.len * s.bend * 0.5, my = (s.y + ey) / 2 + Math.sin(s.a + 1.57) * s.len * s.bend * 0.5;
        g.strokeStyle = c[1];
        g.globalAlpha = 0.28; g.lineWidth = 7; g.beginPath(); g.moveTo(s.x, s.y); g.quadraticCurveTo(mx, my, ex, ey); g.stroke();
        g.globalAlpha = 0.9; g.lineWidth = 1.6; g.beginPath(); g.moveTo(s.x, s.y); g.quadraticCurveTo(mx, my, ex, ey); g.stroke();
      }
      g.fillStyle = c[1];
      for (const st of stars) { g.globalAlpha = st.a; g.beginPath(); g.arc(st.x, st.y, st.s, 0, 6.3); g.fill(); }
      g.globalAlpha = 1;
    });
  },
  accretion(g, N, c, r) {   // c[0] black · c[1] the white-hot inner edge (glows) · c[2] the disc · c[3] the heat further out
    g.fillStyle = c[0]; g.fillRect(0, 0, N, N);
    const hubs = [{ x: N * 0.26, y: N * 0.28, R: 104, tilt: -0.25 }, { x: N * 0.80, y: N * 0.66, R: 90, tilt: 0.30 }, { x: N * 0.42, y: N * 0.94, R: 58, tilt: -0.1 }];
    _wsTile(g, N, () => {
      for (const h of hubs) {
        g.save(); g.translate(h.x, h.y); g.rotate(h.tilt); g.scale(1, 0.34);
        const gr = g.createRadialGradient(0, 0, h.R * 0.18, 0, 0, h.R);
        gr.addColorStop(0, c[1]); gr.addColorStop(0.22, c[2] || c[1]); gr.addColorStop(0.6, c[3] || c[2] || c[1]); gr.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = gr; g.beginPath(); g.arc(0, 0, h.R, 0, 6.3); g.fill();
        for (let k = 0; k < 5; k++) { g.strokeStyle = k % 2 ? (c[2] || c[1]) : c[1]; g.globalAlpha = 0.35; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, h.R * (0.3 + k * 0.13), 0, 6.3); g.stroke(); }
        g.globalAlpha = 1; g.fillStyle = c[0]; g.beginPath(); g.arc(0, 0, h.R * 0.2, 0, 6.3); g.fill();
        g.restore();
        // the far side of the disc, bent up and over the hole
        g.save(); g.translate(h.x, h.y); g.rotate(h.tilt * 0.4); g.strokeStyle = c[1]; g.lineWidth = 3; g.globalAlpha = 0.9;
        g.beginPath(); g.ellipse(0, -2, h.R * 0.28, h.R * 0.2, 0, Math.PI * 1.05, Math.PI * 1.95); g.stroke(); g.restore();
      }
      g.globalAlpha = 1;
    });
    g.fillStyle = c[1];
    for (let i = 0; i < 40; i++) { g.globalAlpha = 0.3 + r() * 0.5; g.fillRect(r() * N, r() * N, 1.5, 1.5); }
    g.globalAlpha = 1;
  },
  aurora(g, N, c, r) {   // c[0] the night · c[1] the green curtain (glows) · c[2] violet · c[3] blue
    g.fillStyle = c[0]; g.fillRect(0, 0, N, N);
    const cols = [c[1], c[3] || c[1], c[2] || c[1]];
    for (let band = 0; band < 3; band++) {
      const cy = N * (0.25 + band * 0.28), ph = r() * 6.28, f = 2 + band, amp = 14 + r() * 10, col = cols[band];
      for (let x = 0; x < N; x += 2) {
        const t = x / N * 6.2832;
        const y = cy + Math.sin(t * f + ph) * amp + Math.sin(t * (f + 3) + ph * 2) * amp * 0.35;
        const h = 46 + Math.sin(t * (f + 1) + ph * 1.7) * 18 + r() * 6;
        const gr = g.createLinearGradient(0, y - h, 0, y + h * 0.25);
        gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.75, col); gr.addColorStop(1, 'rgba(0,0,0,0)');
        g.globalAlpha = 0.55; g.fillStyle = gr; g.fillRect(x, y - h, 2, h * 1.25);
      }
    }
    g.fillStyle = c[1];
    for (let i = 0; i < 50; i++) { g.globalAlpha = 0.3 + r() * 0.6; const s = 0.8 + r() * 1.2; g.fillRect(r() * N, r() * N, s, s); }
    g.globalAlpha = 1;
  },
  plasma(g, N, c, r) {   // c[0] the dark glass · c[1] the filaments (glow) · c[2], c[3] what they bleed into. Repaints: the threads move.
    g.fillStyle = c[0]; g.fillRect(0, 0, N, N);
    const rh = _wsRng('plasma-hubs');       // the hubs stay where they are; only the filaments change from one repaint to the next
    const hubs = []; for (let i = 0; i < 4; i++) hubs.push({ x: rh() * N, y: rh() * N, col: c[2 + (i % 2)] || c[2] || c[1] });
    _wsTile(g, N, () => {
      for (const h of hubs) {
        const gr = g.createRadialGradient(h.x, h.y, 0, h.x, h.y, 48); gr.addColorStop(0, h.col); gr.addColorStop(1, 'rgba(0,0,0,0)');
        g.globalAlpha = 0.8; g.fillStyle = gr; g.fillRect(h.x - 48, h.y - 48, 96, 96);
      }
    });
    g.lineCap = 'round'; g.lineJoin = 'round';
    const fil = [];
    for (const h of hubs) for (let k = 0; k < 7; k++) {
      let a = r() * 6.28, x = h.x, y = h.y; const pts = [[x, y]];
      for (let j = 0; j < 9; j++) { a += (r() - 0.5) * 1.2; x += Math.cos(a) * (9 + r() * 9); y += Math.sin(a) * (9 + r() * 9); pts.push([x, y]); }
      fil.push({ pts, col: h.col });
    }
    _wsTile(g, N, () => {
      for (const f of fil) {
        g.beginPath(); f.pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y));
        g.globalAlpha = 0.30; g.strokeStyle = f.col; g.lineWidth = 7; g.stroke();
        g.globalAlpha = 0.95; g.strokeStyle = c[1]; g.lineWidth = 1.8; g.stroke();
      }
      for (const h of hubs) {
        g.globalAlpha = 0.5; g.fillStyle = c[1]; g.beginPath(); g.arc(h.x, h.y, 6, 0, 6.3); g.fill();
        g.globalAlpha = 0.9; g.fillStyle = 'rgba(255,255,255,0.95)'; g.beginPath(); g.arc(h.x, h.y, 3, 0, 6.3); g.fill();
      }
      g.globalAlpha = 1;
    });
  },
  frost(g, N, c, r) {   // c[0] deep ice · c[1] the frost (glows) · c[2] mid blue · c[3] pale breath
    const gr = g.createLinearGradient(0, 0, N, N); gr.addColorStop(0, c[0]); gr.addColorStop(0.5, c[2] || c[0]); gr.addColorStop(1, c[0]);
    g.fillStyle = gr; g.fillRect(0, 0, N, N);
    const breath = []; for (let i = 0; i < 14; i++) breath.push({ x: r() * N, y: r() * N, R: 20 + r() * 34 });
    const flakes = [];
    const grow = (x, y, a, len, d, out) => {
      const ex = x + Math.cos(a) * len, ey = y + Math.sin(a) * len; out.push([x, y, ex, ey, d]);
      if (d < 3) { grow(ex, ey, a - 0.7, len * 0.55, d + 1, out); grow(ex, ey, a + 0.7, len * 0.55, d + 1, out); if (d < 2) grow(ex, ey, a, len * 0.6, d + 1, out); }
    };
    for (let i = 0; i < 9; i++) { const out = [], cx = r() * N, cy = r() * N, L = 12 + r() * 10; for (let k = 0; k < 6; k++) grow(cx, cy, k * Math.PI / 3 + r() * 0.1, L, 0, out); flakes.push(out); }
    g.lineCap = 'round';
    _wsTile(g, N, () => {
      for (const b of breath) {
        const rg = g.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.R); rg.addColorStop(0, c[3] || c[1]); rg.addColorStop(1, 'rgba(0,0,0,0)');
        g.globalAlpha = 0.28; g.fillStyle = rg; g.fillRect(b.x - b.R, b.y - b.R, b.R * 2, b.R * 2);
      }
      g.strokeStyle = c[1];
      for (const fl of flakes) for (const s of fl) {
        g.globalAlpha = Math.max(0.2, 0.95 - s[4] * 0.16); g.lineWidth = Math.max(0.7, 2.2 - s[4] * 0.5);
        g.beginPath(); g.moveTo(s[0], s[1]); g.lineTo(s[2], s[3]); g.stroke();
      }
    });
    g.fillStyle = c[1];
    for (let i = 0; i < 60; i++) { g.globalAlpha = 0.35 + r() * 0.65; const s = 0.8 + r() * 1.4; g.fillRect(r() * N, r() * N, s, s); }
    g.globalAlpha = 1;
  },
  runes(g, N, c, r) {   // c[0] black · c[1] the red marks (glow) · c[2] dark red haze
    g.fillStyle = c[0]; g.fillRect(0, 0, N, N);
    for (let x = 0; x < N; x += 64) {
      const gr = g.createLinearGradient(x, 0, x + 64, 0); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.5, c[2] || c[0]); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.globalAlpha = 0.6; g.fillStyle = gr; g.fillRect(x, 0, 64, N);
    }
    g.globalAlpha = 1; g.strokeStyle = c[1]; g.lineCap = 'round'; g.lineJoin = 'round'; g.lineWidth = 2;
    const S = 32;
    for (let y = 0; y < N / S; y++) for (let x = 0; x < N / S; x++) {
      if (r() < 0.38) continue;
      const ox = x * S + 6, oy = y * S + 2, pts = [];
      for (let i = 0; i < 4; i++) pts.push([ox + (r() * 3 | 0) * 8, oy + (r() * 4 | 0) * 8]);
      g.globalAlpha = 0.55 + r() * 0.45; g.beginPath(); pts.forEach(([px, py], i) => i ? g.lineTo(px, py) : g.moveTo(px, py)); g.stroke();
      if (r() < 0.3) { g.beginPath(); g.arc(ox + 8, oy + 12, 5, 0, 6.3); g.stroke(); }
    }
    _wsTile(g, N, () => {     // one ring sigil a tile: two circles, a tick border and a triangle
      const cx = N * 0.62, cy = N * 0.40;
      g.strokeStyle = c[1]; g.lineWidth = 3; g.globalAlpha = 0.9;
      g.beginPath(); g.arc(cx, cy, 34, 0, 6.3); g.stroke(); g.lineWidth = 1.6; g.beginPath(); g.arc(cx, cy, 26, 0, 6.3); g.stroke();
      for (let i = 0; i < 24; i++) { const a = i / 24 * 6.2832, o = i % 2 ? 39 : 42; g.beginPath(); g.moveTo(cx + Math.cos(a) * 34, cy + Math.sin(a) * 34); g.lineTo(cx + Math.cos(a) * o, cy + Math.sin(a) * o); g.stroke(); }
      g.beginPath(); for (let i = 0; i < 3; i++) { const a = -1.5708 + i * 2.0944, px = cx + Math.cos(a) * 24, py = cy + Math.sin(a) * 24; i ? g.lineTo(px, py) : g.moveTo(px, py); }
      g.closePath(); g.stroke(); g.globalAlpha = 1;
    });
  },
  prism(g, N, c, r, look) {   // cut facets, each a hue of its own, white along the edges and a few glints
    g.fillStyle = c[0]; g.fillRect(0, 0, N, N);
    const S = 32, off = r() * 360;
    for (let y = 0; y < N; y += S) for (let x = 0; x < N; x += S) for (const t of [0, 1]) {
      const hue = (off + (x / N) * 360 + (y / N) * 180 + t * 35 + r() * 30) % 360;
      g.fillStyle = 'hsl(' + hue.toFixed(0) + ',' + ((look && look.sat) || 88) + '%,' + (48 + r() * 22).toFixed(0) + '%)';
      g.globalAlpha = 0.92; g.beginPath();
      if (t) { g.moveTo(x, y); g.lineTo(x + S, y); g.lineTo(x + S, y + S); } else { g.moveTo(x, y); g.lineTo(x + S, y + S); g.lineTo(x, y + S); }
      g.closePath(); g.fill();
      g.globalAlpha = 0.5; g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 1.2; g.stroke();
    }
    g.fillStyle = '#fff';
    for (let i = 0; i < 14; i++) { const x = r() * N, y = r() * N; g.globalAlpha = 0.6 + r() * 0.4; g.fillRect(x - 6, y - 0.7, 12, 1.4); g.fillRect(x - 0.7, y - 6, 1.4, 12); }
    g.globalAlpha = 1;
  },
  xpert(g, N, c, r) {   // c[0] black · c[1] the gold (glows) · c[2] dark gold · c[3] pale gold. A diamond lattice, a cross at every crossing
    g.fillStyle = c[0]; g.fillRect(0, 0, N, N);
    const S = 8;                                              // a carbon twill underneath, barely there
    g.fillStyle = c[2]; g.globalAlpha = 0.22;
    for (let y = 0; y < N / S; y++) for (let x = 0; x < N / S; x++) if (((x >> 1) + (y >> 1)) & 1) g.fillRect(x * S, y * S, S, S);
    g.globalAlpha = 1;
    const lines = () => { for (let i = -N; i < N * 2; i += 64) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + N, N); g.moveTo(i + N, 0); g.lineTo(i, N); g.stroke(); } };
    g.lineCap = 'round';
    g.strokeStyle = c[1]; g.lineWidth = 4; lines();
    g.strokeStyle = c[3] || c[1]; g.lineWidth = 1.2; lines();
    for (let y = 0; y <= N; y += 64) for (let x = 0; x <= N; x += 64) {
      g.fillStyle = c[0]; g.beginPath(); g.arc(x, y, 9, 0, 6.3); g.fill();
      g.strokeStyle = c[1]; g.lineWidth = 2.5; g.beginPath(); g.arc(x, y, 9, 0, 6.3); g.stroke();
      g.strokeStyle = c[3] || c[1]; g.lineWidth = 2; g.beginPath();
      g.moveTo(x - 4, y - 4); g.lineTo(x + 4, y + 4); g.moveTo(x + 4, y - 4); g.lineTo(x - 4, y + 4); g.stroke();   // the X
    }
    g.fillStyle = c[3] || c[1];
    for (let i = 0; i < 16; i++) { const x = r() * N, y = r() * N; g.globalAlpha = 0.5 + r() * 0.5; g.fillRect(x - 5, y - 0.6, 10, 1.2); g.fillRect(x - 0.6, y - 5, 1.2, 10); }
    g.globalAlpha = 1;
  },
  warp(g, N, c, r) {   // c[0] the dark · c[1] the streaks (glow) · c[2] blue haze · c[3] white heads
    const bg = g.createLinearGradient(0, 0, 0, N); bg.addColorStop(0, c[0]); bg.addColorStop(0.5, c[2] || c[0]); bg.addColorStop(1, c[0]);
    g.fillStyle = bg; g.fillRect(0, 0, N, N);
    const lines = [];
    for (let i = 0; i < 46; i++) lines.push({ y: r() * N, x: r() * N, len: 40 + r() * 150, w: 0.8 + r() * 2, a: 0.35 + r() * 0.65 });
    _wsTile(g, N, () => {
      for (const l of lines) {
        const gr = g.createLinearGradient(l.x - l.len, 0, l.x, 0); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, c[1]);
        g.globalAlpha = l.a; g.fillStyle = gr; g.fillRect(l.x - l.len, l.y, l.len, l.w);
        g.globalAlpha = Math.min(1, l.a + 0.2); g.fillStyle = c[3] || c[1]; g.fillRect(l.x - 1.5, l.y - 0.3, 3, l.w + 0.6);
      }
      g.globalAlpha = 1;
    });
  },
});

// ── 🪞 Metal that moves, and one thing that should not be ──────────────────────────────────────────────
// Two finishes that are meant to read as ultra-polished metal (mirror chrome, heat-tinted titanium) and one that is
// not a material at all. They move in ways the older wraps do not: see the `bump`, `sway`, `spin` and `pulse` notes
// on WS_LOOKS.
const _wsRgba = (css, a) => { const n = parseInt(css.slice(1), 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`; };
Object.assign(WS_PATTERNS, {
  mercury(g, N, c, r) {   // pooled liquid metal: a bright silver ground, soft dark and light pools, and fine bright threads of flow
    g.fillStyle = c[0]; g.fillRect(0, 0, N, N);
    const pools = [];
    for (let i = 0; i < 18; i++) pools.push({ x: r() * N, y: r() * N, R: 34 + r() * 60, sx: 1.5 + r() * 1.8, rot: r() * 3.14, dark: i % 2 === 0 });
    const threads = [];
    for (let k = 0; k < 7; k++) threads.push({ y: (k + 0.5) * N / 7, ph: r() * 6.283, am: 5 + r() * 12, f: 1 + (r() * 2 | 0) });
    _wsTile(g, N, () => {
      for (const p of pools) {
        g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.scale(p.sx, 1);
        const col = p.dark ? c[2] : c[1], gr = g.createRadialGradient(0, 0, 0, 0, 0, p.R);
        gr.addColorStop(0, _wsRgba(col, p.dark ? 0.95 : 0.9)); gr.addColorStop(0.55, _wsRgba(col, p.dark ? 0.55 : 0.5)); gr.addColorStop(1, _wsRgba(col, 0));
        g.fillStyle = gr; g.fillRect(-p.R, -p.R, p.R * 2, p.R * 2); g.restore();
      }
      g.lineCap = 'round';
      for (const v of threads) {
        const path = () => { g.beginPath(); for (let x = 0; x <= N; x += 4) { const y = v.y + Math.sin(x / N * 6.283 * v.f + v.ph) * v.am; x ? g.lineTo(x, y) : g.moveTo(x, y); } };
        g.strokeStyle = _wsRgba(c[2], 0.5); g.lineWidth = 5; g.save(); g.translate(0, 3); path(); g.stroke(); g.restore();
        g.strokeStyle = _wsRgba(c[1], 0.95); g.lineWidth = 2.6; path(); g.stroke();
      }
    });
  },
  heat(g, N, c, r) {   // titanium that has been torched: the oxide colours in order, laid on the diagonal, with the brush marks left in it
    const STOPS = [[0, 0x7a8089], [0.14, 0xb9a374], [0.26, 0xe3bc5a], [0.38, 0xd9823a], [0.50, 0xb5407e], [0.62, 0x6a46c8], [0.76, 0x2f6fe3], [0.88, 0x47c3e8], [1, 0xa9b2bb]];
    const lut = [];
    for (let i = 0; i < 256; i++) {
      const t = i / 255; let k = 1; while (k < STOPS.length - 1 && STOPS[k][0] < t) k++;
      const [t0, a] = STOPS[k - 1], [t1, b] = STOPS[k], f = (t - t0) / (t1 - t0);
      const ch = (s) => Math.round(((a >> s) & 255) * (1 - f) + ((b >> s) & 255) * f);
      lut.push([ch(16), ch(8), ch(0)]);
    }
    const img = g.createImageData(N, N), d = img.data, brush = new Float32Array(N), grain = new Float32Array(N);
    for (let y = 0; y < N; y++) { brush[y] = r(); grain[y] = r(); }
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const u = (x + y) / N, f = u - Math.floor(u), m = 1 - Math.abs(2 * f - 1);          // there and back: the tile repeats with no seam
      const mm = Math.min(1, Math.max(0, m + (brush[y] - 0.5) * 0.045)), rgb = lut[(mm * 255) | 0];
      const k = 0.92 + grain[(y * 7 + x * 3) % N] * 0.14, o = (y * N + x) * 4;
      d[o] = Math.min(255, rgb[0] * k); d[o + 1] = Math.min(255, rgb[1] * k); d[o + 2] = Math.min(255, rgb[2] * k); d[o + 3] = 255;
    }
    g.putImageData(img, 0, 0);
  },
  tesseract(g, N, c, r) {   // a hypercube seen end-on: each cell is a square in a diamond in a square, down and down. c[1] is the light
    g.fillStyle = c[0]; g.fillRect(0, 0, N, N);
    const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    _wsTile(g, N, () => {
      let pts = [[0, 0], [N, 0], [N, N], [0, N]];
      for (let lv = 0; lv < 8; lv++) {
        const m = pts.map((p, i) => mid(p, pts[(i + 1) % 4]));
        g.globalAlpha = Math.max(0.15, 0.62 - lv * 0.07); g.fillStyle = lv & 1 ? (c[2] || c[0]) : (c[3] || c[0]);
        pts.forEach((p, i) => { const a = m[(i + 3) % 4], b = m[i]; g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(b[0], b[1]); g.lineTo(a[0], a[1]); g.closePath(); g.fill(); });
        g.globalAlpha = Math.max(0.55, 1 - lv * 0.07); g.strokeStyle = c[1]; g.lineWidth = Math.max(1.3, 4.6 - lv * 0.7); g.lineJoin = 'miter';
        g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.stroke();
        pts = m;
      }
      g.globalAlpha = 0.4; g.lineWidth = 1.4; g.strokeStyle = c[1];                      // the diagonals that run into the middle of every cell
      g.beginPath(); g.moveTo(0, 0); g.lineTo(N, N); g.moveTo(N, 0); g.lineTo(0, N); g.stroke();
      g.globalAlpha = 1;
    });
  },
});
// ── 🪨 Stone, a night drive, a drawing board and a kitchen floor ────────────────────────────────────────────────
// Four more patterns. Anything that repeats is drawn through _wsTile with its random numbers drawn FIRST, so every copy
// is the same and the seams meet.
Object.assign(WS_PATTERNS, {
  marble(g, N, c, r) {   // pale stone with clouds in it, grey veins that wander across and fork, and (c[3]) a thread of gold
    g.fillStyle = c[0]; g.fillRect(0, 0, N, N);
    const clouds = [];
    for (let i = 0; i < 28; i++) clouds.push({ x: r() * N, y: r() * N, R: 30 + r() * 70, a: 0.08 + r() * 0.12 });
    const veins = [];
    for (let k = 0; k < 7; k++) {
      const main = k < 2;
      veins.push({
        y: (k + 0.1 + r() * 0.8) * N / 7, main, w: main ? 3.4 + r() * 1.6 : 1.0 + r() * 1.1,
        terms: [[1 + (r() * 2 | 0), 16 + r() * 30, r() * 6.283], [3 + (r() * 3 | 0), 5 + r() * 12, r() * 6.283], [8 + (r() * 4 | 0), 1.2 + r() * 2.6, r() * 6.283]],
        forks: Array.from({ length: main ? 4 : 1 }, () => ({ x: r() * N, dy: (r() < 0.5 ? -1 : 1) * (22 + r() * 46), len: 70 + r() * 130 })),
      });
    }
    const yAt = (v, x) => { let y = v.y; for (const [f, A, ph] of v.terms) y += A * Math.sin(x / N * 6.283 * f + ph); return y; };
    _wsTile(g, N, () => {
      for (const o of clouds) {
        const gr = g.createRadialGradient(o.x, o.y, 0, o.x, o.y, o.R);
        gr.addColorStop(0, _wsRgba(c[1], o.a)); gr.addColorStop(1, _wsRgba(c[1], 0));
        g.fillStyle = gr; g.fillRect(o.x - o.R, o.y - o.R, o.R * 2, o.R * 2);
      }
      g.lineCap = 'round'; g.lineJoin = 'round';
      for (const v of veins) {
        const trace = (dy = 0) => { g.beginPath(); for (let x = 0; x <= N; x += 4) { const y = yAt(v, x) + dy; x ? g.lineTo(x, y) : g.moveTo(x, y); } };
        g.strokeStyle = _wsRgba(c[1], 0.22); g.lineWidth = v.w * 4.5; trace(); g.stroke();      // the blur of it under the stone
        g.strokeStyle = _wsRgba(c[2] || c[1], v.main ? 0.92 : 0.7); g.lineWidth = v.w; trace(); g.stroke();
        if (v.main && c[3]) { g.strokeStyle = _wsRgba(c[3], 0.9); g.lineWidth = Math.max(1, v.w * 0.36); trace(-v.w * 0.55); g.stroke(); }
        for (const f of v.forks) {                                                           // a vein splits and thins
          const y0 = yAt(v, f.x); g.strokeStyle = _wsRgba(c[2] || c[1], 0.62); g.lineWidth = Math.max(0.8, v.w * 0.55);
          g.beginPath(); for (let t = 0; t <= 1.001; t += 0.05) { const x = f.x + t * f.len, y = y0 + f.dy * (1 - (1 - t) * (1 - t)) + Math.sin(t * 9 + f.x) * 2.2; t ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
        }
      }
    });
  },
  terrazzo(g, N, c, r) {   // chips of coloured stone set in pale cement: c[0] is the cement, the rest are the chips
    g.fillStyle = c[0]; g.fillRect(0, 0, N, N);
    const chips = [];
    for (let i = 0; i < 170; i++) {
      const big = r() < 0.12, sides = 5 + (r() * 3 | 0), R = big ? 14 + r() * 14 : 4 + r() * 8;
      chips.push({ x: r() * N, y: r() * N, rot: r() * 6.283, sq: 0.55 + r() * 0.45, col: 1 + (r() * (c.length - 1) | 0),
        pts: Array.from({ length: sides }, (_, j) => [j / sides * 6.283, R * (0.62 + r() * 0.5)]) });
    }
    _wsTile(g, N, () => {
      for (const o of chips) {
        g.save(); g.translate(o.x, o.y); g.rotate(o.rot); g.scale(1, o.sq);
        g.beginPath(); o.pts.forEach(([a, rr], j) => { const x = Math.cos(a) * rr, y = Math.sin(a) * rr; j ? g.lineTo(x, y) : g.moveTo(x, y); }); g.closePath();
        g.fillStyle = c[o.col]; g.fill(); g.strokeStyle = 'rgba(0,0,0,0.22)'; g.lineWidth = 1; g.stroke();
        g.restore();
      }
    });
  },
  blueprint(g, N, c, r) {   // c[0] paper blue, c[1] the line, c[2] the faint grid, c[3] the red-pencil marks. Circles, dimension lines, a title block
    g.fillStyle = c[0]; g.fillRect(0, 0, N, N);
    const marks = [];
    for (let i = 0; i < 6; i++) marks.push({ k: 'circle', x: r() * N, y: r() * N, R: 16 + r() * 32 });
    for (let i = 0; i < 5; i++) marks.push({ k: 'dim', x: r() * N, y: r() * N, len: 50 + r() * 90, v: r() < 0.4, txt: (2 + r() * 98).toFixed(1) });
    for (let i = 0; i < 4; i++) marks.push({ k: 'angle', x: r() * N, y: r() * N, a: r() * 6.283, len: 40 + r() * 60 });
    for (let i = 0; i < 3; i++) marks.push({ k: 'hatch', x: r() * N, y: r() * N, w: 26 + r() * 40, h: 18 + r() * 30 });
    _wsTile(g, N, () => {
      g.lineWidth = 1; g.strokeStyle = _wsRgba(c[2], 0.5);
      for (let i = 0; i <= 32; i++) { const p = i * N / 32; g.beginPath(); g.moveTo(p, 0); g.lineTo(p, N); g.moveTo(0, p); g.lineTo(N, p); g.stroke(); }
      g.strokeStyle = _wsRgba(c[1], 0.5); g.lineWidth = 1.5;
      for (let i = 0; i <= 8; i++) { const p = i * N / 8; g.beginPath(); g.moveTo(p, 0); g.lineTo(p, N); g.moveTo(0, p); g.lineTo(N, p); g.stroke(); }
      g.font = '11px monospace'; g.textBaseline = 'middle';
      for (const m of marks) {
        g.strokeStyle = c[1]; g.fillStyle = c[1]; g.lineWidth = 1.6;
        if (m.k === 'circle') {
          g.beginPath(); g.arc(m.x, m.y, m.R, 0, 6.283); g.stroke();
          g.beginPath(); g.arc(m.x, m.y, m.R * 0.45, 0, 6.283); g.stroke();
          g.lineWidth = 1; g.beginPath(); g.moveTo(m.x - m.R - 8, m.y); g.lineTo(m.x + m.R + 8, m.y); g.moveTo(m.x, m.y - m.R - 8); g.lineTo(m.x, m.y + m.R + 8); g.stroke();
        } else if (m.k === 'dim') {
          g.save(); g.translate(m.x, m.y); if (m.v) g.rotate(1.5708);
          g.beginPath(); g.moveTo(0, 0); g.lineTo(m.len, 0); g.moveTo(0, -7); g.lineTo(0, 7); g.moveTo(m.len, -7); g.lineTo(m.len, 7); g.stroke();
          g.beginPath(); g.moveTo(0, 0); g.lineTo(8, -3); g.lineTo(8, 3); g.closePath(); g.moveTo(m.len, 0); g.lineTo(m.len - 8, -3); g.lineTo(m.len - 8, 3); g.closePath(); g.fill();
          g.fillStyle = c[0]; g.fillRect(m.len / 2 - 17, -7, 34, 14); g.fillStyle = c[1]; g.textAlign = 'center'; g.fillText(m.txt, m.len / 2, 0);
          g.restore();
        } else if (m.k === 'angle') {
          g.strokeStyle = c[3] || c[1]; g.lineWidth = 1.4; g.beginPath(); g.moveTo(m.x, m.y); g.lineTo(m.x + Math.cos(m.a) * m.len, m.y + Math.sin(m.a) * m.len);
          g.moveTo(m.x, m.y); g.lineTo(m.x + m.len, m.y); g.stroke(); g.beginPath(); g.arc(m.x, m.y, 18, 0, m.a); g.stroke();
        } else {
          g.save(); g.beginPath(); g.rect(m.x, m.y, m.w, m.h); g.stroke(); g.clip(); g.lineWidth = 1;
          for (let k = -m.h; k < m.w; k += 6) { g.beginPath(); g.moveTo(m.x + k, m.y + m.h); g.lineTo(m.x + k + m.h, m.y); g.stroke(); } g.restore();
        }
      }
    });
  },
  synthwave(g, N, c, r) {   // c[0] night, c[1] magenta (it glows), c[2] cyan, c[3] sun. A striped sun on a horizon over a perspective grid; dark at top and bottom so it repeats
    const H = N * 0.54;
    const sky = g.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, c[0]); sky.addColorStop(0.72, _wsRgba(c[1], 0.30)); sky.addColorStop(1, _wsRgba(c[3], 0.42));
    g.fillStyle = c[0]; g.fillRect(0, 0, N, N); g.fillStyle = sky; g.fillRect(0, 0, N, H);
    const cx = N / 2, cy = H - N * 0.04, R = N * 0.2;
    const sun = g.createLinearGradient(0, cy - R, 0, cy + R * 0.2);
    sun.addColorStop(0, c[3]); sun.addColorStop(1, c[1]);
    g.save(); g.beginPath(); g.rect(0, 0, N, H); g.clip();
    g.fillStyle = sun; g.beginPath(); g.arc(cx, cy, R, 0, 6.283); g.fill();
    g.fillStyle = c[0];
    for (let i = 0; i < 6; i++) { const y = cy - R * 0.1 + i * R * 0.19, h = 1.5 + i * 2.4; g.fillRect(cx - R - 2, y, R * 2 + 4, h); }   // the slits widen toward the horizon
    g.restore();
    g.strokeStyle = c[1]; g.lineWidth = 3; g.beginPath(); g.moveTo(0, H); g.lineTo(N, H); g.stroke();
    g.fillStyle = c[0]; g.fillRect(0, H + 1.5, N, N - H);
    g.lineWidth = 1.6;
    for (let i = -16; i <= 16; i++) {   // the lines converging on the horizon
      g.strokeStyle = _wsRgba(c[2], 0.85); g.beginPath(); g.moveTo(cx + i * N * 0.03, H + 2); g.lineTo(cx + i * N * 0.19, N); g.stroke();
    }
    for (let k = 1; k <= 9; k++) {      // and the rungs, spaced wider the nearer they come
      const y = H + (N - H) * Math.pow(k / 9, 2.1); g.strokeStyle = _wsRgba(c[2], 0.85); g.beginPath(); g.moveTo(0, y); g.lineTo(N, y); g.stroke();
    }
    const fade = g.createLinearGradient(0, N * 0.82, 0, N); fade.addColorStop(0, _wsRgba(c[0], 0)); fade.addColorStop(1, c[0]);
    g.fillStyle = fade; g.fillRect(0, N * 0.82, N, N * 0.18);
  },
});
// 🩸 CRIMSON FRACTURE (a shop wrap): deep matte black with sharp, irregular crimson cracks running diagonally, like shattered glass. The pattern is drawn with its cracks in colour 1 and a dark-red metallic edge in
// colour 2, so the glow layer (colour 1 only, on black) lights just the cracks. Drawn nine times over (the tile's neighbours too) so the cracks run across the texture's seams.
WS_PATTERNS.crimsonFracture = (g, n, c, rnd) => {
  g.fillStyle = c[0]; g.fillRect(0, 0, n, n);
  const cracks = [];
  const grow = (x, y, ang, len, depth) => {
    const pts = [[x, y]]; let a = ang, px = x, py = y;
    for (let d = 0; d < len; d += 11) {
      a += (rnd() - 0.5) * 0.95; const l = 7 + rnd() * 15; px += Math.cos(a) * l; py += Math.sin(a) * l; pts.push([px, py]);
      if (depth < 1 && rnd() < 0.16) grow(px, py, a + (rnd() < 0.5 ? -1 : 1) * (0.5 + rnd() * 0.8), len * 0.42, depth + 1);
    }
    cracks.push([pts, depth]);
  };
  for (let i = 0; i < 3; i++) grow(rnd() * n, rnd() * n, -0.62 + (rnd() - 0.5) * 0.5, 110 + rnd() * 90, 0);       // diagonal: up and to the right
  for (const ox of [-n, 0, n]) for (const oy of [-n, 0, n]) {
    g.save(); g.translate(ox, oy); g.lineCap = 'round'; g.lineJoin = 'round';
    for (const [pts, depth] of cracks) {
      g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.strokeStyle = c[2]; g.lineWidth = 3.0 - depth * 0.8; g.stroke();       // the dark metallic-red edge
      g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.strokeStyle = c[1]; g.lineWidth = 1.15 - depth * 0.3; g.stroke();       // the crack itself
    }
    g.restore();
  }
};

// ── the designer wraps (collection-wraps.js) ──
(() => {
  'use strict';

  const tau = Math.PI * 2, patterns = {};
  function fill(g, color, n) { g.fillStyle = color; g.fillRect(0, 0, n, n); }
  function line(g, points, color, width = 1, close = false) {
    g.beginPath();
    points.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y));
    if (close) g.closePath();
    g.strokeStyle = color; g.lineWidth = width; g.stroke();
  }
  function polygon(g, points, color) {
    g.beginPath(); points.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y));
    g.closePath(); g.fillStyle = color; g.fill();
  }
  function grain(g, n, rnd, count, dark, light) {
    for (let i = 0; i < count; i++) {
      g.fillStyle = rnd() < .55 ? dark : light;
      g.fillRect(rnd() * n, rnd() * n, .5 + rnd() * 2, .5 + rnd());
    }
  }

  patterns.monarchWing = (g, n, c, rnd) => {
    const wash = g.createLinearGradient(0, 0, n, n);
    wash.addColorStop(0, '#142854'); wash.addColorStop(.44, c[1]); wash.addColorStop(1, c[0]); fill(g, wash, n);
    for (let y = -3; y < n; y += 4) for (let x = -4; x < n; x += 4) {
      g.fillStyle = rnd() < .5 ? 'rgba(133,205,255,.25)' : 'rgba(3,8,35,.28)';
      g.beginPath(); g.ellipse(x + (y % 8) / 2, y, 1.1, 2.6, -.56, 0, tau); g.fill();
    }
    const origin = [-15, 246];
    for (const [x, y] of [[48,-6],[119,-8],[205,-4],[264,42],[264,124],[260,215]]) {
      g.beginPath(); g.moveTo(...origin); g.bezierCurveTo(x * .46, 149, x * .81 - 25, y + 55, x, y);
      g.strokeStyle = '#070c20'; g.lineWidth = 4; g.stroke();
      g.strokeStyle = '#131a38'; g.lineWidth = 1.1; g.stroke();
    }
    g.beginPath(); g.moveTo(19, -5); g.bezierCurveTo(136, 47, 182, 131, 260, 254);
    g.strokeStyle = '#080e22'; g.lineWidth = 7; g.stroke();
    for (let i = 0; i < 21; i++) {
      const t = i / 20, x = 37 + Math.sin(t * 1.25) * 229, y = t * t * 233;
      g.fillStyle = i % 3 ? '#7ebbe8' : '#d3e8fc'; g.beginPath(); g.ellipse(x, y + 8, 2, 3.7, -.65, 0, tau); g.fill();
    }
  };

  patterns.woodcutWaves = (g, n, c, rnd) => {
    fill(g, c[0], n);
    for (const [x, y, scale] of [[-50,65,.83],[75,64,.96],[203,71,.88],[-70,166,1.05],[75,176,1.05],[216,170,.93],[-32,255,.87],[104,260,1.03],[225,267,1]]) {
      g.save(); g.translate(x, y); g.scale(scale, scale);
      g.beginPath(); g.moveTo(-54, 29); g.bezierCurveTo(-16, 8, -14, -39, 32, -43);
      g.bezierCurveTo(64, -53, 70, -15, 46, -10); g.bezierCurveTo(55, -29, 28, -35, 23, -13);
      g.bezierCurveTo(17, 6, 62, 15, 79, 30); g.lineTo(77, 48); g.lineTo(-66, 48); g.closePath();
      g.fillStyle = c[1]; g.fill(); g.strokeStyle = '#162648'; g.lineWidth = 1.8; g.stroke();
      for (let i = 0; i < 9; i++) {
        g.beginPath(); g.moveTo(-64 + i * 1.6, 45); g.bezierCurveTo(-4 + i * 3, 9 + i * 3, -5 + i * 2, -48 + i * 6, 44 + i * 3, -39 + i * 8);
        g.strokeStyle = i % 3 ? '#6883a8' : '#c0c4bb'; g.lineWidth = .85; g.stroke();
      }
      for (let i = 0; i < 27; i++) {
        const t = rnd() * Math.PI, r = 24 + rnd() * 18;
        const px = 32 + Math.cos(t) * r, py = -12 - Math.sin(t) * r;
        line(g, [[px - 1,py + 2],[px,py],[px + 2.8,py - 1.6]], c[0], .75);
      }
      g.restore();
    }
    grain(g, n, rnd, 1700, 'rgba(32,27,24,.09)', 'rgba(255,254,225,.15)');
  };

  patterns.marbleRose = (g, n, c, rnd) => {
    fill(g, c[0], n);
    for (let i = 0; i < 44; i++) {
      const x = rnd() * n, y = rnd() * n, r = 18 + rnd() * 44;
      const fog = g.createRadialGradient(x,y,0,x,y,r);
      fog.addColorStop(0,'rgba(127,133,147,.17)'); fog.addColorStop(1,'rgba(127,133,147,0)');
      g.fillStyle = fog; g.fillRect(x-r,y-r,r*2,r*2);
    }
    for (let i = -3; i < 7; i++) {
      const main = [];
      for (let x = -12; x <= n + 18; x += 7) {
        main.push([x, i * 62 + x * .59 + 12 * Math.sin(x * .037 + i) + 7 * Math.sin(x * .091 - i) + (rnd()-.5)*8]);
      }
      line(g, main, 'rgba(122,132,144,.12)', 8); line(g, main, '#aba8ac', 1.1);
      for (let j = 4; j < main.length - 5; j += 5) {
        const [x,y] = main[j], d = 11 + rnd() * 20;
        line(g, [[x,y],[x+8,y-d*.48],[x+17,y-d*.65],[x+25,y-d]], '#bcb9bd', .75);
        if ((i+j)%4 === 0) line(g, main.slice(j,j+4), c[1], 1.25);
      }
    }
  };

  patterns.opalFlecks = (g, n, c, rnd) => {
    const glaze = g.createLinearGradient(0,n,n,0);
    glaze.addColorStop(0,'#cacae3'); glaze.addColorStop(.3,c[0]); glaze.addColorStop(.74,'#e3e9ea'); glaze.addColorStop(1,'#fff4ee'); fill(g,glaze,n);
    const pearl = [c[1], '#f0a599', '#bea7f1', '#6eacfa', '#e5e8fa'];
    for (let i = 0; i < 235; i++) {
      const x = rnd()*n, y = rnd()*n, r = 2 + rnd()*13, a = rnd()*tau;
      const points = Array.from({length: 5}, (_,j) => {
        const b = a + j*tau/5, d = r*(.45+rnd()*.55);
        return [x+Math.cos(b)*d,y+Math.sin(b)*d*.62];
      });
      const flash = g.createLinearGradient(x-r,y-r,x+r,y+r);
      flash.addColorStop(0, '#ffffff00'); flash.addColorStop(.45, pearl[i%pearl.length]); flash.addColorStop(1, '#ffffff00');
      g.globalAlpha = .28 + rnd()*.54; polygon(g,points,flash);
    }
    g.globalAlpha = 1;
    grain(g,n,rnd,760,'rgba(56,69,103,.08)','rgba(255,255,255,.65)');
  };

  patterns.raceLivery = (g, n, c, rnd, look) => {
    fill(g,c[0],n);
    for (const start of [-160,96,352]) {
      polygon(g,[[start,0],[start+91,0],[start-44,n],[start-135,n]],c[2]);
      polygon(g,[[start+6,0],[start+23,0],[start-112,n],[start-129,n]],c[1]);
      polygon(g,[[start+77,0],[start+82,0],[start-53,n],[start-58,n]],c[1]);
    }
    for (const [x,y] of [[11,16],[140,139]]) {
      g.fillStyle = c[2]; g.fillRect(x,y,100,70);
      g.fillStyle = c[1]; g.fillRect(x+3,y+3,94,64);
      g.fillStyle = c[2]; g.font = 'italic 900 49px sans-serif'; g.fillText(look.number,x+12,y+53);
      g.font = '800 10px sans-serif'; g.fillText(look.team,x+7,y+64,86);
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) if ((i+j)%2) g.fillRect(x+76+i*5,y+8+j*5,5,5);
    }
    for (const [x,y,label] of [[124,38,'VECTOR OIL'],[34,140,'SLATE TIRES'],[13,223,'GRIP LAB'],[142,244,'PIT WORKS']]) {
      g.font = 'italic 900 13px sans-serif'; g.strokeStyle = c[2]; g.lineWidth = 2;
      g.strokeText(label,x,y); g.fillStyle = c[1]; g.fillText(label,x,y);
    }
    grain(g,n,rnd,1800,'rgba(18,14,22,.23)','rgba(242,228,204,.29)');
    for (let i = 0; i < 28; i++) {
      const x = rnd()*n, y = rnd()*n; line(g,[[x,y],[x+2+rnd()*8,y-1]],'rgba(224,214,199,.42)',.8);
    }
  };

  patterns.goldTwill = (g, n, c, rnd) => {
    fill(g,c[0],n);
    const size = 8;
    for (let y = 0; y < n; y += size) for (let x = 0; x < n; x += size) {
      const v = ((x/size - y/size + n/size) % 4) < 2, gold = rnd() < .043;
      const l = v ? g.createLinearGradient(x,y,x+size,y) : g.createLinearGradient(x,y,x,y+size);
      l.addColorStop(0,'#101217'); l.addColorStop(.32,gold ? '#ad8845' : v ? '#4a505a' : '#343840');
      l.addColorStop(.57,gold ? '#5a452b' : '#30353e'); l.addColorStop(1,'#15191d');
      g.fillStyle = l; g.fillRect(x,y,size,size);
      for (let k = 1; k < size; k += 2) line(g,v ? [[x+k,y],[x+k,y+size]] : [[x,y+k],[x+size,y+k]],'rgba(9,12,17,.36)',.48);
    }
  };

  patterns.parchmentChart = (g, n, c, rnd) => {
    fill(g,c[0],n);
    for (let i = 0; i < 130; i++) {
      const x = rnd()*n, y = rnd()*n, r = 5+rnd()*33;
      const stain = g.createRadialGradient(x,y,0,x,y,r);
      stain.addColorStop(0,i%2 ? '#744b2b33' : '#fff3cd62'); stain.addColorStop(1,'#a2763900');
      g.fillStyle = stain; g.fillRect(x-r,y-r,r*2,r*2);
    }
    for (let p = 12; p < n; p += 32) {
      line(g,[[p,0],[p,n]],'#775b422e',.7); line(g,[[0,p],[n,p]],'#775b422e',.7);
    }
    for (const [x,y,rx,ry] of [[31,36,58,56],[234,202,57,68],[87,184,25,41],[166,98,20,27],[216,82,10,13]]) {
      const coast = Array.from({length: 46},(_,i) => {
        const a = i*tau/46, r = .83+Math.sin(a*5)*.16+rnd()*.24;
        return [x+Math.cos(a)*rx*r,y+Math.sin(a)*ry*r];
      });
      polygon(g,coast,'#977a4c3b'); line(g,coast,c[1],1.2,true);
      line(g, coast.map(([px,py]) => [x+(px-x)*.90,y+(py-y)*.90]), '#7d664c91',.6,true);
    }
    for (const [x,y,r] of [[55,119,21],[191,45,18]]) {
      g.beginPath(); g.arc(x,y,r*.72,0,tau); g.strokeStyle=c[1]; g.lineWidth=.9; g.stroke();
      for (let i=0;i<8;i++) {
        const a = i*tau/8, d = i%2 ? .59 : 1;
        const tip = [x+Math.cos(a)*r*d,y+Math.sin(a)*r*d];
        const edge = [x+Math.cos(a+1.57)*4,y+Math.sin(a+1.57)*4];
        polygon(g,[[x,y],tip,edge],c[1]); line(g,[[x,y],tip,[2*x-edge[0],2*y-edge[1]]],c[1],.65);
      }
      g.fillStyle=c[1]; g.font='italic 9px serif'; g.fillText('N',x-3,y-r-3);
    }
    g.strokeStyle=c[1]; g.lineWidth=1.25; g.beginPath(); g.moveTo(123,155);
    g.bezierCurveTo(124,137,147,137,145,155); g.bezierCurveTo(141,176,159,174,161,158);
    g.bezierCurveTo(161,145,176,147,181,139); g.lineTo(176,148); g.lineTo(186,148); g.stroke();
    for (let i=0;i<5;i++) line(g,[[123+i*13,171],[127+i*13,169],[131+i*13,171]], '#785438', .75);
    g.fillStyle=c[1]; g.font='italic 9px serif';
    for (const [x,y,label] of [[77,54,"37\u00b0 18' N"],[106,124,'Here be leviathans'],[31,218,'Cinder Shoals'],[110,239,"61\u00b0 04' W"],[163,116,'North Reach']]) g.fillText(label,x,y);
    grain(g,n,rnd,1300,'#45302026','#fff5d535');
  };

  patterns.dichroicFacets = (g, n, c, rnd) => {
    fill(g,c[0],n);
    const shades = [c[0], '#f1c280', '#aa8cbb', '#6caacd', c[1], '#d09dc8'];
    const pts = Array.from({length: 10}, (_,y) => Array.from({length: 10}, (_,x) => [x*35-24+(rnd()-.5)*29,y*35-23+(rnd()-.5)*29]));
    for (let y=0;y<9;y++) for (let x=0;x<9;x++) {
      const a=pts[y][x],b=pts[y][x+1],d=pts[y+1][x],e=pts[y+1][x+1];
      for (const p of [[a,b,e],[a,e,d]]) {
        const f=g.createLinearGradient(...p[0],...p[2]);
        f.addColorStop(0,shades[Math.floor(rnd()*shades.length)]); f.addColorStop(1,shades[Math.floor(rnd()*shades.length)]);
        polygon(g,p,f); line(g,p,'#ffefd556',.52,true);
      }
    }
  };

  patterns.weatheredCopper = (g, n, c, rnd) => {
    const copper=g.createLinearGradient(0,0,n,n);
    copper.addColorStop(0,'#6c3e32'); copper.addColorStop(.22,c[0]); copper.addColorStop(.38,'#e2a071');
    copper.addColorStop(.68,'#a95e40'); copper.addColorStop(.86,'#dc9567'); copper.addColorStop(1,'#6c3e32'); fill(g,copper,n);
    for (let i=0;i<4700;i++) {
      const x=rnd()*n,y=rnd()*n;
      const seam = Math.abs(y-127-Math.sin(x*.034)*14), edge = Math.min(x,y,n-x,n-y,seam*.78);
      if (edge<9+rnd()*30 || rnd()<.05) {
        g.fillStyle=[c[1],'#28675c','#58aa95','#814632','#91baa1'][i%5];
        g.globalAlpha=.16+rnd()*.57;
        const w=1+rnd()*8,h=1+rnd()*6;
        polygon(g,[[x,y-h*.3],[x+w*.63,y],[x+w,y+h*.72],[x+w*.27,y+h],[x-w*.28,y+h*.44]],g.fillStyle);
      }
    }
    g.globalAlpha=1;
    grain(g,n,rnd,2000,'#53282035','#ffbc8c36');
    for(let i=0;i<62;i++) {
      const x=rnd()*n,y=rnd()*n; line(g,[[x,y],[x+3+rnd()*13,y+2]],'#faad7758',.7);
    }
  };

  patterns.arcadeCarpet = (g, n, c, rnd) => {
    fill(g,c[0],n);
    grain(g,n,rnd,3100,'#08091566','#6e4d863d');
    const neon=[c[1],'#48e1cf','#fae455','#9e7bf9','#f58062'];
    for(let row=0;row<7;row++) for(let col=0;col<7;col++) {
      const x=col*39+8+rnd()*18,y=row*39+6+rnd()*21,k=(row*7+col)%5;
      g.save(); g.translate(x,y); g.rotate((rnd()-.5)*2.7);
      const color=neon[Math.floor(rnd()*neon.length)];
      if(k===0) line(g,[[-12,9],[-7,-7],[-2,4],[4,-9],[11,5]],color,2.2);
      else if(k===1) { g.beginPath(); g.moveTo(-11,7); g.bezierCurveTo(-16,-11,6,-11,1,0); g.bezierCurveTo(-2,11,15,7,12,-5); g.strokeStyle=color; g.lineWidth=2.4; g.stroke(); }
      else if(k===2) { line(g,[[-10,8],[2,-10],[10,6]],color,1.7,true); line(g,[[-5,6],[3,-4],[10,8]],'#faacde80',.7); }
      else if(k===3) polygon(g,Array.from({length:10},(_,i) => {const a=i*tau/10,r=i%2?3.7:10;return [Math.sin(a)*r,-Math.cos(a)*r];}),color);
      else { line(g,[[-8,0],[8,0]],color,1.5); line(g,[[0,-8],[0,8]],color,1.5); }
      g.restore();
    }
    grain(g,n,rnd,200,'#9364bc94','#d2b3e0a5');
  };

  patterns.newsprint = (g, n, c, rnd) => {
    fill(g,'#c0bcb4',n);
    const copy = ['Arena officials reported no change.', 'Critics blame an unlikely bounce.', 'The record remains under review.', 'Queue times held steady all week.'];
    function clip(x,y,a,title,lines,picture) {
      g.save(); g.translate(x,y); g.rotate(a);
      const paper=Array.from({length:17},(_,i) => [i*7,-rnd()*4]);
      for(let i=16;i>=0;i--) paper.push([i*7,83+rnd()*5]);
      g.shadowColor='#33312f77'; g.shadowBlur=3; g.shadowOffsetY=2;
      polygon(g,paper,c[0]); g.shadowColor='transparent';
      g.fillStyle=c[1]; g.font='bold 7px Georgia, serif'; g.fillText(title,4,9,104);
      line(g,[[4,12],[108,12]],c[1],.85);
      g.font='900 10px Georgia, serif'; lines.forEach((t,i) => g.fillText(t,4,23+i*10,104));
      const top=18+lines.length*10;
      if(picture) for(let py=top;py<80;py+=2) for(let px=5;px<48;px+=2) {
        const inPortrait=Math.hypot((px-24)*.95,(py-61)*1.1)<16 || (py>71 && Math.abs(px-25)<19);
        g.beginPath(); g.arc(px,py,(inPortrait ? .70 : .27)+rnd()*.47,0,tau); g.fill();
      }
      g.font='3.8px Georgia, serif';
      for(let py=top+4;py<82;py+=4.7) {
        if(!picture) g.fillText(copy[Math.floor(rnd()*copy.length)],4,py,49);
        g.fillText(copy[Math.floor(rnd()*copy.length)],56,py,51);
      }
      g.restore();
    }
    clip(-18,-14,-.17,'THE ARENA REGISTER',['OVERTIME RETURNS'],true);
    clip(92,-12,.18,'METRO SPORTS',['NO HITMARKER IN SIGHT'],false);
    clip(166,48,.25,'THE EVENING ROUND',['BOT WINS REMATCH'],true);
    clip(-36,109,-.18,'ARENA WEEKLY',['TRADE DEAL COLLAPSES'],false);
    clip(63,67,-.12,'THE DAILY RESPAWN',['LOCAL MAN LOSES 37','RANKED MATCHES,','BLAMES CROSSHAIR'],true);
    clip(143,169,.18,'THE ARENA REGISTER',['OBJECTIVE STILL EMPTY'],true);
    clip(4,196,-.17,'LAST ROUND EDITION',['MORE AT RESPAWN'],true);
    clip(48,148,.14,'ARENA CLASSIFIEDS',['ONE OWNER. NO RECOIL.'],false);
    grain(g,n,rnd,790,'#22222228','#ffffff38');
  };

  patterns.prestige_untouchable = (g, n, c, rnd) => {
    fill(g,c[0],n);
    for (let i=0;i<25;i++) {
      line(g,[[16+i*9,34],[7+i*9,222]],i===24 ? '#bd9040' : c[1], i===24 ? 3 : 2);
    }
    grain(g,n,rnd,1100,'#2927230c','#ffffff19');
  };
  patterns.prestige_against_all_odds = (g, n, c, rnd) => {
    fill(g,c[0],n);
    grain(g,n,rnd,2100,'#12141739','#eef3ff12');
    for (let i=0;i<5;i++) {
      const x=29+i*38, color=i===4 ? '#e4b656' : c[1];
      polygon(g,[[x-13,224],[x+9,164],[x+46,48],[x+59,33],[x+24,158],[x+8,190]],color);
      line(g,[[x+7,179],[x+51,44]],i===4 ? '#fff0bd' : '#f6f8fa',1);
    }
  };
  patterns.prestige_legends_mark = (g, n, c, rnd) => {
    fill(g,c[0],n);
    for (let y=0;y<n;y+=16) line(g,[[0,y],[n,y]],'#c9bd8e19',.8);
    for (const y of [64,192]) for (const x of [64,192]) {
      line(g,[[x,y-33],[x+27,y-20],[x+27,y+12],[x,y+35],[x-27,y+12],[x-27,y-20]],c[1],1.6,true);
      polygon(g,[[x-19,y-12],[x-10,y-5],[x,y-18],[x+10,y-5],[x+19,y-12],[x+14,y+9],[x-14,y+9]],c[1]);
      line(g,[[x-12,y+15],[x+12,y+15]],c[1]);
    }
    grain(g,n,rnd,900,'#00000012','#fffdf216');
  };
  patterns.prestige_deadeye = (g, n, c) => {
    fill(g,c[0],n);
    for (const [x,y] of [[64,64],[192,192],[-64,192],[192,-64]]) {
      for (const r of [18,31,50,72]) {
        g.beginPath(); g.arc(x,y,r,0,tau); g.strokeStyle=r===18 ? c[1] : '#769587'; g.lineWidth=r===18 ? 2 : 1; g.stroke();
      }
      for (let i=0;i<8;i++) {
        const a=i*tau/8, u=Math.cos(a),v=Math.sin(a);
        line(g,[[x+u*35,y+v*35],[x+u*62,y+v*62]],c[1]);
      }
      polygon(g,[[x,y-5],[x+5,y],[x,y+5],[x-5,y]],'#f1c48c');
    }
  };
  patterns.prestige_first_hundred = (g, n, c) => {
    fill(g,c[0],n);
    for (let y=0;y<10;y++) for (let x=0;x<10;x++) {
      const px=12+x*25.6,py=12+y*25.6,r=(x===9 && y===9) ? 6 : 3;
      polygon(g,[[px,py-r],[px+r,py],[px,py+r],[px-r,py]],r===6 ? '#f7dd94' : c[1]);
    }
    for (const x of [0,128,256]) line(g,[[x,0],[x,n]],'#a6c5cb55',1);
  };
  patterns.prestige_worldbreaker = (g, n, c) => {
    const pearl = g.createLinearGradient(0,0,n,n);
    pearl.addColorStop(0,'#e5dfd8'); pearl.addColorStop(.52,c[0]); pearl.addColorStop(1,'#dddedc'); fill(g,pearl,n);
    for (const x of [0,128,256]) {
      line(g,[[x,0],[x+42,n]],c[1],2);
      line(g,[[x+4,0],[x+46,n]],'#c7a35d80',1);
    }
    for (const [x,y] of [[64,64],[192,192]]) {
      const frame=[[x,y-34],[x+38,y-19],[x+32,y+22],[x,y+37],[x-32,y+22],[x-38,y-19]];
      polygon(g,frame,c[0]); line(g,frame,c[1],2,true);
      g.fillStyle='#6c512d'; g.textAlign='center'; g.textBaseline='middle'; g.font='900 39px sans-serif'; g.fillText('#1',x,y+2);
    }
  };

  Object.assign(WS_PATTERNS, patterns);
})();
