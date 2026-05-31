import { CGFobject, CGFshader, CGFtexture } from '../../lib/CGF.js';
import { ColorBatch } from "../batches/ColorBatch.js";
import { Cube }   from "../primitives/Cube.js";
import { Circle } from "../primitives/Circle.js";
import { Petal }  from "../primitives/Petal.js";

// === CPU HELPERS FOR MATRIX MATH ===
// Because we are batching thousands of flowers into a single object, we cannot use the standard scene transformations
// on the GPU during display. Instead, we manually calculate the final world position of every vertex on the CPU once
// and bake those coordinates into the array, avoiding excessive calls to the GPU.
function tScale(v, sx, sy, sz) { 
    return [v[0]*sx, v[1]*sy, v[2]*sz]; 
}

function tAdd(v, tx, ty, tz) { 
    return [v[0]+tx, v[1]+ty, v[2]+tz]; 
}

function tRotateY(v, c, s) { 
    return [ v[0]*c + v[2]*s,  v[1], -v[0]*s + v[2]*c]; 
}

function tRotateX(v, c, s) { 
    return [ v[0],  v[1]*c - v[2]*s,  v[1]*s + v[2]*c]; 
}

function tNorm(v) {
    const len = Math.sqrt(v[0]*v[0] + v[1]*v[1] + v[2]*v[2]);
    // len > 1e-6 acts as a threshold to prevent dividing by 0 (or very close to 0)
    return len > 1e-6 ? [v[0]/len, v[1]/len, v[2]/len] : [0, 1, 0];
}

/**
 * FlowerField acts as a procedural spawner for flowers.
 * It generates flowers in clusters with assigned colors and slight tone variations and calculates their final world
 * positions, splitting its parts into batches according to their material needs.
 */
export class FlowerField extends CGFobject {
    constructor(scene, heightMap) {
        super(scene);
        this.heightMap = heightMap;

        this.shader = new CGFshader(scene.gl, "shaders/flower.vert", "shaders/flower.frag");
        this.petalTex = new CGFtexture(scene, "textures/petal.jpg");

        // Basic geometries used to build the parts of the flower. We only instantiate these once and then deform 
        // their vertices to build the actual flowers
        this._cubeGeo = new Cube(scene);
        this._circleGeo = new Circle(scene, 1.0, 6);  // unit radius
        this._petalGeo = new Petal(scene, 0.3, 1.0);  // unit length, curvature fixed at 0.3

        this.reset();
    }

    reset() {
        // We separate petals from the other parts of the flower since petals require a texture map, while
        // stems and pistils are just solid colors and we can't change the texture within the same batch.
        this.nonPetalBatches = [new ColorBatch(this.scene)];  // stems + pistils
        this.petalBatches = [new ColorBatch(this.scene)];     //petals

        this._generate();

        for (const batch of this.nonPetalBatches) {
            batch.buildBuffers(this.shader);
        }
        for (const batch of this.petalBatches) {
            batch.buildBuffers(this.shader);
        }
    }

    /**
     * Bakes a basic geometry into the massive batch array. It runs a custom transformation function
     * (transformFn) to scale, rotate, and translate the vertex into its final world position before
     * saving it.
     */
    _bakeGeo(batch, geoObj, color, transformFn) {
        // Offset for indices, since we are appending to an already populated array
        const base  = batch.vertices.length / 3;

        // Extract raw geometry data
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

        // Draw indices shifted by the offset from previous content in the array
        for (let i = 0; i < idx.length; i++) {
            batch.indices.push(base + idx[i]);
        }

    }

    _generate() {
        const NUM_CLUSTERS = 150;
        const FLOWERS_PER_CLUSTER = 10;
        const MIN_DIST = 15;
        const MAX_TRIES_PER_CLUSTER = 200;

        // Tilt between the head of the flower and the stem so flowers don't look stiff looking up
        const TILT = Math.PI / 4;
        const cosTilt = Math.cos(TILT);
        const sinTilt = Math.sin(TILT);

        const COLORS = [
            [1.0, 0.4, 0.7],    // Pink
            [0.4, 0.6, 1.0],    // Blue
            [1.0, 0.4, 0.2],    // Orange
            [0.7, 0.3, 1.0]     // Purple
        ];

        // Pre-compute 5 distinct variants of flowers
        // Much faster than generating random dimensions for every single flower
        const variants = [];
        for (let i = 0; i < 5; i++) {
            const numPetals = Math.floor(Math.random() * 2) + 5; // Random integer between 5 and 7
            const pistilRadius = 0.4 + Math.random() * 0.4;      // Random size between 0.4 and 0.8

            variants.push({
                numPetals,                                  
                stemHeight:   2.0 + Math.random() * 2.0,         // Random height between 2 and 4
                stemRadius:   0.05 + Math.random() * 0.05,       // Random radius between 0.05 and 0.1
                pistilRadius,                                    
                petalLength:  1.5 + Math.random() * 1.0,         // Random length between 1.5 and 2.5
                flowerScale:  1.5 + Math.random() * 2.0,         // Random overall scale between 1.5 and 3.5
                angleStep:    (2 * Math.PI) / numPetals,         // Angle step between petals
                petalOffset:  0.5 * pistilRadius,                // Bury the petal roots slightly inside the pistil
            });
        }

        const placements = [];

        for (let i = 0; i < NUM_CLUSTERS; i++) {

            // Cluster center inside the plane [-800, 800]
            const clusterX = (Math.random() - 0.5) * 1600;
            const clusterZ = (Math.random() - 0.5) * 1600;
            const clusterColor = COLORS[Math.floor(Math.random() * COLORS.length)];

            let placed = 0, tries = 0;

            // Keep trying to place flowers until the cluster is full or we hit the limit of tries
            while (placed < FLOWERS_PER_CLUSTER && tries < MAX_TRIES_PER_CLUSTER) {
                tries++;

                // Any angle around the circle
                const a = Math.random() * Math.PI * 2;

                // Convert angle into direction and place the flower within 60 units from the center
                const wx = clusterX + Math.cos(a) * Math.random() * 60;
                const wz = clusterZ + Math.sin(a) * Math.random() * 60;

                // Keep strictly inside the [-900, 900] bounds
                if (wx < -900 || wx > 900 || wz < -900 || wz > 900) continue;

                // We replicate the exact sine wave logic from the terrain shader here
                // Ensures we never place a flower inside the path
                const ox = wx / 2000.0;
                const oz = wz / 2000.0;
                const pathCenter = Math.sin(oz * 15.0) * 0.05;
                const distToPath = Math.abs(ox - pathCenter);

                if (distToPath < 0.15) continue;

                const wy = this.heightMap.getHeight(wx, wz);

                // If it is a deep valley, don't place flowers
                if (wy < 2.0) continue;

                // Simple collision detection so we don't place flowers too close to each other
                let overlaps = false;
                for (const p of placements) {
                    const dx = wx - p.x;
                    const dz = wz - p.z;

                    if (dx*dx + dz*dz < MIN_DIST*MIN_DIST) { 
                        overlaps = true; 
                        break; 
                    }
                }                
                if (overlaps) continue;

                placements.push({ x: wx, z: wz });
                placed++;

                // Slight color variation so the color of the patch is not uniformly identical
                const variation = [0.75 + Math.random() * 0.5, 0.75 + Math.random() * 0.5, 0.75 + Math.random() * 0.5];
                const r = Math.min(1.0, clusterColor[0] * variation[0]);
                const g = Math.min(1.0, clusterColor[1] * variation[1]);
                const b = Math.min(1.0, clusterColor[2] * variation[2]);

                // Random flower rotation
                const frot = Math.random() * 2*Math.PI;
                const cosRot = Math.cos(frot);
                const sinRot = Math.sin(frot);

                // Pick a random variant of flower
                const v = variants[Math.floor(Math.random() * variants.length)];
                const fs = v.flowerScale;

                let currentNonPetalBatch = this.nonPetalBatches[this.nonPetalBatches.length - 1];
                
                // The size of arrays is limited and indices must be 16-bit unsigned integers (max 65,535)
                // If a batch gets too big, we cap it and start a new one so we don't miss information
                if (currentNonPetalBatch.vertices.length / 3 > 60000) {
                    currentNonPetalBatch = new ColorBatch(this.scene);
                    this.nonPetalBatches.push(currentNonPetalBatch);
                }

                // === ASSEMBLY SEQUENCE ===
                // Apply the operations in reverse order compared to the standard GPU transformations
                // Every rotation applied to a vertex, must also be applied to the normal, however scaling and translation don't matter
                // since the only important thing about the normal is the direction, its size should always be one

                // Bake stem
                this._bakeGeo(currentNonPetalBatch, this._cubeGeo, [0.20, 0.31, 0.25],
                    (vtx, nrm) => {
                        let p = tScale(vtx, v.stemRadius*2, v.stemHeight, v.stemRadius*2);
                        p = tAdd(p, 0, v.stemHeight / 2, 0);    // Place the base in the XZ plane
                        p = tScale(p, fs, fs, fs);
                        p = tRotateY(p, cosRot, sinRot);
                        p = tAdd(p, wx, wy, wz);
                        const nor = tNorm(tRotateY(nrm, cosRot, sinRot));
                        return { pos: p, nor };
                    }
                );

                // Bake pistil
                this._bakeGeo(currentNonPetalBatch, this._circleGeo, [0.8, 0.8, 0.1],
                    (vtx, nrm) => {
                        let p = tScale(vtx, v.pistilRadius, v.pistilRadius, v.pistilRadius);
                        p = tAdd(p, 0, 0.05, 0);
                        p = tRotateX(p, cosTilt, sinTilt);      // Apply head tilt
                        p = tAdd(p, 0, v.stemHeight + 0.1, 0);  // Sit on top of the stem
                        p = tScale(p, fs, fs, fs);
                        p = tRotateY(p, cosRot, sinRot);
                        p = tAdd(p, wx, wy, wz);
                        let nor = tRotateX(nrm, cosTilt, sinTilt);
                        nor = tNorm(tRotateY(nor, cosRot, sinRot));
                        return { pos: p, nor };
                    }
                );

                let currentPetalBatch = this.petalBatches[this.petalBatches.length - 1];

                // Safety check for vertex array size for petal batches too
                if (currentPetalBatch.vertices.length / 3 > 60000) {
                    currentPetalBatch = new ColorBatch(this.scene);
                    this.petalBatches.push(currentPetalBatch);
                }
                
                // Bake petals in a ring around the pistil
                for (let pi = 0; pi < v.numPetals; pi++) {
                    const cosA = Math.cos(pi * v.angleStep);
                    const sinA = Math.sin(pi * v.angleStep);

                    this._bakeGeo(currentPetalBatch, this._petalGeo, [r, g, b],
                        (vtx, nrm) => {
                            let p = tScale(vtx, 1, 1, v.petalLength);
                            p = tAdd(p, 0, 0, v.petalOffset);           // Push out from the center but still overlap with pistil a bit
                            p = tRotateY(p, cosA, sinA);                // Spin around the pistil
                            p = tRotateX(p, cosTilt, sinTilt);          // Head tilt
                            p = tAdd(p, 0, v.stemHeight + 0.1, 0);      // Lift to top of stem
                            p = tScale(p, fs, fs, fs);
                            p = tRotateY(p, cosRot, sinRot);
                            p = tAdd(p, wx, wy, wz);
                            let nor = tRotateY(nrm, cosA, sinA);
                            nor = tRotateX(nor, cosTilt, sinTilt);
                            nor = tNorm(tRotateY(nor, cosRot, sinRot));
                            return { pos: p, nor };
                        }
                    );
                }
            }
        }
    }

    display() {
        this.scene.pushMatrix();
        this.scene.setActiveShaderSimple(this.shader);

        // Draw solid colors without using texture (stems/pistils)
        this.shader.setUniformsValues({ uUseTex: 0.0 });
        for (const batch of this.nonPetalBatches) {
            batch.display();
        }

        // Draw textured geometry
        this.petalTex.bind(0);
        this.shader.setUniformsValues({ uUseTex: 1.0, uPetalTex: 0 });
        for (const batch of this.petalBatches) {
            batch.display();
        }
        this.petalTex.unbind(0);

        this.scene.setActiveShaderSimple(this.scene.defaultShader);
        this.scene.popMatrix();
    }
}