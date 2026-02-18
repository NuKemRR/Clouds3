import './style.css'
import * as THREE from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {HDRLoader} from "three/addons";
import Light from "./Light.js";
import vertexShader from "./shaders/clouds.vert";
import fragmentShader from "./shaders/clouds2.frag";

class Clouds {
    constructor() {
        this.material = new THREE.ShaderMaterial({
            transparent: true,
            depthWrite: false,
            uniforms: {
                uTime: {value: 0},
                uCameraPos: {value: new THREE.Vector3()},
                uLightDir: {value: new THREE.Vector3()},
                uBoundsMin: {value: new THREE.Vector3(-1, -1, -1)},
                uBoundsMax: {value: new THREE.Vector3(1, 1, 1)},
            },
            vertexShader: vertexShader,
            fragmentShader: fragmentShader,
        });

        const geometry = new THREE.BoxGeometry(
            3,
            3,
            3
        );

        this.mesh = new THREE.Mesh(geometry, this.material);
        this.mesh.updateMatrix(true);

        const box = new THREE.Box3().setFromObject(this.mesh);
        this.material.uniforms.uBoundsMin.value.copy(box.min);
        this.material.uniforms.uBoundsMax.value.copy(box.max);
    }

    update(time, camera, sun) {
        this.material.uniforms.uTime.value = time
        this.material.uniforms.uCameraPos.value.copy(camera.position)
        this.material.uniforms.uLightDir.value.copy(sun.position).normalize();
    }
}

const scene = new THREE.Scene();

const sizes = {
    width: window.innerWidth,
    height: window.innerHeight
};

const camera = new THREE.PerspectiveCamera(75, sizes.width / sizes.height, 0.01, 1000);
const sun = new Light();
sun.position.set(-5, 0, 0);
camera.position.set(8, 8, 8);
scene.add(camera);
scene.add(sun);
scene.background = new THREE.Color(0x000000);

const renderer = new THREE.WebGLRenderer({
    antialias: true
});
renderer.setSize(sizes.width, sizes.height);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
document.body.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;

window.addEventListener('resize', () => {
    // Update sizes
    sizes.width = window.innerWidth;
    sizes.height = window.innerHeight;

    // Update camera
    camera.aspect = sizes.width / sizes.height;
    camera.updateProjectionMatrix();

    // Update renderer
    renderer.setSize(sizes.width, sizes.height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
});

const clock = new THREE.Clock();

let previousTime = 0;

const tick = () => {
    const elapsedTime = clock.getElapsedTime();
    const delta = elapsedTime - previousTime;
    previousTime = elapsedTime;

    // Update controls for damping
    controls.update();

    const orbitSpeed = 0.5;
    const orbitRadius = 15;

    sun.position.x = Math.cos(elapsedTime * orbitSpeed) * orbitRadius;
    sun.position.y = Math.sin(elapsedTime * orbitSpeed) * orbitRadius;
    sun.position.z = Math.sin(elapsedTime * orbitSpeed) * 0.5;
    scene.backgroundRotation.y += 0.1 * delta;
    // Render
    renderer.render(scene, camera);

    // Call tick again on the next frame
    window.requestAnimationFrame(tick);
};

loadHDRI();

tick();

function loadHDRI() {
    const hdrLoader = new HDRLoader();

    hdrLoader.load('public/sky5.hdr', (texture) => {
        // 1. Map the texture correctly for a 360-degree environment
        texture.mapping = THREE.EquirectangularReflectionMapping;

        // 2. Set as the background (what you see)
        scene.background = texture;

        // 3. Set as the environment (what lights up your objects)
        scene.environment = texture;

        // Optional: Adjust exposure to make the HDR brighter/darker
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.0;
    });
}