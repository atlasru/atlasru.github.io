(() => {
  const canvas = document.querySelector('#relief');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const {sin,cos,exp}=Math;
  const bell=(a,b)=>exp(-a*a-b*b);
  function height(x,y) {
    const u=x + .11*sin(5*y+2*x) + .05*sin(9*y-4*x);
    const v=y + .09*sin(4*x-1.6*y) + .04*sin(8*x+7*y);
    const peak = .92*bell((u-.24)*2.21,(v+.24)*2.2)
      + .53*bell((x+.53)*2.7,(v+.35)*2.2)
      + .57*bell((u-.48)*2.9,(y-.50)*3.2)
      + .32*bell((x+.16)*3,(v-.5)*3.4);
    return peak*(1+.04*cos(9*u+4*v)) + .032*cos(x*4+y*4) + .013*sin(x*9-y*5);
  }
  function draw(yaw) {
    const width=canvas.clientWidth;
    const W=canvas.width=Math.round(width * Math.min(devicePixelRatio, 2));
    const H=canvas.height=Math.round(W * 500/720);
    const paper=document.createElement('canvas');
    paper.width=W*3;
    paper.height=H*3;
    const pen=paper.getContext('2d');
    const c=cos(yaw), s=sin(yaw);
    pen.setTransform(paper.width/720,0,0,paper.height/500,0,0);
    const total=Math.max(66,Math.min(145,Math.round(width/4.7)));
    for(let i=0;i<=total;i++){
      const v=i/total*2-1;
      const line=new Path2D();
      for(let j=0;j<=300;j++){
        const u=j/150-1;
        const x=360+244*(u*c-v*s), y=303+100*(v*c+u*s)-254*height(u,v);
        if(!j)line.moveTo(x,y);else line.lineTo(x,y)
      }
      const shape=new Path2D(line);
      shape.lineTo(360+244*(c-v*s),308+100*(v*c+s));
      shape.lineTo(360+244*(-c-v*s),308+100*(v*c-s));
      shape.closePath();
      pen.fillStyle='#fff';
      pen.fill(shape);
      pen.strokeStyle='#0a0a0a';
      pen.lineWidth=156/total;
      pen.stroke(line);
    }
    ctx.imageSmoothingQuality='high';
    ctx.drawImage(paper,0,0,W,H);
    paper.width=0;
  }
  let last=0;
  const redraw=()=>{
    if(canvas.clientWidth===last)return;
    last=canvas.clientWidth;
    draw(.52);
  };
  redraw();
  let resize;
  window.addEventListener('resize',()=>{clearTimeout(resize);resize=setTimeout(redraw,150)});
})();
