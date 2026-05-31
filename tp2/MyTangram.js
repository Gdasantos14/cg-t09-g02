import { CGFobject } from '../lib/CGF.js';
import { MyDiamond } from "./MyDiamond.js";
import { MyTriangle } from "./MyTriangle.js";
import { MyParallelogram } from "./MyParallelogram.js";
import { MyTriangleBig } from "./MyTriangleBig.js";
import { MyTriangleSmall } from "./MyTriangleSmall.js";

export class MyTangram extends CGFobject {
    constructor(scene) {
        super(scene);

        this.diamond = new MyDiamond(scene);
        this.triangle = new MyTriangle(scene);
        this.parallelogram = new MyParallelogram(scene);
        this.triangleBig1 = new MyTriangleBig(scene);
        this.triangleBig2 = new MyTriangleBig(scene);
        this.triangleSmall1 = new MyTriangleSmall(scene);
        this.triangleSmall2 = new MyTriangleSmall(scene);
    }

    display() {

      this.scene.pushMatrix();
      this.scene.translate(0.5*Math.sqrt(2), 2*Math.sqrt(2), 0);
      this.scene.rotate(Math.PI, 0, 1, 0);
      this.scene.scale(1, 1, -1);
      this.scene.rotate(6.5*Math.PI/18, 0, 0, 1);
      this.parallelogram.display();
      this.scene.popMatrix();

      this.scene.pushMatrix();
      this.scene.translate(1.5*Math.sqrt(2), 0, 0);
      this.scene.rotate(3*Math.PI/4, 0, 0, 1);
      this.scene.translate(2, 0, 0);
      this.triangleBig1.display();
      this.scene.popMatrix();

      this.scene.pushMatrix();
      this.scene.translate(-0.5*Math.sqrt(2), 2*Math.sqrt(2), 0);
      this.scene.rotate(-Math.PI/4, 0, 0, 1);
      this.scene.translate(2, 0, 0);
      this.triangleBig2.display();
      this.scene.popMatrix();

      this.scene.pushMatrix();
      this.scene.translate(Math.sqrt(2), -2*Math.sqrt(2), 0);
      this.scene.rotate(-Math.PI/4, 0, 0, 1);
      this.scene.translate(-1, 1, 0);
      this.triangle.display();
      this.scene.popMatrix();

      this.scene.pushMatrix();
      this.scene.translate(Math.sqrt(2), -2*Math.sqrt(2), 0);
      this.scene.rotate(3*Math.PI/4, 0, 0, 1);
      this.scene.translate(1, 0, 0);
      this.triangleSmall1.display();
      this.scene.popMatrix();

      this.scene.pushMatrix();
      this.scene.translate(0, -Math.sqrt(2), 0);
      this.scene.rotate(Math.PI/4, 0, 0, 1);
      this.scene.translate(1, 0, 0);
      this.triangleSmall2.display();
      this.scene.popMatrix();
      
      var ang = Math.PI / 4;
      var trans1 = [
        1, 0, 0, 0,
        0, 1, 0, 0,
        0, 0, 1, 0,
        1, 0, 0, 1
      ];
      var rot = [
        Math.cos(ang), Math.sin(ang), 0, 0,
        -Math.sin(ang), Math.cos(ang), 0, 0,
        0, 0, 1, 0,
        0, 0, 0, 1
      ];
      var trans2 = [
        1, 0, 0, 0,
        0, 1, 0, 0,
        0, 0, 1, 0,
        0, -3*Math.sqrt(2), 0, 1
      ];

      this.scene.pushMatrix();
      this.scene.multMatrix(trans2);
      this.scene.multMatrix(rot); 
      this.scene.multMatrix(trans1);
      this.diamond.display();
      this.scene.popMatrix();
    }
}