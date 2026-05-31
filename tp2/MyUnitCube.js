import {CGFobject} from '../lib/CGF.js';
/**
 * MyUnitCube
 * @constructor
 * @param scene - Reference to MyScene object
 */
export class MyUnitCube extends CGFobject {
    constructor(scene) {
        super(scene);
        this.initBuffers();
    }
    
    initBuffers() {
        this.vertices = [
            // Upper 
            -0.5, -0.5, 0.5,	//0
            -0.5, 0.5, 0.5,	    //1
            0.5, -0.5, 0.5,	    //2
            0.5, 0.5, 0.5,      //3

            // Lower
            -0.5, -0.5, -0.5,   //4
            -0.5, 0.5, -0.5,    //5
            0.5, -0.5, -0.5,    //6
            0.5, 0.5, -0.5      //7
        ];

        //Counter-clockwise reference of vertices
        this.indices = [
            // 0123 
            2, 1, 0,  
            2, 3, 1, 

            // 0145
            0, 1, 4,
            4, 1, 5,

            // 1357
            3, 5, 1,
            7, 5, 3,

            // 0246
            4, 2, 0,
            4, 6, 2,

            // 2367
            3, 2, 6,
            3, 6, 7,

            // 4567
            4, 5, 7,
            4, 7, 6,
        ];

        //The defined indices (and corresponding vertices)
        //will be read in groups of three to draw triangles
        this.primitiveType = this.scene.gl.TRIANGLES;

        this.initGLBuffers();
    }
}

