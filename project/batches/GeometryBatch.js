import { CGFobject } from "../../lib/CGF.js";

/**
 * GeometryBatch is an optimization tool.
 * Instead of asking WebGL to draw static objects one by one (causing unnecessary draw calls creating
 * a CPU-to-GPU bottleneck), this class merges all geometry into one single object drawn in a single pass.
 */
export class GeometryBatch extends CGFobject {
    constructor(scene) {
        super(scene);

        // We initialize empty arrays for standard attributes
        // CGFobject knows how to handle these natively
        this.vertices = [];
        this.normals = [];
        this.texCoords = [];
        this.indices = [];
    }

    addVertex(x, y, z, nx, ny, nz, u, v) {
        // Pushes vertices from all objects into simple arrays
        // As we loop through the objects, we calculate their final world positions 
        // and dump the final results here.
        this.vertices.push(x, y, z);
        this.normals.push(nx, ny, nz);
        this.texCoords.push(u, v);
    }

    buildBuffers() {
        this.primitiveType = this.scene.gl.TRIANGLES;

        // Once everything is dumped into the standard arrays, we can finally build the buffers
        // in a single call to the GPU
        this.initGLBuffers();
    }
}