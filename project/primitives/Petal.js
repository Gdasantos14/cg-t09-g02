import { CGFobject } from "../../lib/CGF.js";

/**
 * 3D flower petal object.
 * A double-sided kite shape that bends upward along the Y-axis.
 */
export class Petal extends CGFobject {
    constructor(scene, curvature, petalLength) {
        super(scene);
        this.curvature = curvature;
        this.petalLength = petalLength;
        this.initBuffers();
    }

    initBuffers() {
        this.vertices = [];
        this.indices = [];
        this.normals = [];
        this.texCoords = [];

        let midLength = this.petalLength / 2.0;

        // === TOP PART ===

        // Base triangle of petal connected to center
        this.vertices.push(0, 0, 0);
        this.normals.push(0, 1, 0);
        this.texCoords.push(0.5, 1);

        // Middle left
        // Pushed to the left on X, bent upwards by curvature and pushed forward by half length
        this.vertices.push(-0.5, this.curvature, midLength);
        // Instead of pointing straight out, the normal is slightly tilted
        // making the flat triangle catch light like a curved surface
        this.normals.push(-0.2, 0.8, 0.2);
        this.texCoords.push(0, 0.5);

        // Middle Right
        this.vertices.push(0.5, this.curvature, midLength);
        this.normals.push(0.2, 0.8, 0.2);
        this.texCoords.push(1, 0.5);

        // Top of the petal
        this.vertices.push(0, this.curvature*2, this.petalLength);
        this.normals.push(0, 1, 0.5);
        this.texCoords.push(0.5, 0);

        // === BOTTOM PART ===

        // Duplicated geometry but with different normals so the petal is visible from underneath
        // Notice the X normal (-0.2) is NOT inverted compared to the top part
        // By only inverting Y and Z, the lighting treats the petal as if it had real thickness

        // Base triangle of petal connected to center
        this.vertices.push(0, 0, 0);
        this.normals.push(0, -1, 0);
        this.texCoords.push(0.5, 1);

        // Middle left
        this.vertices.push(-0.5, this.curvature, midLength);
        this.normals.push(-0.2, -0.8, -0.2);
        this.texCoords.push(0, 0.5);

        // Middle Right
        this.vertices.push(0.5, this.curvature, midLength);
        this.normals.push(0.2, -0.8, -0.2);
        this.texCoords.push(1, 0.5);

        // Top of the petal
        this.vertices.push(0, this.curvature*2, this.petalLength);
        this.normals.push(0, -1, -0.5);
        this.texCoords.push(0.5, 0);        

        this.indices.push(
            // Top
            1, 2, 0,
            3, 2, 1,

            // Bottom
            4, 6, 5,
            5, 6, 7
        );

        this.primitiveType = this.scene.gl.TRIANGLES;
        this.initGLBuffers();
    }
}