import { CGFobject, CGFappearance, CGFtexture } from "../../lib/CGF.js";
import { CGFobjModel } from "../../lib/extra/CGFobjModel.js";
import { Wheel } from "./Wheel.js";
import { Cube } from "../primitives/Cube.js";
import { HalfCylinder } from "../primitives/HalfCylinder.js";
import { HayBale } from "./HayBale.js";
import { Cylinder } from "../primitives/Cylinder.js";

/**
 * The player-controlled Wagon entity
 * Handles its own physics, terrain alignment, and hierarchical rendering
 */
export class Wagon extends CGFobject {

    // === DIMENSIONS CONFIGURATIONS ===
    static BED_LENGTH = 40.0;   
    static BED_WIDTH = 20.0;
    static BED_HEIGHT = 1.0;
    static WALL_HEIGHT = 6.0;

    static WHEEL_RADIUS_FRONT = 5.5;
    static WHEEL_RADIUS_REAR  = 6.5;
    static WHEEL_WIDTH = 1.8;

    static AXLE_OFFSET_FRONT = -Wagon.BED_LENGTH * 0.30; // Z offset from bed centre
    static AXLE_OFFSET_REAR = Wagon.BED_LENGTH * 0.35;

    // Vertical offset from wagon body origin to wheel center
    // Chosen so wheels partially overlap wagon body visually
    // For our wagon body, y=0 is roughly the floor of the wagon bed
    // First, we move down the thickness of the wagon's floor
    // Then we push the axle down a bit forther so the wheels have a little bit of room, but still overlap the wagon a bit
    static AXLE_Y = -(Wagon.BED_HEIGHT + Wagon.WHEEL_RADIUS_FRONT * 0.5);

    static COVER_LENGTH = Wagon.BED_LENGTH * 0.5; // cover only half of the wagon

    // === PHYSICS CONTROL ===
    static MAX_SPEED = 75.0;                // units / sec
    static ACCELERATION = 35.0;             // units / sec²
    static BRAKE_DECEL = 50.0;              // units / sec²  (S key)
    static FRICTION_DECEL = 15.;            // natural slow-down
    static MAX_STEER_ANGLE = Math.PI / 5;   // Max turning angle of front wheels
    static STEER_SPEED = Math.PI / 1.8;     // How quickly wheels reach angle, rad / sec

    // === COLLISIONS ===
    static PICKUP_RADIUS = 50.0;            // How close to the center of the haybale to be able to pick it up
    static HITBOX_WIDTH = 24.0;
    static HITBOX_LENGTH = 70.0;

    constructor(scene, heightMap) {
        super(scene);

        this.heightMap = heightMap;

        // === BED GEOMETRY ===
        // Requires the instantiation of 3 cubes so we can control how many times the texture 
        // repeats along the different dimensions
        this.bedFloor = new Cube(scene, 0.5, 1, Wagon.BED_LENGTH/5);
        this.bedSide  = new Cube(scene, 1, Wagon.WALL_HEIGHT/10, Wagon.BED_LENGTH/10);
        this.bedEnd   = new Cube(scene, Wagon.BED_WIDTH/10, Wagon.WALL_HEIGHT/10, 1);

        // === COVER GEOMETRY ===
        this.wagonCover = new HalfCylinder(scene, 1.0, 1.0, 8, 8);

        // === FRONT TONGUE GEOMETRY ===
        this.tongue = new Cube(scene);

        // === WHEELS AND WHEEL AXLES GEOMETRY ===
        this.wheelFL = new Wheel(scene, Wagon.WHEEL_RADIUS_FRONT, Wagon.WHEEL_WIDTH);
        this.wheelFR = new Wheel(scene, Wagon.WHEEL_RADIUS_FRONT, Wagon.WHEEL_WIDTH);
        this.wheelRL = new Wheel(scene, Wagon.WHEEL_RADIUS_REAR, Wagon.WHEEL_WIDTH);
        this.wheelRR = new Wheel(scene, Wagon.WHEEL_RADIUS_REAR, Wagon.WHEEL_WIDTH);
        this.axle = new Cylinder(scene, 0.5, Wagon.BED_WIDTH, 4, 1);

        // === HAYBALE ON WAGON GEOMETRY ===
        this.localBale = new HayBale(scene);

        // === HORSE MODEL ===
        this.horse = new CGFobjModel(scene, "models/horse.obj");
        
        this.initMaterials();
        this.reset();
    }

    initMaterials() {
        this.woodTexture = new CGFtexture(this.scene, "textures/wood.png");

        this.woodMaterial = new CGFappearance(this.scene);
        this.woodMaterial.setAmbient(0.9, 0.9, 0.9, 1.0);
        this.woodMaterial.setDiffuse(0.9, 0.9, 0.9, 1.0);
        this.woodMaterial.setSpecular(0.08, 0.06, 0.03, 1.0);
        this.woodMaterial.setShininess(6.0);
        this.woodMaterial.setTexture(this.woodTexture);
        this.woodMaterial.setTextureWrap("REPEAT", "REPEAT");

        this.darkWoodMaterial = new CGFappearance(this.scene);
        this.darkWoodMaterial.setAmbient(0.2, 0.15, 0.1, 1.0);
        this.darkWoodMaterial.setDiffuse(0.2, 0.15, 0.1, 1.0);
        this.darkWoodMaterial.setSpecular(0.05, 0.05, 0.05, 1.0);
        this.darkWoodMaterial.setShininess(3.0);

        this.clothTexture = new CGFtexture(this.scene, "textures/fabric.png");
        this.clothMaterial = new CGFappearance(this.scene);
        this.clothMaterial.setAmbient(0.5, 0.5, 0.5, 1.0);
        this.clothMaterial.setDiffuse(0.5, 0.5, 0.5, 1.0);
        this.clothMaterial.setSpecular(0.05, 0.05, 0.05, 1.0);
        this.clothMaterial.setShininess(4.0);
        this.clothMaterial.setTexture(this.clothTexture);
        this.clothMaterial.setTextureWrap("REPEAT", "REPEAT");

        this.horseMaterial = new CGFappearance(this.scene);
        this.horseMaterial.setAmbient(0.20, 0.12, 0.06, 1.0);
        this.horseMaterial.setDiffuse(0.20, 0.10, 0.05, 1.0);
        this.horseMaterial.setSpecular(0.1, 0.1, 0.1, 1.0);
        this.horseMaterial.setShininess(5.0);
    }

    reset() {
        this.x = 0;
        this.y = 0;
        this.z = 0;

        this.heading = Math.PI;   // radians, wagon faces −Z at heading=0

        this.speed = 0;           // units / sec
        this.steerAngle = 0;      // current front-wheel steering angle

        this.frontWheelRoll = 0;  // cumulative roll for front wheels
        this.rearWheelRoll  = 0;

        this.pitch = 0;
        this.roll = 0;

        this.horseAnimTime = 0;
        this.haybales = 0;
    }

    /**
     * Called every frame to calculate physics and wagon position and animation
     */
    update(dt, keys) {

        // === STEERING WHEELS ===
        if (keys['A']) {
            this.steerAngle = Math.min(Wagon.MAX_STEER_ANGLE, this.steerAngle + Wagon.STEER_SPEED * dt);
        } 
        else if (keys['D']) {
            this.steerAngle = Math.max(-Wagon.MAX_STEER_ANGLE, this.steerAngle - Wagon.STEER_SPEED * dt);
        }  
        else {
            // Auto center the steering wheel if no keys are pressed
            const centre = Wagon.STEER_SPEED * dt;
            if (Math.abs(this.steerAngle) < centre) {
                this.steerAngle = 0;
            } 
            else {
                this.steerAngle -= Math.sign(this.steerAngle) * centre;
            } 
        }

        // === ACCELERATION ===
        if (keys['W']) {
            this.speed = Math.min(Wagon.MAX_SPEED, this.speed + Wagon.ACCELERATION * dt);
        } 
        else if (keys['S']) {
            this.speed = Math.max(0, this.speed - Wagon.BRAKE_DECEL * dt);
        } 
        else {
            this.speed = Math.max(0, this.speed - Wagon.FRICTION_DECEL * dt);
        }

        // === TURNING WAGON ===

        // To simplify the physics, we treat the wagon as if it had the behavior of a bicycle
        // First, we determine the distance between the front and rear axles
        const wheelbase = Wagon.BED_LENGTH * 0.65;
        
        // Next, we calculate the angular velocity
        // When we turn the wagon, if we extended the front and rear axles, they would intersect in the
        // center of rotation. The distance from the rear axle to that center point is the turning radius.
        // Basic trigonometry shows that the tan(steerAngle) = wheelBase/radius
        // Angular velocity physics equation says omega = velocity/radius
        // By doing basic substitution, we reach the following equation
        const omega = (this.speed * Math.tan(this.steerAngle)) / wheelbase;
        this.heading += omega * dt;

        // === WAGON WORLD POSITION ===
        this.x += Math.sin(this.heading) * this.speed * dt;
        this.z += Math.cos(this.heading) * this.speed * dt;
        this.y = this.heightMap.getHeight(this.x, this.z);

        // === TERRAIN ADAPTATION - PITCH ===
        // Checks the wagon forward by 0.35 and backward by 0.35
        // Not using 0.5 so the wagon doesn't tilt so violently
        const halfBase = Wagon.BED_LENGTH * 0.35;

        const frontX = this.x + Math.sin(this.heading) * halfBase;
        const frontZ = this.z - Math.cos(this.heading) * halfBase;
        const rearX = this.x - Math.sin(this.heading) * halfBase;
        const rearZ = this.z + Math.cos(this.heading) * halfBase;

        const frontY = this.heightMap.getHeight(frontX, frontZ);
        const rearY  = this.heightMap.getHeight(rearX, rearZ);

        // frontY - rearY gives the vertical rise
        // halfBase * 2 gives the horizontal distance between them
        // atan2 calculates the angle between them, the angle the wagon goes upward (or downward)
        this.pitch = Math.atan2(frontY - rearY, halfBase * 2);

        // TERRAIN ADAPTATION - ROLL ===
        // Checks the wagon right by 0.5 and left by 0.5
        // The heading in terms of side makes a 90 degree angle with the front
        const halfWidth = Wagon.BED_WIDTH / 2 ;
        const rightHeading = this.heading + Math.PI / 2;

        const rightX = this.x + Math.sin(rightHeading) * halfWidth;
        const rightZ = this.z - Math.cos(rightHeading) * halfWidth;
        const leftX = this.x - Math.sin(rightHeading) * halfWidth;
        const leftZ = this.z + Math.cos(rightHeading) * halfWidth;

        const rightY = this.heightMap.getHeight(rightX, rightZ);
        const leftY  = this.heightMap.getHeight(leftX, leftZ);

        // rightY - leftY gives the vertical rise
        // halfWidth * 2 gives the horizontal distance between them
        // atan2 calculates the angle between them, the angle the wagon goes sideways
        this.roll = Math.atan2(rightY - leftY, halfWidth * 2);

        // === WHEEL ROTATING === 
        // Velocity formula says velocity = radius * angularVelocity
        // Also says velocity = distance/time
        // Angular velocity is angle/time
        // If we substitute in the formulas we get that the angle of rotation is equal to distance/radius
        const distanceMoved = this.speed * dt;
        this.frontWheelRoll += distanceMoved / Wagon.WHEEL_RADIUS_FRONT;
        this.rearWheelRoll += distanceMoved / Wagon.WHEEL_RADIUS_REAR;

        // === HORSE ANIMATION ===
        this.horseAnimTime += dt * (0.5 + this.speed * 0.05);
    }

    // === HELPER TO PLACE WHEELS ===
    _displayWheel(wheel, xOffset, yOffset, zOffset, roll) {
        this.scene.pushMatrix();
        this.scene.translate(xOffset, yOffset, zOffset);
        this.scene.rotate(Math.PI / 2, 0, 0, 1);
        wheel.display(roll);        // Pass the roll angle into the wheel so it spins
        this.scene.popMatrix();
    }

    // === HELPER FOR DISPLAYING THE FLOOR AS PLANKS ===
    _displayWoodenFloor(width, height, length) {
        const numPlanks = 5;
        const plankWidth = width / numPlanks;
        const gap = 0.5; 

        for(let i = 0; i < numPlanks; i++) {
            this.scene.pushMatrix();
            
            // Calculate the X position for each plank from left to right
            let xPos = (-width / 2) + (plankWidth / 2) + (i * plankWidth);
            
            this.scene.translate(xPos, 0, 0);
            this.scene.scale(plankWidth - gap, height, length);
            this.bedFloor.display();
            this.scene.popMatrix();
        }
    }

    display() {
        const W = Wagon.BED_WIDTH;
        const L = Wagon.BED_LENGTH;
        const H = Wagon.BED_HEIGHT;
        const WH = Wagon.WALL_HEIGHT;
        const af = Wagon.AXLE_OFFSET_FRONT;
        const ar = Wagon.AXLE_OFFSET_REAR;

        // === GLOBAL WAGON TRANSFORMATION ===
        this.scene.pushMatrix();

        // Move to world coordinates
        this.scene.translate(this.x, this.y, this.z);
        // Face the correct direction
        this.scene.rotate(Math.PI, 0, 1, 0);
        this.scene.rotate(this.heading, 0, 1, 0);
        // Align with the ground terrain
        this.scene.rotate(this.pitch, 1, 0, 0); 
        this.scene.rotate(-this.roll, 0, 0, 1);

        // Lift wagon so wheels sit on the ground
        const groundY = -Wagon.AXLE_Y + Wagon.WHEEL_RADIUS_REAR;
        this.scene.translate(0, groundY, 0);

        // === BED FLOOR ===
        this.woodMaterial.apply();
        this.scene.pushMatrix();
        this._displayWoodenFloor(W, H, L); 
        this.scene.popMatrix();

        // === SIDE WALLS ===
        const wallThickness = 1.0;

        // Left
        this.scene.pushMatrix();
        this.scene.translate(-W / 2 + wallThickness / 2, H / 2 + WH / 2, 0);
        this.scene.scale(wallThickness, WH, L);
        this.bedSide.display();
        this.scene.popMatrix();

        // Right
        this.scene.pushMatrix();
        this.scene.translate(W / 2 - wallThickness / 2, H / 2 + WH / 2, 0);
        this.scene.scale(wallThickness, WH, L);
        this.bedSide.display();
        this.scene.popMatrix();

        // Front
        this.scene.pushMatrix();
        this.scene.translate(0, H / 2 + WH / 2, -L / 2 + wallThickness / 2);
        this.scene.scale(W-(2*wallThickness), WH, wallThickness);
        this.bedEnd.display();
        this.scene.popMatrix();

        // Back
        this.scene.pushMatrix();
        this.scene.translate(0, H / 2 + WH / 2, L / 2 - wallThickness / 2);
        this.scene.scale(W-(2*wallThickness), WH, wallThickness);
        this.bedEnd.display();
        this.scene.popMatrix();

        // === CLOTH COVER ===
        this.clothMaterial.apply();
        const coverL = Wagon.COVER_LENGTH;

        this.scene.pushMatrix();
        this.scene.translate(0, WH + H / 2, coverL);
        this.scene.rotate(-Math.PI / 2, 1, 0, 0);
        this.scene.scale(W / 2, coverL, W * 0.8);
        this.wagonCover.display();
        this.scene.popMatrix();

        // === DYNAMIC HAY BALES ===
        // Renders haybales depending on how many the wagon has picked up
        for (let i = 0; i < this.haybales; i++) {
            this.scene.pushMatrix();

            let zOffset = 0;
            if (i == 0) {
                zOffset = L * 0.2;
            }
            else {
                zOffset = -L * 0.2;
            }
            this.scene.translate(0, H + 4, zOffset);
            this.scene.scale(8,8,8);
            this.localBale.display();
            this.scene.popMatrix();
        }
        
        // Calculate the drop needed for the smaller front wheels to touch the ground
        const axleYRear = Wagon.AXLE_Y;
        const axleYFront = Wagon.AXLE_Y - (Wagon.WHEEL_RADIUS_REAR - Wagon.WHEEL_RADIUS_FRONT);
        
        // === FRONT AXLE GROUP ===
        this.scene.pushMatrix();
        
        // Pivot around the front axle point based on the steering angle
        this.scene.translate(0, axleYFront, af);
        this.scene.rotate(this.steerAngle, 0, 1, 0);
        this.scene.translate(0, -axleYFront, -af);

        // Draw front axle
        this.scene.pushMatrix();
        this.scene.translate(-W/2, axleYFront, af);
        this.scene.rotate(-Math.PI/2, 0, 0, 1);
        this.darkWoodMaterial.apply();
        this.axle.display();
        this.scene.popMatrix();
        
        // === TONGUE ===
        this.woodMaterial.apply();
        this.scene.pushMatrix();
        this.scene.translate(0, H * 0.35, -L / 2);
        this.scene.rotate(-Math.PI / 20, 1, 0, 0);
        this.scene.translate(0, 0, -1.2);
        this.scene.scale(1.2, 1.2, 24.0);
        this.tongue.display();
        this.scene.popMatrix();

        // === PROCEDURAL HORSE ANIMATION ===
        // Uses sine and cosine waves combined with the current speed
        const moveFactor = Math.min(1.0, this.speed / 20.0);

        // Moves horse up and down
        const horseBob = Math.sin(this.horseAnimTime * 6) * 0.4 * moveFactor;

        // Tilts the horse in sync with the vertical movement
        // left and right horse tilt the same angle together either outward or inward
        const horseTilt = Math.sin(this.horseAnimTime * 6) * 0.04 * moveFactor;

        // Horses move left or right together, either outward or inward
        const horseSway = Math.cos(this.horseAnimTime * 3) * 0.25 * moveFactor;

        // === LEFT HORSE ===
        this.scene.pushMatrix();
        this.scene.translate(-4.0 + horseSway, -2 * Wagon.WHEEL_RADIUS_FRONT + 0.08 + horseBob, - L / 2 - 15);
        this.scene.rotate(horseTilt, 1, 0, 0);
        this.scene.rotate(Math.PI, 0, 1, 0);
        this.scene.rotate(-Math.PI / 2, 1, 0, 0);
        this.scene.scale(0.015, 0.015, 0.015);
        this.horseMaterial.apply();
        this.horse.display();
        this.scene.popMatrix();

        // === RIGHT HORSE ===
        this.scene.pushMatrix();
        this.scene.translate(4.0 - horseSway, -2 * Wagon.WHEEL_RADIUS_FRONT + 0.08 - horseBob, -L / 2 - 15);
        this.scene.rotate(-horseTilt, 1, 0, 0);
        this.scene.rotate(Math.PI, 0, 1, 0);
        this.scene.rotate(-Math.PI / 2, 1, 0, 0);
        this.scene.scale(0.015, 0.015, 0.015);
        this.horseMaterial.apply();
        this.horse.display();
        this.scene.popMatrix();
        
        // Left front wheel
        this._displayWheel(this.wheelFL, -W/2, axleYFront, af, this.frontWheelRoll);
        
        // Right front wheel
        this._displayWheel(this.wheelFR, W/2, axleYFront, af, this.frontWheelRoll);
        
        this.scene.popMatrix();

        // === REAR AXLE GROUP (fixed) ===
        // Axle
        this.scene.pushMatrix();
        this.scene.translate(-W/2, axleYRear, ar);
        this.scene.rotate(-Math.PI/2, 0, 0, 1);
        this.darkWoodMaterial.apply();
        this.axle.display();
        this.scene.popMatrix();

        // Left back wheel
        this._displayWheel(this.wheelRL, -W/2, axleYRear, ar, this.rearWheelRoll);
        
        // Right back wheel
        this._displayWheel(this.wheelRR, W/2, axleYRear, ar, this.rearWheelRoll);

        this.scene.popMatrix(); // End world transform
    }
}