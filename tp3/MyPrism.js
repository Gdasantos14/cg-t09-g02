import {CGFobject} from '../lib/CGF.js';
/**
 * MyPrism
 * @constructor
 * @param scene - Reference to MyScene object
 */
export class MyPrism extends CGFobject {
    constructor(scene, slices, stacks) {
        super(scene);

        this.slices = slices;
        this.stacks = stacks;

        this.initBuffers();
    }
    
    initBuffers() {
        this.vertices = [];
        this.indices = [];
        this.normals = [];

        let angleStep = 2 * Math.PI / this.slices;

        for(let i = 0; i < this.slices; i++) {

            let curAngle = i * angleStep;
            let nextAngle = (i+1) * angleStep;

            let x0 = Math.cos(curAngle);
            let y0 = Math.sin(curAngle);

            let x1 = Math.cos(nextAngle);
            let y1 = Math.sin(nextAngle);

            let faceAngle = (curAngle + nextAngle) / 2;
            let nx = Math.cos(faceAngle);
            let ny = Math.sin(faceAngle);

            for(let j = 0; j < this.stacks; j++) {
                
                let z0 = j / this.stacks;
                let z1 = (j+1) / this.stacks;

                // Because it is 3 coordinates for each vertex
                let index = this.vertices.length / 3; 

                this.vertices.push(x0, y0, z0);
                this.vertices.push(x1, y1, z0);
                this.vertices.push(x0, y0, z1);
                this.vertices.push(x1, y1, z1);

                this.normals.push(nx, ny, 0);
                this.normals.push(nx, ny, 0);
                this.normals.push(nx, ny, 0);
                this.normals.push(nx, ny, 0);

                // From the side
                // v3 ---- v1
                //  |       |
                //  |       |
                // v2 ---- v0
                this.indices.push(index, index+1, index+2);
                this.indices.push(index+1, index+3, index+2);

            }
        }

        //The defined indices (and corresponding vertices)
        //will be read in groups of three to draw triangles
        this.primitiveType = this.scene.gl.TRIANGLES;

        this.initGLBuffers();
    }
}

