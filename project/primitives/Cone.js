import { CGFobject } from "../../lib/CGF.js";

/**
 * Open-bottom 3D cone
 * Constructed with its base rim resting on the XZ plane
 * and its tip extending upward along the Y axis
 */
export class Cone extends CGFobject {
    constructor(scene, slices) {
        super(scene);
        this.slices = slices;
        this.initBuffers();
    }

    initBuffers() {
        this.vertices = [];
        this.indices = [];
        this.normals = [];
        this.texCoords = [];

        var curAngle = 0;

        // Calculate angular spacing step in radians
        var angleStep = 2 * Math.PI / this.slices;

        // Loops smoothly up to '<= slices' to ensure a closing seam overlap point
        for (var i = 0; i <= this.slices; i++) {
            this.vertices.push(Math.cos(curAngle), 0, -Math.sin(curAngle));

            // To make a cone smooth, the normal vectors must be tilted based on its slope
            // Since it is a unit cone of height 1, the slope is 45°
            this.normals.push(Math.cos(curAngle), Math.cos(Math.PI/4.0), -Math.sin(curAngle));

            this.texCoords.push(i / this.slices, 1);

            curAngle += angleStep;
        }

        // Generate cone tip
        this.vertices.push(0, 1, 0);
        this.normals.push(0, 1, 0);
        this.texCoords.push(0.5, 0);

        // Index offset
        let tipIndex = this.vertices.length / 3 - 1;

        // Loops through each pair of rim points and stretches them upwards to connect with the tip
        for (var i = 0; i < this.slices; i++) {
            this.indices.push(i, i+1, tipIndex);
        }

        this.primitiveType = this.scene.gl.TRIANGLES;
        this.initGLBuffers();
    }
}
