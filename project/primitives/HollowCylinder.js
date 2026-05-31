import { CGFobject } from "../../lib/CGF.js";

/**
 * 3D hollow cylinder (thick pipe)
 * Unlike the basic Cylinder, this cylinder has thickness, 
 * including an outer shell, an inner shell, and solid top/bottom ring caps
 */
export class HollowCylinder extends CGFobject {
    constructor(scene, outerRadius, innerRadius, height, slices) {
        super(scene);
        this.outerRadius = outerRadius;
        this.innerRadius = innerRadius;
        this.height = height;
        this.slices = slices;
        this.initBuffers();
    }

    initBuffers() {
        this.vertices = [];
        this.indices = [];
        this.normals = [];
        this.texCoords = [];

        const angleStep = (2 * Math.PI) / this.slices;

        // === OUTER CYLINDER ===

        // Tracks the starting index for the current geometric section
        let baseV = 0;

        // Generates just the bottom (i=0) and top (i=1) rings for the outer wall
        for (let i = 0; i <= 1; i++) { 
            const y = i * this.height;
            for (let j = 0; j <= this.slices; j++) {
                const angle = j * angleStep;
                const x = Math.cos(angle);
                const z = Math.sin(angle);
                this.vertices.push(x * this.outerRadius, y, z * this.outerRadius);
                this.normals.push(x, 0, z);         // Normals point outward
                this.texCoords.push(j / this.slices, i);
            }
        }

        for (let j = 0; j < this.slices; j++) {
            const bottomLeft = baseV + j;
            const bottomRight = baseV + j + 1;
            const topLeft = baseV + j + (this.slices + 1);
            const topRight = baseV + j + (this.slices + 1) + 1;

            this.indices.push(topLeft, bottomRight, bottomLeft, topLeft, topRight, bottomRight);
        }

        // === INNER CYLINDER ===

        // Get the new index offset
        baseV = this.vertices.length / 3;

        // Generates just the bottom (i=0) and top (i=1) rings for the inner wall
        for (let i = 0; i <= 1; i++) {
            const y = i * this.height;
            for (let j = 0; j <= this.slices; j++) {
                const angle = j * angleStep;
                const x = Math.cos(angle);
                const z = Math.sin(angle);
                this.vertices.push(x * this.innerRadius, y, z * this.innerRadius);
                this.normals.push(-x, 0, -z);       // Normals point inward toward the empty center
                this.texCoords.push(j / this.slices, i);
            }
        }

        // Reversed order compared to the outer wall, flipping the triangles so they
        // are visible from the inside of the tube
        for (let j = 0; j < this.slices; j++) {
            const bottomLeft = baseV + j;
            const bottomRight = baseV + j + 1;
            const topLeft = baseV + j + (this.slices + 1);
            const topRight = baseV + j + (this.slices + 1) + 1;
            this.indices.push(bottomLeft, bottomRight, topLeft, bottomRight, topRight, topLeft);
        }

        // === TOP RING (Facing Up) ===

        // Re-calculate indices offset
        baseV = this.vertices.length / 3;

        for (let j = 0; j <= this.slices; j++) {
            const angle = j * angleStep;
            const x = Math.cos(angle);
            const z = Math.sin(angle);
            
            // Outer ring vertex
            this.vertices.push(x * this.outerRadius, this.height, z * this.outerRadius);
            this.normals.push(0, 1, 0);
            // Map the circle coordinates [-1, 1] to texture coordinates [0, 1]
            this.texCoords.push((x + 1)/2, (z + 1)/2);
            
            // Outer ring vertex
            this.vertices.push(x * this.innerRadius, this.height, z * this.innerRadius);
            this.normals.push(0, 1, 0);
            // Scales inner texture coordinates proportionally so it adapts to different ring thicknesses
            this.texCoords.push((x * (this.innerRadius/this.outerRadius) + 1)/2, (z * (this.innerRadius/this.outerRadius) + 1)/2);
        }

        for (let j = 0; j < this.slices; j++) {
            const outLeft = baseV + j * 2;
            const inLeft = baseV + j * 2 + 1;
            const outRight = baseV + (j + 1) * 2;
            const inRight = baseV + (j + 1) * 2 + 1;
            this.indices.push(inLeft, outRight, outLeft, inLeft, inRight, outRight);
        }

        // === BOTTOM RING (Facing Down) ===

        // Re-calculate indices offset
        baseV = this.vertices.length / 3;
        for (let j = 0; j <= this.slices; j++) {
            const angle = j * angleStep;
            const x = Math.cos(angle);
            const z = Math.sin(angle);
            
            // Outer ring vertex
            this.vertices.push(x * this.outerRadius, 0, z * this.outerRadius);
            this.normals.push(0, -1, 0);
            this.texCoords.push((x + 1)/2, (z + 1)/2);
            
            // Inner ring vertex
            this.vertices.push(x * this.innerRadius, 0, z * this.innerRadius);
            this.normals.push(0, -1, 0);
            this.texCoords.push((x * (this.innerRadius/this.outerRadius) + 1)/2, (z * (this.innerRadius/this.outerRadius) + 1)/2);
        }
        for (let j = 0; j < this.slices; j++) {
            const outLeft = baseV + j * 2;
            const inLeft = baseV + j * 2 + 1;
            const outRight = baseV + (j + 1) * 2;
            const inRight = baseV + (j + 1) * 2 + 1;

            // Order is flipped again compared to the top ring 
            // so bottom cap is visible when looking up from underneath
            this.indices.push(outLeft, outRight, inLeft, outRight, inRight, inLeft);
        }

        this.primitiveType = this.scene.gl.TRIANGLES;
        this.initGLBuffers();
    }
}