float _hashNoise(vec3 p)
{
    vec3 i = floor(p);
    vec3 f = fract(p);

    f = f * f * (3.0 - 2.0 * f);// smooth interpolation

    vec2 uv = (i.xy + vec2(37.0, 239.0) * i.z);
    vec2 tex = textureLod(uNoise, (uv + 0.5) / 256.0, 0.0).yx;

    return mix(tex.x, tex.y, f.z);
}

float _fbm(vec3 p, int octaves, float persistence, float lacunarity)
{
    float amplitude = 0.5;
    float frequency = 1.0;
    float sum = 0.0;

    for (int i = 0; i < 8; i++)
    {
        if (i >= octaves) break;

        sum += amplitude * _hashNoise(p * frequency);
        frequency *= lacunarity;
        amplitude *= persistence;
    }

    return sum;
}

vec3 _fbm3(vec3 p)
{
    return vec3(
    _fbm(p + vec3(0.0), 4, 0.5, 2.0),
    _fbm(p + vec3(17.0), 4, 0.5, 2.0),
    _fbm(p + vec3(43.0), 4, 0.5, 2.0)
    );
}

vec3 getSunColor(float sunHeight) {
    vec3 warm = vec3(1.0, 0.45, 0.25);
    vec3 white = vec3(1.0);

    float t = smoothstep(-0.05, 0.35, sunHeight);
    return mix(warm, white, t);
}

vec3 getSkyColor(vec3 rd) {
    float sunHeight = uSunPosition.y;

    vec3 dayTop = vec3(0.22, 0.45, 0.95);
    vec3 dayHorizon = vec3(0.75, 0.85, 1.0);

    vec3 sunsetTop = vec3(0.8, 0.3, 0.15);
    vec3 sunsetHorizon = vec3(1.0, 0.5, 0.2);

    vec3 nightTop = vec3(0.01, 0.02, 0.05);
    vec3 nightHorizon = vec3(0.05, 0.07, 0.12);

    float horizon = pow(1.0 - max(rd.y, 0.0), 3.0);

    vec3 dayCol = mix(dayTop, dayHorizon, horizon);
    vec3 sunsetCol = mix(sunsetTop, sunsetHorizon, horizon);
    vec3 nightCol = mix(nightTop, nightHorizon, horizon);

    float dayFactor = smoothstep(-0.05, 0.15, sunHeight);
    float sunsetFactor = 1.0 - abs(sunHeight) * 5.0;
    sunsetFactor = clamp(sunsetFactor, 0.0, 1.0);

    vec3 sky = mix(nightCol, sunsetCol, sunsetFactor);
    sky = mix(sky, dayCol, dayFactor);

    // Physically small sun disc
    float sunAmount = max(dot(rd, uSunPosition), 0.0);
    sky += getSunColor(sunHeight) * pow(sunAmount, 400.0);

    return sky;
}

vec3 sunColor(float sunHeight) {

    vec3 warm = vec3(1.0, 0.45, 0.25);
    vec3 white = vec3(1.0);
    return mix(warm, white, smoothstep(0.1, 0.4, sunHeight)); }

float godRayFactor(vec3 rd) {
    vec3 sunDir = normalize(uSunPosition); float alignment = dot(rd, sunDir);
    // Only when looking toward the sun
    float rays = smoothstep(0.7, 1.0, alignment);
    // Sharpen rays
    rays = pow(rays, 4.0);
    return rays;
}

float sdSphere(vec3 p, float radius) { return length(p) - radius; }

float BeersLaw (float dist, float absorption) { return exp(-dist * absorption); }

float HenyeyGreenstein(float g, float mu) { float gg = g * g; return (1.0 / (4.0 * PI)) * ((1.0 - gg) / pow(1.0 + gg - 2.0 * g * mu, 1.5)); }

float quickDensity(vec3 p) {
    // Scale world space into texture space
    vec3 uvw = p * 0.002;

    vec4 noiseSample = texture(uNoise3D, uvw);

    float macro = noiseSample.r;
    float detail = noiseSample.g;
    float erosion = noiseSample.b;

    float density = macro * 0.8 + detail * 0.3;
    density -= erosion * 0.5;

    return clamp(density, 0.0, 1.0);
}

vec2 rayBoxIntersect(vec3 ro, vec3 rd, float yMin, float yMax) {
    float t1 = (yMin - ro.y) / rd.y;
    float t2 = (yMax - ro.y) / rd.y;
    float tNear = min(t1, t2);
    float tFar = max(t1, t2);
    return vec2(tNear, tFar);
}

float scene(vec3 p, float distanceFromCamera) {
    if (p.y < uCloudBase || p.y > uCloudTop) return 0.0;

    float heightFrac = (p.y - uCloudBase) / (uCloudTop - uCloudBase);

    float base = quickDensity(p);

    // Height shaping (denser in middle)
    float heightMask = smoothstep(0.0, 0.2, heightFrac) *
    (1.0 - smoothstep(0.7, 1.0, heightFrac));

    return base * heightMask;
}

float lightmarch(vec3 position, float distanceFromCamera) {
    float totalDensity = 0.0;

    // Fewer light steps for distant clouds
    int maxLightSteps = uMaxStepLights;
    if (distanceFromCamera > 250.0) maxLightSteps = min(maxLightSteps, 3);
    if (distanceFromCamera > 500.0) maxLightSteps = 1;

    for (int step = 0; step < uMaxStepLights; step++) {

        position += uSunPosition * uMarchSize * 2.0;
        float dist = length(position - uCameraPos);

        // Use quick density for light marching
        float lightSample = quickDensity(position);
        totalDensity += lightSample;

        if (totalDensity > 2.0) break;
    }

    float transmittance = BeersLaw(totalDensity, uAbsorptionCoefficient);
    return transmittance;
}

float raymarch(vec3 rayOrigin, vec3 rayDirection, float offset, vec3 sunColor) {
    vec2 cloudBounds = rayBoxIntersect(rayOrigin, rayDirection, uCloudBase, uCloudTop);

    float tStart = max(cloudBounds.x, 0.0);
    float tEnd = cloudBounds.y;

    if (tStart >= tEnd || tEnd < 0.0) return 0.0;

    // Limit max distance
    float maxDist = 600.0;
    tEnd = min(tEnd, maxDist);

    float depth = tStart + uMarchSize * offset;
    vec3 p = rayOrigin + depth * rayDirection;

    float totalTransmittance = 1.0;
    float lightEnergy = 0.0;
    float phase = HenyeyGreenstein(uAnisotropicScattering, dot(rayDirection, uSunPosition));

    float baseStepSize = uMarchSize;
    int emptySteps = 0;

    for (int i = 0; i < uMaxSteps; i++) {
        if (depth > tEnd) break;

        float distanceFromCamera = length(p - rayOrigin);

        // Adaptive step size
        float stepSize = baseStepSize;
        if (distanceFromCamera > 200.0) stepSize *= 1.5;
        if (distanceFromCamera > 400.0) stepSize *= 2.0;

        float quickDens = quickDensity(p);

        if (quickDens > 0.01) {
            emptySteps = 0;

            // Only call expensive scene() if quick check passed
            float density = scene(p, distanceFromCamera);

            if (density > 0.01) {
                float rayAlign = godRayFactor(rayDirection);
                float rayDensity = smoothstep(0.05, 0.25, density) * (1.0 - smoothstep(0.4, 0.8, density));
                float godRay = rayAlign * rayDensity * uGodRayStrength;

                float lightTransmittance = lightmarch(p, distanceFromCamera);
                float luminance = 0.03 + density * phase * dot(sunColor, vec3(0.333)) + godRay;

                float extinction = BeersLaw(density * stepSize, 1.2);
                totalTransmittance *= extinction;
                lightEnergy += totalTransmittance * luminance * lightTransmittance;

                if (totalTransmittance < 0.01) break;
            }
        } else {
            // Skip ahead in empty space
            emptySteps++;
            if (emptySteps > 3) {
                depth += stepSize * 2.0;
                emptySteps = 0;
                p = rayOrigin + depth * rayDirection;
                continue;
            }
        }

        depth += stepSize;
        p = rayOrigin + depth * rayDirection;
    }

    return clamp(lightEnergy, 0.0, 1.0);
}

void main() {
    vec2 uv = gl_FragCoord.xy / uResolution.xy;
    uv -= 0.5;
    uv.x *= uResolution.x / uResolution.y;

    vec3 ro = uCameraPos;
    vec3 rd = normalize(uv.x * uCamRight + uv.y * uCamUp + uCamForward);

    float sunHeight = uSunPosition.y;
    vec3 sunCol = getSunColor(sunHeight) * uSunColor;
    vec3 color = getSkyColor(rd);

    // Daylight factor (for cloud attenuation at night)
    float daylight = clamp(smoothstep(-0.1, 0.05, sunHeight), 0.0, 1.0);

    /* ---- Volumetrics ---- */
    float blueNoise = texture2D(uBlueNoise, gl_FragCoord.xy / 1024.0).r;
    float offset = fract(blueNoise + float(uFrame % 32) / sqrt(0.5));

    float volume = raymarch(ro, rd, offset, sunCol);

    color += volume * sunCol * daylight;

    gl_FragColor = vec4(color, 1.0);
}