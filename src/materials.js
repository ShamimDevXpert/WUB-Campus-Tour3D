import * as THREE from 'three';
import * as T from './textures.js';

const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0, ...o });

export function createMaterials() {
  const p = T.panes(), a = T.apartments();
  const M = {
    white: std({ map: T.plaster(), roughness: 0.88 }),
    trim: std({ color: 0xeceae3, roughness: 0.8 }),
    slab: std({ color: 0xb9b6ad, roughness: 0.95 }),
    roof: std({ map: T.plaster(), color: 0x9d9a92, roughness: 0.95 }),
    band: std({ color: 0xb3a596, roughness: 0.8 }),
    blue: std({ map: T.painted([42, 82, 172]), roughness: 0.7 }),
    red: std({ color: 0x8d2a20, roughness: 0.7 }),
    cladding: std({ map: T.cladding(), roughness: 0.42, metalness: 0.35 }),
    louvre: std({ ...T.louvre(), normalScale: new THREE.Vector2(0.45, 0.45), roughness: 0.68, metalness: 0.2 }),
    frame: std({ color: 0x23272e, roughness: 0.5, metalness: 0.5 }),
    fin: std({ color: 0x8a4a3d, roughness: 0.65 }),
    steel: std({ color: 0x8e9499, roughness: 0.45, metalness: 0.7 }),
    dark: std({ color: 0x15181c, roughness: 0.95 }),
    recess: std({ color: 0x6f6a64, roughness: 0.95 }),
    ceiling: std({ color: 0x6d5b4d, roughness: 0.8 }),
    soffit: std({ map: T.tiles([128, 124, 118], { w: 1.2, joint: 0.45, vary: 0.08 }), color: new THREE.Color(1.05, 0.88, 1.35), roughness: 0.6 }),
    mosaic: std({ map: T.mosaic(), roughness: 0.8 }),
    paverGrey: std({ map: T.tiles([112, 114, 116], { w: 0.25, joint: 0.7, vary: 0.14 }), roughness: 0.9 }),
    glass: std({ ...p, roughness: 0.08, metalness: 0.72, envMapIntensity: 1.25, emissive: 0xffffff, emissiveIntensity: 0 }),
    lamp: std({ color: 0xf4f0e2, emissive: 0xffe2ae, emissiveIntensity: 0 }),
    ac: std({ color: 0xd9d6cc, roughness: 0.7 }),
    soil: std({ color: 0x4a3a2a, roughness: 1 }),
    planter: std({ color: 0x7c3b2c, roughness: 0.8 }),
    concrete: std({ map: T.plaster(), color: 0xb7afa1, roughness: 0.95 }),
    pavers: std({ map: T.pavers(), roughness: 0.92 }),
    road: std({ map: T.road(), roughness: 0.96 }),
    dirt: std({ map: T.dirt(), roughness: 1 }),
    tinBlue: std({ map: T.corrugated([48, 128, 178], 0.35), roughness: 0.55, metalness: 0.25 }),
    tinSky: std({ map: T.corrugated([126, 186, 206], 0.6), roughness: 0.55, metalness: 0.25 }),
    tinGrey: std({ map: T.corrugated([186, 182, 172], 1), roughness: 0.6, metalness: 0.25 }),
    brick: std({ map: T.brick(), roughness: 0.95 }),
    apartments: std({ ...a, emissive: 0xffffff, emissiveIntensity: 0 }),
    postRed: std({ color: 0xc0392b }),
  };
  return M;
}
