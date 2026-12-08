/* Spherical equirectangular viewer. No external dependencies. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Panorama360 = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const TAU = Math.PI * 2;
  const FOV = 75 * Math.PI / 180;
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
  const wrap = angle => Math.atan2(Math.sin(angle), Math.cos(angle));

  function direction(u, v) {
    const longitude = (u - 0.5) * TAU, latitude = (0.5 - v) * Math.PI;
    return [Math.sin(longitude) * Math.cos(latitude), Math.sin(latitude), Math.cos(longitude) * Math.cos(latitude)];
  }

  function coordinates([x, y, z]) {
    const length = Math.hypot(x, y, z);
    return [((Math.atan2(x, z) / TAU + 0.5) % 1 + 1) % 1, 0.5 - Math.asin(clamp(y / length, -1, 1)) / Math.PI];
  }

  function cameraRay(x, y, width, height, yaw, pitch) {
    const f = height / (2 * Math.tan(FOV / 2));
    const rx = (x - width / 2) / f, ry = (height / 2 - y) / f;
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    const py = cp * ry + sp, pz = cp - sp * ry;
    return [cy * rx + sy * pz, py, cy * pz - sy * rx];
  }

  function project(u, v, width, height, yaw, pitch) {
    const [x, y, z] = direction(u, v);
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    const side = cy * x - sy * z, forward = sy * x + cy * z;
    const up = cp * y - sp * forward, depth = sp * y + cp * forward;
    if (depth <= 0.001) return null;
    const f = height / (2 * Math.tan(FOV / 2));
    return { x: width / 2 + f * side / depth, y: height / 2 - f * up / depth };
  }

  class Viewer {
    constructor(canvas) {
      this.canvas = canvas;
      const gl = canvas.getContext('webgl', { alpha: false, antialias: false, preserveDrawingBuffer: false });
      if (!gl) throw new Error('Este navegador não disponibilizou WebGL. Tente outro navegador com aceleração gráfica.');
      this.gl = gl;
      const compile = (type, source) => {
        const shader = gl.createShader(type);
        gl.shaderSource(shader, source); gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error('Não foi possível preparar a projeção 360°.');
        return shader;
      };
      const vertex = compile(gl.VERTEX_SHADER, 'attribute vec2 position; varying vec2 screenUV; void main(){ screenUV=position; gl_Position=vec4(position,0.0,1.0); }');
      const fragment = compile(gl.FRAGMENT_SHADER, `
        precision highp float;
        varying vec2 screenUV;
        uniform sampler2D panorama;
        uniform vec2 pose;
        uniform float aspect;
        uniform float tanHalfFov;
        void main(){
          vec3 ray=normalize(vec3(screenUV.x*aspect*tanHalfFov,screenUV.y*tanHalfFov,1.0));
          float cp=cos(pose.y),sp=sin(pose.y),cy=cos(pose.x),sy=sin(pose.x);
          vec3 pitched=vec3(ray.x,cp*ray.y+sp*ray.z,cp*ray.z-sp*ray.y);
          vec3 world=vec3(cy*pitched.x+sy*pitched.z,pitched.y,cy*pitched.z-sy*pitched.x);
          vec2 uv=vec2(fract(atan(world.x,world.z)/6.28318530718+0.5),0.5-asin(clamp(world.y,-1.0,1.0))/3.14159265359);
          gl_FragColor=texture2D(panorama,uv);
        }`);
      const program = gl.createProgram(); gl.attachShader(program, vertex); gl.attachShader(program, fragment); gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error('Não foi possível iniciar o visualizador 360°.');
      gl.deleteShader(vertex); gl.deleteShader(fragment); gl.useProgram(program);
      const buffer = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, -1,1, 1,-1, 1,1]), gl.STATIC_DRAW);
      const attribute = gl.getAttribLocation(program, 'position'); gl.enableVertexAttribArray(attribute); gl.vertexAttribPointer(attribute, 2, gl.FLOAT, false, 0, 0);
      this.pose = gl.getUniformLocation(program, 'pose'); this.aspect = gl.getUniformLocation(program, 'aspect');
      gl.uniform1f(gl.getUniformLocation(program, 'tanHalfFov'), Math.tan(FOV / 2));
      gl.uniform1i(gl.getUniformLocation(program, 'panorama'), 0);
      this.texture = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.texture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    }

    async load(url) {
      const generation = this.loadGeneration = (this.loadGeneration || 0) + 1;
      if (this.url === url) return;
      const image = new Image();
      await new Promise((resolve, reject) => {
        image.onload = resolve;
        image.onerror = () => reject(new Error('Não foi possível carregar o panorama. Verifique sua conexão e tente novamente.'));
        image.src = url;
      });
      if (generation !== this.loadGeneration) return;
      if (image.naturalWidth !== image.naturalHeight * 2) throw new Error('O panorama precisa ter proporção 2:1.');
      const gl = this.gl;
      if (image.naturalWidth > gl.getParameter(gl.MAX_TEXTURE_SIZE)) throw new Error('O aparelho não suporta a resolução deste panorama.');
      gl.bindTexture(gl.TEXTURE_2D, this.texture);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);
      this.url = url;
    }

    draw(width, height, dpr, stereo, yaw, pitch) {
      const gl = this.gl, canvas = this.canvas;
      const pixelWidth = Math.round(width * dpr), pixelHeight = Math.round(height * dpr);
      if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) { canvas.width = pixelWidth; canvas.height = pixelHeight; }
      gl.uniform2f(this.pose, yaw, pitch);
      const split = stereo ? Math.floor(pixelWidth / 2) : pixelWidth;
      gl.viewport(0, 0, split, pixelHeight); gl.uniform1f(this.aspect, split / pixelHeight); gl.drawArrays(gl.TRIANGLES, 0, 6);
      if (stereo) { gl.viewport(split, 0, pixelWidth - split, pixelHeight); gl.uniform1f(this.aspect, (pixelWidth - split) / pixelHeight); gl.drawArrays(gl.TRIANGLES, 0, 6); }
    }
  }
  return { Viewer, project, cameraRay, direction, coordinates, wrap, clamp, FOV };
});
