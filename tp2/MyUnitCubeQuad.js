import { CGFobject } from '../lib/CGF.js';
import { MyQuad } from './MyQuad.js';

export class MyUnitCubeQuad extends CGFobject {
    constructor(scene) {
        super(scene);

        this.quad = new MyQuad(this.scene);
    }

    display() {
      
      // Z-Front
      this.scene.pushMatrix();
      this.scene.translate(0, 0, 0.5);
      this.quad.display();
      this.scene.popMatrix();

      // Z-Back
      this.scene.pushMatrix();
      this.scene.translate(0, 0, -0.5);
      this.quad.display();
      this.scene.popMatrix();

      // X-Front
      this.scene.pushMatrix();
      this.scene.translate(0.5, 0, 0);
      this.scene.rotate(Math.PI/2, 0, 1, 0);
      this.quad.display();
      this.scene.popMatrix();

      // X-Back
      this.scene.pushMatrix();
      this.scene.translate(-0.5, 0, 0);
      this.scene.rotate(-Math.PI/2, 0, 1, 0);
      this.quad.display();
      this.scene.popMatrix();

      // Y-Front
      this.scene.pushMatrix();
      this.scene.translate(0, 0.5, 0);
      this.scene.rotate(-Math.PI/2, 1, 0, 0);
      this.quad.display();
      this.scene.popMatrix();

      // Y-Back
      this.scene.pushMatrix();
      this.scene.translate(0, -0.5, 0);
      this.scene.rotate(Math.PI/2, 1, 0, 0);
      this.quad.display();
      this.scene.popMatrix();
    }
}