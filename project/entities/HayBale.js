import { CGFobject, CGFappearance, CGFtexture } from "../../lib/CGF.js";
import { Cube } from "../primitives/Cube.js";

/**
 * Procedural Hay Bale object
 * Acts as a wrapper around the basic Cube object, applying a non-uniform scale 
 * to make it rectangular, and overriding its UV maps so the hay texture aligns correctly
 */
export class HayBale extends CGFobject {

    constructor(scene) {
        super(scene);

        // Instantiate a standard 1x1x1 cube as the base geometry
        this.cube = new Cube(scene);

        // A golden base color that blends with the texture
        this.hayAppearance = new CGFappearance(scene);
        this.hayAppearance.setAmbient(1.0, 0.9, 0.3, 1.0);
        this.hayAppearance.setDiffuse(1.0, 0.9, 0.3, 1.0);
        this.hayAppearance.setSpecular(0.2, 0.2, 0.2, 1.0);
        this.hayAppearance.setShininess(10.0);

        this.hayTex = new CGFtexture(scene, "textures/haybale.png");

        this.hayAppearance.setTexture(this.hayTex);

        // Hay strands have a specific direction, so we must redefine the texCoords, rotating
        // the texture on specific faces so the hay direction makes sense
        this.cube.texCoords = [
            // Front (Standard mapping)
            0, 1,
            1, 1,
            1, 0,
            0, 0,

            // Back (Standard mapping)
            1, 1,
            0, 1,
            0, 0,
            1, 0,

            // Top (Rotated 90 degrees)
            0, 1,
            1, 1,
            0, 0,
            1, 0,

            // Bottom (Rotated 90 degrees)
            0, 1,
            1, 1,
            0, 0,
            1, 0,

            // Right (Standard mapping)
            0, 1,
            0, 0,
            1, 1,
            1, 0,

            // Left (Standard mapping)
            1, 1,
            1, 0,
            0, 1,
            0, 0
        ];

        // Because we manually changed the array of an object that was already initialized, we must
        // call this function to push the new TexCoords to the GPU's standard buffer
        this.cube.updateTexCoordsGLBuffers();
    }

    display() {
        this.scene.pushMatrix();
        this.scene.scale(2, 1, 1);
        this.hayAppearance.apply();
        this.cube.display();
        this.scene.popMatrix();
    }
}