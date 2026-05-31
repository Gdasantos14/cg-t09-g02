#ifdef GL_ES
precision mediump float;
#endif

varying vec2 vTextureCoord;
varying vec3 vColor;

varying vec3 vNormal;
varying vec3 vViewPos;

uniform sampler2D uPetalTex;    // The texture
uniform float uUseTex;          // Flag: > 0.5 uses texture, <= 0.5 uses raw vertex color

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

    vec3 surfaceColor;
    float alpha = 1.0;

    // Determine if should use the texture
    if (uUseTex > 0.5) {
        vec4 texColor = texture2D(uPetalTex, vTextureCoord);

        // Prevents processing transparent pixels on textures
        if (texColor.a < 0.1) discard;

        // Multiply texture color with vertex color 
        surfaceColor = texColor.rgb * vColor;
        alpha = texColor.a;
    } 
    // Fall back to pure vertex color data if not supposed to use texture
    else {
        surfaceColor = vColor;  
    }

    // Calculate lighting
    vec3 N = normalize(vNormal);
    vec3 lit = phong(N, surfaceColor);

    gl_FragColor = vec4(lit, alpha);
}
