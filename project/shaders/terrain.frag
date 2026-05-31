#ifdef GL_ES
precision mediump float;
#endif

varying vec3 vNormal;
varying float vHeight;
varying vec3 vPos;

varying vec2 vScaledCoord; 
varying vec3 vViewPos;     

uniform sampler2D uGrassTex;    // Terrain texture used for grass hills
uniform sampler2D uDirtTex;     // Dirt texture for low valleys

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
 * Calculates surface lighting using the Blinn-Phong illumination model.
 * Handles directional lights, point lights with distance attenuation, and spotlights.
 */
vec3 phong(vec3 N, vec3 surfaceColor) {
    // If the light node is toggled off, return basic color and global scene ambient minimum
    if (!uLight[0].enabled) return surfaceColor + uLight[0].ambient.rgb;

    vec3 L;
    float attenuation = 0.5;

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
    float diff = max(dot(N, L), 0.0);                                     // Diffuse coefficient
    float spec = diff > 0.0 ? pow(max(dot(N, H), 0.0), 100.0) : 0.0; // Specular highlight

    // Accumulate lit colors against textures
    vec3 ambient = uLight[0].ambient.rgb * surfaceColor;
    vec3 diffuse = uLight[0].diffuse.rgb * surfaceColor * diff * attenuation;
    vec3 specular = uLight[0].specular.rgb * spec * attenuation;

    return ambient + diffuse + specular;
}

void main() {

    // Sample textures using pre-scaled texture coordinates
    vec4 grassColor = texture2D(uGrassTex, vScaledCoord);
    vec4 dirtColor = texture2D(uDirtTex, vScaledCoord);

    // Mix Grass and Dirt based on the procedural height
    // Heights below 0.02 use pure dirt
    // Heights above 0.15 transition completely to pure grass
    // Heights between 0.02 and 0.15 blend smoothly the two textures to create natural transitions
    float heightBlend = smoothstep(0.02, 0.15, vHeight);
    vec4 terrainColor = mix(dirtColor, grassColor, heightBlend);

    // Calculate lighting
    vec3 N = normalize(vNormal);
    vec3 lit = phong(N, terrainColor.rgb);

    // Create a wagon path down the middle
    // NOTE: This intentionally uses vPos (Object Space) so the path doesn't move with the camera
    float pathCenter = sin(vPos.z * 15.0) * 0.05; 
    float distToPath = abs(vPos.x - pathCenter);

    // Create a sharper boundary between the path and the sides 
    float pathBlend = 1.0 - smoothstep(0.01, 0.03, distToPath);

    // Determine fall-back color baseline if there are no lights in the scene
    vec3 lightColor = uLight[0].enabled ? uLight[0].diffuse.rgb : vec3(1.0);

    // Apply a vibrant 1.3x illumination boost to highlight the road
    vec3 glowingRoadColor = dirtColor.rgb * lightColor * 1.3;
    
    // Overlay road highlight with standard Phong calculations
    vec3 finalColor = mix(lit, glowingRoadColor, pathBlend);

    gl_FragColor = vec4(finalColor, 1.0);
}