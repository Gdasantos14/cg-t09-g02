attribute vec3 aVertexPosition;
attribute vec2 aTextureCoord;

uniform mat4 uMVMatrix;     // Transforms local space to camera space
uniform mat4 uPMatrix;      // Transforms camera space to clip space

uniform float uTime;        // Elapsed time used to animate

varying vec2 vTextureCoord;

void main() {
    vec3 pos = aVertexPosition;

    // Calculates a non-linear scaling weight based on the texture's vertical axis.
    // The coordinates at the base are (0, 1) and at the tip it is (0, 0)
    // 1.0 - aTextureCoord.y inverts this so that the root is 0.0 and the tip is 1.0
    // exp() applies an exponential growth curve so the grass bends more aggressively at the tips and remains stationary at the roots
    // Dividing by exp(2.0) / 1.0 normalizes the multiplier back to range [0, 1]
    float tipFactor = exp((1.0 - aTextureCoord.y) * 2.0) - 1.0;
    tipFactor /= (exp(2.0) - 1.0);

    float windSpeed = 2.0;      // Controls how fast the grass shakes back and forth
    float windScale = 0.05;     // Scales world coordinates to determine the size of wind gusts
    float swayStrength = 3.0;   // Peak displacement distance

    // COntinuous side wave using world coordinates so neighboring grass patches sway together
    float wave = sin(uTime * windSpeed + pos.x * windScale + pos.z * windScale);

    // Apply wave to both horizontal axes
    pos.x += wave * swayStrength * tipFactor;
    pos.z += wave * swayStrength * tipFactor;

    vTextureCoord = aTextureCoord;

     // Standard MVP transformation pipeline pushing coordinates into standard GPU clip space
    gl_Position = uPMatrix * uMVMatrix * vec4(pos, 1.0);
}