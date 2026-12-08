// Asset candidate paths. The first one that exists is used; if none exist, procedural fallbacks render.

export const PORTRAITS = {
  casual: ['/assets/chemist-casual.png', '/assets/chemist-casual.webp'],
  ppe: ['/assets/chemist-ppe.png', '/assets/chemist-ppe(1).png'],
} as const;

export const CHARACTER_MODELS = {
  casual: ['/models/chemist-casual.glb', '/models/chemist-casual.glb.glb'],
  ppe: ['/models/chemist-ppe.glb', '/models/chemist-ppe.glb.glb'],
} as const;

export const CHARACTER_HEIGHT_M = 1.68;
