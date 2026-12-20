import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Camera } from "../../src/render/camera";
import { TouchGestures, type Phase, type Point } from "../../src/render/touch-gestures";

/** Caméra factice : compte les déplacements et zooms. */
function fakeCamera() {
  const calls = { pan: 0, zoom: 0 };
  const camera = { panBy: () => (calls.pan += 1), zoomAt: () => (calls.zoom += 1) } as unknown as Camera;
  return { camera, calls };
}

function setup(oneFingerPan = false) {
  const { camera, calls } = fakeCamera();
  const forwarded: [Phase, Point][] = [];
  const gestures = new TouchGestures(camera, () => ({ width: 800, height: 400 }), (phase, at) => forwarded.push([phase, at]), () => oneFingerPan);
  return { gestures, forwarded, calls };
}

const P = (x: number, y: number): Point => ({ x, y });

describe("TouchGestures", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("un toucher est transmis comme un clic", () => {
    const { gestures, forwarded } = setup();
    gestures.handle("down", 1, P(10, 10), true);
    gestures.handle("up", 1, P(10, 10));
    expect(forwarded.map(([phase]) => phase)).toEqual(["down", "up"]);
  });

  it("un doigt qui glisse trace", () => {
    const { gestures, forwarded } = setup();
    gestures.handle("down", 1, P(10, 10), true);
    gestures.handle("move", 1, P(40, 10));
    gestures.handle("up", 1, P(40, 10));
    expect(forwarded.map(([phase]) => phase)).toEqual(["down", "move", "up"]);
  });

  it("un second doigt arrivé tard ne pose rien non plus", () => {
    const { gestures, forwarded, calls } = setup();
    gestures.handle("down", 1, P(100, 100), true);
    vi.advanceTimersByTime(400);
    gestures.handle("down", 2, P(200, 100));
    gestures.handle("move", 2, P(260, 100));
    gestures.handle("up", 1, P(100, 100));
    gestures.handle("up", 2, P(260, 100));
    expect(forwarded).toEqual([]);
    expect(calls.zoom).toBeGreaterThan(0);
  });

  it("deux doigts zooment sans rien poser", () => {
    const { gestures, forwarded, calls } = setup();
    gestures.handle("down", 1, P(100, 100), true);
    gestures.handle("down", 2, P(200, 100));
    gestures.handle("move", 2, P(260, 100));
    gestures.handle("up", 1, P(100, 100));
    gestures.handle("up", 2, P(260, 100));
    expect(forwarded).toEqual([]);
    expect(calls.zoom).toBeGreaterThan(0);
  });

  it("un doigt annulé par le navigateur ne laisse pas un faux second doigt", () => {
    const { gestures, forwarded, calls } = setup();
    gestures.handle("down", 1, P(100, 100), true);
    gestures.cancel(1);
    expect(forwarded).toEqual([]);
    gestures.handle("down", 2, P(10, 10), true);
    gestures.handle("move", 2, P(60, 10));
    gestures.handle("up", 2, P(60, 10));
    expect(calls.zoom).toBe(0);
    expect(forwarded.map(([phase]) => phase)).toEqual(["down", "move", "up"]);
  });

  it("un doigt levé sans événement est oublié au toucher suivant", () => {
    const { gestures, forwarded, calls } = setup();
    gestures.handle("down", 1, P(100, 100), true);
    vi.advanceTimersByTime(200);
    // Le « up » du doigt 1 n'arrive jamais ; le doigt suivant est seul (isPrimary).
    gestures.handle("down", 2, P(10, 10), true);
    gestures.handle("move", 2, P(60, 10));
    gestures.handle("up", 2, P(60, 10));
    expect(calls.zoom).toBe(0);
    expect(forwarded.map(([phase]) => phase)).toEqual(["down", "move", "up"]);
  });

  it("outil Régler : un doigt déplace la vue, un toucher reste un clic", () => {
    const { gestures, forwarded, calls } = setup(true);
    gestures.handle("down", 1, P(10, 10), true);
    vi.advanceTimersByTime(200);
    gestures.handle("move", 1, P(80, 10));
    gestures.handle("up", 1, P(80, 10));
    expect(forwarded).toEqual([]);
    expect(calls.pan).toBeGreaterThan(0);
    gestures.handle("down", 2, P(10, 10), true);
    gestures.handle("up", 2, P(10, 10));
    expect(forwarded.map(([phase]) => phase)).toEqual(["down", "up"]);
  });
});
