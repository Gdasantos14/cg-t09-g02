import { CGFobject, CGFshader, CGFtexture } from '../../lib/CGF.js';
import { Plane } from '../primitives/Plane.js';

/**
 * Terrain object.
 * Generates a high-density flat plane and passes a heightmap along with surface textures (grass and dirt)
 */
export class Terrain extends CGFobject {
    constructor(scene, heightMap) {
        super(scene);

        this.heightMap = heightMap;

        // Create a highly subdivided flat plane (200x200 grid segments)
        // A high subdivision count is needed because the vertex shader needs plenty 
        // of vertices to smoothly morph the flat grid into hills and valleys
        this.plane = new Plane(scene, 200);

        this.shader = new CGFshader(scene.gl, "shaders/terrain.vert", "shaders/terrain.frag");

        this.grassTex = new CGFtexture(scene, "textures/grass.jpg");
        this.dirtTex = new CGFtexture(scene, "textures/dirt.jpg");
    }

    display() {
        this.scene.pushMatrix();

        // Scaling Y on a flat plane works together with heightFactor in the shader to determine the maximum peak altitude
        this.scene.scale(2000, 400, 2000);
        
        this.grassTex.bind(0);
        this.dirtTex.bind(1);
        this.heightMap.bind(2);

        this.scene.setActiveShaderSimple(this.shader);

        // Updating the scene lights immediately before drawing guarantees that terrain lighting
        // aligns with the rest of the world
        this.scene.lights[0].update()
        this.shader.setUniformsValues({uGrassTex: 0, uDirtTex: 1, uHeightMap: 2});

        this.plane.display();

        this.heightMap.unbind(2);
        this.dirtTex.unbind(1);
        this.grassTex.unbind(0);

        this.scene.setActiveShaderSimple(this.scene.defaultShader);
        this.scene.popMatrix();
    }

    
}