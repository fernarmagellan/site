import { useEffect, useRef, useState } from "react";
import { relief, printFallback } from "./plate";
import fragment from "./print.frag?raw";

const vertex = `#version 300 es
void main(){
 vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
 gl_Position=vec4(p*2.-1.,0.,1.);
}`;

function renderer(gl: WebGL2RenderingContext, map: HTMLCanvasElement) {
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
    scale: loc("scale"),
    anchor: loc("anchor"),
    pointer: loc("pointer"),
    time: loc("time"),
    pressure: loc("pressure"),
    density: loc("density"),
  };
  return {
    draw(
      w: number,
      h: number,
      anchor: number,
      aspect: number,
      x: number,
      y: number,
      t: number,
      p: number,
      d: number,
    ) {
      gl.viewport(0, 0, w, h);
      gl.uniform2f(u.size, w, h);
      gl.uniform2f(u.scale, w / h / aspect, 2050 / 1270 / aspect);
      gl.uniform1f(u.anchor, anchor);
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

type Settings = { original: boolean; paused: boolean; density: number };
export function Engraving(props: Settings) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const settings = useRef(props);
  const redraw = useRef(() => {});
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    settings.current = props;
    redraw.current();
  }, [props.original, props.paused, props.density]);
  useEffect(() => {
    const el = canvas.current!,
      box = el.parentElement!;
    const image = new Image();
    const gl = el.getContext("webgl2", {
      alpha: false,
      antialias: false,
      depth: false,
    });
    let map: HTMLCanvasElement, gpu: ReturnType<typeof renderer> | undefined;
    let frame = 0,
      visible = false,
      last = 0,
      time = 0,
      x = 0.5,
      y = 0.5,
      tx = x,
      ty = y,
      pressure = 0,
      hover = 0;
    let anchor = 0,
      aspect = 0,
      cachedDensity = 0;
    function schedule() {
      if (!frame && visible && gpu && !settings.current.original)
        frame = requestAnimationFrame(draw);
    }
    function draw(now: number) {
      frame = 0;
      const { paused, density } = settings.current;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!paused) {
        time += dt;
        const ease = 1 - Math.exp(-dt * 10);
        x += (tx - x) * ease;
        y += (ty - y) * ease;
        pressure += (hover - pressure) * ease;
      }
      gpu?.draw(
        el.width,
        el.height,
        anchor,
        aspect,
        x,
        y,
        time,
        pressure,
        density,
      );
      if (!paused) schedule();
    }
    function resize() {
      const w = box.clientWidth,
        h = box.clientHeight;
      const dpr = Math.min(devicePixelRatio, 2, Math.sqrt(3200000 / (w * h)));
      el.width = Math.round(w * dpr);
      el.height = Math.round(h * dpr);
      anchor = matchMedia("(max-width:760px),(max-aspect-ratio:103/100)")
        .matches
        ? 0.54
        : 0.69;
      aspect = Math.max((w / h) * 1.27, 2.01);
      box.style.backgroundSize = aspect * h + "px auto";
      box.style.backgroundPosition =
        w * (1 - anchor) -
        0.45 * aspect * h +
        "px " +
        h * (0.48 - (0.583 * aspect * 1270) / 2050) +
        "px";
      schedule();
    }
    function refresh() {
      const { original, density } = settings.current;
      if (!map) return;
      if (!gpu && cachedDensity !== density) {
        const copy = document.createElement("canvas");
        copy.width = map.width;
        copy.height = map.height;
        copy.getContext("2d")!.drawImage(map, 0, 0);
        box.style.setProperty(
          "--fallback",
          "url(" + printFallback(copy, density) + ")",
        );
        cachedDensity = density;
      }
      el.style.opacity = gpu && !original ? "1" : "0";
      box.classList.toggle("fallback", !gpu && !original);
      schedule();
    }
    function init() {
      if (!map) return;
      if (gl)
        try {
          gpu = renderer(gl, map);
        } catch (error) {
          console.warn(error);
        }
      refresh();
    }
    function lost(e: Event) {
      e.preventDefault();
      gpu = undefined;
      refresh();
    }
    function move(e: PointerEvent) {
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
      schedule();
    });
    io.observe(box);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", leave);
    document.addEventListener("pointerleave", leave);
    el.addEventListener("webglcontextlost", lost);
    el.addEventListener("webglcontextrestored", init);
    redraw.current = refresh;
    image.onload = () => {
      map = relief(image);
      resize();
      init();
      box.classList.add("loaded");
    };
    image.onerror = () => setFailed(true);
    image.src = "./angel.webp";
    return () => {
      image.onload = image.onerror = null;
      cancelAnimationFrame(frame);
      gpu?.dispose();
      io.disconnect();
      ro.disconnect();
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", leave);
      document.removeEventListener("pointerleave", leave);
      el.removeEventListener("webglcontextlost", lost);
      el.removeEventListener("webglcontextrestored", init);
    };
  }, []);
  return failed ? (
    <p className="missing">Artwork unavailable · The Fallen Angel, 1847</p>
  ) : (
    <div
      className="art"
      role="img"
      aria-label="Detail of The Fallen Angel by Alexandre Cabanel, mirrored"
    >
      <canvas ref={canvas} />
    </div>
  );
}
