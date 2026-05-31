import { CGFobject } from "../../lib/CGF.js";

/**
 * ColorBatch is a custom geometry batcher that allows to store color data per vertex.
 * Instead of rendering many small objects individually (which was severely affecting performance), it merges them
 * into a single buffer.
 */
export class ColorBatch extends CGFobject {
    constructor(scene) {
        super(scene);
        this.vertices = [];
        this.normals = [];
        this.texCoords = [];
        this.indices = [];
        this._colors = [];

        // CGFobject doesn't natively support vertex colors so we have to inject this attribute manually
        this._colorBuffer = null;

        // Stores the shader attribute location for aVertexColor
        this._colorAttribLoc = -1;
    }

    addVertex(x, y, z, nx, ny, nz, u, v, r, g, b) {
        // These arrays are kept completely flat with information about vertices from every single small object
        this.vertices.push(x, y, z);
        this.normals.push(nx, ny, nz);
        this.texCoords.push(u, v);
        this._colors.push(r, g, b);
    }

    buildBuffers(shader) {
        this.primitiveType = this.scene.gl.TRIANGLES;

        // Let the parent class compile the standard CGF buffers (vertices, normals, indices, texCoords)
        this.initGLBuffers();

        // Upload color buffer to the GPU manually
        const gl = this.scene.gl;
        this._colorBuffer = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, this._colorBuffer);

        // STATIC_DRAW optimizes for data that is written only once
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(this._colors), gl.STATIC_DRAW);

        // Checks whether the shader contains aVertexColor attribute
        // If so, stores its location
        // If the active shader doesn't actually use vertex colors, fails gracefully
        this._colorAttribLoc = (shader.attributes.aVertexColor !== undefined)
            ? shader.attributes.aVertexColor
            : -1;
    }

    display() {
        const gl = this.scene.gl;

        // Inject the custom color buffer into the shader in the aVertexColor location 
        if (this._colorAttribLoc >= 0 && this._colorBuffer) {
            gl.bindBuffer(gl.ARRAY_BUFFER, this._colorBuffer);

            // Tell WebGL how to read the array: 3 floats per color, not normalized (false), tightly packed (0 stride, 0 offset)
            gl.vertexAttribPointer(this._colorAttribLoc, 3, gl.FLOAT, false, 0, 0);
            gl.enableVertexAttribArray(this._colorAttribLoc);
        }

        // Trigger default display from parent class to handle the binding and drawing of the standard geometry buffers
        super.display();

        // Disable the custom attribute array
        // Crucial since not turning it off could leak and potentially corrupt the rendering of subsequent objects in the scene
        if (this._colorAttribLoc >= 0) {
            gl.disableVertexAttribArray(this._colorAttribLoc);
        }
    }
}
