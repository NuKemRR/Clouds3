import * as THREE from "three";

const getFullscreenTriangle = () => {
    const geometry = new THREE.BufferGeometry();

    // Use 3D positions instead of 2D (add z=0)
    geometry.setAttribute(
        "position",
        new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3) // Changed to 3 components
    );

    geometry.setAttribute(
        "uv",
        new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2)
    );

    // Compute bounding sphere
    geometry.computeBoundingSphere();

    return geometry;
};

export default getFullscreenTriangle;