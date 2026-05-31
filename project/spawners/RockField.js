import { CGFobject, CGFshader, CGFtexture } from '../../lib/CGF.js';
import { Sphere } from "../primitives/Sphere.js";
import { RockBatch } from "../batches/RockBatch.js";

/**
 * Deterministic pseudo-random number generator replicating the GLSL random function we've been using for noise calculation.
 * Uses a high frequency sine wave fractional component to return a value between [0.0, 1.0].
 * This guarantees that the exact same rock shape is generated for a given set of coordinates.
 */
function glslRandom(x, y, z) {
    const dot = x * 12.9898 + y * 78.233 + z * 37.719;
    const val = Math.sin(dot) * 43758.5453123;
    return val - Math.floor(val);
}

/**
 * RockField manages the procedural generation of rock models.
 * It groups rocks into organic clusters, shapes them by distorting a base sphere using noise,
 * avoids placing them on the bale drop-off area, controls their positioning on the wagon path, 
 * and bakes them into a single vertex batch to minimize draw calls.
 */
export class RockField extends CGFobject {
    constructor(scene, heightMap, isSmall = false) {
        super(scene);
        this.heightMap = heightMap;
        this.isSmall = isSmall;     // Toggles between large boulders and little rocks

        // Select specific textures based on rock category
        const texPath = isSmall ? 'textures/rock2.jpg' : 'textures/rock3.png';
        this.shader = new CGFshader(scene.gl, "shaders/rock.vert", "shaders/rock.frag");
        this.texture = new CGFtexture(scene, texPath);

        // Standard low-poly sphere used as the basic geometry for procedural sculpting
        this.rockMesh = new Sphere(this.scene, 1, 5, 5);

        this.reset();
    }

    // Clears existing entities, initializes a clean mesh batch, and re-generates geometry buffers
    reset() {
        this.rocks = [];
        this.batch = new RockBatch(this.scene);
        this._generate();
        this.batch.buildBuffers(this.shader);
    }

    // Procedurally transforms a generic sphere into a distinct rock shape on the CPU,
    // adjusts its base vertices against terrain height, and writes it to a static batch.
    // This eliminates individual calls to the GPU which cause matrix overhead
    _bakeRock(r, mesh) {

        // Read raw geometry buffers from the base sphere
        const verts = mesh.vertices;
        const norms = mesh.normals;
        const uvs = mesh.texCoords;
        const idx = mesh.indices;
        const nVerts = verts.length / 3;

        // Tracks the vertex index offset inside the already populated batch
        const base = this.batch.vertices.length / 3;

        const scale = r.scale;
        const cosR = Math.cos(r.rotation);
        const sinR = Math.sin(r.rotation);

        // Process each vertex of the sphere individually
        for (let k = 0; k < nVerts; k++) {

            let px = verts[k * 3];
            let py = verts[k * 3 + 1];
            let pz = verts[k * 3 + 2];

            const nx = norms[k * 3];
            const ny = norms[k * 3 + 1];
            const nz = norms[k * 3 + 2];

            // Modulate coordinates using deterministic noise
            // The rapid changes on the Y-axis (15.0) carves out tight vertical details (layers)
            // while the slow changes on the X and Z axes (5.0) allow those layers to wrap more smoothly around the rock
            const noise = glslRandom(px * 5.0 * scale, py * 15.0 * scale, pz * 5.0 * scale);

            // Shift noise range from [0, 1] to [-0.15, 0.15]
            const offset = (noise - 0.5) * 0.3;

            // Normalize the offset into a [0, 1] range to generate vertex brightness
            // offset + 0.15     -> 0 <= offset <= 0.30
            // offset / 0.3      -> 0 <= offset <= 1
            // max(0.5, offset)  -> prevents brightness below 0.5
            // min (1.0, offset) -> prevents brightness from being over 1
            const brightness = Math.min(1.0, Math.max(0.5, (offset + 0.15) / 0.3));

            // Displace the sphere's vertices along their normals
            // Y component displacement is more suppressed to keep tops and bottoms flat while making sides more rough
            px += nx * 1.2 * offset;
            py += ny * 0.2 * offset;
            pz += nz * 1.2 * offset;

            // Y-axis rotation
            const rotX = px * cosR - pz * sinR;
            const rotZ = px * sinR + pz * cosR;

            // We calculate a theoretical position that is wider (25.0) and taller (20.0) than the actual visible rock (15.0)
            // This detects slopes early,  preventing the rock's visual edges from floating into the air
            const wXlookup = r.x + rotX * scale * 25.0;
            const wZlookup = r.z + rotZ * scale * 25.0;
            const wYlookup = r.y + py  * scale * 20.0;

            // Get the ground elevation at the oversampled X/Z
            const terrainH = this.heightMap.getHeight(wXlookup, wZlookup);
            let outNx, outNy, outNz;

            // If the exaggerated footprint sinks below the terrain, we push the vertex up
            if (wYlookup < terrainH) {
                // Calculate how deep underground the vertex is, plus a 1.5 safety margin
                const diff = (terrainH + 1.5) - wYlookup;

                // Convert the world space difference back to local space of the mesh, using scale * 10.0 since it is the exact
                // multiplier we used to scale up wYlookup
                py += diff / (scale * 20.0);

                // Flatten the normals for vertices that are touching the ground
                outNx = 0; outNy = 1; outNz = 0;
            } 
            
            else {
                // If the vertex is safely above the ground, just apply the standard Y-axis rotation to its original normal so
                // lighting aligns correctly with the new vertex position
                outNx = nx * cosR - nz * sinR;
                outNy = ny;
                outNz = nx * sinR + nz * cosR;
            }

            // Push the actual visual vertices to the batch
            this.batch.vertices.push(
                r.x + rotX * scale * 15.0,
                r.y + py * scale * 15.0,
                r.z + rotZ * scale * 15.0
            );

            this.batch.normals.push(outNx, outNy, outNz);
            this.batch.texCoords.push(uvs[k * 2], uvs[k * 2 + 1]);
            this.batch._brightness.push(brightness);
        }

        for (let i = 0; i < idx.length; i++) {
            this.batch.indices.push(base + idx[i]);
        }
    }

    /**
     * Generates a layout of rock positions based on clusters.
     * Controls rock generation on the wagon path, blocks it from spawning outside the world boundary, or intersecting
     * other rocks, or the bale delivery area.
     */
    _generate() {
        // Parameters for large boulder cluster generation
        let NUM_CLUSTERS = 15;
        let ROCKS_PER_CLUSTER = 2;
        let CLUSTER_RADIUS = 250.0; 
        let MIN_DIST = 50.0; 

        // Override cluster rules for small rocks
        if(this.isSmall) {
            NUM_CLUSTERS = 20;
            ROCKS_PER_CLUSTER = 4;
            CLUSTER_RADIUS = 40.0;
            MIN_DIST = 8.0;
        }

        // Generate the cluster origins
        for (let i = 0; i < NUM_CLUSTERS; i++) {

            let centerX, centerZ;
            let currentRadius = CLUSTER_RADIUS;

            // Distribute the first 5 small rock clusters strictly along the road borders
            if (this.isSmall && i < 5) {
                // Pick left or right side of the road
                const side = Math.random() > 0.5 ? 1 : -1;

                centerX = side * (35.0 + Math.random() * 10.0); // Lateral distance from the center of the road (35.0-45.0)
                centerZ = (Math.random() - 0.5) * 1800;         // Scatter along the length of the map [-900, 900]

                currentRadius = 20.0;                           // Tight cluster radius so they don't block the whole road
            }

            // Distribute clusters randomly across the map, far enough from the center
            else {
                centerX = (Math.random() - 0.5) * 1800;
                centerZ = (Math.random() - 0.5) * 1800;

                // Prevent cluster centers from landing right in the middle of the road, reject placement and retry index step again
                if (Math.abs(centerX) < 50) {
                    i--;
                    continue;
                }
            }
        

            // Populate rocks around the cluster center
            for (let j = 0; j < ROCKS_PER_CLUSTER; j++) {
                
                let validSpot = false;
                let rockX, rockZ;
                let attempts = 0;

                // Position validation loop capped at 20 attempts to prevent infinite loops
                while (!validSpot && attempts < 20) {

                    // Add random offset relative to the cluster center
                    rockX = centerX + (Math.random() - 0.5) * currentRadius;
                    rockZ = centerZ + (Math.random() - 0.5) * currentRadius;
                    
                    // Large rocks must never be placed on the wagon road
                    if (Math.abs(rockX) < 220 && !this.isSmall) {
                        attempts++;
                        continue;
                    }

                    // Prevent rocks from spawning outside the terrain
                    if (Math.abs(rockX) > 1950 || Math.abs(rockZ) > 1950) {
                         attempts++;
                         continue;
                    }

                    let overlaps = false;

                    // Prevent rocks from spawning within the bale delivery area
                    if (this.scene.baleArea) {
                        const dbx = rockX - this.scene.baleArea.x;
                        const dbz = rockZ - this.scene.baleArea.z;

                        const distToBaleSq = dbx * dbx + dbz * dbz;

                        const safetyDistance = this.scene.baleArea.radius;

                        if (distToBaleSq < safetyDistance*safetyDistance) {
                            overlaps = true;
                        }

                    }

                    // Proximity collision against other already placed rocks
                    if (!overlaps) {    
                        for (const r of this.rocks) {
                            const dx = rockX - r.x;
                            const dz = rockZ - r.z;
                            
                            if (dx * dx + dz * dz < MIN_DIST * MIN_DIST) {
                                overlaps = true;
                                break;
                            }
                        }
                    }

                    // If it passes all tests, lock the position
                    if (!overlaps) {
                        validSpot = true;
                    }
                    attempts++;
                }

                // If we gave a valid coordinate, capture final scale, height and rotation
                if (validSpot) {
                    const rockY = this.heightMap.getHeight(rockX,rockZ);
                    
                    let scale;
                    if(this.isSmall) {
                        scale = (0.4 + (Math.random() * 0.2));          // Random scale between 0.4 and 0.2
                    }
                    else {
                        scale =  (1.0 + Math.random() * 0.8);           // Random scale between 1.0 and 1.8
                    }

                    const rotation = Math.random() * 2.0 * Math.PI;

                    const r = { x: rockX, y: rockY, z: rockZ, scale, rotation };
                    this.rocks.push(r);
                    this._bakeRock(r, this.rockMesh);
                }
            }
        }
    }

    display() {
        this.scene.setActiveShaderSimple(this.shader);

        // Force a light position recalculation so light information passes to the shader
        this.scene.lights[0].update();
        
        this.texture.bind(0);
        this.shader.setUniformsValues({ uRockTex: 0 });
        this.batch.display();
        this.texture.unbind(0);
        this.scene.setActiveShaderSimple(this.scene.defaultShader);
    }
}