/**
 * Procedural Terrain Height
 * Generates a 512x512 heightmap using multi-octave noise (Fractal Brownian Motion)
 * It uploads data to WebGL for vertex displacement in terrain and computes exact 
 * elevations on the CPU for alignment of other entities in the scenery
 */
export class HeightMap {
    constructor(scene) {
        this.scene = scene;
        this.size = 512;       // Resolution of the heightmap grid
        this._generate();
        this._uploadTexture();
    }

    /**
     * Pseudo-random hash function
     * Takes 2D coordinates and maps them deterministically to a value in range [0.0, 1.0]
     * This acts as a reproducible noise function used for consistency between CPU and GPU shaders
     */
    _random(x, y) {
        const s = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453123;
        return s - Math.floor(s);
    }

    /**
     * 2D value noise
     * Samples the 4 integer grid corners surrounding a point, hashes their values,
     * and smoothly blends them using a cubic Hermite interpolation
     */
    _noise(x, y) {
        const ix = Math.floor(x);
        const iy = Math.floor(y);
        const fx = x - ix;
        const fy = y - iy;

        // Fetch random height hashes for the 4 surrounding grid corners
        const a  = this._random(ix, iy);
        const b  = this._random(ix + 1, iy);
        const c  = this._random(ix, iy + 1);
        const d  = this._random(ix + 1, iy + 1);

        // Hermite interpolation formula: 3f^2 - 2f^3
        // Smooths out linear interpolation boundaries to prevent artificial harsh lines
        const ux = fx * fx * (3.0 - 2.0 * fx);
        const uy = fy * fy * (3.0 - 2.0 * fy);

        // Perform bilinear interpolation mixing all 4 cell corners together
        const bottom = a + (b - a) * ux;
        const top = c + (d - c) * ux;
        const result = bottom + (top - bottom) * uy;

        return result;
    }

    /**
     * Fractal Brownian Motion generator (fBM)
     * Combines multiple sequential layers (octaves) of noise together to construct natural patterns
     * Each iteration doubles the frequency and halves the visual weight
     * This imitates nature by layering large smooth shapes and then adding detail step by step
     */
    _fbm(x, y) {
        let value = 0;
        let amplitude = 0.5;

        for (let i = 0; i < 4; i++) {
            value += amplitude * this._noise(x, y);
            x *= 2.0; 
            y *= 2.0;
            amplitude *= 0.5;
        }
        return value;
    }

    /**
     * Mathematical smoothstep
     * Smoothly interpolates between edge0 and edge1, clamping limits at 0 and 1
     * Imitates teh smoothstep function used in shaders
     */
    _smoothstep(edge0, edge1, x) {
        let t = (x - edge0) / (edge1 - edge0);

        // Clamp between 0 and 1
        t = Math.max(0.0, Math.min(1.0, t));

        return t * t * (3.0 - 2.0 * t);
    }

    _generate() {
        const N = this.size;

        // High precision 32-bit float array dedicated for the height
        this.floatData = new Float32Array(N * N);

        // 8-bit assigned integer for the GPU texture buffer (RGBA)
        this.pixels = new Uint8Array(N * N * 4);

        for (let row = 0; row < N; row++) {
            for (let col = 0; col < N; col++) {

                // Map row/col indices to range [0.0, 1.0] limited to texture bounds
                const u = col / (N - 1);
                const v = row / (N - 1);
                
                // Remap the coordinates to [-5.0, 5.0]
                // Samples the FBM logic at an ideal frequency
                const nx = (u - 0.5) * 10.0;
                const nz = (v - 0.5) * 10.0;

                const h = this._fbm(nx, nz);
                const hh = h*h;     // Squares the noise to carve deeper valleys and sharper ridges

                // Cache the height for CPU height tracking
                this.floatData[row * N + col] = hh;

                // Scale float range [0.0, 1.0] to byte bounds [0, 155] for heightmap color
                const byte = Math.min(255, Math.max(0, Math.round(hh * 255)));
                const i4 = (row * N + col) * 4;

                // Write identical values for all colors so it is greyscale, full opacity in alpha
                this.pixels[i4] = byte;
                this.pixels[i4 + 1] = byte;
                this.pixels[i4 + 2] = byte;
                this.pixels[i4 + 3] = 255;
            }
        }
    }

    /**
     * Upload generated height map texture to shader
     * Converts the bytes into a functional sampler
     */
    _uploadTexture() {
        const gl = this.scene.gl;
        const N  = this.size;

        this.glTex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, this.glTex);

        // Uploads image data from CPU memory into GPU texture memory
        gl.texImage2D(
            gl.TEXTURE_2D,      // Target texture type
            0,                  // Mipmap level
            gl.RGBA,            // Internal GPU formatting
            N, N,               // Width, height 
            0,                  // Border
            gl.RGBA,            // Format of incoming data
            gl.UNSIGNED_BYTE,   // Data type of each item
            this.pixels         // Source array
        );

        // Controls what happens when the texture is smaller (or bigger) than its size on screen
        // In this case, blends texels together
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

        // Texture wrapping mode
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

        gl.bindTexture(gl.TEXTURE_2D, null);
    }

    /**
     * CPU Elevation Lookup Engine
     * Takes any world coordinate (wx, wz) and determines the exact Y height
     */
    getHeight(wx, wz) {
        const N  = this.size;

        // Reverse the world translation to get the texture coordinates
        // Derived directly from the terrain transform scene.scale(2000, 400, 2000)
        const u  = wx / 2000.0 + 0.5;
        const v  = wz / 2000.0 + 0.5;

        // Convert normalized texture coordinates into exact noise matrix pixel positions
        const px = u * (N - 1);
        const pz = v * (N - 1);

        // Find the row/col indices of this coordinate point on the matrix
        const col = Math.floor(px);
        const row = Math.floor(pz);

        // Isolate fractional offsets deep inside the current pixel cell
        const fx = px - col;
        const fz = pz - row;

        // Strict clamp checks ensuring array borders are never crossed
        const c0 = Math.max(0, Math.min(col, N - 1));
        const c1 = Math.max(0, Math.min(col + 1, N - 1));
        const r0 = Math.max(0, Math.min(row, N - 1));
        const r1 = Math.max(0, Math.min(row + 1, N - 1));

        // Retrieve heights for the four bounding pixels
        const a = this.floatData[r0 * N + c0];
        const b = this.floatData[r0 * N + c1];
        const c = this.floatData[r1 * N + c0];
        const d = this.floatData[r1 * N + c1];

        // Blends the pixels using the fractional offsets
        const i0 = a + (b - a) * fx;
        const i1 = c + (d - c) * fx;
        const hh = i0 + (i1 - i0) * fz;

        // === DYNAMIC ROAD PATH CALCULATION ===
        // The shader flattens the road
        // The CPU must map that curve identically so it gives the correct height result
        // regardless of the previous calculated height map
        const ox = wx / 2000.0;
        const oz = wz / 2000.0;

        // Same road curve as shader
        const pathCenter = Math.sin(oz * 15.0) * 0.05;
        const dist = Math.abs(ox - pathCenter);

        // Same smooth flattening
        const roadMask = this._smoothstep(0.05, 0.15, dist);

        // Flatten the landscape heights down to 0 when very close to path center
        const finalHeight = hh * roadMask;

        // Amplify the final height by the original scale factor used in terrain display and the heightFactor from the shader
        return finalHeight * 0.3 * 400;
    }

    /**
     * HeightMap texture binding helpers for later use in shader
     */

    bind(unit) {
        const gl = this.scene.gl;
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, this.glTex);
    }

    unbind(unit) {
        const gl = this.scene.gl;
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, null);
    }
}
