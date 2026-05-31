import { CGFobject, CGFshader, CGFtexture } from "../../lib/CGF.js";
import { GrassPatch } from "../batches/GrassPatch.js";

/**
 * GrassField is the procedural spawner for all low vegetation.
 * Instead of dealing with thousands of individual CGFobjects, it determines where the plants 
 * should grow based on terrain height and wagon path, and then groups them into batches 
 * grouped by texture needs.
 */
export class GrassField extends CGFobject {
    constructor(scene, heightMap) {
        super(scene);
        this.heightMap = heightMap;

        this.shader = new CGFshader(scene.gl, "shaders/grass.vert", "shaders/grass.frag");
        this.grassTex = new CGFtexture(scene, "textures/grass_patch.png");
        this.bushTex = new CGFtexture(scene, "textures/bush.png");
        this.fernTex = new CGFtexture(scene, "textures/fern.png");

        this.reset();
    }

    reset() {
        // We separate the vegetation into 4 distinct batches.
        // Even though green and dead grass share the texture, they end up with different
        // colors based on a different shader uniform (uIsDead).
        // Bushes and ferns require completely different textures.
        // We cannot swap uniform textures in the middle of a batch draw call, therefore we separate.
        this.greenBatch = new GrassPatch(this.scene);
        this.deadBatch = new GrassPatch(this.scene);
        this.bushBatch = new GrassPatch(this.scene);
        this.fernBatch = new GrassPatch(this.scene);

        this.generatePatches();
    }

    generatePatches() {
        const TARGET = 6000;
        const RANGE  = 1000;
        let count = 0;
        
        let greenCount = 0;
        let deadCount = 0;

        // Loop continuously until we successfully place the TARGET number of valid plants
        while (count < TARGET) {

            // Pick a random spot in the [-1000, 1000] world space
            const wx = (Math.random() - 0.5) * RANGE * 2;
            const wz = (Math.random() - 0.5) * RANGE * 2;
            
            // Replicate the exact sine wave logic from the terrain shader to ensure the dirt path
            // doesn't have vegetation
            const ox = wx / 2000.0;
            const oz = wz / 2000.0;
            const pathCenter = Math.sin(oz * 15.0) * 0.05;
            const distToPath = Math.abs(ox - pathCenter);

            if (distToPath < 0.08) continue; 

            const wy = this.heightMap.getHeight(wx, wz);

            // Don't plant grass on very deep valleys
            if (wy < 0.5) continue;

            // Random rotation for the patch
            const angle = Math.random() * Math.PI;
            const cosA  = Math.cos(angle);
            const sinA = Math.sin(angle);

            let targetBatch;
            let scale;

            // 1% chance to spawn a large bush
            if (Math.random()  > 0.99) {
                scale = 20.0 + Math.random() * 10.0;
                targetBatch = this.bushBatch;
            }
            // 1% chance to spawn a fern
            else if (Math.random() > 0.98) {
                scale = 20.0 + Math.random() * 10.0;
                targetBatch = this.fernBatch;
            }
            // Dead grass only appears in lower elevation with an 80% probability in those areas
            else if (wy > 0.5 && wy < 10.0 && Math.random() > 0.2) {
                scale = 8.0 + Math.random() * 5.0;
                targetBatch = this.deadBatch;
                deadCount++;
            } 
            // Default to standard green grass everywhere else
            else {
                scale = 8.0 + Math.random() * 5.0;
                targetBatch = this.greenBatch;
                greenCount++;
            }

            // Plant two quads to create a cross
            // The (1, 0) and (0, 1) vectors tell the GrassPatch to rotate the sibling blade 90°
            targetBatch.addQuad(wx, wy, wz, scale, cosA, sinA,  1,  0); // 0° rotation  (cos(0° )=1; sin(0° )=0)
            targetBatch.addQuad(wx, wy, wz, scale, cosA, sinA,  0,  1); // 90° rotation (cos(90°)=0; sin(90°)=1)
            
            count++;
        }

        // After adding all patches to the buffers, upload the batches to the GPU just once
        this.greenBatch.buildBuffers();
        this.deadBatch.buildBuffers();
        this.bushBatch.buildBuffers();
        this.fernBatch.buildBuffers();

        console.log(`Scattered ${greenCount} green patches and ${deadCount} dead patches.`);
    }

    display() {
        this.scene.pushMatrix();
        this.scene.setActiveShader(this.shader);

        // Transparency tricks since the textures have transparent pixels
        this.scene.gl.enable(this.scene.gl.BLEND);
        this.scene.gl.blendFunc(this.scene.gl.SRC_ALPHA, this.scene.gl.ONE_MINUS_SRC_ALPHA);

        // Disable depth mask writing
        // Because grass is drawn as overlapping quads with transparent pixels, a transparent pixel drawn in
        // the foreground would normally write to the depth buffer deleting out the grass behind it. 
        // By disabling the depth mask, the opaque pixels are checked against other solid objects in the scene but 
        // don't block other foliage drawn in this same pass. 
        this.scene.gl.depthMask(false);

        // Draw green grass
        this.grassTex.bind(0);
        this.shader.setUniformsValues({ uTime: this.scene.time, uGrassTex: 0 });

        this.shader.setUniformsValues({ uIsDead: 0.0 });
        this.greenBatch.display(); 

        // Dead grass shares the same texture but now uIsDead should be activated so we use a different coloration
        this.shader.setUniformsValues({ uIsDead: 1.0 });
        this.deadBatch.display(); 

        this.grassTex.unbind(0);

        // Draw bushes
        this.bushTex.bind(0);
        this.shader.setUniformsValues({ uIsDead: 0.0, uGrassTex: 0 });
        this.bushBatch.display();
        this.bushTex.unbind(0);

        // Draw ferns
        this.fernTex.bind(0);
        this.shader.setUniformsValues({ uGrassTex: 0 });
        this.fernBatch.display();
        this.fernTex.unbind(0);

        // Restore standard solid-rendering state for the rest of the scene
        this.scene.gl.depthMask(true);
        this.scene.gl.disable(this.scene.gl.BLEND);
        this.scene.setActiveShader(this.scene.defaultShader);
        this.scene.popMatrix();
    }
}