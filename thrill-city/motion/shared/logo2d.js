// The same lit logo for flat films (GSAP, HTML): draws into a <canvas> with plain WebGL, no three.js.
//   const logo = await mountLogo(canvas);  logo.set({ track: .4, script: 0, city: 0, train: .4 });  (draws at once)
// With everything at 1 it is exactly brand/logo/thrill-city.png. The canvas is transparent around the logo.
import { LOGO_FRAG, LOGO } from './logo-frag.js';
export { LOGO };
const HERE = new URL('.', import.meta.url).href, BRAND = new URL('../../brand/logo/', import.meta.url).href;
const img = (u) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = u; });

export async function mountLogo(canvas, o = {}) {
  const [map, parts, flow] = await Promise.all([img(BRAND + 'thrill-city.png'), img(HERE + 'logo/parts.png'), img(HERE + 'logo/flow.png')]);
  canvas.width = o.width ?? LOGO.w; canvas.height = Math.round(canvas.width / LOGO.aspect);
  const gl = canvas.getContext('webgl', { premultipliedAlpha: true, alpha: true, preserveDrawingBuffer: true, antialias: false });
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 p; varying vec2 vUv; void main() { vUv = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }'));
  gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, 'precision highp float;\n' + LOGO_FRAG + '\nvoid main() { vec4 c = logoColor(vec2(vUv.x, 1.0 - vUv.y)); gl_FragColor = vec4(c.rgb * c.a, c.a); }'));
  gl.linkProgram(pr); gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  [map, parts, flow].forEach((im, i) => {
    gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.uniform1i(gl.getUniformLocation(pr, ['uMap', 'uParts', 'uFlow'][i]), i);
  });
  const st = { track: 1, script: 1, city: 1, power: 1, off: o.off ?? 0.14, boost: 1, edge: 0.015, train: -1, trainLen: 0.02, trainGain: 2.2, flick: [1, 1, 1] };
  const U = (n) => gl.getUniformLocation(pr, n);
  function draw() {
    gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1f(U('uTrack'), st.track); gl.uniform1f(U('uScript'), st.script); gl.uniform1f(U('uCity'), st.city); gl.uniform1f(U('uPower'), st.power);
    gl.uniform1f(U('uOff'), st.off); gl.uniform1f(U('uBoost'), st.boost); gl.uniform1f(U('uEdge'), st.edge);
    gl.uniform1f(U('uTrain'), st.train); gl.uniform1f(U('uTrainLen'), st.trainLen); gl.uniform1f(U('uTrainGain'), st.trainGain);
    gl.uniform3f(U('uFlick'), ...st.flick); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  draw();
  return { state: st, set(s) { Object.assign(st, s); draw(); }, draw };
}
