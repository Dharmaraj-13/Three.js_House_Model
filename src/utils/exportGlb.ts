import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';

export function exportSceneToGlb(scene: THREE.Scene, fileName = 'avinash-house.glb'): Promise<void> {
  return new Promise((resolve, reject) => {
    const target = scene.getObjectByName('AvinashHouseRoot') || scene;
    const exporter = new GLTFExporter();
    exporter.parse(
      target,
      (result) => {
        if (result instanceof ArrayBuffer) {
          const blob = new Blob([result], { type: 'model/gltf-binary' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = fileName;
          a.click();
          URL.revokeObjectURL(url);
          resolve();
        } else {
          reject(new Error('Expected binary GLB output'));
        }
      },
      (err) => reject(err),
      { binary: true },
    );
  });
}
