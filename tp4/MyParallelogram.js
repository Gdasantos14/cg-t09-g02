import {CGFobject} from '../lib/CGF.js';
/**
 * MyParallelogram
 * @constructor
 * @param scene - Reference to MyScene object
 */
export class MyParallelogram extends CGFobject {
	constructor(scene) {
		super(scene);
		this.initBuffers();
	}
	
	initBuffers() {
		this.vertices = [
			// Front
			0, 0, 0,	//0
			1, 1, 0,	//1
			3, 1, 0,	//2
			2, 0, 0,	//3

			// Back
			0, 0, 0,	//4
			1, 1, 0,	//5
			3, 1, 0,	//6
			2, 0, 0		//7
		];

		//Counter-clockwise reference of vertices
		this.indices = [
			3, 1, 0,
			2, 1, 3,
			0, 1, 3,
			3, 1, 2,

			7,5,4,
			6,5,7,
			4,5,7,
			7,5,6
		];

		this.normals = [
			// Front
			0,0,1,
			0,0,1,
			0,0,1,
			0,0,1,

			//Back
			0,0,-1,
			0,0,-1,
			0,0,-1,
			0,0,-1
		];

		this.texCoords = [
			1.0, 1.0,
			0.75, 0.75,
			0.25, 0.75,
			0.5, 1.0,

			1.0, 1.0,
			0.75, 0.75,
			0.25, 0.75,
			0.5, 1.0
		];

		//The defined indices (and corresponding vertices)
		//will be read in groups of three to draw triangles
		this.primitiveType = this.scene.gl.TRIANGLES;

		this.initGLBuffers();
	}
}
