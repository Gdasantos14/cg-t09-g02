import { CGFobject, CGFappearance } from "../../lib/CGF.js";
import { Circle } from "../primitives/Circle.js";

/**
 * An interactive bale delivery area that follows the barn
 * It changes color when the wagon enters its radius
 */
export class BaleArea extends CGFobject {

    /**
     * @param barnX - The X world coordinate of the parent barn
     * @param barnZ - The Z world coordinate of the parent barn
     * @param barnRotation - The Y axis rotation of the parent barn in radians
     * @param barnScale - The uniform scale factor applied to the parent barn
     */
    constructor(scene, barnX, barnZ, barnRotation, barnScale) {
        super(scene);
        
        // This defines where the delivery area will be relative to the barn's center
        // before any transformation to the barn
        const localOffsetX = 0.0;
        const localOffsetZ = 4.0;
        const localRadius = 1.2;

        // Apply barn's scale to the radius
        this.radius = localRadius * barnScale;

        // Scale the local offset
        const scaledX = localOffsetX * barnScale;
        const scaledZ = localOffsetZ * barnScale;

        // Rotate the offset around the origin
        const rotX = scaledX * Math.cos(barnRotation) + scaledZ * Math.sin(barnRotation);
        const rotZ = - scaledX * Math.sin(barnRotation) + scaledZ * Math.cos(barnRotation);

        // Translate the rotate offset to the barn's actual position in the world
        this.x = barnX + rotX;
        this.z = barnZ + rotZ;

        this.circle = new Circle(scene, this.radius, 18);
        this.isOccupied = false;

        // Blueish material for when the target is empty
        this.emptyMaterial = new CGFappearance(scene);
        this.emptyMaterial.setAmbient(0.0, 0.3, 0.6, 1.0);
        this.emptyMaterial.setDiffuse(0.0, 0.3, 0.6, 1.0);
        this.emptyMaterial.setSpecular(0.1, 0.1, 0.1, 1.0);
        this.emptyMaterial.setShininess(10.0);

        // Greenish material for when the target is hit
        this.occupiedMaterial = new CGFappearance(scene);
        this.occupiedMaterial.setAmbient(0.15, 0.6, 0.2, 1.0);
        this.occupiedMaterial.setDiffuse(0.15, 0.6, 0.2, 1.0);
        this.occupiedMaterial.setSpecular(0.1, 0.1, 0.1, 1.0);
        this.occupiedMaterial.setShininess(10.0);
    }

    /**
     * Checks if the wagon is inside this area's circular radius.
     */
    checkWagon(wagonX, wagonZ) {
        const dx = wagonX - this.x;
        const dz = wagonZ - this.z;
        this.isOccupied = (dx*dx + dz*dz) <= (this.radius * this.radius);
        return this.isOccupied;
    }

    display(groundY = 0) {
        // Based on the current occupation state, swap materials
        if (this.isOccupied) {
            this.occupiedMaterial.apply();
        } else {
            this.emptyMaterial.apply();
        }

        // If we render the area perfectly on top of the floor, the floor would glitch with
        // the circle, so we raise it slightly
        this.scene.pushMatrix();
        this.scene.translate(this.x, groundY + 2, this.z);
        this.circle.display();
        this.scene.popMatrix();
    }
}