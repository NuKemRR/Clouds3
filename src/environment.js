import * as THREE from 'three';

export async function initEnvironment(scene, loader) {
    const textures = [
        {name: 'Granite', path: 'granite_tile_04', res: 1, size: 5, pos: [2.5, -5, -2.5]},
        {name: 'StoneWall', path: 'stone_wall_04', res: 2, size: 5, pos: [-2.5, -5, -2.5]},
        {name: 'MetalPlate', path: 'metal_plate_02', res: 2, size: 5, pos: [-2.5, -5, 2.5]},
        {name: 'WoodInlaidStoneWall', path: 'wood_inlaid_stone_wall', res: 2, size: 5, pos: [2.5, -5, 2.5]},
    ];

    for (let t of textures) {
        const diffuse = await loader.loadAsync(`/textures/${t.path}_diff_${t.res}k.png`);
        const normal = await loader.loadAsync(`/textures/${t.path}_nor_gl_${t.res}k.png`);
        const arm = await loader.loadAsync(`/textures/${t.path}_arm_${t.res}k.png`);

        const mesh = new THREE.Mesh(
            new THREE.BoxGeometry(t.size, 1, t.size, 32, 32, 32),
            new THREE.MeshStandardMaterial({
                map: diffuse,
                normalMap: normal,
                aoMap: arm,
                roughnessMap: arm,
                metalnessMap: arm,
                side: THREE.FrontSide,
            })
        );
        mesh.position.set(...t.pos);
        if (t.name === 'MetalPlate') mesh.castShadow = true;
        scene.add(mesh);
    }

    // Sandstone floor
    const floorDiffuse = await loader.loadAsync('/textures/sandstone_cracks_diff_4k.png');
    const floorNormal = await loader.loadAsync('/textures/sandstone_cracks_nor_gl_4k.png');
    const floorArm = await loader.loadAsync('/textures/sandstone_cracks_arm_4k.png');

    const floorMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(32, 32, 32, 32),
        new THREE.MeshStandardMaterial({
            map: floorDiffuse,
            normalMap: floorNormal,
            aoMap: floorArm,
            roughnessMap: floorArm,
            metalnessMap: floorArm,
            side: THREE.FrontSide,
        })
    );
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.set(0.5, -10, 0.5);
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);
}
