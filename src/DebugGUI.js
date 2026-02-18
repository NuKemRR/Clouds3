import {Pane} from 'tweakpane'
import * as THREE from "three";

export default class DebugGUI {
    constructor(params, onUpdate) {
        const pane = new Pane();

        const skyColorObj = new THREE.Color(params.skyColor);

        const folderEnvironment = pane.addFolder({title: "Environment", expanded: false});
        folderEnvironment.addBinding(params, 'skyColor', {label: "Sky Color", view: "color"}).on('change', (ev) => {
            skyColorObj.set(ev.value);
            onUpdate({
                type: 'skyColor',
                value: {r: skyColorObj.r, g: skyColorObj.g, b: skyColorObj.b}
            });
        });

        const cloudFolder = pane.addFolder({title: 'Cloud Settings', expanded: false});
        cloudFolder.addBinding(params, 'maxSteps', {
            label: "Max Steps",
            min: 1,
            max: 256,
            step: 1
        }).on('change', (ev) => {
            onUpdate({type: 'maxSteps', value: ev.value});
        });

        cloudFolder.addBinding(params, 'marchSize', {
            label: "March Size",
            min: 0.01,
            max: 5,
            step: 0.1
        }).on('change', (ev) => {
            onUpdate({type: 'marchSize', value: ev.value});
        });

        cloudFolder.addBinding(params, 'cloudTop', {
            label: "Max Height",
            min: 100,
            max: 200,
            step: 1
        }).on('change', (ev) => {
            onUpdate({type: 'cloudTop', value: ev.value});
        });

        cloudFolder.addBinding(params, 'cloudResolution', {
            label: "Resolution",
            options: [
                {text: "Low", value: 4},
                {text: "Medium", value: 2},
                {text: "High", value: 1},
            ]
        }).on('change', (ev) => {
            onUpdate({type: 'cloudResolution', value: ev.value});
        });

        cloudFolder.addBinding(params, 'anisotropicScattering', {
            label: "Anisotropic Scattering",
            min: 0.0,
            max: 1,
            step: 0.1,
        }).on('change', (ev) => {
            onUpdate({type: 'anisotropicScattering', value: ev.value});
        });

        cloudFolder.addBinding(params, 'absorptionCoefficient', {
            label: "Absorption Coefficient",
            min: 0.0,
            max: 1,
            step: 0.1,
        }).on('change', (ev) => {
            onUpdate({type: 'absorptionCoefficient', value: ev.value});
        });

        cloudFolder.addBinding(params, 'maxStepLight', {
            label: "Max Step Light",
            min: 0,
            max: 10,
            step: 1,
        }).on('change', (ev) => {
            onUpdate({type: 'maxStepLight', value: ev.value});
        });

        const sunFolder = pane.addFolder({title: 'Sun'});
        sunFolder.addBinding(params, 'time', {label: "Time", min: 0.0, max: 2.0, step: 0.01}).on('change', (ev) => {
            onUpdate({type: 'time', value: ev.value});
        });

        const othersFolder = pane.addFolder({title: "Others", expanded: false});
        othersFolder.addBinding(params, 'showGrid', {label: "Show Grid"}).on('change', (ev) => {
            onUpdate({type: 'showGrid', value: ev.value});
        });

        othersFolder.addBinding(params, 'camSpeed', {
            label: "Camera Speed",
            min: 0.1,
            max: 100,
            step: 0.1
        }).on('change', (ev) => {
            onUpdate({type: 'camSpeed', value: ev.value});
        });

        // In the "Others" folder, add:
        othersFolder.addBinding(params, 'showSunHelper', {
            label: "Show Sun Helper"
        }).on('change', (ev) => {
            onUpdate({type: 'showSunHelper', value: ev.value});
        });

        // -------------------------
        // TERRAIN CONTROLS
        // -------------------------
        const terrainFolder = pane.addFolder({title: "Terrain Generation", expanded: false});

        // Basic controls
        terrainFolder.addBinding(params.terrain, 'scale', {
            label: "Scale",
            min: 0.001,
            max: 0.1,
            step: 0.001
        }).on('change', (ev) => {
            onUpdate({type: 'terrainScale', value: ev.value});
        });

        terrainFolder.addBinding(params.terrain, 'heightScale', {
            label: "Height",
            min: 1,
            max: 100,
            step: 1
        }).on('change', (ev) => {
            onUpdate({type: 'terrainHeightScale', value: ev.value});
        });

        terrainFolder.addBinding(params.terrain, 'octaves', {
            label: "Octaves",
            min: 1,
            max: 8,
            step: 1
        }).on('change', (ev) => {
            onUpdate({type: 'terrainOctaves', value: ev.value});
        });

        terrainFolder.addBinding(params.terrain, 'persistence', {
            label: "Persistence",
            min: 0.1,
            max: 1.0,
            step: 0.05
        }).on('change', (ev) => {
            onUpdate({type: 'terrainPersistence', value: ev.value});
        });

        terrainFolder.addBinding(params.terrain, 'lacunarity', {
            label: "Lacunarity",
            min: 1.0,
            max: 4.0,
            step: 0.1
        }).on('change', (ev) => {
            onUpdate({type: 'terrainLacunarity', value: ev.value});
        });

        terrainFolder.addBinding(params.terrain, 'exponent', {
            label: "Exponent",
            min: 0.5,
            max: 3.0,
            step: 0.1
        }).on('change', (ev) => {
            onUpdate({type: 'terrainExponent', value: ev.value});
        });

        terrainFolder.addBinding(params.terrain, 'seed', {
            label: "Seed",
            min: 0,
            max: 10000,
            step: 1
        }).on('change', (ev) => {
            onUpdate({type: 'terrainSeed', value: ev.value});
        });

        terrainFolder.addBinding(params.terrain, 'offsetX', {
            label: "Offset X",
            min: -1000,
            max: 1000,
            step: 10
        }).on('change', (ev) => {
            onUpdate({type: 'terrainOffsetX', value: ev.value});
        });

        terrainFolder.addBinding(params.terrain, 'offsetY', {
            label: "Offset Y",
            min: -1000,
            max: 1000,
            step: 10
        }).on('change', (ev) => {
            onUpdate({type: 'terrainOffsetY', value: ev.value});
        });

        // Action buttons
        terrainFolder.addButton({title: "🎲 Randomize All"}).on('click', () => {
            onUpdate({type: 'randomizeTerrain', value: true});
        });

        terrainFolder.addButton({title: "🔄 Regenerate"}).on('click', () => {
            onUpdate({type: 'regenerateTerrain', value: true});
        });

        terrainFolder.addButton({title: "📐 Toggle Wireframe"}).on('click', () => {
            onUpdate({type: 'toggleWireframe', value: true});
        });
    }
}