import { CGFobject, CGFshader, CGFtexture } from '../../lib/CGF.js';
import { Dome } from '../primitives/Dome.js';

/**
 * Sky Dome object.
 * Creates a giant half sphere around the scene to act as the sky
 * Uses a custom shader to animate moving clouds over time
 */
export class Sky extends CGFobject {
    constructor(scene) {
        super(scene);

        this.skyDome = new Dome(scene, 1, 20, 40);

        // This overrides standard lighting so the sky is always fully bright
        this.shader = new CGFshader(scene.gl, "shaders/sky.vert", "shaders/sky.frag");

        this.texture = new CGFtexture(scene, "textures/sky.png");

        // How big the sky is
        // It needs to be large enough to encapsulate the most of terrain
        this.radius = 1000;        
    }


    display() {
        // depthMask(false) tells the GPU to draw the object but not record its depth in the z-buffer
        // This means no matter how far away the sky is, it will act as background
        // Objects drawn after it will always render in front, even if technically they intersect the dome's geometry
        this.scene.gl.depthMask(false);

        this.scene.pushMatrix();
        this.scene.scale(this.radius, this.radius, this.radius);
        this.scene.rotate(-Math.PI/2, 1, 0, 0);

        this.texture.bind(0);

        this.scene.setActiveShaderSimple(this.shader);
        this.shader.setUniformsValues({timeFactor: this.scene.time, uSampler: 0});

        this.skyDome.display();
        this.texture.unbind(0);
        this.scene.setActiveShaderSimple(this.scene.defaultShader);
        this.scene.popMatrix();

        // Turn depth writing back on so the rest of the scenery occludes things behind them properly
        this.scene.gl.depthMask(true);
    }
}