import * as THREE from 'three';
import { createNoise3D } from 'simplex-noise';

export default class NoiseTextureGenerator {

    // Generate Perlin/Simplex FBM texture
    static generatePerlinFBM(
        size = 128,
        octaves = 4,
        persistence = 0.5,
        lacunarity = 2.0,
        scale = 1.0,
        seed = Math.random()
    ) {
        const noise3D = createNoise3D(() => seed);
        const data = new Uint8Array(size * size * size);

        console.log(`Generating Perlin FBM ${size}³ (octaves: ${octaves}, persistence: ${persistence}, lacunarity: ${lacunarity})...`);

        for (let z = 0; z < size; z++) {
            for (let y = 0; y < size; y++) {
                for (let x = 0; x < size; x++) {
                    const index = x + y * size + z * size * size;

                    // FBM
                    let value = 0;
                    let amplitude = 1;
                    let frequency = 1;
                    let maxValue = 0;

                    for (let i = 0; i < octaves; i++) {
                        value += amplitude * noise3D(
                            x / size * frequency * scale,
                            y / size * frequency * scale,
                            z / size * frequency * scale
                        );
                        maxValue += amplitude;
                        amplitude *= persistence;
                        frequency *= lacunarity;
                    }

                    // Normalize to [-1, 1] then to [0, 255]
                    value /= maxValue;
                    data[index] = Math.floor((value + 1.0) * 127.5);
                }
            }

            if (z % 16 === 0) {
                console.log(`  Progress: ${Math.floor((z / size) * 100)}%`);
            }
        }

        console.log('  Complete!');
        return this.createTexture3D(data, size);
    }

    // Generate Worley/Cellular noise
    static generateWorley(
        size = 64,
        frequency = 4,
        jitter = 1.0
    ) {
        const data = new Uint8Array(size * size * size);

        console.log(`Generating Worley ${size}³ (frequency: ${frequency}, jitter: ${jitter})...`);

        for (let z = 0; z < size; z++) {
            for (let y = 0; y < size; y++) {
                for (let x = 0; x < size; x++) {
                    const index = x + y * size + z * size * size;

                    const px = (x / size) * frequency;
                    const py = (y / size) * frequency;
                    const pz = (z / size) * frequency;

                    const worley = this.worleyNoise3D(px, py, pz, jitter);

                    // Worley returns [0, ~1.732], normalize to [0, 255]
                    data[index] = Math.floor(Math.min(worley / 1.732, 1.0) * 255);
                }
            }

            if (z % 8 === 0) {
                console.log(`  Progress: ${Math.floor((z / size) * 100)}%`);
            }
        }

        console.log('  Complete!');
        return this.createTexture3D(data, size);
    }

    // Generate Perlin-Worley combination
    static generatePerlinWorley(
        size = 128,
        perlinOctaves = 4,
        perlinScale = 4.0,
        worleyFreq = 4,
        worleyWeight = 0.5,
        seed = Math.random()
    ) {
        const noise3D = createNoise3D(() => seed);
        const data = new Uint8Array(size * size * size);

        console.log(`Generating Perlin-Worley ${size}³...`);

        for (let z = 0; z < size; z++) {
            for (let y = 0; y < size; y++) {
                for (let x = 0; x < size; x++) {
                    const index = x + y * size + z * size * size;

                    // Perlin FBM
                    let perlin = 0;
                    let amplitude = 1;
                    let frequency = 1;
                    let maxValue = 0;

                    for (let i = 0; i < perlinOctaves; i++) {
                        perlin += amplitude * noise3D(
                            x / size * frequency * perlinScale,
                            y / size * frequency * perlinScale,
                            z / size * frequency * perlinScale
                        );
                        maxValue += amplitude;
                        amplitude *= 0.5;
                        frequency *= 2.0;
                    }
                    perlin /= maxValue;

                    // Worley
                    const px = (x / size) * worleyFreq;
                    const py = (y / size) * worleyFreq;
                    const pz = (z / size) * worleyFreq;
                    const worley = this.worleyNoise3D(px, py, pz, 1.0);
                    const worleyNorm = Math.min(worley / 1.732, 1.0);

                    // Combine: Perlin - Worley (erosion effect)
                    const combined = perlin - worleyNorm * worleyWeight;

                    // Normalize to [0, 255]
                    data[index] = Math.floor((combined + 1.0) * 127.5);
                }
            }

            if (z % 16 === 0) {
                console.log(`  Progress: ${Math.floor((z / size) * 100)}%`);
            }
        }

        console.log('  Complete!');
        return this.createTexture3D(data, size);
    }

    // Generate a 4-channel RGBA texture with different noise types
    static generateCloudTexture({
                                    size = 128,
                                    baseOctaves = 4,
                                    baseScale = 4.0,
                                    basePersistence = 0.5,
                                    baseLacunarity = 2.0,
                                    detailOctaves = 3,
                                    detailScale = 8.0,
                                    detailPersistence = 0.5,
                                    detailLacunarity = 2.0,
                                    worleyFreq = 4,
                                    worleyJitter = 1.0,
                                    erosionWeight = 0.5,
                                    seed = Math.random()
                                } = {}) {
        const data = new Uint8Array(size * size * size * 4);
        const perlinNoise = createNoise3D(() => seed);

        console.log(`Generating Cloud Texture ${size}³...`);
        console.log(`  Base: ${baseOctaves} octaves, scale ${baseScale}`);
        console.log(`  Detail: ${detailOctaves} octaves, scale ${detailScale}`);
        console.log(`  Worley: freq ${worleyFreq}, erosion ${erosionWeight}`);

        for (let z = 0; z < size; z++) {
            for (let y = 0; y < size; y++) {
                for (let x = 0; x < size; x++) {
                    const index = (x + y * size + z * size * size) * 4;

                    const nx = x / size;
                    const ny = y / size;
                    const nz = z / size;

                    // R: Low frequency Perlin (base shape)
                    let r = this.fbm(
                        perlinNoise,
                        nx, ny, nz,
                        baseOctaves,
                        basePersistence,
                        baseLacunarity,
                        baseScale
                    );

                    // G: High frequency Perlin (detail)
                    let g = this.fbm(
                        perlinNoise,
                        nx, ny, nz,
                        detailOctaves,
                        detailPersistence,
                        detailLacunarity,
                        detailScale
                    );

                    // B: Worley (erosion)
                    let b = this.worleyNoise3D(
                        nx * worleyFreq,
                        ny * worleyFreq,
                        nz * worleyFreq,
                        worleyJitter
                    ) / 1.732;

                    // A: Perlin-Worley combined
                    let a = r - b * erosionWeight;

                    // Store as [0, 255]
                    data[index + 0] = Math.floor((r + 1.0) * 127.5);
                    data[index + 1] = Math.floor((g + 1.0) * 127.5);
                    data[index + 2] = Math.floor(b * 255);
                    data[index + 3] = Math.floor((a + 1.0) * 127.5);
                }
            }

            if (z % 16 === 0) {
                console.log(`  Progress: ${Math.floor((z / size) * 100)}%`);
            }
        }

        console.log('  Complete!');

        const texture = new THREE.Data3DTexture(data, size, size, size);
        texture.format = THREE.RGBAFormat;
        texture.minFilter = THREE.LinearFilter;
        texture.magFilter = THREE.LinearFilter;
        texture.wrapS = THREE.RepeatWrapping;
        texture.wrapT = THREE.RepeatWrapping;
        texture.wrapR = THREE.RepeatWrapping;
        texture.needsUpdate = true;
        return texture;
    }

    // ... [worleyNoise3D, hash3D, hash - unchanged] ...
    static worleyNoise3D(x, y, z, jitter) {
        const cellX = Math.floor(x);
        const cellY = Math.floor(y);
        const cellZ = Math.floor(z);

        let minDist = Infinity;

        for (let oz = -1; oz <= 1; oz++) {
            for (let oy = -1; oy <= 1; oy++) {
                for (let ox = -1; ox <= 1; ox++) {
                    const cx = cellX + ox;
                    const cy = cellY + oy;
                    const cz = cellZ + oz;

                    const hash = this.hash3D(cx, cy, cz);
                    const pointX = cx + (this.hash(hash) * jitter);
                    const pointY = cy + (this.hash(hash + 1) * jitter);
                    const pointZ = cz + (this.hash(hash + 2) * jitter);

                    const dx = x - pointX;
                    const dy = y - pointY;
                    const dz = z - pointZ;
                    const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);

                    minDist = Math.min(minDist, dist);
                }
            }
        }

        return minDist;
    }

    static hash3D(x, y, z) {
        return ((x * 73856093) ^ (y * 19349663) ^ (z * 83492791)) & 0x7fffffff;
    }

    static hash(n) {
        n = (n << 13) ^ n;
        return ((n * (n * n * 15731 + 789221) + 1376312589) & 0x7fffffff) / 2147483648.0;
    }

    static createTexture3D(data, size) {
        const texture = new THREE.Data3DTexture(data, size, size, size);
        texture.format = THREE.RedFormat;
        texture.minFilter = THREE.LinearFilter;
        texture.magFilter = THREE.LinearFilter;
        texture.wrapS = THREE.RepeatWrapping;
        texture.wrapT = THREE.RepeatWrapping;
        texture.wrapR = THREE.RepeatWrapping;
        texture.needsUpdate = true;
        return texture;
    }

    static fbm(noise3D, x, y, z, octaves, persistence, lacunarity, frequency) {
        let value = 0;
        let amplitude = 1;
        let freq = frequency;
        let maxValue = 0;

        for (let i = 0; i < octaves; i++) {
            value += amplitude * noise3D(x * freq, y * freq, z * freq);
            maxValue += amplitude;
            amplitude *= persistence;
            freq *= lacunarity;
        }

        return value / maxValue;
    }
}