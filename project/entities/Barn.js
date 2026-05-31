import { CGFobject, CGFappearance, CGFtexture } from "../../lib/CGF.js";
import { Cube } from "../primitives/Cube.js";
import { CubeQuad } from "../primitives/CubeQuad.js";
import { Triangle } from "../primitives/Triangle.js";
import { GeometryBatch } from "../batches/GeometryBatch.js";

// === CPU HELPERS FOR MATRIX MATH ===
// Because of the relatively complex geometry of the barn, we batch all its geometry into a single buffer
// to purposely draw it in very few GPU calls. However, this requires applying the transformations directly
// for every vertex before baking it into the batch.
function tScale(v, sx, sy, sz) {
    return [v[0]*sx, v[1]*sy, v[2]*sz];
}

function tAdd(v, tx, ty, tz) {
    return [v[0]+tx, v[1]+ty, v[2]+tz];
}

function tRotateY(v, c, s) {
    return [v[0]*c + v[2]*s, v[1], -v[0]*s + v[2]*c];
}

function tRotateZ(v, c, s) {
    return [v[0]*c - v[1]*s, v[0]*s + v[1]*c, v[2]];
}

function tNorm(v) {
    const len = Math.sqrt(v[0]*v[0] + v[1]*v[1] + v[2]*v[2]);
    // len > 1e-6 acts as a threshold to prevent dividing by 0 (or very close to 0)
    return len > 1e-6 ? [v[0]/len, v[1]/len, v[2]/len] : [0, 1, 0];
}

/**
 * Barn entity class
 * Draws a barn on the scene with complex geometry and textures, that will be used as one
 * of the main entities in the scene and an anchor for the bale delivery area.
 */
export class Barn extends CGFobject {

    static DROP_RADIUS = 60.0;
    static DROP_CENTER_X = 0.0;
    static DROP_CENTER_Z = 60.0 + Barn.DROP_RADIUS;

    constructor(scene) {
        super(scene);

        this.frontWallTex = new CGFtexture(scene, "textures/basic_wall.png");
        this.sideWallTex = new CGFtexture(scene, "textures/window_wall.png");
        this.roofTex = new CGFtexture(scene, "textures/wood.png");
        
        // The base structure uses a CubeQuad that we'll render normally
        this.wall = new CubeQuad(scene, this.frontWallTex, this.frontWallTex, this.sideWallTex, this.frontWallTex, this.sideWallTex, null);

        this.gable = new Triangle(scene);
        this.cube = new Cube(scene);

        this.initMaterials();

        // The rest of the objects are baked into batches, separated based on material
        this.gableBatch = new GeometryBatch(scene);
        this.roofBatch = new GeometryBatch(scene);
        this.beamBatch = new GeometryBatch(scene);

        this._generate();

        this.gableBatch.buildBuffers();
        this.roofBatch.buildBuffers();
        this.beamBatch.buildBuffers();
    }

    initMaterials() {

        this.wallMaterial = new CGFappearance(this.scene);
        this.wallMaterial.setAmbient(1.0, 1.0, 1.0, 1.0);
        this.wallMaterial.setDiffuse(1.0, 1.0, 1.0, 1.0);
        this.wallMaterial.setSpecular(0.1, 0.1, 0.1, 1.0);
        this.wallMaterial.setShininess(10.0);
        this.wallMaterial.setTexture(this.frontWallTex);
        this.wallMaterial.setTextureWrap("REPEAT", "REPEAT");

        this.roofMaterial = new CGFappearance(this.scene);
        this.roofMaterial.setAmbient(0.8, 0.8, 0.8, 1.0);
        this.roofMaterial.setDiffuse(0.8, 0.8, 0.8, 1.0);
        this.roofMaterial.setSpecular(0.1, 0.1, 0.1, 1.0);
        this.roofMaterial.setShininess(10.0);
        this.roofMaterial.setTexture(this.roofTex);
        this.roofMaterial.setTextureWrap("REPEAT", "REPEAT");

        this.beamMaterial = new CGFappearance(this.scene);
        this.beamMaterial.setAmbient(0.2, 0.15, 0.1, 1.0);
        this.beamMaterial.setDiffuse(0.2, 0.15, 0.1, 1.0);
        this.beamMaterial.setSpecular(0.05, 0.05, 0.05, 1.0);
        this.beamMaterial.setShininess(10.0);
    }


    /**
     * Bakes a basic geometry into the massive batch array. It runs a custom transformation function
     * (transformFn) to scale, rotate, and translate the vertex into its final world position before
     * saving it.
     */
    _bakeGeo(batch, geoObj, transformFn) {
        // Offset for indices, since we are appending to an already populated array
        const base = batch.vertices.length / 3;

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
                uvs[k*2], uvs[k*2+1]
            );
        }

        // Add the indices, shifted by however many vertices are already in the batch
        for (let i = 0; i < idx.length; i++) {
            batch.indices.push(base + idx[i]);
        }
    }

    _generate() {

        // === FRONT GABLE ===
        // Used to cover the hole between the walls and the roof
        this._bakeGeo(this.gableBatch, this.gable, (vtx, nrm) => {
            let p = tScale(vtx, 3, 1.5, 1);
            p = tAdd(p, 0, 1.9, 2);
            return { pos: p, nor: nrm };
        });

        // === BACK GABLE ===
        this._bakeGeo(this.gableBatch, this.gable, (vtx, nrm) => {
            let p = tRotateY(vtx, -1, 0);
            p = tScale(p, 3, 1.5, 1);
            p = tAdd(p, 0, 1.9, -2);

            let n = tRotateY(nrm, -1, 0);

            return { pos: p, nor: tNorm(n) };
        });

        // Pre-calculating a 45-degree rotation for the roof
        const cosPi4 = Math.cos(-Math.PI/4);
        const sinPi4 = Math.sin(-Math.PI/4);

        // === LEFT ROOF ===
        this._bakeGeo(this.roofBatch, this.cube, (vtx, nrm) => {
            let p = tScale(vtx, 2.9, 0.15, 4.5);
            p = tRotateZ(p, cosPi4, sinPi4);
            p = tAdd(p, 1, 2.5, 0);
            p = tRotateY(p, -1, 0);

            let n = tRotateZ(nrm, cosPi4, sinPi4);
            n = tRotateY(n, -1, 0);
            
            return { pos: p, nor: tNorm(n) };
        });

        // === RIGHT ROOF ===
        this._bakeGeo(this.roofBatch, this.cube, (vtx, nrm) => {
            let p = tScale(vtx, 2.9, 0.15, 4.5);
            p = tRotateZ(p, cosPi4, sinPi4);
            p = tAdd(p, 1, 2.5, 0);

            let n = tRotateZ(nrm, cosPi4, sinPi4);

            return { pos: p, nor: tNorm(n) };
        });

        // === DOORS ===
        // A helper to bake the door panels and beams
        const bakeDoorPart = (batch, sx, sy, sz, tx, ty, tz, doorSideOffset) => {
            this._bakeGeo(batch, this.cube, (vtx, nrm) => {
                let p = tScale(vtx, sx, sy, sz);        // Part scale
                p = tAdd(p, tx, ty, tz);                // Part translation
                p = tAdd(p, doorSideOffset, 0, 0);      // Left or Right offset
                p = tScale(p, 0.4, 0.4, 1);             // Global door scale
                p = tAdd(p, 0, 0.8, 2.05);              // Global door position
                
                return { pos: p, nor: nrm };
            });
        };

        // Bake the doors
        bakeDoorPart(this.roofBatch, 2, 4, 0.1, 0, 0, 0, -1);
        bakeDoorPart(this.roofBatch, 2, 4, 0.1, 0, 0, 0, 1);

        // Door frame configurations
        const frameDefs = [
            [0.2, 4, 0.1, -0.9, 0, 0.1],
            [0.2, 4, 0.1, 0.9, 0, 0.1],
            [1.6, 0.2, 0.1, 0, 1.9, 0.1],
            [1.6, 0.2, 0.1, 0, -1.9, 0.1]
        ];

        // Bake frame onto both the left (-1) and right (1) doors
        for (let sideOffset of [-1, 1]) {
            for (let def of frameDefs) {
                bakeDoorPart(this.beamBatch, def[0], def[1], def[2], def[3], def[4], def[5], sideOffset);
            }
        }

        // Bake the barn door diagonal beam
        this._bakeGeo(this.beamBatch, this.cube, (vtx, nrm) => {
            let p = tScale(vtx, 5, 0.5, 0.2);
            p = tRotateZ(p, cosPi4, sinPi4);
            p = tScale(p, 0.4, 0.4, 1);
            p = tAdd(p, 0, 0.8, 2.05);

            let n = tRotateZ(nrm, cosPi4, sinPi4);

            return { pos: p, nor: tNorm(n) };
        });

        // === BEAMS ===

        // Corner pillars for the main barn structure
        let beamPositions = [
            [-1.55, 0.9, 2.05], 
            [1.55, 0.9, 2.05],
            [-1.55, 0.9, -2.05], 
            [1.55, 0.9, -2.05]
        ];

        for (let pos of beamPositions) {
            this._bakeGeo(this.beamBatch, this.cube, (vtx, nrm) => {
                let p = tScale(vtx, 0.2, 1.95, 0.2);
                p = tAdd(p, pos[0], pos[1], pos[2]);

                return { pos: p, nor: nrm };
            });
        }
    }

    display() {

        // Draw wall box dynamically
        this.scene.pushMatrix();
        this.wallMaterial.apply();
        this.scene.translate(0, 1, 0);
        this.scene.scale(3, 2, 4);
        this.wall.display();
        this.scene.popMatrix();

        // Draw the rest of the geometry using just 3 draw calls
        this.wallMaterial.apply();
        this.gableBatch.display();

        this.roofMaterial.apply();
        this.roofBatch.display();

        this.beamMaterial.apply();
        this.beamBatch.display();
    }
}