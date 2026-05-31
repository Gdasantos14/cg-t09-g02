attribute vec3 aVertexPosition;

uniform mat4 uMVMatrix;     // Transforms local space to camera space
uniform mat4 uPMatrix;      // Transforms camera space to clip space

uniform float uTime;        // Elapsed time used to animate
uniform float uOffsetX;     // Per-instance offset to desynchronize waves

void main() {
    // Clone the immutable attribute position into a mutable local variable
    vec3 offsetPos = aVertexPosition;

    // Uses a sine wave over time to manipulate the height (Y-axis) of the vertices.
    // * 3.0 increases the frequency (making the object bob up and down faster)
    // + uOffsetX desynchronizes the animation phase so every instance doesn't move together
    // * 0.1 scales down the amplitude (limiting the maximum vertical distance).
    offsetPos.y += sin(uTime * 3.0 + uOffsetX) * 0.1;

    // Standard MVP transformation pipeline pushing coordinates into standard GPU clip space
    gl_Position = uPMatrix * uMVMatrix * vec4(offsetPos, 1.0);
}