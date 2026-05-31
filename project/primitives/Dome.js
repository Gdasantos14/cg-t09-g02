import { CGFobject } from '../../lib/CGF.js';

/**
 * 3D half-sphere object
 * Constructed along the Z axis
 * The normals point inwards since this dome is used for the sky which is viewed from the inside
 */
export class Dome extends CGFobject {
    constructor(scene, radius=1, stacks=18, sectors=36) {
        super(scene);

        this.radius = radius;
        this.stacks = stacks;
        this.sectors = sectors;

        this.initBuffers();
    }

    initBuffers() {
        this.vertices = [];
        this.indices = [];
        this.normals = [];
        this.texCoords = [];

        // Sector step goes full circle
        let sectorStep = (2*Math.PI) / (this.sectors);
        // Stack step only goes to half
        let stackStep = (0.50*Math.PI) / (this.stacks);

        // Outer loop goes from the top pole (Z = radius) to the equator base (Z = 0)
        for(let i = 0; i <= this.stacks; i++) {

            // stackAngle starts at PI/2 (top pole) and steps down to 0 (equator)
            let stackAngle = (Math.PI / 2) - (i * stackStep);
            let xy = this.radius * Math.cos(stackAngle);    // The expanding radius of the current horizontal ring
            let z = this.radius * Math.sin(stackAngle);     // The height of the current ring

            // Inner loop draws the circle of vertices for the current stack ring
            // Uses '<= sectors' to duplicate the 360-degree seam vertex for proper texture wrapping
            for (let j = 0; j <= this.sectors; j++) {
                let sectorAngle = j * sectorStep;
                let x = xy * Math.cos(sectorAngle);
                let y = xy * Math.sin(sectorAngle);

                this.vertices.push(x, y, z);

                // By making the normal vectors negative, they point toward the center. This ensures the inside is properly lit.
                this.normals.push(-x, -y, -z);

                let s = j / this.sectors;
                let t = i / this.stacks;
                this.texCoords.push(s, t);
            }
        }

        for(let i = 0; i < this.stacks; i++) {
            // k1 is the starting index of the current row
            // k2 is the row directly below it
            let k1 = i * (this.sectors + 1);
            let k2 = k1 + this.sectors + 1;

            for (let j = 0; j < this.sectors; j++, k1++, k2++) {

                // At the top, there is just one vertex, representing the pole.
                // The horizontal ring below it has rims that connect to this pole creating triangle and not a quad
                // We skip pushing the first triangle of the quad at the pole to avoid drawing a 0 area triangle
                if (i != 0) {
                    this.indices.push(k1+1, k2, k1);
                }
                this.indices.push(k2+1, k2, k1+1);
            }
        }

        this.primitiveType = this.scene.gl.TRIANGLES;

        this.initGLBuffers();
    }
}