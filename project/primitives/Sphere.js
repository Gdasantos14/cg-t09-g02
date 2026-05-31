import { CGFobject } from '../../lib/CGF.js';

/**
 * 3D sphere object
 * Constructed around the origin, with the poles resting on the Z axis
 */
export class Sphere extends CGFobject {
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

        // Sector step goes a full circle around
        let sectorStep = (2*Math.PI) / (this.sectors);
        // Stack step only goes a half circle from top to bottom pole
        let stackStep = Math.PI / (this.stacks);

        for(let i = 0; i <= this.stacks; i++) {
            // stackAngle starts at PI/2 (top pole, Z+) and steps down to -PI/2 (bottom pole, -Z)
            let stackAngle = (Math.PI / 2) - (i * stackStep);

            // xy represents the radius of the current horizontal ring
            let xy = this.radius * Math.cos(stackAngle);
            let z = this.radius * Math.sin(stackAngle);

            // Inner loop draws the circle of vertices for the current horizontal ring
            // Uses '<= sectors' to duplicate the 360-degree seam vertex so texture wraps correctly
            for (let j = 0; j <= this.sectors; j++) {
                let sectorAngle = j * sectorStep;
                let x = xy * Math.cos(sectorAngle);
                let y = xy * Math.sin(sectorAngle);

                this.vertices.push(x, y, z);

                // For a perfect sphere, the normal vector is the vertex position pushed out from origin, normalized to a length of 1
                const len = Math.sqrt(x*x + y*y + z*z);
                this.normals.push(x/len, y/len, z/len);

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

            // At the top, there is just one vertex, representing the pole.
            // The horizontal ring below it has rims that connect to this pole creating triangle and not a quad
            // We skip pushing the first triangle of the quad at the pole to avoid drawing a 0 area triangle
            for (let j = 0; j < this.sectors; j++, k1++, k2++) {
                if (i != 0) {
                    this.indices.push(k1, k2, k1+1);
                }
                this.indices.push(k1+1, k2, k2+1);
            }
        }

        this.primitiveType = this.scene.gl.TRIANGLES;

        this.initGLBuffers();
    }
}