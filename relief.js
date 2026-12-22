(() => {
  const canvas = document.querySelector('#relief');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const {sin, cos, exp}=Math;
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
  // Sample the surface once. Moving the camera only needs bilinear lookups.
  const size = 240;
  const stride = size + 1;
  const grid = new Float32Array(stride * stride);
  for (let y = 0; y <= size; y++) {
    for (let x = 0; x <= size; x++) {
      grid[y * stride + x] = height(2 * x / size - 1, 2 * y / size - 1);
    }
  }

  function sample(x, y) {
    const sx = Math.max(0, Math.min(size, (x + 1) * size / 2));
    const sy = Math.max(0, Math.min(size, (y + 1) * size / 2));
    const a = Math.min(size - 1, Math.floor(sx));
    const b = Math.min(size - 1, Math.floor(sy));
    const i = b * stride + a;
    const dx = sx - a, dy = sy - b;
    return (grid[i] * (1 - dx) + grid[i + 1] * dx) * (1 - dy)
      + (grid[i + stride] * (1 - dx) + grid[i + stride + 1] * dx) * dy;
  }

  const reset = document.querySelector('.terrain .reset');
  const paper = document.createElement('canvas');
  const pen = paper.getContext('2d');
  const baseTilt = Math.asin(100 / 244);
  const c = cos(.52), s = sin(.52);
  let yaw = 0, tilt = baseTilt;
  let drag = null, frame = 0;

  // Clip each scan line to the rotated square. Re-slicing the same terrain
  // keeps the engraving legible even when the view turns through 90 degrees.
  function draw() {
    frame = 0;
    const width = canvas.clientWidth;
    if (!width) return;
    const ratio = Math.min(devicePixelRatio, 2);
    const W = Math.round(width * ratio), H = Math.round(W * 500 / 720);
    const scale = drag ? 1 : ratio > 1.5 ? 2 : 3;
    if (canvas.width !== W || canvas.height !== H) {
      canvas.width = W;
      canvas.height = H;
    }
    if (paper.width !== W * scale || paper.height !== H * scale) {
      paper.width = W * scale;
      paper.height = H * scale;
    }
    pen.setTransform(paper.width / 720, 0, 0, paper.height / 500, 0, 0);
    pen.fillStyle = '#fff';
    pen.fillRect(0, 0, 720, 500);
    pen.strokeStyle = '#0a0a0a';
    const density = Math.max(66, Math.min(145, Math.round(width / 4.7)));
    pen.lineWidth = 156 / density;
    const a = cos(yaw), b = sin(yaw);
    const extent = Math.abs(a) + Math.abs(b);
    const depth = 244 * sin(tilt), elevation = 254 * cos(tilt) / cos(baseTilt);
    // Fit the extremes of the projected height field inside the frame.
    let top = Infinity, bottom = -Infinity;
    const alongX = depth * (b * c + a * s);
    const alongY = depth * (a * c - b * s);
    for (let j = 0; j <= size; j += 5) {
      for (let i = 0; i <= size; i += 5) {
        const y = alongX * (2 * i / size - 1) + alongY * (2 * j / size - 1)
          - elevation * grid[j * stride + i];
        top = Math.min(top, y);
        bottom = Math.max(bottom, y);
      }
    }
    const fit = Math.min(1, 462 / (bottom - top));
    const center = Math.max(18 - fit * top, Math.min(482 - fit * bottom, 303 - (depth - 100) * .52));
    pen.translate(360, center);
    pen.scale(fit, fit);
    const count = Math.ceil(density * extent);
    for (let i = 0; i <= count; i++) {
      const v = (2 * i / count - 1) * extent;
      let start = -extent, end = extent;
      if (Math.abs(a) > 1e-8) {
        start = Math.max(start, -v * b / a - 1 / Math.abs(a));
        end = Math.min(end, -v * b / a + 1 / Math.abs(a));
      }
      if (Math.abs(b) > 1e-8) {
        start = Math.max(start, v * a / b - 1 / Math.abs(b));
        end = Math.min(end, v * a / b + 1 / Math.abs(b));
      }
      if (end <= start) continue;
      const steps = Math.ceil((end - start) * (drag ? 80 : 150));
      const ridge = new Path2D();
      for (let j = 0; j <= steps; j++) {
        const u = start + (end - start) * j / steps;
        const z = sample(a * u + b * v, a * v - b * u);
        ridge.lineTo(244 * (u * c - v * s), depth * (v * c + u * s) - elevation * z);
      }
      const shape = new Path2D(ridge);
      shape.lineTo(244 * (end * c - v * s), 5 + depth * (v * c + end * s));
      shape.lineTo(244 * (start * c - v * s), 5 + depth * (v * c + start * s));
      pen.fill(shape);
      pen.stroke(ridge);
    }
    ctx.imageSmoothingQuality = drag ? 'low' : 'high';
    ctx.drawImage(paper, 0, 0, W, H);
  }

  function update(angle, pitch) {
    yaw = angle % (2 * Math.PI);
    if (Math.abs(Math.sin(yaw / 2)) < 1e-8) yaw = 0;
    tilt = Math.max(.19, Math.min(.72, pitch));
    reset.hidden = !yaw && tilt === baseTilt;
    if (!frame) frame = requestAnimationFrame(draw);
  }

  function restore() {
    update(0, baseTilt);
    canvas.focus({preventScroll:true});
  }
  reset.addEventListener('click', restore);
  canvas.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0 || drag) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, yaw, tilt,
      touch: event.pointerType === 'touch', active: false };
    canvas.setPointerCapture(event.pointerId);
    canvas.classList.add('dragging');
  });
  canvas.addEventListener('pointermove', event => {
    if (drag?.id !== event.pointerId) return;
    const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
    if (!drag.active && drag.touch && (Math.abs(dx) < 5 || Math.abs(dy) > Math.abs(dx))) return;
    drag.active = true;
    update(drag.yaw + dx * 5 / canvas.clientWidth, drag.tilt - dy / canvas.clientHeight);
  });
  function finish(event) {
    if (drag?.id !== event.pointerId) return;
    drag = null;
    canvas.classList.remove('dragging');
    update(yaw, tilt);
  }
  canvas.addEventListener('pointerup', finish);
  canvas.addEventListener('pointercancel', finish);
  canvas.addEventListener('lostpointercapture', finish);
  canvas.addEventListener('keydown', event => {
    switch (event.key) {
      case 'ArrowLeft': update(yaw - Math.PI / 12, tilt); break;
      case 'ArrowRight': update(yaw + Math.PI / 12, tilt); break;
      case 'ArrowUp': update(yaw, tilt + .06); break;
      case 'ArrowDown': update(yaw, tilt - .06); break;
      case 'Home': restore(); break;
      default: return;
    }
    event.preventDefault();
  });
  new ResizeObserver(() => update(yaw, tilt)).observe(canvas);
  draw();
})();
