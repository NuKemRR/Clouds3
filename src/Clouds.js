import * as THREE from "three";
import vertexShader from './shaders/clouds.vert?raw'
import fragmentShader from './shaders/clouds.frag?raw'

function noise3D(x, y, z) {
    // Simple hash-based noise
    const X = Math.floor(x) & 255;
    const Y = Math.floor(y) & 255;
    const Z = Math.floor(z) & 255;

    x -= Math.floor(x);
    y -= Math.floor(y);
    z -= Math.floor(z);

    const u = x * x * (3 - 2 * x);
    const v = y * y * (3 - 2 * y);
    const w = z * z * (3 - 2 * z);

    // Hash function
    const hash = (i, j, k) => {
        let n = i + j * 57 + k * 113;
        n = (n << 13) ^ n;
        return ((n * (n * n * 15731 + 789221) + 1376312589) & 0x7fffffff) / 2147483648.0;
    };

    // Interpolate
    const lerp = (a, b, t) => a + t * (b - a);

    const n000 = hash(X, Y, Z);
    const n001 = hash(X, Y, Z + 1);
    const n010 = hash(X, Y + 1, Z);
    const n011 = hash(X, Y + 1, Z + 1);
    const n100 = hash(X + 1, Y, Z);
    const n101 = hash(X + 1, Y, Z + 1);
    const n110 = hash(X + 1, Y + 1, Z);
    const n111 = hash(X + 1, Y + 1, Z + 1);

    const nx00 = lerp(n000, n100, u);
    const nx01 = lerp(n001, n101, u);
    const nx10 = lerp(n010, n110, u);
    const nx11 = lerp(n011, n111, u);

    const nxy0 = lerp(nx00, nx10, v);
    const nxy1 = lerp(nx01, nx11, v);

    return lerp(nxy0, nxy1, w);
}

// Fractal Brownian Motion
function fbm3D(x, y, z, octaves = 4) {
    let value = 0;
    let amplitude = 0.5;
    let frequency = 1;
    let maxValue = 0; // For normalization

    for (let i = 0; i < octaves; i++) {
        value += amplitude * noise3D(x * frequency, y * frequency, z * frequency);
        maxValue += amplitude;
        frequency *= 2;
        amplitude *= 0.5;
    }

    // Normalize to [0, 1]
    return (value / maxValue) * 0.5 + 0.5;
}

// Generate 3D noise texture
function createNoise3DTexture(size = 32) {
    console.log('Generating 3D noise texture...');
    const data = new Uint8Array(size * size * size * 4);

    for (let z = 0; z < size; z++) {
        for (let y = 0; y < size; y++) {
            for (let x = 0; x < size; x++) {
                const i = (z * size * size + y * size + x) * 4;

                // Normalize coordinates to 0-1
                const nx = x / size;
                const ny = y / size;
                const nz = z / size;

                // Generate base noise (Perlin-Worley style)
                const baseNoise = fbm3D(nx * 4, ny * 4, nz * 4, 4);

                // Generate detail noise at different frequency
                const detailNoise1 = fbm3D(nx * 8, ny * 8, nz * 8, 3);
                const detailNoise2 = fbm3D(nx * 16, ny * 16, nz * 16, 2);

                // Worley-like noise (simple version using distance to random points)
                let minDist = 1.0;
                for (let i = -1; i <= 1; i++) {
                    for (let j = -1; j <= 1; j++) {
                        for (let k = -1; k <= 1; k++) {
                            const cellX = Math.floor(nx * 4) + i;
                            const cellY = Math.floor(ny * 4) + j;
                            const cellZ = Math.floor(nz * 4) + k;

                            const hash = (cellX * 73 + cellY * 179 + cellZ * 283) & 0xFF;
                            const pointX = cellX + (hash % 100) / 100;
                            const pointY = cellY + ((hash * 7) % 100) / 100;
                            const pointZ = cellZ + ((hash * 13) % 100) / 100;

                            const dx = (nx * 4) - pointX;
                            const dy = (ny * 4) - pointY;
                            const dz = (nz * 4) - pointZ;
                            const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);

                            minDist = Math.min(minDist, dist);
                        }
                    }
                }
                const worleyNoise = 1.0 - minDist;

                // Combine noises (Perlin-Worley technique)
                const perlinWorley = baseNoise * 0.5 + worleyNoise * 0.5;

                // Pack into RGBA channels
                data[i + 0] = Math.floor(perlinWorley * 255);      // Base shape (R)
                data[i + 1] = Math.floor(detailNoise1 * 255);      // Detail 1 (G)
                data[i + 2] = Math.floor(detailNoise2 * 255);      // Detail 2 (B)
                data[i + 3] = 255;                                  // Alpha
            }
        }

        // Progress indication
        if (z % 8 === 0) {
            //console.log(`Generating noise: ${Math.floor((z / size) * 100)}%`);
        }
    }

    console.log('Noise texture generation complete!');

    const texture = new THREE.Data3DTexture(data, size, size, size);
    texture.format = THREE.RGBAFormat;
    texture.type = THREE.UnsignedByteType;
    texture.minFilter = THREE.LinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.wrapR = THREE.RepeatWrapping;
    texture.needsUpdate = true;

    return texture;
}


export default class Clouds extends THREE.Mesh {
    constructor() {
        const geometry = new THREE.PlaneGeometry(2, 2)

        //const noiseTexture = createNoise3DTexture(64);

        const skyColor = new THREE.Color(0x87ceeb);
        skyColor.convertSRGBToLinear();

        const cloudBoxMin = new THREE.Vector3(-50, 0, -50);
        const cloudBoxMax = new THREE.Vector3(50, 40, 50);

        const material = new THREE.ShaderMaterial({
            side: THREE.FrontSide,
            transparent: true,
            depthWrite: false,
            depthTest: true,
            uniforms: {
                uTime: {value: 0},
                uResolution: {value: new THREE.Vector2(window.innerWidth, window.innerHeight)},
                uInvProjectionMatrix: {value: new THREE.Matrix4()},
                uInvViewMatrix: {value: new THREE.Matrix4()},
                uBoxMin: {value: cloudBoxMin},
                uBoxMax: {value: cloudBoxMax},
                uStepSize: {value: 0.01},
                uCameraPos: {value: new THREE.Vector3(0, 0, 0)},
                uLightDir: {value: new THREE.Vector3(0, 1, -1).normalize()},
                uLightIntensity: {value: 0.5},
                uLightExtinction: {value: 0.5},
                uSkyColor: {value: new THREE.Vector3(skyColor.r, skyColor.g, skyColor.b)},
            },
            vertexShader: vertexShader,
            fragmentShader: fragmentShader,
        });

        super(geometry, material);
    }

    update(t, camera) {
        this.material.uniforms.uTime.value = t * 0.001;
        this.material.uniforms.uCameraPos.value.copy(camera.position);
        this.material.uniforms.uInvProjectionMatrix.value.copy(
            camera.projectionMatrixInverse
        );
        this.material.uniforms.uInvViewMatrix.value.copy(camera.matrixWorld);


    }
}