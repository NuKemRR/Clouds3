import * as THREE from 'three'
import BicubicUpscaleMaterial from './BicubicUpscaleMaterial'
import getFullscreenTriangle from './utils.js'
import vertexShader from './shaders/clouds3.vert?raw'
import fragmentShader from './shaders/clouds3.frag?raw'
import noise from './shaders/noise.glsl?raw'
import NoiseTextureGenerator from "./NoiseUtil.js";

export default class Clouds {
    constructor(scene, loader) {
        this.scene = scene
        this.cloudScene = new THREE.Scene()

        this.initTextures(loader)
        this.initRenderTarget()
        this.initUpscaler()
        this.initUniforms()
        this.initCloudQuad()
        this.initCamera()
    }

    initTextures(loader) {
        this.noiseTexture = this.loadTexture(
            loader,
            'https://cdn.maximeheckel.com/noises/noise2.png'
        )

        this.blueNoiseTexture = this.loadTexture(
            loader,
            'https://cdn.maximeheckel.com/noises/blue-noise.png'
        )

        const size = 64;
        const data = new Uint8Array(size * size * size);
        this.noise3DTexture = NoiseTextureGenerator.generateCloudTexture(
            {
                size: 64,
                baseOctaves: 4,
                baseScale: 4.0,
                detailOctaves: 3,
                detailScale: 8.0,
                worleyFreq: 4,
                erosionWeight: 0.5
            }
        )

        console.log("noise3DTexture", this.noise3DTexture)
    }

    loadTexture(loader, url) {
        return loader.load(
            url,
            (texture) => {
                texture.wrapS = THREE.RepeatWrapping
                texture.wrapT = THREE.RepeatWrapping
                texture.minFilter = THREE.LinearFilter
                texture.magFilter = THREE.LinearFilter
                console.log(`Texture loaded: ${url}`)
            },
            undefined,
            (err) => {
                console.error(`Error loading texture ${url}:`, err)
            }
        )
    }

    initRenderTarget() {
        this.resolution = 1
        this.renderTarget = new THREE.WebGLRenderTarget(
            window.innerWidth / this.resolution,
            window.innerHeight / this.resolution
        )
    }

    initUpscaler() {
        this.upscalerMaterial = new BicubicUpscaleMaterial()
        this.screenMesh = new THREE.Mesh(
            getFullscreenTriangle(),
            new THREE.MeshBasicMaterial()
        )
        this.screenMesh.frustumCulled = false
        this.scene.add(this.screenMesh)
    }

    initUniforms() {
        this.uniforms = {
            // Time & Resolution
            uTime: {value: 0},
            uFrame: {value: 0},
            uResolution: {
                value: new THREE.Vector2(
                    this.renderTarget.width,
                    this.renderTarget.height
                )
            },

            // Textures
            uNoise: {value: this.noiseTexture},
            uBlueNoise: {value: this.blueNoiseTexture},
            uNoise3D: {value: this.noise3DTexture},

            // Camera
            uCameraPos: {value: new THREE.Vector3(0, 0, 0)},
            uCameraDir: {value: new THREE.Vector3(0, 0, 0)},
            uCamRight: {value: new THREE.Vector3()},
            uCamUp: {value: new THREE.Vector3()},
            uCamForward: {value: new THREE.Vector3()},

            // Sun
            uSunPosition: {value: new THREE.Vector3(0, 0, 0)},
            uSunColor: {value: new THREE.Vector3(1, 1, 1)},

            // Sky
            uSkyColor: {value: new THREE.Vector3(135 / 255, 206 / 255, 235 / 255)},

            // Cloud parameters
            uCloudTop: {value: 100.0},
            uCloudBase: {value: 90.0},
            uMaxSteps: {value: 30},
            uMarchSize: {value: 0.8},
            uMaxStepLights: {value: 6},

            // Scattering
            uGodRayStrength: {value: 1.2},
            uAnisotropicScattering: {value: 0.4},
            uAbsorptionCoefficient: {value: 0.9},
        }
    }

    initCloudQuad() {
        this.quadGeometry = new THREE.PlaneGeometry(2, 2)
        this.quadMaterial = new THREE.ShaderMaterial({
            vertexShader,
            fragmentShader: `${noise}${fragmentShader}`,
            uniforms: this.uniforms,
            depthTest: false,
            depthWrite: false,
            transparent: true,
        })

        this.quad = new THREE.Mesh(this.quadGeometry, this.quadMaterial)
        this.quad.frustumCulled = false
        this.cloudScene.add(this.quad)
    }

    initCamera() {
        this.screenCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
    }

    updateUniforms(time, sun, camera) {
        // Time
        this.quadMaterial.uniforms.uTime.value = time
        this.quadMaterial.uniforms.uFrame.value += 1

        // Sun
        this.quadMaterial.uniforms.uSunPosition.value
            .copy(sun.position)
            .normalize()

        // Camera position & direction
        const forward = new THREE.Vector3()
        camera.getWorldDirection(forward)

        this.quadMaterial.uniforms.uCameraPos.value.copy(camera.position)
        this.quadMaterial.uniforms.uCameraDir.value.copy(forward)

        // Camera basis vectors
        camera.updateMatrixWorld()
        const m = camera.matrixWorld

        this.quadMaterial.uniforms.uCamRight.value.setFromMatrixColumn(m, 0)
        this.quadMaterial.uniforms.uCamUp.value.setFromMatrixColumn(m, 1)
        this.quadMaterial.uniforms.uCamForward.value
            .setFromMatrixColumn(m, 2)
            .negate()
    }

    renderFbo(renderer) {
        // Render clouds to FBO
        renderer.setRenderTarget(this.renderTarget)
        renderer.clear()
        renderer.render(this.cloudScene, this.screenCamera)
        renderer.setRenderTarget(null)

        // Apply upscaling
        this.upscalerMaterial.uniforms.uTexture.value = this.renderTarget.texture
        this.screenMesh.material = this.upscalerMaterial
    }

    resize() {
        const width = window.innerWidth
        const height = window.innerHeight

        this.renderTarget.setSize(
            width / this.resolution,
            height / this.resolution
        )

        this.quadMaterial.uniforms.uResolution.value.set(
            this.renderTarget.width,
            this.renderTarget.height
        )

        this.upscalerMaterial.uniforms.uResolution.value.set(width, height)
    }
}