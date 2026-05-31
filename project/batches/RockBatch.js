import { CGFobject } from "../../lib/CGF.js";

/**
 * RockBatch combines multiple rock meshes into a single array so we just make one draw call.
 * To introduce shading noise to the rocks, it keeps track of a per-vertex brightness attribute besides
 * the default attributes.
 */
export class RockBatch extends CGFobject {
    constructor(scene) {
        super(scene);
        this.vertices = [];
        this.normals = [];
        this.texCoords = [];
        this.indices = [];

        // Custom attribute array to store a shading factor per vertex.
        this._brightness = [];
        
        this._brightnessBuffer = null;

        // Stores the shader attribute location for aVertexBrightness
        this._brightnessAttribLoc = -1;
    }

    buildBuffers(shader) {
        this.primitiveType = this.scene.gl.TRIANGLES;

        // Let CGFobject upload the standard buffers
        this.initGLBuffers();

        // Upload brightness buffer to the GPU manually
        const gl = this.scene.gl;
        this._brightnessBuffer = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, this._brightnessBuffer);

        // STATIC_DRAW optimizes for data that is written only once
        // Rock variations in brightness are set at creation time and don't change dynamically
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(this._brightness), gl.STATIC_DRAW);

        // Checks whether the shader contains aVertexBrightness attribute
        // If so, stores the location
        // If not, fails gracefully 
        this._brightnessAttribLoc = (shader.attributes.aVertexBrightness !== undefined)
            ? shader.attributes.aVertexBrightness
            : -1;
    }

    display() {
        const gl = this.scene.gl;

        // Inject the custom brightness buffer into the shader in the aVertexBrightness location
        if (this._brightnessAttribLoc >= 0 && this._brightnessBuffer) {
            // Use this GPU buffer
            gl.bindBuffer(gl.ARRAY_BUFFER, this._brightnessBuffer);

            // This buffer contains attribute data formatted like 1 scalar float, not normalized (false), tightly packed (0 stride, 0 offset)
            gl.vertexAttribPointer(this._brightnessAttribLoc, 1, gl.FLOAT, false, 0, 0);
            gl.enableVertexAttribArray(this._brightnessAttribLoc);
        }

        // Trigger default display from parent class to handle the binding and drawing of the standard buffers
        super.display();
        
        // Disable the custom attribute array
        // Crucial since not turning it off could leak and potentially corrupt the rendering of subsequent objects in the scene that don't use this attribute
        if (this._brightnessAttribLoc >= 0) {
            gl.disableVertexAttribArray(this._brightnessAttribLoc);
        }
    }
}
