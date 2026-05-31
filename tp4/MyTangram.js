import { CGFappearance, CGFobject, CGFtexture } from '../lib/CGF.js';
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
        this.triangleBig1 = new MyTriangleBig(scene, [1.0, 1.0, 1.0, 0.0, 0.5, 0.5]);
        this.triangleBig2 = new MyTriangleBig(scene, [1.0, 0.0, 0.0, 0.0, 0.5, 0.5]);
        this.triangleSmall1 = new MyTriangleSmall(scene, [0.0, 0.5, 0.25, 0.25, 0.0, 0.0]);
        this.triangleSmall2 = new MyTriangleSmall(scene, [0.75, 0.75, 0.5, 0.5, 0.25, 0.75]);

        this.materialTangram = new CGFappearance(scene);
        // this.materialTriangle = new CGFappearance(scene);
        // this.materialParallelogram = new CGFappearance(scene);
        // this.materialTriangleBig1 = new CGFappearance(scene);
        // this.materialTriangleBig2 = new CGFappearance(scene);
        // this.materialTriangleSmall1 = new CGFappearance(scene);
        // this.materialTriangleSmall2 = new CGFappearance(scene);

        this.materialTangram.setAmbient(1.0, 1.0, 1.0, 1.0);
        this.materialTangram.setDiffuse(1.0, 1.0, 1.0, 1.0);
        this.materialTangram.setSpecular(0.9, 0.9, 0.9, 1.0);
        this.materialTangram.setShininess(10.0);
        this.materialTangram.loadTexture('images/tangram.png');
        this.materialTangram.setTextureWrap('REPEAT', 'REPEAT');

        // this.materialTriangle.setAmbient(1.0, 0.6, 0.8, 1.0);
        // this.materialTriangle.setDiffuse(1.0, 0.6, 0.8, 1.0);
        // this.materialTriangle.setSpecular(0.9, 0.9, 0.9, 1.0);
        // this.materialTriangle.setShininess(10.0);

        // this.materialParallelogram.setAmbient(1.0, 1.0, 0.0, 1.0);
        // this.materialParallelogram.setDiffuse(1.0, 1.0, 0.0, 1.0);
        // this.materialParallelogram.setSpecular(0.9, 0.9, 0.9, 1.0);
        // this.materialParallelogram.setShininess(10.0);

        // this.materialTriangleBig1.setAmbient(1.0, 0.6, 0.0, 1.0);
        // this.materialTriangleBig1.setDiffuse(1.0, 0.6, 0.0, 1.0);
        // this.materialTriangleBig1.setSpecular(0.9, 0.9, 0.9, 1.0);
        // this.materialTriangleBig1.setShininess(10.0);

        // this.materialTriangleBig2.setAmbient(0.0, 0.6, 1.0, 1.0);
        // this.materialTriangleBig2.setDiffuse(0.0, 0.6, 1.0, 1.0);
        // this.materialTriangleBig2.setSpecular(0.9, 0.9, 0.9, 1.0);
        // this.materialTriangleBig2.setShininess(10.0);

        // this.materialTriangleSmall1.setAmbient(0.6, 0.3, 0.7, 1.0);
        // this.materialTriangleSmall1.setDiffuse(0.6, 0.3, 0.7, 1.0);
        // this.materialTriangleSmall1.setSpecular(0.9, 0.9, 0.9, 1.0);
        // this.materialTriangleSmall1.setShininess(10.0);

        // this.materialTriangleSmall2.setAmbient(1.0, 0.1, 0.1, 1.0);
        // this.materialTriangleSmall2.setDiffuse(1.0, 0.1, 0,1, 1.0);
        // this.materialTriangleSmall2.setSpecular(0.9, 0.9, 0.9, 1.0);
        // this.materialTriangleSmall2.setShininess(10.0);

    }

    display() {

      this.materialTangram.apply();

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

    enableNormalViz() {
        this.diamond.enableNormalViz();
        this.triangle.enableNormalViz();
        this.parallelogram.enableNormalViz();
        this.triangleBig1.enableNormalViz();
        this.triangleBig2.enableNormalViz();
        this.triangleSmall1.enableNormalViz();
        this.triangleSmall2.enableNormalViz();
    }

    disableNormalViz() {
        this.diamond.disableNormalViz();
        this.triangle.disableNormalViz();
        this.parallelogram.disableNormalViz();
        this.triangleBig1.disableNormalViz();
        this.triangleBig2.disableNormalViz();
        this.triangleSmall1.disableNormalViz();
        this.triangleSmall2.disableNormalViz();
    }

  }