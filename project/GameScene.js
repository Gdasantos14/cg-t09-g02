import { CGFscene, CGFcamera, CGFaxis, CGFappearance, CGFtexture, CGFshader } from "../lib/CGF.js";
import { Terrain } from "./environment/Terrain.js";
import { Sky } from "./environment/Sky.js";
import { HeightMap } from "./HeightMap.js";
import { FlowerField } from "./spawners/FlowerField.js";
import { GrassField } from "./spawners/GrassField.js";
import { RockField } from "./spawners/RockField.js";
import { HayField } from "./spawners/HayField.js";
import { Barn } from "./entities/Barn.js";
import { TreeField } from "./spawners/TreeField.js";
import { Wagon } from "./entities/Wagon.js";
import { BaleArea } from "./entities/BaleArea.js";

export class GameScene extends CGFscene {
    constructor() {
        super();

        // State machine follows START -> PLAYING -> GAMEOVER
        this.gameState = 'START';
    }

    init(application) {
        super.init(application);

        this.initCameras();
        this.initLights();

        this.gl.clearColor(0.3, 0.65, 0.85, 1.0);   // Sky-blue similar to sky color
        this.gl.clearDepth(100.0);              
        this.gl.enable(this.gl.DEPTH_TEST);         // Activate depth comparisons
        this.gl.enable(this.gl.CULL_FACE);          // Skip rendering things that face away from the ac
        this.gl.depthFunc(this.gl.LEQUAL);          // Hidden surface removal

        this.enableTextures(true);

        this.heightMap = new HeightMap(this);
        this.sky = new Sky(this);
        this.terrain = new Terrain(this, this.heightMap);
        this.baleArea = new BaleArea(this, 200, -520, -Math.PI/3, 25);
        this.grassField = new GrassField(this, this.heightMap);
        this.flowerField = new FlowerField(this, this.heightMap);
        this.rockField = new RockField(this, this.heightMap, false);
        this.smallRockField = new RockField(this, this.heightMap, true);
        this.hayField = new HayField(this, this.heightMap);
        this.treeField = new TreeField(this, this.heightMap);
        this.barn = new Barn(this);
        this.wagon = new Wagon(this, this.heightMap);

        // Flag determining if camera should track the wagon
        this.cameraAttached = true; 

        this.time = 0.0;
        this.hp = 100.0;
        this.score = 0.0;
        this.balesDelivered = 0;
        this.lastDamage = 0;
        this.damageCooldown = 0;
        this.lastHeal = 0;
        this.gameOver = false;

        this.guiKeys = {};
        this.initKeys();

        // Dictates execution speed of update loop
        this.setUpdatePeriod(50);

        this.initUI();

        // Monitors elements currently colliding so the same collision doesn't cause damage twice
        this.activeCollisions = new Set();

        // Hitbox for barn structure
        this.barnHitbox = [{ x: 200, z: -520, radius: 50.0}];
    }

    initLights() {
        this.lights[0].setPosition(-1740.0, 1000.0, -8.0, 0.0);  // Positioned on the sun position in sky texture
        this.lights[0].setAmbient(0.98, 0.93, 0.65, 1.0);        // Warm yellowish sunlight
        this.lights[0].setDiffuse(0.98, 0.93, 0.65, 1.0);
        this.lights[0].setSpecular(0.2, 0.2, 0.2, 1.0);
        this.lights[0].enable();
        this.lights[0].update();
    }

    initCameras() {
        this.camera = new CGFcamera(0.4, 0.1, 5000, vec3.fromValues(50, 500, 200), vec3.fromValues(0, 40, 0));
    }

    /**
     * Tracks which keys are currently pressed by updating a lookup table on keydown/keyup events
     */
    initKeys() {
        this.guiKeys = {};

        document.addEventListener("keydown", (event) => {
            this.guiKeys[event.key.toUpperCase()] = true;
        });

        document.addEventListener("keyup", (event) => {
            this.guiKeys[event.key.toUpperCase()] = false;
        });
    }

    /**
     * Initializes the menu UI and binds button actions to game state transitions
     */
    initUI() {
        this.startScreen = document.getElementById('start-screen');
        this.gameOverScreen = document.getElementById('game-over-screen');
        this.finalScoreDisplay = document.getElementById('final-score-display');

        document.getElementById('start-btn').addEventListener('click', () => {
            // From main menu, start a new game
            this.gameState = 'PLAYING';
            this.startScreen.classList.add('hidden');
        });

        document.getElementById('restart-btn').addEventListener('click', () => {
            // Reset game state after game over
            this.resetGame();
            this.gameState = 'PLAYING';
            this.gameOverScreen.classList.add('hidden');
        })
    }

    /**
     * Sets the default material properties used by the scene
     */
    setDefaultAppearance() {
        this.setAmbient(0.22, 0.62, 0.35, 1.0);
        this.setDiffuse(0.22, 0.62, 0.35, 1.0);
        this.setSpecular(0.1, 0.1, 0.1, 1.0);
        this.setShininess(10.0);
    }

    /**
     * Resets player progress and collision data, and regenerates all dynamic objects
     */
    resetGame() {
        this.time = 0.0;
        this.hp = 100.0;
        this.score = 0.0;
        this.balesDelivered = 0;
        this.lastDamage = 0;
        this.lastHeal = 0;
        this.damageCooldown = 0;
        this.activeCollisions.clear();
        this.cameraAttached = true;

        this.flowerField.reset();
        this.treeField.reset();
        this.rockField.reset();
        this.smallRockField.reset();
        this.hayField.reset();
        this.wagon.reset();
    }

    /**
     * Updates the game state every frame
     * Handles player movement, collisions, camera updates, hay bale interactions, health changes, and game-over logic
     */
    update(t) {
        // Skip updates while in menus
        if (this.gameState != 'PLAYING') {
            this.lastTime = t;
            return;
        }

        // Compute frame delta time
        if (this.lastTime === undefined) this.lastTime = t;
        let dt = (t - this.lastTime) / 1000.0;
        this.lastTime = t;

        // Advance shader animation time at half real-world speed
        // Used for calmer animations
        this.time += dt * 0.5;

        // Passive health drain and score increase
        if (this.damageCooldown > 0) {
            this.damageCooldown -= dt;
        }
        this.hp -= dt;
        this.score += dt;

        // Update wagon movement
        this.wagon.update(dt, this.guiKeys);

        // Tracks all collision zones touched during this update
        // Used later to detect when the wagon enters a zone for the first time
        const currentFrameCollisions = new Set();

        // Keep the wagon inside the playable area
        // The sky dome radius is used as the world boundary, with a small safety margin
        const margin = 20;

        // Distance from the wagon to the center of the dome (0, 0)
        let wagonDist = Math.sqrt(this.wagon.x *this.wagon.x + this.wagon.z * this.wagon.z);

        if (wagonDist > this.sky.radius - margin) {
            // Project the wagon back onto the boundary circle preserving its direction while clamping its distance
            const clampScale = (this.sky.radius - margin) / wagonDist;
            this.wagon.x *= clampScale;
            this.wagon.z *= clampScale;

            // Slightly reduce speed to simulate impact
            this.wagon.speed *= 0.9;

            currentFrameCollisions.add('MapEdgeArea');

            // Apply damage only when entering the boundary, not every frame while remaining in contact with it
            if(!this.activeCollisions.has('MapEdgeArea')) {
                if (this.damageCooldown <= 0) {
                    const damageAmount = Math.random() * 10 + 5;
                    this.hp -= damageAmount;
                    this.lastDamage = Math.round(damageAmount);
                    this.damageCooldown = 1.5;
                }
            }
        }

        // Checks whether the wagon is inside the bale delivery area
        this.baleArea.checkWagon(this.wagon.x, this.wagon.z);

        /**
         * Resolves collisions between the wagon and circular obstacles.
         *
         * The wagon is approximated as an oriented rectangle (OBB) and each obstacle as a circle. 
         * Obstacles are transformed into the wagon's local coordinate system, allowing the collision test 
         * to be performed as a simple rectangle-vs-circle intersection.
         *
         * When a collision occurs, the wagon is pushed out of the obstacle, slowed down, and may receive damage.
         */
        const obstacleCollisions = (obstaclesArray, radiusMultiplier, groupId) => {
            const halfW = Wagon.HITBOX_WIDTH / 2.0;
            const halfL = Wagon.HITBOX_LENGTH / 2.0;

            // Move the collision box slightly forward so it covers both the wagon and the horses
            const cx = this.wagon.x + Math.sin(this.wagon.heading) * 15.0;
            const cz = this.wagon.z + Math.cos(this.wagon.heading) * 15.0;

            // Local coordinate system of the wagon
            const fwdX = Math.sin(this.wagon.heading);
            const fwdZ = Math.cos(this.wagon.heading);
            const rightX = Math.cos(this.wagon.heading);
            const rightZ = -Math.sin(this.wagon.heading);

            for (let obj of obstaclesArray) {
                const objRadius = obj.radius !== undefined ? obj.radius : (obj.scale * radiusMultiplier);

                // Vector from wagon center to obstacle center
                const dx = obj.x - cx;
                const dz = obj.z - cz;
                
                // Express the obstacle position in wagon-local coordinates
                // This effectively removes the wagon's rotation so the hitbox can be treated as an axis-aligned rectangle
                const localX = dx * rightX + dz * rightZ;
                const localZ = dx * fwdX + dz * fwdZ;

                // Find the closest point on the wagon's rectangle to the obstacle center
                const closestX = Math.max(-halfW, Math.min(halfW, localX));
                const closestZ = Math.max(-halfL, Math.min(halfL, localZ));

                // Distance from the obstacle center to the closest point on the rectangle
                const diffX = localX - closestX;
                const diffZ = localZ - closestZ;
                const distSq = (diffX * diffX) + (diffZ * diffZ);

                // Collision occurs when this distance is smaller than the obstacle radius
                if (distSq < objRadius * objRadius) {
                    const dist = Math.sqrt(distSq);

                    let pushWorldX, pushWorldZ;

                    // If obstacle center is inside the wagon hitbox, push the wagon backwards to avoid division by 0
                    if (dist < 0.001) {
                        pushWorldX = -fwdX;
                        pushWorldZ = -fwdZ;
                    } 
                    else {
                        // Compute how much the circle overlaps with the rectangle
                        const overlap = (objRadius - dist) + 0.1;

                        // Push along the collision normal to separate objects
                        let pushLocalX = (-diffX / dist) * overlap;
                        let pushLocalZ = (-diffZ / dist) * overlap;

                        // Convert the push vector back into world coordinates
                        pushWorldX = pushLocalX * rightX + pushLocalZ * fwdX;
                        pushWorldZ = pushLocalX * rightZ + pushLocalZ * fwdZ;

                        this.wagon.speed *= 0.7; 

                    }

                    // Apply collision response
                    this.wagon.x += pushWorldX;
                    this.wagon.z += pushWorldZ;

                    this.wagon.speed *= 0.98;

                    if (this.wagon.speed > 15.0) {
                        this.wagon.speed = 15.0;
                    }

                    currentFrameCollisions.add(groupId);

                    if(!this.activeCollisions.has(groupId)) {
                        if (this.damageCooldown <= 0) {
                            const damageAmount = Math.random() * 10 + 5;
                            this.hp -= damageAmount;
                            this.lastDamage = Math.round(damageAmount);
                            this.damageCooldown = 1.5
                        }
                    }
                }
            }
        };

        if(this.rockField.rocks) obstacleCollisions(this.rockField.rocks, 1.2,'BigRocsArea');
        if(this.smallRockField.rocks) obstacleCollisions(this.smallRockField.rocks, 1.0,'SmallRocksArea');
        if(this.treeField.instances) obstacleCollisions(this.treeField.instances, 0.8,'TreeArea');

        obstacleCollisions(this.barnHitbox, 1.0,'BarnArea');
        
        this.activeCollisions = currentFrameCollisions;

        // Toggle between free camera and wagon-follow camera
        if(this.guiKeys['C']) {
            this.cameraAttached = !this.cameraAttached;
            this.guiKeys['C'] = false;
        }

        // Position the camera behind and above the wagon
        if (this.cameraAttached) {
            const wx = this.wagon.x;
            const wz = this.wagon.z;
            const wy = this.heightMap.getHeight(wx, wz);
            
            const fwdX = Math.sin(this.wagon.heading);
            const fwdZ = Math.cos(this.wagon.heading);
            
            const followDistance = 750;
            const heightOffset = 500.0;

            // Place the camera behind the wagon along its heading direction
            this.camera.position[0] = wx - fwdX * followDistance;
            this.camera.position[1] = wy + heightOffset;
            this.camera.position[2] = wz - fwdZ * followDistance;
            
            // Keep the camera focused on the wagon
            this.camera.target[0] = wx;
            this.camera.target[1] = wy + 5.0; 
            this.camera.target[2] = wz;
        }

        // Keep the camera above the terrain and below the sky dome
        const CAMERA_HEIGHT = 5.0;
        const CEILING_HEIGHT = 1300.0;

        const cameraX = this.camera.position[0];
        const oldCameraY = this.camera.position[1];
        const cameraZ = this.camera.position[2];

        // Terrain height at the camera current position
        const terrainHeight = this.heightMap.getHeight(cameraX, cameraZ);
        const groundLimit = terrainHeight + CAMERA_HEIGHT;

        let newCameraY = oldCameraY;

        // Prevent the camera from clipping into the terrain
        if (oldCameraY < groundLimit) {
            newCameraY = groundLimit;
        } 
        // Prevent the camera from leaving the playable sky volume
        else if (oldCameraY > CEILING_HEIGHT) {
            newCameraY = Math.max(CEILING_HEIGHT, groundLimit);
        }

        if (newCameraY !== oldCameraY) {
            // Shifted up or down
            const difference = newCameraY - oldCameraY;

            // Move the camera to the corrected height
            this.camera.position[1] = newCameraY;

            // Shift the target by the same amount to preserve the viewing angle
            // Stops the camera from tilting up or down when going against the hitbox
            this.camera.target[1] += difference;
        }

        // Pick up nearby hay bales
        if (this.guiKeys['P']) {
            // Wagon can carry at most two bales
            if (this.wagon.haybales < 2) {

                for (let bale of this.hayField.instances) {

                    if (!bale.collected) {

                        const dx = this.wagon.x - bale.x;
                        const dz = this.wagon.z - bale.z;
                        const dist = Math.sqrt(dx * dx + dz * dz);

                        // Collect the bale if it is within pickup range
                        if (dist <= Wagon.PICKUP_RADIUS) {
                            bale.collected = true;
                            this.wagon.haybales++;

                            // Prevent repeated pickups from a single key press
                            this.guiKeys['P'] = false;
                            break;
                        }
                    }
                }
            }
        }

        // Deliver carried hay bales at the barn area
        if (this.guiKeys['L']) {

            let numBales = this.wagon.haybales;

            if (this.wagon.haybales > 0 && this.baleArea.isOccupied) {

                const healAmount = 5 * numBales;

                // Restore health and update statistics
                this.hp += healAmount;
                this.lastHeal = healAmount;
                this.balesDelivered += numBales;

                // Empty the wagon after delivery
                this.wagon.haybales = 0; 

                // Prevent repeated deliveries from a single key press
                this.guiKeys['L'] = false; 

                // Respawn collected bales
                this.hayField.respawnCollected();
            }
        }

        // End the game when health reaches zero
        if (this.hp <= 0) {
            this.hp = 0;
            this.gameState = 'GAMEOVER';

            this.finalScoreDisplay.innerText = `Score: ${Math.floor(this.score)} seconds`;

            this.gameOverScreen.classList.remove('hidden');
        }
    }

    display() {
        // Clear the frame and depth buffers before drawing a new frame
        this.gl.viewport(0, 0, this.gl.canvas.width, this.gl.canvas.height);
        this.gl.clear(this.gl.COLOR_BUFFER_BIT | this.gl.DEPTH_BUFFER_BIT);

         // Update camera and lighting
        this.updateProjectionMatrix();
        this.loadIdentity();
        this.applyViewMatrix();
        this.lights[0].update();

        // Draw environment
        this.sky.display();
        this.terrain.display();
        
        // Draw barn with its world transform
        this.pushMatrix();
        this.translate(200, 0, -520);
        this.rotate(-Math.PI/3, 0, 1, 0);
        this.scale(25, 25, 25);
        this.barn.display();
        this.popMatrix();

        // Draw obstacles and vegetation
        this.rockField.display();
        this.smallRockField.display();
        this.treeField.display();
        this.flowerField.display();
        this.grassField.display();
        
        // Draw gameplay objects
        this.baleArea.display();
        this.wagon.display();
        this.hayField.display(this.wagon.x, this.wagon.z);
    }
    
}