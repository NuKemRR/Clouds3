import * as THREE from 'three'

export default class Terrain {
    constructor(size, segments) {
        this.size = size
        this.segments = segments

        this.params = {
            scale: 0.02,
            heightScale: 20,
            octaves: 5,
            persistence: 0.5,
            lacunarity: 2.0,
            seed: Math.random() * 1000,
            exponent: 1.0,
            offsetX: 0,
            offsetY: 0,
        }
        this.initGeometry()
        this.initTextures()
        this.initMaterial()
        this.createMesh()
    }

    /* ===================================================== */
    /* TEXTURES */

    /* ===================================================== */

    initTextures() {
        const loader = new THREE.TextureLoader()

        this.textures = {
            grass: loader.load('terrain/aerial_grass_rock_diff_2k.png'),
            rock: loader.load('terrain/gravelly_sand_diff_2k.png'),
            sand: loader.load('terrain/sand_01_diff_2k.png'),
        }

        for (let key in this.textures) {
            const tex = this.textures[key]
            tex.wrapS = tex.wrapT = THREE.RepeatWrapping
            tex.repeat.set(50, 50)
            tex.anisotropy = 8
        }
    }

    /* ===================================================== */
    /* GEOMETRY */

    /* ===================================================== */

    initGeometry() {
        this.geometry = new THREE.PlaneGeometry(
            this.size,
            this.size,
            this.segments,
            this.segments
        )
        this.geometry.rotateX(-Math.PI / 2)

        this.applyHeightMap()
        this.geometry.computeVertexNormals()
    }

    /* ===================================================== */
    /* MATERIAL (FIXED SHADER INJECTION) */

    /* ===================================================== */

    initMaterial() {
        this.material = new THREE.MeshStandardMaterial({
            wireframe: false,
        })

        this.material.onBeforeCompile = (shader) => {

            /* ---------- GLOBAL UNIFORMS (TOP OF SHADER) ---------- */
            shader.uniforms.uGrassTex = {value: this.textures.grass}
            shader.uniforms.uRockTex = {value: this.textures.rock}
            shader.uniforms.uSandTex = {value: this.textures.sand}
            shader.uniforms.uMinHeight = {value: this.minHeight}
            shader.uniforms.uMaxHeight = {value: this.maxHeight}

            shader.vertexShader = shader.vertexShader.replace(
                '#include <common>',
                `
                #include <common>
                varying float vHeight;
                varying vec2 vUv;
                `
            )

            shader.vertexShader = shader.vertexShader.replace(
                '#include <begin_vertex>',
                `
                #include <begin_vertex>
                vHeight = transformed.y;
                vUv = uv;
                `
            )

            shader.fragmentShader = shader.fragmentShader.replace(
                '#include <common>',
                `
                #include <common>
                uniform sampler2D uGrassTex;
                uniform sampler2D uRockTex;
                uniform sampler2D uSandTex;
                uniform float uMinHeight;
                uniform float uMaxHeight;
                varying float vHeight;
                varying vec2 vUv;
                `
            )

            shader.fragmentShader = shader.fragmentShader.replace(
                '#include <map_fragment>',
                `
                float heightNorm = (vHeight - uMinHeight) / (uMaxHeight - uMinHeight);
                heightNorm = clamp(heightNorm, 0.0, 1.0);

                vec4 sand = texture(uSandTex, vUv * 10.0);
                vec4 grass = texture(uGrassTex, vUv * 20.0);
                vec4 rock = texture(uRockTex, vUv * 30.0);

                float grassMask = smoothstep(0.2, 0.6, heightNorm);
                float rockMask = smoothstep(0.5, 0.9, heightNorm);

                vec4 baseColor = mix(sand, grass, grassMask);
                baseColor = mix(baseColor, rock, rockMask);

                diffuseColor = baseColor;
                `
            )
        }
    }

    /* ===================================================== */
    /* HEIGHT GENERATION */

    /* ===================================================== */

    noise2D(x, y) {
        x += this.params.seed
        y += this.params.seed

        const hash = (n) => {
            n = Math.sin(n) * 43758.5453123
            return n - Math.floor(n)
        }

        const i = Math.floor(x)
        const j = Math.floor(y)
        const fx = x - i
        const fy = y - j

        const u = fx * fx * (3.0 - 2.0 * fx)
        const v = fy * fy * (3.0 - 2.0 * fy)

        const a = hash(i + hash(j))
        const b = hash(i + 1 + hash(j))
        const c = hash(i + hash(j + 1))
        const d = hash(i + 1 + hash(j + 1))

        return a * (1 - u) * (1 - v) +
            b * u * (1 - v) +
            c * (1 - u) * v +
            d * u * v
    }

    fbm(x, y) {
        let value = 0
        let amplitude = 1
        let frequency = 1
        let maxValue = 0

        for (let i = 0; i < this.params.octaves; i++) {
            value += amplitude * this.noise2D(x * frequency, y * frequency)
            maxValue += amplitude
            amplitude *= this.params.persistence
            frequency *= this.params.lacunarity
        }

        return value / maxValue
    }

    applyHeightMap() {
        const positions = this.geometry.attributes.position

        this.minHeight = Infinity
        this.maxHeight = -Infinity

        for (let i = 0; i < positions.count; i++) {
            const x = positions.getX(i)
            const z = positions.getZ(i)

            const height = this.fbm(
                (x + this.params.offsetX) * this.params.scale,
                (z + this.params.offsetY) * this.params.scale
            )

            const shaped = Math.pow(Math.max(height, 0), this.params.exponent)
            const finalHeight = shaped * this.params.heightScale

            positions.setY(i, finalHeight)

            this.minHeight = Math.min(this.minHeight, finalHeight)
            this.maxHeight = Math.max(this.maxHeight, finalHeight)
        }

        positions.needsUpdate = true
    }

    /* ===================================================== */

    createMesh() {
        this.mesh = new THREE.Mesh(this.geometry, this.material)
        this.mesh.receiveShadow = true
        this.mesh.castShadow = true
    }
}