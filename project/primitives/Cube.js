import {CGFobject} from '../../lib/CGF.js';

/**
 * 3D unit cube centered in the origin
 */
export class Cube extends CGFobject {
    // rx, ry, rz act as texture tiling multipliers
    // They control how many times a mapped texture repeats along the X, Y, and Z dimensions
    constructor(scene, rx = 1, ry = 1, rz = 1) {
        super(scene);
        this.rx = rx;
        this.ry = ry;
        this.rz = rz;
        this.initBuffers();
    }
    
    initBuffers() {
        this.vertices = [
            // Front
            -0.5, -0.5, 0.5,        // A 0
            0.5, -0.5, 0.5,         // B 1
            0.5, 0.5, 0.5,          // C 2
            -0.5, 0.5, 0.5,         // D 3

            // Back
            -0.5, -0.5, -0.5,       // E 4
            0.5, -0.5, -0.5,        // F 5
            0.5, 0.5, -0.5,         // G 6
            -0.5, 0.5, -0.5,        // H 7

            // Top
            0.5, 0.5, 0.5,          // C 8
            -0.5, 0.5, 0.5,         // D 9
            0.5, 0.5, -0.5,         // G 10
            -0.5, 0.5, -0.5,        // H 11

            // Bottom
            -0.5, -0.5, 0.5,        // A 12
            0.5, -0.5, 0.5,         // B 13
            -0.5, -0.5, -0.5,       // E 14
            0.5, -0.5, -0.5,        // F 15

            // Right
            0.5, -0.5, 0.5,         // B 16
            0.5, 0.5, 0.5,          // C 17
            0.5, -0.5, -0.5,        // F 18
            0.5, 0.5, -0.5,         // G 19

            // Left
            -0.5, -0.5, 0.5,        // A 20
            -0.5, 0.5, 0.5,         // D 21
            -0.5, -0.5, -0.5,       // E 22
            -0.5, 0.5, -0.5         // H 23
        ];

        // Counter-clockwise reference of vertices
        this.indices = [
            // Front
            0, 1, 2,
            0, 2, 3,

            // Back
            5, 4, 7,
            5, 7, 6,

            // Top
            9, 8, 10,
            9, 10, 11,

            // Bottom
            12, 14, 13,
            13, 14, 15,

            // Right
            16, 18, 17,
            17, 18, 19,

            // Left
            20, 21, 22,
            21, 23, 22
        ];

        this.normals = [
            // Front
            0, 0, 1,
            0, 0, 1, 
            0, 0, 1,
            0, 0, 1,

            // Back
            0, 0, -1,
            0, 0, -1,
            0, 0, -1,
            0, 0, -1,

            // Top
            0, 1, 0,
            0, 1, 0,
            0, 1, 0,
            0, 1, 0,

            // Bottom
            0, -1, 0,
            0, -1, 0,
            0, -1, 0,
            0, -1, 0,

            // Right
            1, 0, 0, 
            1, 0, 0, 
            1, 0, 0, 
            1, 0, 0,

            // Left
            -1, 0, 0, 
            -1, 0, 0,
            -1, 0, 0,
            -1, 0, 0
        ];

        this.texCoords = [
            // Front (Spans X and Y axes)
            0, this.ry,
            this.rx, this.ry,
            this.rx, 0,
            0, 0,

            // Back (Spans X and Y axes)
            this.rx, this.ry, 
            0, this.ry,
            0, 0,
            this.rx, 0,

            // Top (Spans Z and X axes)
            0, this.rx, 
            0, 0,
            this.rz, this.rx,
            this.rz, 0,

            // Bottom (Spans Z and X axes)
            0, this.rx, 
            0, 0,
            this.rz, this.rx,
            this.rz, 0,

            // Right (Spans Y and Z axes)
            0, this.ry,
            0, 0,
            this.rz, this.ry,
            this.rz, 0,

            // Left (Spans Y and Z axes)
            this.rz, this.ry,
            this.rz, 0,
            0, this.ry,
            0, 0
        ];

        this.primitiveType = this.scene.gl.TRIANGLES;

        this.initGLBuffers();
    }
}
