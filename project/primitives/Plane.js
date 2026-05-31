import {CGFobject} from '../../lib/CGF.js';

/**
 * Flat 2D plane object.
 * Constructed on the XZ plane, facing upwards Y centered at the origin (0,0,0).
 */
export class Plane extends CGFobject {
    constructor(scene, nDivs) {
        super(scene);

        // Fallback to 1 division if no argument is passed
        nDivs = typeof nDivs !== 'undefined' ? nDivs : 1;

        this.nDivs = nDivs;

        this.initBuffers();
    }

    initBuffers() {
        
        this.vertices = [];
        this.indices = [];
        this.normals = [];
        this.texCoords = [];

        // We loop up to '<= nDivs'
        // A grid with 1 division needs 2 vertices (start and end)
        for (let i = 0; i <= this.nDivs; i++) {
            for (let j = 0; j <= this.nDivs; j++) {

                // (i / this.nDivs) gives a value from 0.0 to 1.0
                // - 0.5 shifts that range to [-0.5 to 0.5]
                // This ensures the plane grows outward symmetrically from the (0,0,0)
                let x = (i / this.nDivs) - 0.5;
                let z = (j / this.nDivs) - 0.5;

                this.vertices.push(x, 0, z);
                this.normals.push(0, 1, 0);
                this.texCoords.push(i / this.nDivs, j / this.nDivs);
            }
        }

        for (let i = 0; i < this.nDivs; i++) {
            for (let j = 0; j < this.nDivs; j++) {

                // 0 --- 1 --- 2 --- 3
                // |     |     |     |
                // 4 --- 5 --- 6 --- 7
                // |     |     |     |
                // 8 --- 9 --- 10-- 11
                // |     |     |     |
                // 12 -- 13 -- 14-- 15

                let a = i * (this.nDivs + 1) + j;       // Top Left
                let b = a + 1;                          // Top Right
                let c = (i + 1) * (this.nDivs + 1) + j; // Bottom Left
                let d = c + 1;                          // Bottom right

                this.indices.push(a, b, c);
                this.indices.push(d, c, b);
            }
        }

        this.primitiveType = this.scene.gl.TRIANGLES;
        this.initGLBuffers();
    }
}