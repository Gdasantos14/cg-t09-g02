import { CGFobject, CGFappearance, CGFtexture } from "../../lib/CGF.js";
import { HollowCylinder } from "../primitives/HollowCylinder.js";
import { Circle } from "../primitives/Circle.js";
import { Cube } from  "../primitives/Cube.js";

/**
 * Wheel object.
 * Assembles a fully 3D wooden wheel using basic basic geometries
 */
export class Wheel extends CGFobject {
    constructor(scene, radius=0.5, width=0.15) {
        super(scene);
        this.radius = radius;
        this.width = width;

        // How thick the outer wooden ring is
        const rimThickness = 1.5;

        this.rim = new HollowCylinder(scene, radius, radius - rimThickness, width, 20);
        this.disc = new Circle(scene, radius*0.2, 20);
        this.spoke = new Cube(scene);

        this.initMaterials();
    }

    initMaterials() {
        this.woodTexture = new CGFtexture(this.scene, "textures/wood.png");
        this.woodMaterial = new CGFappearance(this.scene);
        this.woodMaterial.setAmbient(0.9, 0.9, 0.9, 1.0);
        this.woodMaterial.setDiffuse(0.9, 0.9, 0.9, 1.0);
        this.woodMaterial.setSpecular(0.08, 0.06, 0.03, 1.0);
        this.woodMaterial.setShininess(6.0);
        this.woodMaterial.setTexture(this.woodTexture);
        this.woodMaterial.setTextureWrap("REPEAT", "REPEAT");
    }

    display(rotationAngle = 0) {
        this.woodMaterial.apply();

        // == GLOBAL WHEEL TRANSFORMATION ===
        this.scene.pushMatrix();

        // Rotates entire wheel around wheel's own Y axis
        this.scene.rotate(rotationAngle, 0, 1, 0);

        // === RIM ===
        this.scene.pushMatrix();
        // Shift it slightly so the wheel is perfectly centered on the origin
        this.scene.translate(0, -this.width / 2, 0);
        this.rim.display();
        this.scene.popMatrix();

        // === SPOKES ===
        const SPOKES = 6;

        for(let i = 0; i < SPOKES; i++) {
            this.scene.pushMatrix();

            // Divide a full circle by the number of spokes.
            // Multiply by 'i' to get the exact angle for the current spoke
            this.scene.rotate(i * (Math.PI*2/SPOKES), 0, 1, 0);
            this.scene.translate(0, 0, this.radius*0.45);

            // The Z-scale uses 'this.radius' to make it long enough to reach the rim
            this.scene.scale(this.width * 0.5, this.width * 0.8, this.radius);

            this.spoke.display();
            this.scene.popMatrix();
        }

        // === CENTRAL DISCS ===
        // Front disc at Y = width/2
        this.scene.pushMatrix();
        this.scene.translate(0, this.width/2, 0);
        this.disc.display();
        this.scene.popMatrix();

        // Back disc at Y = -width/2
        this.scene.pushMatrix();
        this.scene.translate(0, -this.width/2, 0);
        this.scene.rotate(Math.PI, 1, 0, 0);
        this.disc.display();
        this.scene.popMatrix();

        this.scene.popMatrix();

    }
}