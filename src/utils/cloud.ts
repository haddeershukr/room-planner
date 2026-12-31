/** Outline of the scalloped "cloud" rug: an ellipse pushed out and in by the same real distance all round. */
export function cloudOutline(width: number, depthSize: number, inset = 0, lobes = 8, depth = 0.034, steps = 144): Array<[number, number]> {
  const w = width - inset * 2, d = depthSize - inset * 2; // an inner line is a smaller cloud, so its waves stay round
  const wave = Math.min(w, d) * depth, rx = w / 2 - wave, ry = d / 2 - wave;
  // Equal steps along the edge, not equal angles, so long rugs keep even waves.
  const fine = 720, len: number[] = [0];
  for (let i = 1; i <= fine; i++) {
    const a = (i / fine) * Math.PI * 2, b = ((i - 1) / fine) * Math.PI * 2;
    len.push(len[i - 1]! + Math.hypot((Math.cos(a) - Math.cos(b)) * rx, (Math.sin(a) - Math.sin(b)) * ry));
  }
  const total = len[fine]!, out: Array<[number, number]> = [];
  let k = 0;
  for (let i = 0; i < steps; i++) {
    const at = (i / steps) * total;
    while (len[k + 1]! < at) k++;
    const a = (k / fine) * Math.PI * 2, nx = Math.cos(a) / rx, ny = Math.sin(a) / ry, n = Math.hypot(nx, ny);
    const push = wave * Math.cos((i / steps) * Math.PI * 2 * lobes);
    out.push([Math.cos(a) * rx + (nx / n) * push, Math.sin(a) * ry + (ny / n) * push]);
  }
  return out;
}
