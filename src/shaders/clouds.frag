precision highp float;

varying vec2 vUv;

uniform vec2 uResolution;

uniform vec3 uCameraPos;
uniform mat4 uInvProjectionMatrix;
uniform mat4 uInvViewMatrix;

uniform vec3 uBoxMin;
uniform vec3 uBoxMax;

uniform vec3 uLightDir;
uniform float uLightIntensity;
uniform float uLightExtinction;

uniform vec3 uSkyColor;
uniform float uStepSize;

// Convert UV to Normalized Device Coordinates (-1 to 1)
vec3 getRayDirection() {
    vec2 ndc = vUv * 2.0 - 1.0;

    // Clip space (z = -1 for forward ray)
    vec4 clip = vec4(ndc, -1.0, 1.0);

    // View space
    vec4 view = uInvProjectionMatrix * clip;
    view.z = -1.0;
    view.w = 0.0;

    // World space
    vec3 worldDir = normalize((uInvViewMatrix * view).xyz);
    return worldDir;
}

struct AABB {
    vec3 min;
    vec3 max;
};

struct AABBIntersectResult {
    float near;
    float far;
};

AABBIntersectResult intersectAABB(vec3 ro, vec3 rd, AABB box) {
    vec3 invDir = 1.0 / rd;

    vec3 t0 = (box.min - ro) * invDir;
    vec3 t1 = (box.max - ro) * invDir;

    vec3 tMin = min(t0, t1);
    vec3 tMax = max(t0, t1);

    AABBIntersectResult r;
    r.near = max(max(tMin.x, tMin.y), tMin.z);
    r.far  = min(min(tMax.x, tMax.y), tMax.z);

    return r;
}

float densityAt(vec3 p) {
    // Soft vertical falloff (cloud slab)
    float h = smoothstep(uBoxMin.y, uBoxMax.y, p.y);
    float h2 = smoothstep(uBoxMax.y, uBoxMin.y, p.y);
    return h * h2;
}

float lightTransmittance(vec3 pos) {
    float t = 0.0;
    float transmittance = 1.0;

    // March toward the sun
    for (int i = 0; i < 32; i++) {
        vec3 p = pos + uLightDir * t;

        // Exit early if outside volume
        if (any(lessThan(p, uBoxMin)) || any(greaterThan(p, uBoxMax)))
        break;

        float d = densityAt(p);
        float absorb = d * uLightExtinction;

        transmittance *= exp(-absorb * uStepSize);

        if (transmittance < 0.01)
        break;

        t += uStepSize;
    }

    return transmittance;
}

bool intersectBox(vec3 ro, vec3 rd, vec3 boxMin, vec3 boxMax, out float tEnter, out float tExit) {
    vec3 invDir = 1.0 / rd;

    vec3 t0 = (boxMin - ro) * invDir;
    vec3 t1 = (boxMax - ro) * invDir;

    vec3 tMin = min(t0, t1);
    vec3 tMax = max(t0, t1);

    tEnter = max(max(tMin.x, tMin.y), tMin.z);
    tExit  = min(min(tMax.x, tMax.y), tMax.z);

    return tExit > max(tEnter, 0.0);
}

void main()
{
    vec3 rayOrigin = uCameraPos;
    vec3 rayDir = getRayDirection();

    float tEnter, tExit;
    if (!intersectBox(rayOrigin, rayDir, uBoxMin, uBoxMax, tEnter, tExit)) {
        gl_FragColor = vec4(0.13, 0.81, 0.92, 1.0);
        return;
    }

    // Handle camera inside volume
    tEnter = max(tEnter, 0.0);

    float t = tEnter;
    float transmittance = 1.0;
    vec3 color = vec3(0.0);

    for (int i = 0; i < 96; i++) {
        if (t > tExit || transmittance < 0.01)
        break;

        vec3 pos = rayOrigin + rayDir * t;
        float density = densityAt(pos);

        if (density > 0.001) {
            // Beer’s law (camera)
            float absorb = density * 1.2;
            float stepT = exp(-absorb * uStepSize);

            // Light attenuation
            float lightT = lightTransmittance(pos);

            vec3 lightColor = vec3(1.0, 0.97, 0.9);
            vec3 scatter = lightColor * uLightIntensity * lightT;

            // Single scattering
            color += transmittance * (1.0 - stepT) * scatter;
            transmittance *= stepT;
        }

        t += uStepSize;
    }

    color += transmittance * uSkyColor;

    gl_FragColor = vec4(color, 1.0);
}