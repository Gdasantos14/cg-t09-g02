import { CGFobject } from "../../lib/CGF.js";

/**
 * GrassPatch batches all grass quads into a single geometry buffer.
 * To make grass look natural, each blade is rotated 90° relatively to its sibling blade,
 * and the whole group is also rotated randomly. Since we can't use scene.rotate() for 
 * batched objects, we manually calculate where the 4 corners are gonna go.
 */
export class GrassPatch extends CGFobject {
    constructor(scene) {
        super(scene);
        this.vertices = [];
        this.normals = [];
        this.texCoords = [];
        this.indices = [];
    }

    /**
     * Plants a single blade of grass by calculating the position of its four corners
     * @param wx, wy, wz - The exact center point on the ground where the blade is planted
     * @param scale - How tall and wide the blade is 
     * @param cosA, sinA - Pre-calculated full patch rotation angles 
     * @param cx, cz - The rotation of the blade itself compared to its sibling blade 
     */
    addQuad(wx, wy, wz, scale, cosA, sinA, cx, cz) {
        const base = this.vertices.length / 3;

        // Join the two angles to get the final rotated diagonal line (hx, hz) where the blade is gonna sit on
        const hx = cosA * cx - sinA * cz;
        const hz = sinA * cx + cosA * cz;

        const hw = 0.5 * scale; // Half width
        const h = scale;        // Total height

        // === FRONT FACE ===
        // To place the bottom corners we start at the center point (wx, wz) on the ground
        // We walk backwards along the diagonal line to place the left corner
        // and walk forwards along the diagonal line to get the right corner
        // To place the top corners, just increase height
        this.vertices.push(wx - hx*hw, wy,   wz - hz*hw); // Bottom-Left
        this.vertices.push(wx + hx*hw, wy,   wz + hz*hw); // Bottom-Right
        this.vertices.push(wx - hx*hw, wy+h, wz - hz*hw); // Top-Left
        this.vertices.push(wx + hx*hw, wy+h, wz + hz*hw); // Top-Right

        // In the XZ plane, the perpendicular of direction (hx, hz) is (-hz, hx)
        const nx = -hz;
        const nz = hx;

        this.normals.push(nx, 0, nz, nx, 0, nz, nx, 0, nz, nx, 0, nz);
        this.texCoords.push(0,1, 1,1, 0,0, 1,0);

        this.indices.push(
            base,   base+1, base+2,
            base+1, base+3, base+2
        );
        
        // === BACK FACE ===
        // Duplicate quad but flip the normals and reverse the order of the indices
        const base2 = this.vertices.length / 3;

        this.vertices.push(wx - hx*hw, wy,   wz - hz*hw); // Bottom-Left
        this.vertices.push(wx + hx*hw, wy,   wz + hz*hw); // Bottom-Right
        this.vertices.push(wx - hx*hw, wy+h, wz - hz*hw); // Top-Left
        this.vertices.push(wx + hx*hw, wy+h, wz + hz*hw); // Top-Right

        this.normals.push(-nx, 0, -nz, -nx, 0, -nz, -nx, 0, -nz, -nx, 0, -nz);

        this.texCoords.push(0,1, 1,1, 0,0, 1,0);

        this.indices.push(
            base2+1, base2 , base2+2,
            base2+2, base2+3, base2+1
        );
    }

    buildBuffers() {
        this.primitiveType = this.scene.gl.TRIANGLES;
        // Push the merged array to the GPU in one single call
        this.initGLBuffers();
    }
}
