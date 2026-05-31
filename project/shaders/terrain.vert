attribute vec3 aVertexPosition;
attribute vec2 aTextureCoord;

uniform mat4 uMVMatrix;         // Transforms local space to camera space
uniform mat4 uPMatrix;          // Transforms camera space to clip space
uniform mat4 uNMatrix;          // Inverse transpose of MV to correctly transform normal vectors

uniform sampler2D uHeightMap;   // Procedural height map created using HeightMap.js

varying vec2 vTextureCoord;
varying vec3 vNormal;
varying float vHeight;
varying vec3 vPos;

varying vec2 vScaledCoord; // For texture scaling, so texture doesn't look too spread out
varying vec3 vViewPos;     // For WebCGF Camera-Space lighting

void main() {
    vec3 pos = aVertexPosition;
    vec2 uv = aTextureCoord;

    float heightFactor = 0.3;    // Maximum height deformation multiplier

    // Samples the current height and two adjacent texels slightly shifted by an epsilon offset
    // This allows the shader to figure out the local slope of the terrain to compute accurate normals
    float eps = 0.01;
    float height = texture2D(uHeightMap, uv).r;
    float hRight = texture2D(uHeightMap, uv + vec2(eps, 0.0)).r;
    float hForward = texture2D(uHeightMap, uv + vec2(0.0, eps)).r;

    // Sine-wave path formula
    // If a vertex falls within the path's bounds, smoothstep forces its height to 0.0
    float pathCenter = sin(pos.z * 15.0) * 0.05;
    float distCenter = abs(pos.x - pathCenter);
    float roadMask = smoothstep(0.05, 0.15, distCenter);

    // Apply road mask filter to the center vertex
    height *= roadMask;

    // Apply  road flattening logic to neighbor samples so slopes don't glitch at the path edges
    float pathCenterRight = sin(pos.z * 15.0) * 0.05;
    float pathCenterForward = sin((pos.z + eps) * 15.0) * 0.05;

    float roadMaskRight = smoothstep(0.015, 0.05, abs((pos.x + eps) - pathCenterRight));

    float roadMaskForward = smoothstep(0.015, 0.05, abs(pos.x - pathCenterForward));

    hRight *= roadMaskRight;
    hForward *= roadMaskForward;

    // Displace the physical vertex height upward along the Y axis
    pos.y += height * heightFactor;

    // X direction slope (horizontal distance, height difference, 0)
    vec3 dx = vec3(eps, (hRight - height) * heightFactor, 0.0);
    // Z direction slope (0, height difference, horizontal distance)
    vec3 dz = vec3(0.0, (hForward - height) * heightFactor, eps);

    // The cross product of the two slopes gets the vector perpendicular to the surface
    // Inverting position gives normal pointing down so don't change
    vec3 normal = normalize(cross(dz, dx));

    vTextureCoord = aTextureCoord;
    vHeight = height;
    vPos = pos;         //  Local-space position passed down for road's logic in fragment shader
    
    // Scale textures once per vertex instead of per pixel
    vScaledCoord = aTextureCoord * 30.0; 

    // Transform the vertex normal into view space using the normal matrix and normalize it
    // W component is 0.0 because vectors cannot be translated by translations
    vNormal = normalize(mat3(uNMatrix) * normal);

    // Transform vertex position into view space to calculate light-to-surface distance vectors
    vViewPos = (uMVMatrix * vec4(pos, 1.0)).xyz;

    // Standard MVP transformation pipeline pushing coordinates into standard GPU clip space
    gl_Position = uPMatrix * uMVMatrix * vec4(pos, 1.0);
}