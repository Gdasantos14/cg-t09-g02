import {CGFobject} from '../lib/CGF.js';
/**
 * MyCyllinder
 * @constructor
 * @param scene - Reference to MyScene object
 */
export class MyCyllinder extends CGFobject {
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

        for(let i = 0; i <= this.slices; i++) {

            let curAngle = i * angleStep;

            let x = Math.cos(curAngle);
            let y = Math.sin(curAngle);

            for(let j = 0; j <= this.stacks; j++) {
                
                let z = j / this.stacks;

                this.vertices.push(x, y, z);

                this.normals.push(x, y, 0);

            }
        }

        for(let i = 0; i < this.slices; i++) {
            for (let j = 0; j < this.stacks; j++) {

                /*
                ======= Base view with 4 slices =======

                        |v5
                        |
                v10-----|-----v0 v20
                        |
                        |v15
                
                ======= Side view with 4 stacks =======

                v4---v9---v14
                |           |
                v3   v8   v13
                |           |
                v2   v7   v12
                |           |
                v1   v6   v11
                |           |
                v0---v5---v10
                */

                let curIndex = i * (this.stacks+1) + j;
                let nextIndex = (i+1) * (this.stacks+1) + j;

                this.indices.push(curIndex, nextIndex, curIndex+1);
                this.indices.push(nextIndex, nextIndex+1, curIndex+1);
            }
        }

        //The defined indices (and corresponding vertices)
        //will be read in groups of three to draw triangles
        this.primitiveType = this.scene.gl.TRIANGLES;

        this.initGLBuffers();
    }
}

