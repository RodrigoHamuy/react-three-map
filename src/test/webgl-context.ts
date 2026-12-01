/**
 * A WebGL 2 context that accepts every call and draws nothing, so that three.js and R3F can run in happy-dom.
 * Constants are distinct numbers, `create*` returns an empty object and every other method returns `undefined`,
 * apart from the few whose results three.js reads while it starts up.
 */
export function createWebGLContext(canvas: HTMLCanvasElement) {
  class WebGL2RenderingContext {
    canvas = canvas;
    drawingBufferWidth = canvas.width;
    drawingBufferHeight = canvas.height;
  }
  const constants = new Map<string, number>();
  const constant = (name: string) => {
    if (!constants.has(name)) constants.set(name, constants.size + 1);
    return constants.get(name);
  };
  const methods: Record<string, (...args: never[]) => unknown> = {
    getParameter: (parameter: number) => {
      if (parameter === constant('VERSION')) return 'WebGL 2.0';
      if (parameter === constant('SHADING_LANGUAGE_VERSION')) return 'WebGL GLSL ES 3.00';
      if (parameter === constant('SCISSOR_BOX') || parameter === constant('VIEWPORT')) return [0, 0, canvas.width, canvas.height];
      return 16;
    },
    getShaderPrecisionFormat: () => ({ precision: 23, rangeMin: 127, rangeMax: 127 }),
    getContextAttributes: () => ({ alpha: true, antialias: true, depth: true, stencil: true }),
    getSupportedExtensions: () => [],
    getExtension: () => null,
    isContextLost: () => false,
    checkFramebufferStatus: () => constant('FRAMEBUFFER_COMPLETE'),
  };
  return new Proxy(new WebGL2RenderingContext(), {
    get(target, key, receiver) {
      if (typeof key !== 'string' || key in target) return Reflect.get(target, key, receiver);
      if (/^[A-Z0-9_]+$/.test(key)) return constant(key);
      if (key in methods) return methods[key];
      if (key.startsWith('create')) return () => ({});
      return () => undefined;
    },
  }) as unknown as WebGL2RenderingContext & WebGLRenderingContext;
}
