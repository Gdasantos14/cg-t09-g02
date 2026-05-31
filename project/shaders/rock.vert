attribute vec3 aVertexPosition;
attribute vec3 aVertexNormal;
attribute vec2 aTextureCoord;
attribute float aVertexBrightness;      // Custom vertex brightness injected from the rock batch

uniform mat4 uMVMatrix;                 // Transforms local space to camera space
uniform mat4 uPMatrix;                  // Transforms camera space to clip space
uniform mat4 uNMatrix;                  // Inverse transpose of MV to correctly transform normal vectors


varying vec3 vWorldPos;
varying vec2 vTextureCoord;
varying float vBrightness;

varying vec3 vNormal;
varying vec3 vViewPos;

void main() {
    vTextureCoord = aTextureCoord;
    vBrightness = aVertexBrightness;

    // Pass the raw local vertex coordinates to the fragment shader, providing unscaled space anchors 
    // Used for consistent procedural noise distribution
    vWorldPos = aVertexPosition; 

    // Transform the surface normal into view space using the normal matrix and normalize it
    vNormal = normalize(vec3(uNMatrix * vec4(aVertexNormal, 0.0)));

    // Transform vertex position into view space to calculate light-to-surface distance vectors
    vec4 viewPos = uMVMatrix * vec4(aVertexPosition, 1.0);
    vViewPos = viewPos.xyz;

    // Standard MVP transformation pipeline pushing coordinates into standard GPU clip space
    gl_Position   = uPMatrix * uMVMatrix * vec4(aVertexPosition, 1.0);
}