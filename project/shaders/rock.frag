#ifdef GL_ES
precision mediump float;
#endif

varying vec2 vTextureCoord;
varying float vBrightness;  

varying vec3 vWorldPos;

varying vec3 vNormal;
varying vec3 vViewPos;

uniform sampler2D uRockTex;     // Rock texture

// Struct modeling WebGL standard internal light source data structures
struct lightProperties {
    vec4 position;
    vec4 ambient;
    vec4 diffuse;
    vec4 specular;
    vec4 half_vector;
    vec3 spot_direction;
    float spot_exponent;
    float spot_cutoff;
    float constant_attenuation;
    float linear_attenuation;
    float quadratic_attenuation;
    bool enabled;
};

uniform lightProperties uLight[1];  // Evaluates the primary active scene light

/**
 * Pseudo-random 3D hash helper function
 * Maps a 3D coordinate vector to a single deterministic random scalar float in range [0.0, 1.0]
 */
float hash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}

/**
 * 3D value noise generator
 * Samples coordinates, extracts surrounding cell corners, hashes them,
 * and blends them together using a cubic Hermite interpolation.
 */
float noise(vec3 x) {
    vec3 i = floor(x);      // Find integer cell coordinates (the corners)
    vec3 f = fract(x);      // Find fractional distance within the current cell block
    
    // Hermite interpolation formula: 3f^2 - 2f^3
    // Smooths out linear interpolation boundaries to prevent artificial harsh lines
    f = f * f * (3.0 - 2.0 * f);

    // Perform trlinear interpolation mixing all 8 corners of a 3D grid cube
    return mix(mix(mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x),
                   mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
                   mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
}

/**
 * Calculates surface lighting using the Blinn-Phong illumination model.
 * Handles directional lights, point lights with distance attenuation, and spotlights.
 */
vec3 phong(vec3 N, vec3 surfaceColor) {
    // If the light node is toggled off, return basic color and global scene ambient minimum
    if (!uLight[0].enabled) return surfaceColor + uLight[0].ambient.rgb;

    vec3 L;
    float attenuation = 1.0;

    // Spotlight/Positional light
    if (uLight[0].position.w == 1.0) {
        vec3 toLight = uLight[0].position.xyz - vViewPos;
        float dist = length(toLight);
        L = toLight / dist;     // Normalize direction pointing to light source

        // Calculate the distance attenuation falloff
        attenuation = 1.0 / (
            uLight[0].constant_attenuation + 
            uLight[0].linear_attenuation * dist + 
            uLight[0].quadratic_attenuation * dist * dist
        );

        // Spotlight cone evaluation
        if (uLight[0].spot_cutoff <= 90.0) {
            // Check dot product between light direction and source spot direction
            float spotCos = dot(-L, normalize(uLight[0].spot_direction));
            float cutoff = cos(radians(uLight[0].spot_cutoff));
            if (spotCos < cutoff) {
                attenuation = 0.0;      // Vertex is outside the spotlight cone
            }
            else {
                attenuation *= pow(spotCos, uLight[0].spot_exponent);   // Apply smooth dropoff toward edge
            }
        }
    } 
    // Directional light
    else {
        L = normalize(uLight[0].position.xyz);
    }

    vec3 V = normalize(-vViewPos);                                               // Camera view direction vector
    vec3 H = normalize(L + V);                                                   // Half-way vector
    float diff = max(dot(N, L), 0.0);                                    // Diffuse coefficient
    float spec = diff > 0.0 ? pow(max(dot(N, H), 0.0), 10.0) : 0.0; // Specular highlight

    // Accumulate lit colors against textures
    vec3 ambient = uLight[0].ambient.rgb * surfaceColor;
    vec3 diffuse = uLight[0].diffuse.rgb * surfaceColor * diff * attenuation;
    vec3 specular = uLight[0].specular.rgb * spec * attenuation;

    return ambient + diffuse + specular;
}


void main() {
    // Sample rock texture
    vec4 texColor = texture2D(uRockTex, vTextureCoord);

    // Generate procedural surface noise detail using local coordinates
    // * 2.0 scales up spatial frequency to condense noise into closer grains
    float grain = noise(vWorldPos * 2.0);

    // Map the noise wave output [0, 1] to a stone roughness multiplier [0.7, 1.1]
    float roughness = 0.7 + (0.4 * grain);

    // Blend texture, baked brightness variables and procedural grain noise
    vec3 surfaceColor = texColor.rgb * vBrightness * roughness;

    // Calculate lighting
    vec3 N = normalize(vNormal);
    vec3 lit = phong(N, surfaceColor);
    
    gl_FragColor = vec4(lit, 1.0);
}
