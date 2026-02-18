import {PointerLockControls} from "three/addons/controls/PointerLockControls.js";
import * as THREE from "three";

export default class Camera {
    constructor(renderer, scene) {
        this.params = {
            camSpeed: 10.0,
        }

        this.handlers = {
            camSpeed: (value) => {
                this.params.camSpeed = value;
            },
        }

        this.camera = new THREE.PerspectiveCamera(
            75,
            window.innerWidth / window.innerHeight,
            0.1,
            1000
        );

        this.controls = new PointerLockControls(this.camera, renderer.domElement);
        this.move = {forward: false, backward: false, left: false, right: false, up: false, down: false, reset: false};

        this.camera.position.set(0, 10, 0);
        //this.camera.rotation.x = 1.9;
        this.camera.rotation.y = -1.6;

        window.addEventListener('keydown', (e) => {
            switch (e.code) {
                case 'KeyW':
                    this.move.forward = true;
                    break;
                case 'KeyS':
                    this.move.backward = true;
                    break;
                case 'KeyA':
                    this.move.left = true;
                    break;
                case 'KeyD':
                    this.move.right = true;
                    break;
                case 'Space':
                    this.move.up = true;
                    break;
                case 'ShiftLeft':
                    this.move.down = true;
                    break;
                case 'KeyR':
                    this.move.reset = true;
            }
        });

        window.addEventListener('keyup', (e) => {
            switch (e.code) {
                case 'KeyW':
                    this.move.forward = false;
                    break;
                case 'KeyS':
                    this.move.backward = false;
                    break;
                case 'KeyA':
                    this.move.left = false;
                    break;
                case 'KeyD':
                    this.move.right = false;
                    break;
                case 'Space':
                    this.move.up = false;
                    break;
                case 'ShiftLeft':
                    this.move.down = false;
                    break;
                case 'KeyR':
                    this.move.reset = false;
            }
        });

        renderer.domElement.addEventListener('click', () => this.controls.lock());

        renderer.domElement.addEventListener('click', () => {
            this.controls.lock();
        });

        scene.add(this.camera);
    }

    update(delta) {
        if (this.controls.isLocked) {
            if (this.move.forward) this.controls.moveForward(this.params.camSpeed * delta);
            if (this.move.backward) this.controls.moveForward(-this.params.camSpeed * delta);
            if (this.move.left) this.controls.moveRight(-this.params.camSpeed * delta);
            if (this.move.right) this.controls.moveRight(this.params.camSpeed * delta);
            if (this.move.up) this.camera.position.y += this.params.camSpeed * delta;
            if (this.move.down) this.camera.position.y -= this.params.camSpeed * delta;
            if (this.move.reset) this.camera.position.set(0, 0, 0);
        }
    }
}