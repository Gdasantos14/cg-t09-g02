attribute vec3 aVertexPosition;
attribute vec2 aTextureCoord;

uniform mat4 uMVMatrix;         // Transforms local space to camera space
uniform mat4 uPMatrix;          // Transforms camera space to clip space

varying vec2 vTextureCoord;

void main() {
    // Standard MVP transformation pipeline pushing coordinates into standard GPU clip space
    gl_Position = uPMatrix * uMVMatrix * vec4(aVertexPosition, 1.0);
    vTextureCoord = aTextureCoord;
}