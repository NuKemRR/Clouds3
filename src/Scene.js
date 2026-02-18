import * as THREE from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import Clouds from "./Clouds.js";
import Light from "./Light.js";
import {HDRLoader} from "three/addons";

export default function Scene() {
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);

    const renderer = new THREE.WebGLRenderer({
        antialias: true,
    });
    renderer.setClearColor(0x000000, 0);
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    scene.background = new THREE.Color(0x87ceeb);
    document.body.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.update();

    const clouds = new Clouds();
    clouds.frustum = false;
    clouds.position.set(0, 0, -1);
    const light = new Light();
    light.position.set(20, 30, 0);
    scene.add(light);
    scene.add(clouds);

    const clock = new THREE.Clock();

    function animate() {
        const elapsedTime = clock.getElapsedTime();

        controls.update();

        clouds.update(elapsedTime, camera);

        renderer.render(scene, camera);
        window.requestAnimationFrame(animate);
    }

    window.addEventListener('resize', () => {
        const width = window.innerWidth;
        const height = window.innerHeight;

        camera.aspect = width / height;
        camera.updateProjectionMatrix();

        renderer.setSize(width, height);

    });

    camera.position.x = 0;
    camera.position.y = 0;
    camera.position.z = 1;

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

    const plane_size = 2048;
    const geo_plane = new THREE.PlaneGeometry(plane_size, plane_size, plane_size / 32, plane_size / 32);
    const mat_plane = new THREE.MeshStandardMaterial(
        {
            side: THREE.FrontSide,
            color: 0xffffff,
            emissive: 0x90d0a0,
            roughness: 0.0,
            metalness: 0.8,
        });
    const mesh_plane = new THREE.Mesh(geo_plane, mat_plane);
    mesh_plane.rotation.x = toRadians(270);
    mesh_plane.position.y = -100;
    scene.add(mesh_plane);

    function toRadians(deg) {
        return deg * (Math.PI / 180);
    }

    animate();
}