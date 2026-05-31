import { CGFobject } from "../../lib/CGF.js";

/**
 * 3D hollow half-cylinder (like a pipe cut in half lengthwise)
 * Constructed with its base on the XZ plane, extending upward along the Y axis
 */
export class HalfCylinder extends CGFobject {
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

        // We use Math.PI (180 degrees) instead of 2 * Math.PI (360 degrees)
        // This stops the curve halfway, creating a semi-circle
        let angleStep = Math.PI / this.slices;
        let heightStep = this.height / this.stacks;

        for (let i = 0; i <= this.stacks; i++) {
            let curHeight = i * heightStep;
            let tTex = i / this.stacks;

            for (let j = 0; j <= this.slices; j++) {
                let curAngle = j * angleStep;
                let sTex = j / this.slices;

                let x = Math.cos(curAngle);
                let z = Math.sin(curAngle);

                this.vertices.push(x * this.radius, curHeight, z * this.radius);

                // Normal pointing out away from the center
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
                let bottomLeft = (i * (this.slices + 1)) + j;  // actually seen on the right
                let bottomRight = bottomLeft + 1;
                let topLeft = bottomLeft + (this.slices + 1);
                let topRight = topLeft + 1;

                this.indices.push(topLeft, bottomRight, bottomLeft);
                this.indices.push(topLeft, topRight, bottomRight);

                // Reverse indices for inside drawing
                this.indices.push(bottomLeft, bottomRight, topLeft);
                this.indices.push(bottomRight, topRight, topLeft);
            }
        }


        this.primitiveType = this.scene.gl.TRIANGLES;
        this.initGLBuffers();
    }
}