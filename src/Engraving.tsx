import { useId, useEffect, useRef } from "react";
import { printFallback } from "./plate";
import fragment from "./print.frag?raw";

const vertex = `#version 300 es
void main(){
 vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
 gl_Position=vec4(p*2.-1.,0.,1.);
}`;

function renderer(gl: WebGL2RenderingContext, map: HTMLImageElement) {
  const program = gl.createProgram()!;
  for (const [type, src] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, src);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const error = gl.getProgramInfoLog(program);
    gl.deleteProgram(program);
    throw Error(error ?? "Shader error");
  }
  gl.useProgram(program);
  const texture = gl.createTexture();
  const target = gl.TEXTURE_2D;
  gl.bindTexture(target, texture);
  for (const wrap of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
    gl.texParameteri(target, wrap, gl.CLAMP_TO_EDGE);
  gl.texParameteri(target, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texImage2D(target, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, map);
  const loc = (name: string) => gl.getUniformLocation(program, name);
  const u = {
    size: loc("size"),
    pointer: loc("pointer"),
    time: loc("time"),
    pressure: loc("pressure"),
    density: loc("density"),
  };
  return {
    draw(
      w: number,
      h: number,
      x: number,
      y: number,
      t: number,
      p: number,
      d: number,
    ) {
      gl.viewport(0, 0, w, h);
      gl.uniform2f(u.size, w, h);
      gl.uniform2f(u.pointer, x, y);
      gl.uniform1f(u.time, t);
      gl.uniform1f(u.pressure, p);
      gl.uniform1f(u.density, d);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose() {
      gl.deleteTexture(texture);
      gl.deleteProgram(program);
    },
  };
}

type Settings = {
  original: boolean;
  paused: boolean;
  density: number;
  profile: string;
};
export function Engraving(props: Settings) {
  const maskId = useId();
  const canvas = useRef<HTMLCanvasElement>(null);
  const settings = useRef(props);
  const redraw = useRef(() => {});
  useEffect(() => {
    settings.current = props;
    redraw.current();
  }, [props.original, props.paused, props.density]);

  useEffect(() => {
    const el = canvas.current!,
      box = el.parentElement!;
    const image = new Image();
    let gl: WebGL2RenderingContext | null = null;
    let gpu: ReturnType<typeof renderer> | undefined;
    let frame = 0,
      visible = false,
      ready = false,
      verified = false;
    let time = 0,
      last = 0,
      x = 0.5,
      y = 0.5,
      tx = x,
      ty = y,
      pressure = 0,
      hover = 0;
    let cachedDensity = 0.19;
    let pending = 0;

    function hide() {
      verified = false;
      el.style.opacity = "0";
    }
    function fallback() {
      hide();
      window.clearTimeout(pending);
      const { density } = settings.current;
      if (!ready || cachedDensity === density) return;
      if (density === 0.19) {
        box.style.removeProperty("--print");
        cachedDensity = density;
        return;
      }
      pending = window.setTimeout(() => {
        const copy = document.createElement("canvas");
        copy.width = image.naturalWidth;
        copy.height = image.naturalHeight;
        try {
          const ctx = copy.getContext("2d");
          if (!ctx) return;
          ctx.drawImage(image, 0, 0);
          const url = printFallback(copy, density);
          if (url.startsWith("data:image/")) {
            box.style.setProperty("--print", "url(" + url + ")");
            cachedDensity = density;
          }
        } finally {
          copy.width = copy.height = 0;
        }
      }, 120);
    }
    function schedule() {
      if (
        !frame &&
        visible &&
        gpu &&
        !settings.current.original &&
        !document.hidden
      )
        frame = requestAnimationFrame(draw);
    }
    function draw(now: number) {
      frame = 0;
      const { paused, density, original } = settings.current;
      if (!gpu || !gl || !visible || original || document.hidden) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!paused) {
        time += dt;
        const ease = 1 - Math.exp(-dt * 10);
        x += (tx - x) * ease;
        y += (ty - y) * ease;
        pressure += (hover - pressure) * ease;
      }
      const w = gl.drawingBufferWidth,
        h = gl.drawingBufferHeight;
      gpu.draw(w, h, x, y, time, pressure, density);
      // A context can exist even when the texture or framebuffer is unusable.
      // Check a strip across the face once per resize/restore, never per frame.
      if (!verified) {
        const width = Math.min(w, Math.ceil(w * 0.36));
        const pixels = new Uint8Array(width * 4);
        gl.readPixels(
          Math.floor(w * 0.53 - width / 2),
          Math.floor(h * 0.52),
          width,
          1,
          gl.RGBA,
          gl.UNSIGNED_BYTE,
          pixels,
        );
        if (
          gl.getError() !== gl.NO_ERROR ||
          !pixels.some((v, i) => i % 4 === 0 && v > 48)
        ) {
          gpu.dispose();
          gpu = undefined;
          fallback();
          return;
        }
        verified = true;
        el.style.opacity = "1";
      }
      if (!paused) schedule();
    }
    function resize() {
      const w = box.clientWidth,
        h = box.clientHeight;
      if (!w || !h) return;
      if (!visible) return;
      const dpr = Math.min(devicePixelRatio, 2, Math.sqrt(3200000 / (w * h)));
      const width = Math.round(w * dpr),
        height = Math.round(h * dpr);
      if (el.width !== width || el.height !== height) {
        hide();
        el.width = width;
        el.height = height;
      }
      schedule();
    }
    function refresh() {
      if (settings.current.original) hide();
      else if (!gpu) fallback();
      else schedule();
    }
    function init() {
      if (!ready || !visible || gpu) return;
      try {
        gl = el.getContext("webgl2", {
          alpha: true,
          antialias: false,
          depth: false,
        });
        if (gl && !gl.isContextLost()) gpu = renderer(gl, image);
      } catch (error) {
        console.warn(error);
      }
      refresh();
    }
    function lost(e: Event) {
      e.preventDefault();
      gpu = undefined;
      fallback();
    }
    function resume() {
      hide();
      resize();
      init();
      schedule();
    }
    function move(e: PointerEvent) {
      if (!visible) return;
      const r = box.getBoundingClientRect();
      tx = (e.clientX - r.left) / r.width;
      ty = (e.clientY - r.top) / r.height;
      hover = tx >= 0 && tx <= 1 && ty >= 0 && ty <= 1 ? 1 : 0;
    }
    function leave() {
      hover = 0;
    }
    const ro = new ResizeObserver(resize);
    ro.observe(box);
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) resume();
      else hide();
    });
    io.observe(box);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerdown", move);
    window.addEventListener("pointerup", leave);
    window.addEventListener("pageshow", resume);
    document.addEventListener("visibilitychange", resume);
    document.addEventListener("pointerleave", leave);
    el.addEventListener("webglcontextlost", lost);
    el.addEventListener("webglcontextrestored", init);
    redraw.current = refresh;
    resize();
    image.onload = () => {
      ready = true;
      init();
    };
    image.src = "./helena-tone.jpg";
    return () => {
      image.onload = null;
      window.clearTimeout(pending);
      cancelAnimationFrame(frame);
      gpu?.dispose();
      io.disconnect();
      ro.disconnect();
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", move);
      window.removeEventListener("pointerup", leave);
      window.removeEventListener("pageshow", resume);
      document.removeEventListener("visibilitychange", resume);
      document.removeEventListener("pointerleave", leave);
      el.removeEventListener("webglcontextlost", lost);
      el.removeEventListener("webglcontextrestored", init);
    };
  }, []);
  return (
    <div
      className={props.original ? "art original" : "art"}
      role="group"
      aria-label="Napoleon on Saint Helena"
    >
      <canvas ref={canvas} />
      <svg
        className="figure"
        viewBox="0 0 549 364"
        preserveAspectRatio="none"
        aria-label="Napoleon on Saint Helena"
      >
        <defs>
          <clipPath id={maskId}>
            <path d="M259 93 Q255 87 261 76 Q270 58 295 68 L324 84 L320 92 L310 98 L327 100 L339 105 L352 101 L362 109 L385 138 Q398 154 389 169 L377 186 L398 195 L413 208 L402 224 L390 230 L366 226 L357 246 L345 286 L334 311 L334 319 L317 333 Q297 338 305 324 L312 305 L319 276 L325 232 L316 226 L280 225 L288 250 L281 260 L273 237 L268 225 L255 226 L248 253 L233 291 L231 302 L215 303 L194 310 Q170 315 179 305 L210 286 L222 248 L233 210 L257 193 L261 185 L256 171 L261 156 L255 145 L268 138 L273 121 L266 115 L268 106 Z" />
          </clipPath>
        </defs>
        <a
          href={props.profile}
          aria-label="Napoleon — open fernarmagellan on GitHub"
          target="_blank"
          rel="noopener noreferrer"
        >
          <image
            href="./helena.webp"
            width="549"
            height="364"
            clipPath={"url(#" + maskId + ")"}
          />
        </a>
      </svg>
    </div>
  );
}
