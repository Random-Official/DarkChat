import { useRef, useEffect } from "react";

const VERTEX_SHADER = `
  attribute vec2 a_pos;
  void main() {
    gl_Position = vec4(a_pos, 0.0, 1.0);
  }
`;

const FLUID_FRAGMENT = `
  precision mediump float;
  uniform sampler2D u_prevFluid;
  uniform vec2 u_resolution;
  uniform vec2 u_mouse;
  uniform vec2 u_mouseVel;
  uniform float u_deltaTime;
  uniform float u_viscosity;

  vec3 sampleFluid(vec2 coord) {
    return texture2D(u_prevFluid, coord / u_resolution).rgb;
  }

  float lineDistance(vec2 p, vec2 a, vec2 b) {
    vec2 ab = b - a;
    float t = clamp(dot(p - a, ab) / max(dot(ab, ab), 1e-6), 0.0, 1.0);
    return length(p - (a + ab * t));
  }

  void main() {
    vec2 pixel = gl_FragCoord.xy;
    vec3 prev = sampleFluid(pixel);
    vec2 vel = prev.rg;
    float ink = prev.b;

    // Diffuse
    vec2 avgVel = (
      sampleFluid(pixel + vec2(1.0, 0.0)).rg +
      sampleFluid(pixel - vec2(1.0, 0.0)).rg +
      sampleFluid(pixel + vec2(0.0, 1.0)).rg +
      sampleFluid(pixel - vec2(0.0, 1.0)).rg
    ) * 0.25;
    float avgInk = (
      sampleFluid(pixel + vec2(1.0, 0.0)).b +
      sampleFluid(pixel - vec2(1.0, 0.0)).b +
      sampleFluid(pixel + vec2(0.0, 1.0)).b +
      sampleFluid(pixel - vec2(0.0, 1.0)).b
    ) * 0.25;
    vel = mix(vel, avgVel, 0.25);
    ink = mix(ink, avgInk, 0.25);

    // Advect
    vec2 advectCoord = clamp(pixel - vel * u_deltaTime * 5.0, vec2(0.5), u_resolution - 0.5);
    vec3 advected = sampleFluid(advectCoord);
    vel = mix(vel, advected.rg, 0.45);
    ink = mix(ink, advected.b, 0.45);

    // Force injection
    float motionLine = lineDistance(pixel, u_mouse, u_mouse - u_mouseVel * 4.0);
    float forceFalloff = exp(-motionLine * motionLine * 0.001);
    vel += u_mouseVel * forceFalloff * 0.0035 * u_deltaTime;
    ink += forceFalloff * 0.15;

    // Decay
    vel *= u_viscosity;
    ink *= 0.99;

    gl_FragColor = vec4(vel, ink, 1.0);
  }
`;

const PARTICLE_VERTEX = `
  precision mediump float;
  attribute vec2 a_pos;
  attribute float a_life;
  uniform sampler2D u_fluid;
  uniform vec2 u_fluidRes;
  uniform float u_particleSize;
  varying float v_life;

  void main() {
    vec3 fluid = texture2D(u_fluid, a_pos).rgb;
    vec4 mv = vec4((fluid.rg * 2.0 - 1.0) * 0.8, 0.0, 0.0);
    gl_Position = vec4(a_pos * 2.0 - 1.0 + mv.xy, 0.0, 1.0);
    v_life = a_life;
    gl_PointSize = u_particleSize * (0.5 + v_life);
  }
`;

const PARTICLE_FRAGMENT = `
  precision mediump float;
  varying float v_life;
  void main() {
    float dist = length(gl_PointCoord - 0.5);
    if (dist > 0.5) discard;
    float alpha = v_life * 0.8 * (1.0 - dist * 2.0);
    gl_FragColor = vec4(1.0, 1.0, 1.0, alpha);
  }
`;

function compileShader(gl: WebGLRenderingContext, src: string, type: number) {
  const s = gl.createShader(type)!;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  return s;
}

function createProgram(
  gl: WebGLRenderingContext,
  vs: string,
  fs: string
) {
  const p = gl.createProgram()!;
  gl.attachShader(p, compileShader(gl, vs, gl.VERTEX_SHADER));
  gl.attachShader(p, compileShader(gl, fs, gl.FRAGMENT_SHADER));
  gl.linkProgram(p);
  return p;
}

function createFluidFBO(gl: WebGLRenderingContext, w: number, h: number) {
  const tex = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.RGBA,
    w,
    h,
    0,
    gl.RGBA,
    gl.UNSIGNED_BYTE,
    null
  );
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  const fbo = gl.createFramebuffer()!;
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
  gl.framebufferTexture2D(
    gl.FRAMEBUFFER,
    gl.COLOR_ATTACHMENT0,
    gl.TEXTURE_2D,
    tex,
    0
  );
  return { tex, fbo };
}

export default function FluidBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const glMaybe = canvas.getContext("webgl", {
      alpha: false,
      preserveDrawingBuffer: false,
    });
    if (!glMaybe) return;
    const gl: WebGLRenderingContext = glMaybe;

    let animId = 0;
    let lastTime = performance.now();

    // Resize
    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      gl.viewport(0, 0, canvas.width, canvas.height);
    };
    resize();
    window.addEventListener("resize", resize);

    // Fullscreen triangle
    const triBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, triBuf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 3, -1, -1, 3]),
      gl.STATIC_DRAW
    );

    // Fluid ping-pong FBOs
    const FLUID_W = 256;
    const FLUID_H = 256;

    let fluidA = createFluidFBO(gl, FLUID_W, FLUID_H);
    let fluidB = createFluidFBO(gl, FLUID_W, FLUID_H);

    // Particle data (interleaved x, y, vx, vy)
    const MAX_PARTICLES = 8000;
    const particleData = new Float32Array(MAX_PARTICLES * 4);
    for (let i = 0; i < MAX_PARTICLES; i++) {
      particleData[i * 4] = Math.random();
      particleData[i * 4 + 1] = Math.random();
      particleData[i * 4 + 2] = 0;
      particleData[i * 4 + 3] = 0;
    }

    const particleBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, particleBuf);
    gl.bufferData(gl.ARRAY_BUFFER, particleData, gl.DYNAMIC_DRAW);

    // Life buffer
    const lifeData = new Float32Array(MAX_PARTICLES);
    for (let i = 0; i < MAX_PARTICLES; i++) {
      lifeData[i] = 0.3 + Math.random() * 0.7;
    }
    const lifeBuf = gl.createBuffer();

    // Fluid shader program
    const fluidProg = createProgram(gl, VERTEX_SHADER, FLUID_FRAGMENT);
    const f_aPos = gl.getAttribLocation(fluidProg, "a_pos");
    const f_uPrev = gl.getUniformLocation(fluidProg, "u_prevFluid");
    const f_uRes = gl.getUniformLocation(fluidProg, "u_resolution");
    const f_uMouse = gl.getUniformLocation(fluidProg, "u_mouse");
    const f_uMouseVel = gl.getUniformLocation(fluidProg, "u_mouseVel");
    const f_uDT = gl.getUniformLocation(fluidProg, "u_deltaTime");
    const f_uVis = gl.getUniformLocation(fluidProg, "u_viscosity");

    // Particle shader program
    const particleProg = createProgram(
      gl,
      PARTICLE_VERTEX,
      PARTICLE_FRAGMENT
    );
    const p_aPos = gl.getAttribLocation(particleProg, "a_pos");
    const p_aLife = gl.getAttribLocation(particleProg, "a_life");
    const p_uFluid = gl.getUniformLocation(particleProg, "u_fluid");
    const p_uFluidRes = gl.getUniformLocation(particleProg, "u_fluidRes");
    const p_uSize = gl.getUniformLocation(particleProg, "u_particleSize");

    // Fluid data texture for CPU readback
    const fluidReadData = new Uint8Array(FLUID_W * FLUID_H * 4);

    let time = 0;
    let typingSpeed = 0;
    let mouseX = 0.5;
    let mouseY = 0.5;

    // Listen for typing events
    const handleKey = () => {
      typingSpeed += 15;
      mouseX = Math.random();
      mouseY = Math.random();
    };
    window.addEventListener("keydown", handleKey);

    const render = () => {
      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      time += dt;
      typingSpeed *= 0.95;

      const intensity = Math.min(typingSpeed / 100, 1.0);

      // Fluid pass
      gl.bindFramebuffer(gl.FRAMEBUFFER, fluidB.fbo);
      gl.viewport(0, 0, FLUID_W, FLUID_H);
      gl.useProgram(fluidProg);
      gl.bindBuffer(gl.ARRAY_BUFFER, triBuf);
      gl.enableVertexAttribArray(f_aPos);
      gl.vertexAttribPointer(f_aPos, 2, gl.FLOAT, false, 0, 0);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, fluidA.tex);
      gl.uniform1i(f_uPrev, 0);
      gl.uniform2f(f_uRes, FLUID_W, FLUID_H);
      gl.uniform1f(f_uDT, dt);
      gl.uniform1f(f_uVis, 0.985);

      const angle = time * 2.0;
      const velLen = intensity * 500.0;
      gl.uniform2f(f_uMouseVel, Math.cos(angle) * velLen, Math.sin(angle) * velLen);
      gl.uniform2f(f_uMouse, FLUID_W * mouseX, FLUID_H * mouseY);

      gl.drawArrays(gl.TRIANGLES, 0, 3);

      // Swap
      const tmp = fluidA;
      fluidA = fluidB;
      fluidB = tmp;

      // Read fluid for particle update
      gl.bindFramebuffer(gl.FRAMEBUFFER, fluidA.fbo);
      gl.readPixels(0, 0, FLUID_W, FLUID_H, gl.RGBA, gl.UNSIGNED_BYTE, fluidReadData);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);

      // Particle pass
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0.02, 0.02, 0.02, 1.0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

      gl.useProgram(particleProg);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, fluidA.tex);
      gl.uniform1i(p_uFluid, 0);
      gl.uniform2f(p_uFluidRes, FLUID_W, FLUID_H);
      gl.uniform1f(p_uSize, 1.5);

      // CPU particle update
      for (let i = 0; i < MAX_PARTICLES; i++) {
        const idx = i * 4;
        let x = particleData[idx];
        let y = particleData[idx + 1];
        let vx = particleData[idx + 2];
        let vy = particleData[idx + 3];

        const fx = Math.floor(x * FLUID_W);
        const fy = Math.floor(y * FLUID_H);
        const clampedFx = Math.max(0, Math.min(FLUID_W - 1, fx));
        const clampedFy = Math.max(0, Math.min(FLUID_H - 1, fy));
        const pixIdx = (clampedFy * FLUID_W + clampedFx) * 4;

        const fluidVx = (fluidReadData[pixIdx] / 255 - 0.5) * 2.0;
        const fluidVy = (fluidReadData[pixIdx + 1] / 255 - 0.5) * 2.0;

        vx += fluidVx * 0.01;
        vy += fluidVy * 0.01;
        x += vx * dt * 60;
        y += vy * dt * 60;
        vx *= 0.95;
        vy *= 0.95;

        // Wrap
        x = (x + 1) % 1;
        y = (y + 1) % 1;

        particleData[idx] = x;
        particleData[idx + 1] = y;
        particleData[idx + 2] = vx;
        particleData[idx + 3] = vy;
      }

      // Upload positions (x, y only, stride 4)
      gl.bindBuffer(gl.ARRAY_BUFFER, particleBuf);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, particleData);
      gl.enableVertexAttribArray(p_aPos);
      gl.vertexAttribPointer(p_aPos, 2, gl.FLOAT, false, 16, 0);

      // Upload life
      gl.bindBuffer(gl.ARRAY_BUFFER, lifeBuf);
      gl.bufferData(gl.ARRAY_BUFFER, lifeData, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(p_aLife);
      gl.vertexAttribPointer(p_aLife, 1, gl.FLOAT, false, 0, 0);

      gl.drawArrays(gl.POINTS, 0, MAX_PARTICLES);
      gl.disable(gl.BLEND);

      // Update injection point
      mouseX = (mouseX + 0.01 * Math.cos(time * 0.5) + 1) % 1;
      mouseY = (mouseY + 0.005 * Math.sin(time * 0.3) + 1) % 1;

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("keydown", handleKey);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 z-0"
      style={{ width: "100%", height: "100%" }}
    />
  );
}
