#ifdef GL_ES
precision mediump float;
#endif

varying vec2 vTextureCoord;

uniform sampler2D uGrassTex;       // Billboard texture
uniform float uIsDead;             // Flag: > 0.5 apply dead color, <= 0.5 don't apply it

void main() {

    // Sample texture coordinates passed from vertex shader
    vec4 color = texture2D(uGrassTex, vTextureCoord);

    // If the alpha transparency channel falls below 0.8 threshold value, ignore this fragment
    if (color.a < 0.8) {
        discard;
    }

    if (uIsDead > 0.5) {
        // Desaturated brownish color
        vec3 deadColor = vec3(0.39, 0.33, 0.15);
        // Linearly interpolate 75% of dead color tint over 25% of the base texture
        // This keeps texture details visible while successfully making the grass appear dead
        color.rgb = mix(color.rgb, deadColor, 0.75);
    }

    gl_FragColor = color;
}