import { CGFobject } from "../../lib/CGF.js";

/**
 * 3D dual-plane billboard style arrow
 * Uses a cross-billboard approach to give a 3D impression while using low polygon counts
 */
export class Arrow extends CGFobject {
    constructor(scene) {
        super(scene);

        this.vertices = [];
        this.normals = [];
        this.texCoords = [];
        this.indices = [];
    }

    /**
     * Internal helper to construct a 4-vertex quad for the rectangle shaft
     * Generates front and back faces to avoid backface culling issues
     * @param wx, wy, wz - World coordinates  for the top center of the shaft
     * @param hw - Half-width of the shaft
     * @param h - Height of the shaft
     * @param rx, rz - Direction to offset vertices horizontally
     * @param nx, nz - Orientation of lighting
     */
    _addShaft(wx, wy, wz, hw, h, rx, rz, nx, nz) {

        // Calculate starting index offset within the buffer
        let base = this.vertices.length / 3;

        // Generate 4 quad vertices stretching downward from top to bottom
        this.vertices.push(wx - rx*hw, wy,   wz - rz*hw);   // Top Left
        this.vertices.push(wx + rx*hw, wy,   wz + rz*hw);   // Top Right
        this.vertices.push(wx + rx*hw, wy-h, wz + rz*hw);   // Bottom Right
        this.vertices.push(wx - rx*hw, wy-h, wz - rz*hw);   // Bottom Left

        // Set matching forward normal vector direction for all 4 vertices
        for (let i = 0; i < 4; i++) this.normals.push(nx, 0, nz);

        this.texCoords.push(0,1, 1,1, 1,0, 0,0);

        this.indices.push(
            base, base+1, base+2,
            base, base+2, base+3
        );

        // Reset index offset for back face
        base = this.vertices.length / 3;

        this.vertices.push(wx - rx*hw, wy,   wz - rz*hw);
        this.vertices.push(wx + rx*hw, wy,   wz + rz*hw);
        this.vertices.push(wx + rx*hw, wy-h, wz + rz*hw);
        this.vertices.push(wx - rx*hw, wy-h, wz - rz*hw);

        // Invert normal direction
        for (let i = 0; i < 4; i++) this.normals.push(-nx, 0, -nz);

        this.texCoords.push(0,1, 1,1, 1,0, 0,0);

        // Reverse order of indices
        this.indices.push(
            base+2, base+1, base,
            base+3, base+2, base
        );
    }

    /**
     * Internal helper to construct a downward pointing triangle that is the arrow head
     * @param wx, wz, wz - World coordinates for the top-center of the shaft
     * @param shaftH - The distance down from where the shaft ends and the head begins
     * @param hw - Half-width of the arrowhead shoulders
     * @param totalH - The total distance down to the tip of the arrow head
     * @param rx, rz - Direction to offset shoulder vertices horizontally
     * @param nx, nz - Orientation of lighting
     */
    _addHead(wx, wy, wz, shaftH, hw, totalH, rx, rz, nx, nz) {

        // Calculate starting index offset within the buffer
        let base = this.vertices.length / 3;

        // Define a triangle pointing downward
        this.vertices.push(wx - rx*hw, wy-shaftH, wz - rz*hw);  // Top Left shoulder
        this.vertices.push(wx + rx*hw, wy-shaftH, wz + rz*hw);  // Top Right shoulder
        this.vertices.push(wx,         wy-totalH, wz);          // Bottom tip

        for (let i = 0; i < 3; i++) this.normals.push(nx, 0, nz);

        this.texCoords.push(0,1, 1,1, 0.5, 0);
        this.indices.push(base, base+1, base+2);

        // Reset offset
        base = this.vertices.length / 3;

        // Duplicate vertices
        this.vertices.push(wx - rx*hw, wy-shaftH, wz - rz*hw);
        this.vertices.push(wx + rx*hw, wy-shaftH, wz + rz*hw);
        this.vertices.push(wx,         wy-totalH, wz);

        // Invert normals
        for (let i = 0; i < 3; i++) this.normals.push(-nx, 0, -nz);

        this.texCoords.push(0,1, 1,1, 0.5, 0);

        // Reverse order for vertices
        this.indices.push(base+2, base+1, base);
    }

    /**
     * Intersects two flat vertical planes at a 90 degree angle
     */
    addArrow(wx, wy, wz, scale) {

        const shaftHW = 0.08 * scale;
        const shaftH = 0.7 * scale;
        const headHW = 0.18 * scale;
        const totalH = 1.0 * scale;

        // Plane 1: Aligned along the X axis, normal vector points along Z
        this._addShaft(wx, wy, wz, shaftHW, shaftH, 1,0, 0,1);
        this._addHead (wx, wy, wz, shaftH, headHW, totalH, 1,0, 0,1);

        // Plane 2: Aligned along the Z axis, normal vector points along X
        this._addShaft(wx, wy, wz, shaftHW, shaftH, 0,1, 1,0);
        this._addHead (wx, wy, wz, shaftH, headHW, totalH, 0,1, 1,0);
    }

    buildBuffers() {
        this.primitiveType = this.scene.gl.TRIANGLES;
        this.initGLBuffers();
    }
}