import * as THREE from 'three';

/** Borosilicate glass per CLAUDE.md §3.4. */
export function createBorosilicateGlass(): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: '#ffffff',
    transmission: 0.94,
    ior: 1.47,
    roughness: 0.06,
    thickness: 0.15,
    transparent: true,
    metalness: 0,
    clearcoat: 1,
    clearcoatRoughness: 0.04,
    envMapIntensity: 1.2,
    side: THREE.DoubleSide,
  });
}

export function createFrostedGlass(): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: '#f6fbff',
    transmission: 0.82,
    ior: 1.5,
    roughness: 0.48,
    thickness: 0.05,
    transparent: true,
    opacity: 0.92,
    side: THREE.DoubleSide,
  });
}

export const PALETTE = {
  birch: '#efe4d2',
  birchEdge: '#e0d2bb',
  benchWhite: '#fbf9f8',
  steel: '#d4d9de',
  steelDark: '#9aa3ab',
  floor: '#f3ece9',
  wall: '#fbf7f6',
  wallAirlock: '#f1f6f8',
  tile: '#e6eef2',
  rose: '#E85D9E',
  roseSoft: '#f6c8dd',
  bunsen: '#38BDF8',
  mint: '#10B981',
  amber: '#F59E0B',
  red: '#EF4444',
  ink: '#231F22',
} as const;

export const steelProps = { color: PALETTE.steel, metalness: 0.85, roughness: 0.32 } as const;
