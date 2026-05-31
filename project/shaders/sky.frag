#ifdef GL_ES
precision mediump float;
#endif

varying vec2 vTextureCoord;

uniform sampler2D uSampler;  // Background sky texture 
uniform float timeFactor;    // Elapsed time used to animate cloud drift

/**
 * Pseudo-random 2D generator based on texture coordinates
 * Maps a 2D coordinate vector to a single deterministic random scalar float in range [0.0, 1.0]
 * Uses dot product, sin and good chaos values to generate scrambled values
 */
float random(vec2 st) {
    return fract(sin(dot(st.xy, vec2(12.9898,78.233))) * 43758.5453123);
}

/**
 * 2D value noise function featuring seamless horizontal (X-axis) wrapping
 * Using random directly would create chaotic values with no coeherence, using noise we get smoother transitions
 */
float noise(in vec2 st, in float wrapPeriod) {
    vec2 i = floor(st);       // Find integer cell coordinates
    vec2 f = fract(st);       // Find fractional distance within the current grid cell block

    // Seamless wrapping
    // Uses the modulo operator against the scaling period. This ensures that when the coordinates
    // exceed the right-hand boundary, they loop back to look at the left-hand corner properties
    // This removes seams on the sky dome
    float i0x = mod(i.x, wrapPeriod);
    float i1x = mod(i.x + 1.0, wrapPeriod);

    // Hash the pseudo-random values for all 4 corners of the local 2D grid cell
    float a = random(vec2(i0x, i.y));
    float b = random(vec2(i1x, i.y));
    float c = random(vec2(i0x, i.y + 1.0));
    float d = random(vec2(i1x, i.y + 1.0));

    // Hermite interpolation formula: 3f^2 - 2f^3
    // Smooths out linear interpolation boundaries to prevent artificial harsh lines
    vec2 u = f * f * (3.0 - 2.0 * f);

    // Perform bilinear interpolation mixing all 4 cell corners together based on local positions
    float bottom = mix(a, b, u.x);
    float top = mix(c, d, u.x);
    float result = mix(bottom, top, u.y);

    return result;
}

/**
 * Fractal Brownian Motion generator (fBM)
 * Combines multiple sequential layers (octaves) of noise together to construct natural patterns
 */
float fbm(in vec2 st, in float basePeriod) {
    float value = 0.0;
    float amplitude = 0.5;
    float currentPeriod = basePeriod;
    
    // Loop through 4 distinct octaves of layers
    for (int i = 0; i < 4; i++) {

        // Accumulate weighted noise value in the total compulation
        value += amplitude * noise(st, currentPeriod);

        st *= 2.0;              // Double the spatial frequency (making details twice as small/dense)
        currentPeriod *= 2.0;   // Double the wrapping period to maintain seamless clouds across higher frequencies
        amplitude *= 0.5;       // Halve the amplitude (diminishes the influence of finer details)
    }
    return value;
}

void main() {

    // Sample the background sky texture
    vec4 skyColor = texture2D(uSampler, vTextureCoord);

    // Spatial scale
    // Higher values compress grid structures creating smaller, more clustered clouds
    float baseScale = 25.0; 

    // Scale original texture coordinates into multiple procedural noise cells
    vec2 cloudCoord = vTextureCoord * baseScale; 
    
    // Continuously shift the horizontal coordinate offset over time to make clouds move
    cloudCoord.x += timeFactor * 0.1; 

    // Compute fractal brownian motion density at the calculated point
    float cloudDensity = fbm(cloudCoord, baseScale);

    // Sharpens noise gradients into distinct cloud shapes
    // Density values below 0.4 drop to 0.0 creating a clear sky
    // Density values above 0.8 turn to 1.0 creating an opaque cloud body
    // Values between 0.4 and 0.8 are smoothly interpolated to create soft edges
    cloudDensity = smoothstep(0.4, 0.8, cloudDensity);
    
    // Linearly blend the underlying sky background color with solid white based on density
    // The maximum weight for cloud color is 70%, so they are always kind of transparent
    vec4 finalColor = mix(skyColor, vec4(1.0, 1.0, 1.0, 1.0), cloudDensity * 0.7);
    
    gl_FragColor = vec4(finalColor.rgb, 1.0);
}