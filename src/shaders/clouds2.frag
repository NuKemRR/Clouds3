precision highp float;

uniform float uTime;

uniform vec3 uCameraPos;
uniform vec3 uBoundsMin;
uniform vec3 uBoundsMax;

varying vec3 vWorldPos;

uniform vec3 uLightDir;

float hash(vec3 p) {
    return fract(sin(dot(p, vec3(127.1,311.7,74.7))) * 43758.5453);
}

float noise(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);

    return mix(
    mix(mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x),
    mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
    mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
    mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
    f.z
    );
}

float fbm(vec3 p) {
    float value = 0.0;
    float amplitude = 0.5;
    float frequency = 3.0;

    for (int i = 0; i < 5; i++) {
        value += amplitude * noise(p * frequency);
        frequency *= 2.0;
        amplitude *= 0.5;
    }

    return value;
}

bool rayBoxIntersect(vec3 rayOrigin, vec3 rayDir, out float tMin, out float tMax) {
    vec3 invDir = 1.0 / rayDir;
    vec3 t0 = (uBoundsMin - rayOrigin) * invDir;
    vec3 t1 = (uBoundsMax - rayOrigin) * invDir;

    vec3 tsmaller = min(t0, t1);
    vec3 tbigger  = max(t0, t1);

    tMin = max(max(tsmaller.x, tsmaller.y), tsmaller.z);
    tMax = min(min(tbigger.x, tbigger.y), tbigger.z);

    return tMax > max(tMin, 0.0);
}

float heightGradient(float y) {
    float h = clamp((y + 1.0) * 0.5, 0.0, 1.0);

    // Flat bottom, rounded top
    float bottom = smoothstep(0.0, 0.2, h);
    float top = 1.0 - smoothstep(0.7, 1.0, h);

    return bottom * top;
}

float densityAt(vec3 p) {
    vec3 wind = vec3(10.0 - (uTime * 0.9), 1.0 - (uTime * 0.5), uTime * 0.9);
    float n = fbm((p * 6.0) + wind);
    float edgeSoftener = 0.5;
    return smoothstep(0.4, 1.0, n);
}

float cloudDensity(vec3 p) {
    float base = fbm(p * 0.5);
    float detail = fbm(p * 3.0);

    float heightMask = heightGradient((p.y - uBoundsMin.y) / (uBoundsMax.y - uBoundsMin.y) * 2.0 - 1.0);

    float density = base * 1.2 + detail * 0.3;
    density *= heightMask;

    return clamp(density - 0.2, 0.0, 1.0);
}

float beer(float density, float stepSize) {
    return exp(-density * stepSize * 1.5);
}

vec3 computeLighting(vec3 p, float density) {
    vec3 lightPos = p;
    float lightStep = 0.1;
    int maxSteps = 50;
    float lightTransmittance = 1.0;

    for (int i = 0; i < maxSteps; i++) {
        lightPos += normalize(uLightDir) * lightStep;

        float d = cloudDensity(lightPos);
        lightTransmittance *= exp(-d * lightStep * 1.5);

        if (lightTransmittance < 0.01) break;
    }

    vec3 sunlight = vec3(1.0, 0.95, 0.9);
    return sunlight * lightTransmittance * density;
}

vec4 marchCloud(vec3 rayOrigin, vec3 rayDir) {
    float tMin, tMax;
    if (!rayBoxIntersect(rayOrigin, rayDir, tMin, tMax)) {
        return vec4(0.0);
    }

    float t = tMin;

    vec3 color = vec3(0.0);
    float transmittance = 1.0;
    int maxSteps = int(clamp(128.0 / length(rayDir), 16.0, 128.0));

    for (int i = 0; i < maxSteps; i++) {
        if (t > tMax || transmittance < 0.01) break;

        vec3 p = rayOrigin + rayDir * t;
        float density = cloudDensity(p);
        float stepSize = 0.02 + 0.08 * t / tMax;

        if (density > 0.01)
        {
            float extinction = beer(density, stepSize);
            vec3 light = vec3(0.0);

            if (i % 4 == 0)
            {
                light = computeLighting(p, density);
            }

            color += transmittance * light * density;

            transmittance *= extinction;
        }

        t += stepSize;
    }

    float alpha = 1.0 - transmittance;
    return vec4(color, alpha);
}

void main()
{
    vec3 rayDir = normalize(vWorldPos - uCameraPos);
    vec4 cloud = marchCloud(uCameraPos, rayDir);
    gl_FragColor = cloud;
}