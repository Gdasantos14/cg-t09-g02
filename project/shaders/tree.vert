attribute vec3 aVertexPosition;
attribute vec3 aVertexNormal;
attribute vec2 aTextureCoord;
attribute vec3 aVertexColor;    // Custom vertex color injected from the color batch

uniform mat4 uMVMatrix;         // Transforms local space to camera space
uniform mat4 uPMatrix;          // Transforms camera space to clip space
uniform mat4 uNMatrix;          // Inverse transpose of MV to correctly transform normal vectors

varying vec2 vTextureCoord;
varying vec3 vColor;

varying vec3 vNormal;
varying vec3 vViewPos;


void main() {
    // Pass attributes directly to the fragment shader
    vTextureCoord = aTextureCoord;
    vColor = aVertexColor;

    // Transform the vertex normal into view space using the normal matrix and normalize it
    // W component is 0.0 because vectors cannot be translated by translations
    vNormal = normalize(vec3(uNMatrix * vec4(aVertexNormal, 0.0)));

    // Transform vertex position into view space to calculate light-to-surface distance vectors
    vec4 viewPos = uMVMatrix * vec4(aVertexPosition, 1.0);
    vViewPos = viewPos.xyz;

    // Standard MVP transformation pipeline pushing coordinates into standard GPU clip space
    gl_Position = uPMatrix * uMVMatrix * vec4(aVertexPosition, 1.0);
}
