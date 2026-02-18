import * as THREE from "three";

export default class Light extends THREE.Mesh {
    constructor() {
        const color = new THREE.Color(1, 1, 1);
        const direction = new THREE.Vector3();

        const geometry = new THREE.SphereGeometry(0.25);
        const material = new THREE.MeshStandardMaterial(
            {
                color: color,
                emissive: 0x0ae794,
                roughness: 0.1,
                metalness: 0.5,
            });

        super(geometry, material);
    }
}