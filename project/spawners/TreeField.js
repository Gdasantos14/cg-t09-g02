import { CGFobject, CGFshader, CGFtexture } from "../../lib/CGF.js";
import { ColorBatch } from "../batches/ColorBatch.js";
import { Cylinder } from "../primitives/Cylinder.js";
import { Sphere } from "../primitives/Sphere.js";
import { Cone } from "../primitives/Cone.js";

// === CPU HELPERS FOR MATRIX MATH ===
// Because we are baking all trees inside static batches to avoid GPU matrix overhead, we perform the algebra operations
// directly on the vertex arrays. When we reach the final world coordinates, we bake them into the batch.
function tScale(v, sx, sy, sz) { 
    return [v[0]*sx, v[1]*sy, v[2]*sz]; 
}

function tAdd(v, tx, ty, tz) { 
    return [v[0]+tx, v[1]+ty, v[2]+tz]; 
}

function tRotateY(v, c, s) { 
    return [ v[0]*c + v[2]*s,  v[1], -v[0]*s + v[2]*c]; 
}

function tNorm(v) {
    const len = Math.sqrt(v[0]*v[0] + v[1]*v[1] + v[2]*v[2]);
    // len > 1e-6 acts as a threshold to prevent dividing by 0 (or very close to 0)
    return len > 1e-6 ? [v[0]/len, v[1]/len, v[2]/len] : [0, 1, 0];
}

/**
 * TreeField manages procedural generation of trees. It randomly scatters a mix of layered pine trees and 
 * fluffy deciduous trres across the terrain, prevents them from being drawn in the wagon path, embeds trunks 
 * safely into hills and compiles all geometry with very few calls to the GPU.
 */
export class TreeField extends CGFobject {
    constructor(scene, heightMap) {
        super(scene);
        this.heightMap = heightMap;

        this.shader = new CGFshader(scene.gl, "shaders/tree.vert", "shaders/tree.frag");
        this.barkTex = new CGFtexture(scene, "textures/bark.png");
        this.pineTex = new CGFtexture(scene, "textures/pine.png");
        this.leavesTex = new CGFtexture(scene, "textures/leaves.png");

        // Primitives used as basic shapes for making the whole trees
        this._trunkGeo = new Cylinder(scene, 1, 1, 6, 1);
        this._canopyGeo = new Sphere(scene, 1, 5, 8);
        this._pineGeo = new Cone(scene, 6);

        this.reset();
    }

    // Flushes old data, starts fresh batches, and rebuilds the tree scenery
    reset() {
        this.trunkBatch = new ColorBatch(this.scene);

        this.deciduousBatch = new ColorBatch(this.scene);
        this.pineBatch = new ColorBatch(this.scene);

        this._generate();

        this.trunkBatch.buildBuffers(this.shader);
        this.deciduousBatch.buildBuffers(this.shader);
        this.pineBatch.buildBuffers(this.shader);
    }

    /**
     * Loops over a primitive object, passes its geometry through a transformation function (transformFn),
     * injects color data, and maps the index offsets correctly into the batch.
     */
    _bakeGeo(batch, geoObj, color, transformFn) {

        const base  = batch.vertices.length / 3;

        const verts = geoObj.vertices;
        const norms = geoObj.normals;
        const uvs = geoObj.texCoords;
        const idx = geoObj.indices;

        const n = verts.length / 3;

        for (let k = 0; k < n; k++) {

            const v = [verts[k*3], verts[k*3+1], verts[k*3+2]];
            const nv = [norms[k*3], norms[k*3+1], norms[k*3+2]];

            // Execute the transformation math 
            const { pos, nor } = transformFn(v, nv);

            batch.addVertex(
                pos[0], pos[1], pos[2],
                nor[0], nor[1], nor[2],
                uvs[k*2], uvs[k*2+1],
                color[0], color[1], color[2]
            );
        }

        // Apply base vertex index offset so independent primitives don't mix their triangles
        for (let i = 0; i < idx.length; i++) {
            batch.indices.push(base + idx[i]);
        }
    }

    _generate() {
        this.instances = [];
        const NUM_TREES = 35;
        const MIN_DIST = 50;
        const MAX_TRIES = 500;

        // Color palette for leaves
        const FOLIAGE_COLORS = [
            [0.15, 0.55, 0.10],
            [0.20, 0.65, 0.15],
            [0.10, 0.45, 0.20],
            [0.55, 0.65, 0.10],
            [0.30, 0.50, 0.10]
        ];

        // Color palette for trunks
        const TRUNK_COLORS = [
            [0.47, 0.29, 0.21],
            [0.42, 0.24, 0.18],
            [0.36, 0.20, 0.14],
            [0.31, 0.16, 0.11]
        ];

        // Positional offsets used to stack distinct spheres in deciduous trees
        const CANOPY_OFFSETS = [
            [ 0.0,  0.0, -0.6],
            [ 0.6,  0.2,  0.0],
            [-0.6,  0.1,  0.0],
            [ 0.0,  0.1,  0.6],
            [ 0.0,  0.6,  0.0],
            [-0.6,  0.6,  0.0],
            [ 0.0,  0.6,  0.6]
        ];

        // Generate 5 distinct tree shapes (variants) to mix throughout the scene
        const variants = [];
        for (let i = 0; i < 5; i++) {
            variants.push({
                type: Math.random() > 0.5 ? 'pine' : 'deciduous',
                numCanopies:  Math.floor(Math.random() * 3) + 4,     // 4 to 7 random spheres for deciduous trees
                numTiers:     Math.floor(Math.random() * 3) + 4,     // 4 to 7 stacked cones for pine trees
                trunkHeight:  8.0 + Math.random() * 3.0,             // Random height between 8 and 11
                trunkRadius:  0.6 + Math.random() * 0.2,             // Random radius between 0.6 and 0.8
                canopyRadius: 2.0 + Math.random() * 2.0,             // Random radius between 2 and 4
                treeScale:    8.0 + Math.random() * 2.0              // Random overall scale between 8.0 and 10.0
            });
        }

        const placements = [];
        let tries = 0;

        while (placements.length < NUM_TREES && tries < MAX_TRIES) {
            tries++;

            // Pick a positions inside the [-900, 900] plane
            const wx = (Math.random() - 0.5) * 1800;
            const wz = (Math.random() - 0.5) * 1800;

            // Normalize coordinates to match shader bounds
            const ox = wx / 2000.0;
            const oz = wz / 2000.0;

            // We replicate the exact sine wave logic from the terrain shader here
            // Ensures we never place a tree inside the path
            const pathCenter = Math.sin(oz * 15.0) * 0.05;
            const distToPath = Math.abs(ox - pathCenter);

            if (distToPath < 0.15) continue;

            // Read the heightmap and sink the trunk slightly by 2 units
            // Ensures we don't see root gaps on steep hills 
            const wy = this.heightMap.getHeight(wx, wz) - 2.0;

            // Proximity check against other trees
            let overlaps = false;
            for(const p of placements) {
                const dx = wx - p.x;
                const dz = wz - p.z;

                if (dx*dx + dz*dz < MIN_DIST*MIN_DIST) {
                    overlaps = true;
                    break;
                }
            }
            if (overlaps) continue;

            // Position passes the checks, so store it
            placements.push({ x: wx, z: wz });

            // Set up random rotation and variations of color
            const treeRot = Math.random() * Math.PI;
            const cosRot = Math.cos(treeRot);
            const sinRot = Math.sin(treeRot);

            const variation = [0.75 + Math.random() * 0.5, 0.75 + Math.random() * 0.5, 0.75 + Math.random() * 0.5];
            const foliageColor = FOLIAGE_COLORS[Math.floor(Math.random() * FOLIAGE_COLORS.length)];
            const trunkColor = TRUNK_COLORS[Math.floor(Math.random() * TRUNK_COLORS.length)];

            // Apply color variations and clamp components to not go over 1.0
            const fr = Math.min(1.0, foliageColor[0] * variation[0]);
            const fg = Math.min(1.0, foliageColor[1] * variation[1]);
            const fb = Math.min(1.0, foliageColor[2] * variation[2]);
            
            const br = Math.min(1.0, trunkColor[0] * variation[0]);
            const bg = Math.min(1.0, trunkColor[1] * variation[1]);
            const bb = Math.min(1.0, trunkColor[2] * variation[2]);

            const v = variants[Math.floor(Math.random() * variants.length)];

            let collisionRadius;
            
            // Pines calculate hitboxes based on wide bottom canopies
            if(v.type == 'pine') {
                collisionRadius = v.canopyRadius * 1.2 * v.treeScale;
            }
            // Deciduous trees calculate hitboxes based on trunk radius
            else {
                collisionRadius = v.trunkRadius * v.treeScale;
            }

            this.instances.push({x: wx, z: wz, radius: collisionRadius});

            // Bake trunk geometry
            this._bakeGeo(this.trunkBatch, this._trunkGeo, [br, bg, bb],
                (vtx, nrm) => {
                    let p = tScale(vtx, v.trunkRadius, v.trunkHeight, v.trunkRadius);
                    p = tScale(p, v.treeScale, v.treeScale, v.treeScale);
                    p = tRotateY(p, cosRot, sinRot);
                    p = tAdd(p, wx, wy, wz);
                    
                    let n = tNorm(tRotateY(nrm, cosRot, sinRot));

                    return {pos: p, nor: n};
                }
            );

            // Bake foliage geometry
            if (v.type == 'deciduous') {

                // Construct a fluffy treetop by rendering overlapping spheres
                for (let i = 0; i < v.numCanopies; i++) {
                    const off = CANOPY_OFFSETS[i % CANOPY_OFFSETS.length];
    
                    this._bakeGeo(this.deciduousBatch, this._canopyGeo, [fr, fg, fb],
                        (vtx, nrm) => {
                            let p = tScale(vtx, v.canopyRadius, v.canopyRadius, v.canopyRadius);
                            // Offset is proportional to canopy radius so spacing scales with tree size
                            p = tAdd(p, off[0] * v.canopyRadius, v.trunkHeight + off[1] * v.canopyRadius, off[2] * v.canopyRadius);
                            p = tScale(p, v.treeScale, v.treeScale, v.treeScale);
                            p = tRotateY(p, cosRot, sinRot);
                            p = tAdd(p, wx, wy, wz);
    
                            let n = tNorm(tRotateY(nrm, cosRot, sinRot));
                            
                            return { pos: p, nor: n };
                        }
                    );
                }
            } else {
                // Construct a traditional evergreen pine by stacking cones vertically
                let currentY = v.trunkHeight * 0.4;
                let currentRadius = v.canopyRadius * 1.5;
                let tierHeight = v.canopyRadius * 2.0;

                for (let i = 0; i < v.numTiers; i++) {
                    this._bakeGeo(this.pineBatch, this._pineGeo, [fr, fg, fb],
                        (vtx, nrm) => {
                            let p = tScale(vtx, currentRadius, tierHeight, currentRadius)
                            p = tAdd(p, 0, currentY, 0);

                            p = tScale(p, v.treeScale, v.treeScale, v.treeScale);
                            p = tRotateY(p, cosRot, sinRot);
                            p = tAdd(p, wx, wy, wz);

                            let n = tNorm(tRotateY(nrm, cosRot, sinRot));
                            return { pos: p, nor: n };
                        }
                    );

                    // Shrink subsequent tiers as they climb higher
                    currentY += tierHeight * 0.55;  // Move next tier up along the trunk
                    currentRadius *= 0.7;           // Narrow the cone width
                    tierHeight *= 0.85;             // Shorten the vertical height of the tier
                }
            }
        }

    }

    display() {
        this.scene.pushMatrix();
        this.scene.setActiveShaderSimple(this.shader);

        // Force a light position recalculation so light information passes to the shader
        this.scene.lights[0].update();
        
        // Render trunks
        this.barkTex.bind(0);
        this.shader.setUniformsValues({ uSampler: 0 });
        this.trunkBatch.display();
        this.barkTex.unbind(0);

        // Render fluffy leafy treetops
        this.leavesTex.bind(0);
        this.shader.setUniformsValues({ uSampler: 0 });
        this.deciduousBatch.display();
        this.leavesTex.unbind(0);

        // Render tiered pine needles
        this.pineTex.bind(0);
        this.shader.setUniformsValues({ uSampler: 0});
        this.pineBatch.display();
        this.pineTex.unbind(0);

        this.scene.setActiveShaderSimple(this.scene.defaultShader);
        this.scene.popMatrix();
    }
}