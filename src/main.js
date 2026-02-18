import './style.css'
import * as THREE from 'three'
import Stats from 'three/examples/jsm/libs/stats.module.js'

import DebugGUI from "./DebugGUI.js"
import Clouds from "./VolumetricClouds.js"
import Terrain from "./Terrain.js"
import Camera from "./Camera.js"

// ========================
// INITIALIZATION
// ========================

class App {
    constructor() {

        this.initStats()
        this.initScene()
        this.initRenderer()
        this.initCamera()
        this.initLighting()
        this.initClouds()
        this.initTerrain()
        this.initHelpers()

        this.params = {
            // Sun
            time: 0.01,
            distance: 1000,

            // Sky
            skyColor: 0x87ceeb,

            // Clouds
            maxSteps: this.clouds.uniforms.uMaxSteps.value,
            marchSize: this.clouds.uniforms.uMarchSize.value,
            cloudTop: this.clouds.uniforms.uCloudTop.value,
            cloudResolution: 1,
            anisotropicScattering: this.clouds.uniforms.uAnisotropicScattering.value,
            absorptionCoefficient: this.clouds.uniforms.uAbsorptionCoefficient.value,
            maxStepLight: this.clouds.uniforms.uMaxStepLights.value,

            // Camera
            camSpeed: 50.0,
            camera: this.camera.params,

            // Terrain
            terrain: this.terrain.params,

            // Helpers
            showGrid: this.gridHelper.visible,
            showSunHelper: this.sunHelper.visible,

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

        this.initGUI()
        this.initClock()
        this.setupEventListeners()
        this.animate()
    }

    initStats() {
        this.stats = new Stats()
        this.stats.showPanel(0)
        document.body.appendChild(this.stats.dom)
    }

    initScene() {
        this.scene = new THREE.Scene()
    }

    initRenderer() {
        this.renderer = new THREE.WebGLRenderer({antialias: true})
        this.renderer.setSize(window.innerWidth, window.innerHeight)
        this.renderer.setPixelRatio(window.devicePixelRatio)
        this.renderer.shadowMap.enabled = true
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap
        document.body.appendChild(this.renderer.domElement)
    }

    initCamera() {
        this.camera = new Camera(this.renderer, this.scene)
    }

    initLighting() {
        // Directional light (sun)
        this.sun = new THREE.DirectionalLight(0xffffff, 1.5)
        this.sun.position.set(0, 10, 5)
        this.sun.castShadow = true

        // Shadow camera setup
        this.sun.shadow.mapSize.width = 2048
        this.sun.shadow.mapSize.height = 2048
        this.sun.shadow.camera.near = 0.5
        this.sun.shadow.camera.far = 500
        this.sun.shadow.camera.left = -200
        this.sun.shadow.camera.right = 200
        this.sun.shadow.camera.top = 200
        this.sun.shadow.camera.bottom = -200

        this.scene.add(this.sun)

        // Ambient light
        this.ambientLight = new THREE.AmbientLight(0xffffff, 0.3)
        this.scene.add(this.ambientLight)
    }

    initTerrain() {
        this.terrain = new Terrain(4096, 2048)
        this.scene.add(this.terrain.mesh)
    }

    initClouds() {
        const loader = new THREE.TextureLoader()
        loader.setCrossOrigin('anonymous')
        this.clouds = new Clouds(this.scene, loader)
    }

    initHelpers() {
        // Sun helper
        this.sunHelper = new THREE.DirectionalLightHelper(this.sun, 1)
        this.sunHelper.visible = false
        this.scene.add(this.sunHelper)

        // Grid helper
        this.gridHelper = new THREE.GridHelper(10, 10)
        this.gridHelper.visible = false
        this.scene.add(this.gridHelper)
    }

    initGUI() {
        this.updateHandlers = {
            // Camera handlers
            ...this.camera.handlers,

            // Terrain handlers
            ...this.terrain.handlers,

            // Sky
            skyColor: (value) => {
                this.clouds.uniforms.uSkyColor.value.set(value.r, value.g, value.b)
            },

            // Clouds
            maxSteps: (value) => {
                this.clouds.uniforms.uMaxSteps.value = value
            },
            marchSize: (value) => {
                this.clouds.uniforms.uMarchSize.value = value
            },
            cloudTop: (value) => {
                this.clouds.uniforms.uCloudTop.value = value
            },
            cloudResolution: (value) => {
                this.clouds.resolution = value
                this.clouds.resize()
            },
            anisotropicScattering: (value) => {
                this.clouds.uniforms.uAnisotropicScattering.value = value
            },
            absorptionCoefficient: (value) => {
                this.clouds.uniforms.uAbsorptionCoefficient.value = value
            },
            maxStepLight: (value) => {
                this.clouds.uniforms.uMaxStepLights.value = value
            },

            // Helpers
            showGrid: (value) => {
                this.gridHelper.visible = value
            },
            showSunHelper: (value) => {
                this.sunHelper.visible = value
            },
        }

        new DebugGUI(this.params, (update) => {
            const handler = this.updateHandlers[update.type]
            if (handler) {
                handler(update.value)
            } else {
                console.warn(`No handler found for update type: ${update.type}`)
            }
        })
    }

    initClock() {
        this.clock = new THREE.Clock()
    }

    setupEventListeners() {
        window.addEventListener('resize', () => this.onWindowResize())
    }

    onWindowResize() {
        this.camera.camera.aspect = window.innerWidth / window.innerHeight
        this.camera.camera.updateProjectionMatrix()
        this.renderer.setSize(window.innerWidth, window.innerHeight)
        this.clouds.resize()
    }

    updateSun() {
        const angle = this.params.time * Math.PI

        this.sun.position.x = Math.cos(angle) * this.params.distance
        this.sun.position.y = Math.sin(angle) * this.params.distance
        this.sun.position.z = 10

        const sinAngle = Math.sin(angle)
        this.sun.intensity = Math.max(sinAngle * 2.0, 0)

        this.sunHelper.update()
    }

    animate = () => {
        this.stats.begin()

        requestAnimationFrame(this.animate)

        const delta = Math.min(this.clock.getDelta(), 0.05)
        const elapsedTime = this.clock.getElapsedTime()

        // Update systems
        this.camera.update(delta)
        this.updateSun()
        this.clouds.updateUniforms(elapsedTime, this.sun, this.camera.camera)

        // Render
        this.clouds.renderFbo(this.renderer)
        this.renderer.render(this.scene, this.camera.camera)

        this.stats.end()
    }
}

new App()