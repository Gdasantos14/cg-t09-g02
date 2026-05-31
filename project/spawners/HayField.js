import { CGFobject, CGFshader } from "../../lib/CGF.js";
import { HayBale } from "../entities/HayBale.js";
import { Arrow } from "../primitives/Arrow.js";

/**
 * HayField acts as the spawner for collectible hay bales.
 * It places a set number of bales across the wagon path, runs collision checks to ensure
 * they are not colliding with rocks, and calculates a tilt so they lay flat against hillsides.
 */
export class HayField extends CGFobject {

    constructor(scene, heightMap) {
        super(scene);

        this.heightMap = heightMap;

        this.hayBale = new HayBale(scene);

        // Setup tracking arrow and its shader
        this.arrow = new Arrow(scene);
        this.arrow.addArrow(0, 0, 0, 1.0);
        this.arrow.buildBuffers();
        this.arrowShader = new CGFshader(scene.gl, "shaders/arrow.vert", "shaders/arrow.frag");

        this.reset();
    }

    reset() {
        this.instances = [];
        this._generate();
    }

    getValidPosition() {
        const MAX_POS = 900;
        const MIN_POS = -900;
        let attempts = 0;

        // Prevent infinite loops if there are too many rocks that make spawning placements too tight
        while (attempts < 50) {
            attempts++;

            // Pick a completely random pointalong the Z-axis
            const z = Math.random() * (MAX_POS - MIN_POS) + MIN_POS;

            // Sample the terrain shader's since wave path center
            const oz = z / 2000.0;
            const pathCenter = Math.sin(oz * 15.0) * 0.05;

            // Keep bales centered around the path lane [-100, 100]
            // Multiply by 2000.0 to go back to world-space coordinates
            const pathOffset = (Math.random() - 0.5) * 200.0;
            const x = (pathCenter * 2000.0) + pathOffset;

            // Simple radial boundaries against rock entities in the scene
            let overlaps = false;
            const checkOverlaps = (rocksArray) => {
                if (!rocksArray) return;
                for (let rock of rocksArray) {
                    const dx = rock.x - x;
                    const dz = rock.z - z;
                    const minDist = (rock.scale * 1.5) + 8.0; 
                    if (dx*dx + dz*dz < minDist * minDist) {
                        overlaps = true;
                        break;
                    }
                }
            };
            
            if (this.scene.smallRockField) checkOverlaps(this.scene.smallRockField.rocks);
            if (this.scene.rockField) checkOverlaps(this.scene.rockField.rocks);

            // Spawns safely if the placement is clear
            if (!overlaps) {
                return { x, z };
            }
        }

        // Fallback  places haybales that were not successfully positions before on the road center
        const fallbackZ = Math.random() * (MAX_POS - MIN_POS) + MIN_POS;
        const fallbackX = (Math.sin((fallbackZ / 2000.0) * 15.0) * 0.05) * 2000.0;

        return { x: fallbackX, z: fallbackZ };
    }


    _generate() {

        const COUNT = 10;

        for (let i = 0; i < COUNT; i++) {
            const validPos = this.getValidPosition();
            const x = validPos.x;
            const z = validPos.z;

            const y = this.heightMap.getHeight(x, z);

            // Slope aware sampling
            // To make sure the haybales rest flat on slopes rather than floating awkwardly,
            // we sample heights slightly away from the center placement coordinate
            const eps = 5.0;

            const hL = this.heightMap.getHeight(x - eps, z);    // Height Left
            const hR = this.heightMap.getHeight(x + eps, z);    // Height Right
            const hB = this.heightMap.getHeight(x, z - eps);    // Height Back
            const hF = this.heightMap.getHeight(x, z + eps);    // Height Front

            // Compute tilted normals
            const nx = (hL - hR) * 0.1;
            const ny = 1.0;
            const nz = (hB - hF) * 0.1;

            const len = Math.sqrt(nx * nx + ny * ny + nz * nz);

            // Normalize the normals components
            const normal = { x: nx / len, y: ny / len, z: nz / len };

            // Apply a random rotation to the bale as well as a scale
            const rotation = Math.random() * Math.PI * 2;
            const scale = 8;

            this.instances.push({ x, y, z, rotation, scale, normal, collected: false });

        }

        console.log(`Generated ${this.instances.length} hay bales`);
    }

    // Loops through the collected entities and teleports them to a new location on the path and marks them as not collected
    respawnCollected() {
        for (let bale of this.instances) {

            if (bale.collected) {
                const validPos = this.getValidPosition();
                const x = validPos.x;
                const z = validPos.z;

                const y = this.heightMap.getHeight(x, z);

                // Re-evaluate the slopes for this new position
                const eps = 5.0;

                const hL = this.heightMap.getHeight(x - eps, z);
                const hR = this.heightMap.getHeight(x + eps, z);
                const hB = this.heightMap.getHeight(x, z - eps);
                const hF = this.heightMap.getHeight(x, z + eps);

                const nx = (hL - hR) * 0.1;
                const ny = 1.0;
                const nz = (hB - hF) * 0.1;
                const len = Math.sqrt(nx * nx + ny * ny + nz * nz);

                bale.x = x;
                bale.y = y;
                bale.z = z;
                bale.normal = { x: nx/len, y: ny/len, z: nz/len };
                bale.rotation = Math.random() * Math.PI * 2;
                bale.collected = false;
            }
        }
    }

    display(wagonX, wagonZ) {

        let closestBale = null;
        let minDistSq = Infinity;

        // Run a proximity check to determine which bale is closest to the wagon
        if (wagonX !== undefined && wagonZ !== undefined) {
            for (const bale of this.instances) {
                if (bale.collected) continue;

                const dx = wagonX - bale.x;
                const dz = wagonZ - bale.z;
                const distSq = dx * dx + dz * dz;

                if (distSq < minDistSq) {
                    minDistSq = distSq;
                    closestBale = bale;
                }
            }
        }

        // Render all uncollected hay bales
        for (const bale of this.instances) {
            if (bale.collected) continue;

            this.scene.pushMatrix();

            // Translate a bit upwards since haybales are centered in the origin, so now they rest on top of the ground
            this.scene.translate(bale.x, bale.y + bale.scale * 0.5, bale.z);

            // Find a rotation that transforms our upwward vector into matching alignment with the sampled terrain normal
            const up = { x: 0, y: 1, z: 0 };

            // Calculate the axis the haybale will rotate around
            // axis = up x normal
            // If we rotate up toward normal, the rotation axis must:
            //  - not point along either vector
            //  - be perpendicular to both
            const axis = {
                x: up.y * bale.normal.z - up.z * bale.normal.y,
                y: up.z * bale.normal.x - up.x * bale.normal.z,
                z: up.x * bale.normal.y - up.y * bale.normal.x
            };

            const axisLen = Math.sqrt(axis.x * axis.x + axis.y * axis.y + axis.z * axis.z);

            // Verify terrain isn't perfectly horizontal to prevent dividing by 0 (or really close to 0)
            // If the terrain is horizontal, the up normal and the tilted normal will be the exact same, so the axis will be (0, 0, 0)
            if (axisLen > 0.0001) {

                axis.x /= axisLen;
                axis.y /= axisLen;
                axis.z /= axisLen;

                // To determine the angle we need to rotate we must first perform dot product calculation between the normalized vectors
                const dot = up.x * bale.normal.x + up.y * bale.normal.y + up.z * bale.normal.z;

                // Then derive the angle from arccos
                const angle = Math.acos(dot);

                // Finally we can safely rotate the haybale
                this.scene.rotate(angle, axis.x, axis.y, axis.z);
            }

            // Apply another random rotation around the Y axis
            this.scene.rotate(bale.rotation, 0, 1, 0);
            this.scene.scale(bale.scale, bale.scale, bale.scale);

            this.hayBale.display();
            this.scene.popMatrix();

            // If this instance is the closest haybale to the wagon, it must have a floating arrow pointing towards it
            if (bale == closestBale) {
                
                this.scene.pushMatrix();
    
                // Calculate floating wave frequencies based on time and position along the X-axis
                const t = this.scene.time;
                const bob = Math.sin(t * 3.0 + bale.x) * 2.0;
                
                // Draw higher up above the bale
                this.scene.translate(bale.x, bale.y + bale.scale * 5.0 + bob, bale.z);
                this.scene.scale(30, 30, 30);
                
                // Pass time updates and unique positions to configure the animation
                this.scene.setActiveShaderSimple(this.arrowShader);
                this.arrowShader.setUniformsValues({ uTime: this.scene.time, uOffsetX: bale.x, uBaseColor: [0.85, 0.02, 0.16, 1.0] });
                this.arrow.display();
                this.scene.setActiveShaderSimple(this.scene.defaultShader);
    
                this.scene.popMatrix();

            }

        }
    }
}