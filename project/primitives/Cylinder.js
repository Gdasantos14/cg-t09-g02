import { CGFobject } from "../../lib/CGF.js";

/**
 * 3D hollow cylinder object
 * Constructed with its base on the XZ plane, extending upward along the Y axis.
 * Note: This generates only the curved outer walls, leaving the top and bottom open
 */
export class Cylinder extends CGFobject {
    constructor(scene, radius, height, slices, stacks) {
        super(scene);
        this.radius = radius;
        this.height = height;
        this.slices = slices;
        this.stacks = stacks;
        this.initBuffers();
    }

    initBuffers() {
        this.vertices = [];
        this.indices = [];
        this.normals = [];
        this.texCoords = [];

        let angleStep = 2 * Math.PI / this.slices;
        let heightStep = this.height / this.stacks;

        // Outer loop walks up the cylinder's height stack by stack
        for (let i = 0; i <= this.stacks; i++) {

            let curHeight = i * heightStep;
            let tTex = i / this.stacks;

            // Inner loop draws the circle of vertices for the current stack.
            // We use '<= slices' to intentionally generate one extra overlapping vertex at 360 degrees.
            // This prevents the texture from aggressively stretching across the final connecting face,
            // giving the 0 degree vertex a ST of 0.0 and the 360 degree vertex a ST of 1.0.
            for (let j = 0; j <= this.slices; j++) {
                let curAngle = j * angleStep;
                let sTex = j / this.slices;

                let x = Math.cos(curAngle);
                let z = Math.sin(curAngle);

                this.vertices.push(x*this.radius, curHeight, z*this.radius);

                // Normals point straight out radially from the center axis.
                this.normals.push(x, 0, z);

                this.texCoords.push(sTex, tTex);
            }
        }

        for (let i = 0; i < this.stacks; i++) {
            for (let j = 0; j < this.slices; j++) {

                // v8 --- v7 --- v6 --- v5v9
                // |      |      |      |
                // v3 --- v2 --- v1 --- v0v4
                
                // The row width is (this.slices + 1) because of the duplicated seam vertex
                let bottomLeft = (i * (this.slices + 1)) + j;  // Actually seen on the right
                let bottomRight = bottomLeft + 1;
                let topLeft = bottomLeft + (this.slices + 1);
                let topRight = topLeft + 1;

                this.indices.push(topLeft, bottomRight, bottomLeft);
                this.indices.push(topLeft, topRight, bottomRight);
            }
        }

        this.primitiveType = this.scene.gl.TRIANGLES;
        this.initGLBuffers();
    }
}