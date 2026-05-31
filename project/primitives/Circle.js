import { CGFobject } from "../../lib/CGF.js";

/**
 * 2D flat circular disc object.
 * Constructed on the XZ plane facing upward using a triangle fan approach.
 */
export class Circle extends CGFobject {
    constructor(scene, radius, slices) {
        super(scene);
        this.radius = radius;
        this.slices = slices;
        this.initBuffers();
    }

    initBuffers() {
        this.vertices = [];
        this.indices = [];
        this.normals = [];
        this.texCoords = [];

        // Placing a shared anchor point at local origin coordinates
        this.vertices.push(0, 0, 0);
        this.normals.push(0, 1, 0);
        this.texCoords.push(0.5, 0.5);

        // Calculate angular spacing step in radians
        let angleStep = 2 * Math.PI / this.slices;

        // Loops smoothly up to '<= slices' to ensure a closing seam overlap point
        for (let i = 0; i <= this.slices; i++) {
            let curAngle = i * angleStep;

            let x = Math.cos(curAngle);
            let z = Math.sin(curAngle);

            this.vertices.push(x*this.radius, 0, z*this.radius);
            this.normals.push(0, 1, 0);
            this.texCoords.push(0.5 + (x * 0.5), 0.5 + (z * 0.5));
        }

        // Connects each perimeter edge segment step directly back onto the center root vertex (0)
        for (let i = 1; i <= this.slices; i++) {
            this.indices.push(i + 1, i, 0);
            this.indices.push(0, i, i+1);
        }

        this.primitiveType = this.scene.gl.TRIANGLES;
        this.initGLBuffers();
    }
}