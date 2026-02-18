import * as THREE from 'three';

export default class NoisePreview {
    constructor(scene, texture, position = new THREE.Vector3(0, 0, 0)) {
        this.scene = scene;
        this.texture = texture;

        // Create plane geometry
        this.geometry = new THREE.PlaneGeometry(2, 2);

        // Create shader material
        this.material = new THREE.ShaderMaterial({
            uniforms: {
                uTexture: { value: texture },
                uSlice: { value: 0.5 },
                uChannel: { value: 0 }, // 0: R, 1: G, 2: B, 3: A, 4: RGB
                uAxis: { value: 2 },    // 0: X, 1: Y, 2: Z
                uBrightness: { value: 1.0 },
                uContrast: { value: 1.0 },
            },
            vertexShader: this.getVertexShader(),
            fragmentShader: this.getFragmentShader(),
            side: THREE.DoubleSide,
            transparent: false,
        });

        this.mesh = new THREE.Mesh(this.geometry, this.material);
        this.mesh.position.copy(position);
        scene.add(this.mesh);

        // Animation
        this.animateSlice = false;
        this.sliceSpeed = 0.2;
        this.sliceDirection = 1;
    }

    getVertexShader() {
        return `
            varying vec2 vUv;
            
            void main() {
                vUv = uv;
                gl_Position = vec4(position, 1.0);
            }
        `;
    }

    getFragmentShader() {
        return `
            precision highp float;
            precision highp sampler3D;
            
            uniform sampler3D uTexture;
            uniform float uSlice;
            uniform int uChannel;
            uniform int uAxis;
            uniform float uBrightness;
            uniform float uContrast;
            
            varying vec2 vUv;
            
            void main() {
                // Build 3D texture coordinate based on axis
                vec3 uvw;
                
                if (uAxis == 0) {
                    // X axis slice
                    uvw = vec3(uSlice, vUv.x, vUv.y);
                } else if (uAxis == 1) {
                    // Y axis slice
                    uvw = vec3(vUv.x, uSlice, vUv.y);
                } else {
                    // Z axis slice (default)
                    uvw = vec3(vUv.x, vUv.y, uSlice);
                }
                
                // Sample texture
                vec4 s = texture(uTexture, uvw);
                
                // Select channel
                float value;
                if (uChannel == 0) {
                    value = s.r;
                } else if (uChannel == 1) {
                    value = s.g;
                } else if (uChannel == 2) {
                    value = s.b;
                } else if (uChannel == 3) {
                    value = s.a;
                } else {
                    // RGB combined
                    value = (s.r + s.g + s.b) / 3.0;
                }
                
                // Apply brightness and contrast
                value = (value - 0.5) * uContrast + 0.5 + (uBrightness - 1.0);
                value = clamp(value, 0.0, 1.0);
                
                // Output grayscale
                gl_FragColor = vec4(vec3(value), 1.0);
            }
        `;
    }

    update(deltaTime) {
        if (this.animateSlice) {
            let newSlice = this.material.uniforms.uSlice.value + this.sliceSpeed * deltaTime * this.sliceDirection;

            // Bounce back and forth
            if (newSlice >= 1.0) {
                newSlice = 1.0;
                this.sliceDirection = -1;
            } else if (newSlice <= 0.0) {
                newSlice = 0.0;
                this.sliceDirection = 1;
            }

            this.material.uniforms.uSlice.value = newSlice;
        }
    }

    setChannel(channel) {
        // 0: R, 1: G, 2: B, 3: A, 4: RGB
        this.material.uniforms.uChannel.value = channel;
    }

    setAxis(axis) {
        // 0: X, 1: Y, 2: Z
        this.material.uniforms.uAxis.value = axis;
    }

    setSlice(value) {
        this.material.uniforms.uSlice.value = value;
    }

    setBrightness(value) {
        this.material.uniforms.uBrightness.value = value;
    }

    setContrast(value) {
        this.material.uniforms.uContrast.value = value;
    }

    setAnimateSlice(value) {
        this.animateSlice = value;
    }

    setSliceSpeed(value) {
        this.sliceSpeed = value;
    }

    dispose() {
        this.scene.remove(this.mesh);
        this.geometry.dispose();
        this.material.dispose();
    }
}