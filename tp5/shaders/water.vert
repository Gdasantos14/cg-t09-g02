attribute vec3 aVertexPosition;
attribute vec3 aVertexNormal;
attribute vec2 aTextureCoord;

uniform mat4 uMVMatrix;
uniform mat4 uPMatrix;
uniform mat4 uNMatrix;
uniform float timeFactor;

varying vec2 vTextureCoord;
uniform sampler2D uSampler2;

void main() {

    vec2 newTexCoords = aTextureCoord + vec2(timeFactor*0.005, timeFactor*0.005);
	vTextureCoord = newTexCoords;

    float height = texture2D(uSampler2, vTextureCoord).b;

    float offset = 0.05*height;

    vec3 newPosition = aVertexPosition + aVertexNormal * offset;

	gl_Position = uPMatrix * uMVMatrix * vec4(newPosition, 1.0);
}


