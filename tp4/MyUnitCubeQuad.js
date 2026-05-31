import { CGFappearance, CGFobject } from '../lib/CGF.js';
import { MyQuad } from './MyQuad.js';

export class MyUnitCubeQuad extends CGFobject {
    constructor(scene, texTop=null, texFront=null, texRight=null, texBack=null, texLeft=null, texBottom=null) {
        super(scene);

        this.quad = new MyQuad(scene);

        this.texTop = texTop;
        this.texFront = texFront;
        this.texRight = texRight;
        this.texBack = texBack;
        this.texLeft = texLeft;
        this.texBottom = texBottom;

        this.material = new CGFappearance(scene);
        this.material.setAmbient(1.0, 1.0, 1.0, 1.0);
        this.material.setDiffuse(1.0, 1.0, 1.0, 1.0);
        this.material.setSpecular(0.1, 0.1, 0.1, 1.0);
        this.material.setShininess(10.0);
    }

    display() {
      
      // Z-Front
      this.scene.pushMatrix();
      this.material.setTexture(this.texFront);
      this.material.apply();
      this.scene.gl.texParameteri(this.scene.gl.TEXTURE_2D, this.scene.gl.TEXTURE_MAG_FILTER, this.scene.gl.NEAREST);
      this.scene.translate(0, 0, 0.5);
      this.quad.display();
      this.scene.popMatrix();

      // Z-Back
      this.scene.pushMatrix();
      this.material.setTexture(this.texBack);
      this.material.apply();
      this.scene.gl.texParameteri(this.scene.gl.TEXTURE_2D, this.scene.gl.TEXTURE_MAG_FILTER, this.scene.gl.NEAREST);
      this.scene.translate(0, 0, -0.5);
      this.quad.display();
      this.scene.popMatrix();

      // X-Front
      this.scene.pushMatrix();
      this.material.setTexture(this.texRight);
      this.material.apply();
      this.scene.gl.texParameteri(this.scene.gl.TEXTURE_2D, this.scene.gl.TEXTURE_MAG_FILTER, this.scene.gl.NEAREST);
      this.scene.translate(0.5, 0, 0);
      this.scene.rotate(Math.PI/2, 0, 1, 0);
      this.quad.display();
      this.scene.popMatrix();

      // X-Back
      this.scene.pushMatrix();
      this.material.setTexture(this.texLeft);
      this.material.apply();
      this.scene.gl.texParameteri(this.scene.gl.TEXTURE_2D, this.scene.gl.TEXTURE_MAG_FILTER, this.scene.gl.NEAREST);
      this.scene.translate(-0.5, 0, 0);
      this.scene.rotate(-Math.PI/2, 0, 1, 0);
      this.quad.display();
      this.scene.popMatrix();

      // Y-Front
      this.scene.pushMatrix();
      this.material.setTexture(this.texTop);
      this.material.apply();
      this.scene.gl.texParameteri(this.scene.gl.TEXTURE_2D, this.scene.gl.TEXTURE_MAG_FILTER, this.scene.gl.NEAREST);
      this.scene.translate(0, 0.5, 0);
      this.scene.rotate(-Math.PI/2, 1, 0, 0);
      this.quad.display();
      this.scene.popMatrix();

      // Y-Back
      this.scene.pushMatrix();
      this.material.setTexture(this.texBottom);
      this.material.apply();
      this.scene.gl.texParameteri(this.scene.gl.TEXTURE_2D, this.scene.gl.TEXTURE_MAG_FILTER, this.scene.gl.NEAREST);
      this.scene.translate(0, -0.5, 0);
      this.scene.rotate(Math.PI/2, 1, 0, 0);
      this.quad.display();
      this.scene.popMatrix();
    }
}