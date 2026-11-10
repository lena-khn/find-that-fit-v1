export type ActiveTool = 'crop' | 'rotate' | null;

/** EXIF orientation tags 5–8 swap the pixel axes. 6 is 90° clockwise. */
export function quarterFromExif(tag: number): number {
  if (tag === 6 || tag === 5) return 1;
  if (tag === 3) return 2;
  if (tag === 8 || tag === 7) return 3;
  return 0;
}

export function nextActiveTool(current: ActiveTool, tapped: 'crop' | 'rotate'): ActiveTool {
  return current === tapped ? null : tapped;
}

export type ToolLook = 'idle' | 'active' | 'on';

/** Crop and Rotate share one active look. Enhance uses its own on look and never changes the mode. */
export function toolLook(activeTool: ActiveTool, enhanceOn: boolean, which: 'crop' | 'rotate' | 'enhance'): ToolLook {
  if (which === 'enhance') return enhanceOn ? 'on' : 'idle';
  return activeTool === which ? 'active' : 'idle';
}
