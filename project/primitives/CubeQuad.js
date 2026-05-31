import { CGFobject, CGFappearance } from "../../lib/CGF.js";
import { Plane } from "./Plane.js";

/**
 * 3D unit cube centered in the origin composed of 6 planes
 */
export class CubeQuad extends CGFobject {
    // Allows passing 6 distinct textures right upon creation, so different faces use different textures
    constructor(scene, texTop=null, texFront=null, texRight=null, texBack=null, texLeft=null, texBottom=null) {
        super(scene);

        // Generate 1 plane composed of a 5x5 grid
        this.plane = new Plane(scene, 5);

        this.texTop = texTop;
        this.texFront = texFront;
        this.texRight = texRight;
        this.texBack = texBack;
        this.texLeft = texLeft;
        this.texBottom = texBottom;

        // Use only one material on all faces to save memory
        // Just swap the texture before drawing each face
        this.material = new CGFappearance(scene);
        this.material.setAmbient(1.0, 1.0, 1.0, 1.0);
        this.material.setDiffuse(1.0, 1.0, 1.0, 1.0, 1.0);
        this.material.setSpecular(0.1, 0.1, 0.1, 1.0);
        this.material.setShininess(10.0);
        this.material.setTextureWrap("REPEAT", "REPEAT");
    }

    // Swaps the texture just before draw call
    applyTexture(texture) {
        if (texture) {
            this.material.setTexture(texture);
            this.material.apply();
        }
        else {
            this.material.setTexture(null);
            this.material.apply();
        }
    }

    // Since we use the exact same plane object for all faces, we have to move them to the appropriate position
    display() {

        // Top
        this.scene.pushMatrix();
        this.scene.translate(0, 0.5, 0);
        this.applyTexture(this.texTop);
        this.plane.display();
        this.scene.popMatrix();

        // Bottom
        this.scene.pushMatrix();
        this.scene.translate(0, -0.5, 0);
        this.scene.rotate(Math.PI, 1, 0, 0);
        this.applyTexture(this.texBottom);
        this.plane.display();
        this.scene.popMatrix();

        // Front
        this.scene.pushMatrix();
        this.scene.translate(0, 0, 0.5);
        this.scene.rotate(Math.PI / 2, 1, 0, 0);
        this.applyTexture(this.texFront);
        this.plane.display();
        this.scene.popMatrix();

        // Back
        this.scene.pushMatrix();
        this.scene.translate(0, 0, -0.5);
        this.scene.rotate(-Math.PI / 2, 1, 0, 0);
        this.applyTexture(this.texBack);
        this.plane.display();
        this.scene.popMatrix();

        // Right
        this.scene.pushMatrix();
        this.scene.translate(0.5, 0, 0);
        this.scene.rotate(Math.PI / 2, 0, 1, 0);
        this.scene.rotate(Math.PI / 2, 1, 0, 0);
        this.applyTexture(this.texRight);
        this.plane.display();
        this.scene.popMatrix();

        // Left
        this.scene.pushMatrix();
        this.scene.translate(-0.5, 0, 0);
        this.scene.rotate(-Math.PI / 2, 0, 1, 0);
        this.scene.rotate(Math.PI / 2, 1, 0, 0);
        this.applyTexture(this.texLeft);
        this.plane.display();
        this.scene.popMatrix();
    }
}