let cached: boolean | undefined;

/**
 * True when the browser can create a WebGL context (some old phones and locked-down browsers cannot).
 * Probed once per page: browsers cap live WebGL contexts, and React may call this on every render.
 */
export function hasWebGL(): boolean {
  if (cached !== undefined) return cached;
  try {
    const canvas = document.createElement('canvas');
    const gl = (canvas.getContext('webgl2') ??
      canvas.getContext('webgl')) as WebGLRenderingContext | null;
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    cached = Boolean(gl);
  } catch {
    cached = false;
  }
  return cached;
}
