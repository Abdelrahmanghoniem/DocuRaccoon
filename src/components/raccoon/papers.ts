import * as THREE from "three";

const GRAVITY = 2.6;

interface Sheet {
  mesh: THREE.Mesh;
  velocity: THREE.Vector3;
  spin: THREE.Vector3;
}

/** Loose sheets that fly up when the raccoon digs, float down and stay where they land. */
export class Papers {
  readonly root = new THREE.Group();
  private readonly sheets: Sheet[] = [];
  private next = 0;

  constructor(count: number) {
    const geometry = new THREE.PlaneGeometry(0.17, 0.22);
    const material = new THREE.MeshStandardMaterial({ color: 0xf6f1e4, side: THREE.DoubleSide, roughness: 0.95 });
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.castShadow = true;
      mesh.visible = false;
      this.root.add(mesh);
      this.sheets.push({ mesh, velocity: new THREE.Vector3(), spin: new THREE.Vector3() });
    }
  }

  toss(from: THREE.Vector3) {
    const sheet = this.sheets[this.next++ % this.sheets.length];
    if (!sheet) return;
    const random = (size: number) => (Math.random() - 0.5) * size;
    sheet.mesh.visible = true;
    sheet.mesh.position.copy(from);
    sheet.velocity.set(random(1.3), 1.25 + Math.random() * 0.6, random(0.5));
    sheet.spin.set(random(9), random(9), random(9));
  }

  clear() {
    for (const { mesh } of this.sheets) mesh.visible = false;
  }

  update(dt: number) {
    for (const { mesh, velocity, spin } of this.sheets) {
      if (!mesh.visible || velocity.lengthSq() === 0) continue;
      velocity.y -= GRAVITY * dt;
      // Paper falls slowly.
      velocity.y = Math.max(velocity.y, -0.55);
      mesh.position.addScaledVector(velocity, dt);
      mesh.rotation.x += spin.x * dt;
      mesh.rotation.y += spin.y * dt;
      mesh.rotation.z += spin.z * dt;
      if (mesh.position.y > 0.008) continue;
      mesh.position.y = 0.008 + Math.random() * 0.004;
      mesh.rotation.set(-Math.PI / 2, 0, mesh.rotation.z);
      velocity.setScalar(0);
    }
  }
}
