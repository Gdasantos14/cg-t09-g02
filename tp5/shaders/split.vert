attribute vec3 aVertexPosition;
attribute vec3 aVertexNormal;
attribute vec2 aTextureCoord;

uniform mat4 uMVMatrix;
uniform mat4 uPMatrix;
uniform mat4 uNMatrix;

varying vec4 vPosition;
varying vec2 vTextureCoord;
varying float timeFactor;
uniform float normScale;

void main() {

    gl_Position = uPMatrix * uMVMatrix * vec4(aVertexPosition.x + (sin(timeFactor)*normScale), aVertexPosition.y, aVertexPosition.z, 1.0);

    vPosition = gl_Position;
    vTextureCoord = aTextureCoord;
}