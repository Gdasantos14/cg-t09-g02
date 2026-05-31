#ifdef GL_ES
precision mediump float;
#endif

uniform vec4 uBaseColor; // Solid uniform color assigned to the entire object mesh (RGBA)

void main() {
    // Outputs a flat solid color directly to the fragment
    gl_FragColor = uBaseColor;
}