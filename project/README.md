# CGRA Project - Super Realistic Wagon Game Survival Amazing

**Class Section:** T09-G02

**Group Members:**

* Guilherme Duarte Almeida Santos (up202304836)
* Matilde Araújo Cardoso da Fonseca (up202306990)

---

# Brief Description

The project consists in a 3D WebGL/WebCGF game developed for the Computer Graphics course. The player controls a wagon pulled by horses in a prairie and must survive for as long as possible while managing health and collecting hay bales.

The world contains a terrain full of hills and valleys, vegetation, rocks, flowers, haybales, and a barn. The player loses health over time and by colliding with obstacles such as rocks, trees, the barn, or the map boundaries. To recover health, haybales must be collected and delivered next to the barn, on a designated circular delivery area.

The scene includes dynamic environmental effects such as animated grass and moving clouds, lighting using the Phong illumination model, textured objects, collision detection, and a third-person camera system.

---

# Running the Project

## Requirements

* A modern web browser with WebGL support (Chrome, Firefox, Edge, etc.)
* A local web server

## Launch Instructions

1. Open the root folder. Make sure it includes both `lib` and `project` folder.

2. Start a Live Server. Using VS Code:

* Install the Live Server extension.
* Right-click `index.html` inside `project` folder.
* Select **Open with Live Server**.

---

# Controls

| Key | Action                    |
| --- | ------------------------- |
| W   | Accelerate wagon          |
| S   | Brake wagon               |
| A   | Turn left                 |
| D   | Turn right                |
| P   | Pick up nearby hay bale   |
| L   | Deliver carried hay bales |
| C   | Toggle follow camera      |

---

# Implemented Features

## Environment

**Sky Dome**
- Half-sphere sky dome surrounding the entire scene.
- Procedural animated clouds generated entirely in a custom fragment shader using fractal Brownian motion (fBm) noise.
- Continuous cloud movement.

**Terrain**
- Terrain generated from a procedural heightmap created using fractal Brownian motion (fBm) noise.
- Includes hills and valleys with smooth elevation transitions.
- Terrain geometry is displaced according to heightmap values.
- Terrain textures are blended based on elevation.
- Wavy wagon path in the center.

---

## Vegetation

**Grass and Ground Vegetation**
- Procedurally distributed across the terrain.
- Multiple vegetation types implemented, including grass, ferns, and bushes.
- Wind animation applied through shaders.
- Vegetation type and placement are selected procedurally.

**Flowers**
- Procedurally generated flower patches, based on various randomized parameters.
- Each patch is assigned a dominant color with slight tone variations among individual flowers.

**Trees**
- Two distinct tree species.
- Procedurally generated geometry and appearance.
- Distributed procedurally across the terrain.

---

## Rocks

- Procedurally generated rock formations.
- Surface irregularities generated procedurally.
- Noise-based texture and geometry generation for a natural appearance.

---

## Interactive Elements

**Delivery Zone**
- Interactive drop-off area for hay bales.
- Visual feedback when the wagon enters the delivery area.

**Hay Bales**
- Procedurally distributed along the wagon path.
- Animated floating arrows used as visual indicators of the closest haybale.

---

## Main Entities

**Barn**
- Custom modeled structure with complex geometry.
- Multiple textures and materials.

**Wagon**
- Custom modeled wagon with detailed geometry.
- Animated moving parts.
- Physics-based movement and steering.
- Collision detection against obstacles and scene boundaries.
- Automatic pitch and roll adjustment based on terrain elevation.

---

## Camera System

Two camera modes are available:

**Follow Camera**
- Third-person camera that tracks the wagon.
- Automatically updated position and target according to wagon movement.
- Prevents the camera from going below the terrain or above the sky dome.

**Free Camera**
- Independent camera mode allowing exploration of the entire scene.
- Can be toggled during gameplay.
- Prevents the camera from going below the terrain or above the sky dome.

---

## Graphics Techniques

- Phong lighting model.
- Custom GLSL shaders.
- Procedural generation for terrain, clouds, and object variation.
- Time-based animation shaders.
- Heightmap-based terrain generation.
- Texture mapping and material system.
- Batch rendering of static scene elements to reduce draw calls and improve performance.

---

## Gameplay Systems

- Collision detection and response.
- Health system.
- Score system based on survival time.
- Hay bale collection and delivery mechanics.
- Game state management.

---

## Advanced Features

- Procedural terrain generation.
- Procedural cloud generation and animation.
- Procedural generation of vegetation, flowers, and rocks.
- Wind animation shaders.
- Physics-based wagon movement.
- Detailed wagon model and animation.
- Detailed barn and delivery area with visual feedback.
- Advanced custom GLSL shaders.

The advanced features were implemented primarily to improve the realism and variety of the scene. Procedural techniques were used to avoid repetitive patterns and create a more natural-looking prairie, while custom shaders and animations were used to make the world feel more dynamic and alive. Additional geometric detail was added to important scene elements, such as the wagon and barn, to improve overall visual appeal.

---

## Additional Improvements

- Terrain-conforming wagon with automatic pitch and roll adjustment.
    - Allows the wagon to naturally follow the terrain instead of remaining constrained to the path.
- Two camera modes.
    - Provides both gameplay-oriented follow camera and a free exploration mode for scene inspection.
- Oriented bounding box (OBB) collison system for the wagon instead of simple distance-based collision checks.
    - Since the wagon is the main interaction point, with a long body but narrow body, a circular hitbox would be very obviously unnatural, making it hard for the player to avoid obstacles.
- Rendering optimizations through batching of large numbers of static objects.
    - For significant performance improvement.

---

# Known Issues / Limitations

* Collision detection uses simplified bounding volumes and may not perfectly match object geometry.
* Large terrain features can occasionally obstruct the camera in free camera mode.
* Lighting calculations are approximated in shaders and may not actually match the rest of elements in the scenery.

---

# Screenshots

## Screenshot 1 – Overview of the Scene

![Overview Screenshot](screenshots/project-t09g02-1.png)

## Screenshot 2 – Flowers and Rocks in Detail

![Floor Screenshot](screenshots/project-t09g02-2.png)

## Screenshot 3 – Wagon in Detail

![Wagon Screenshot](screenshots/project-t09g02-3.png)

## Screenshot 4 – Sky and Grass Shader Animation

![Shader Animation](screenshots/project-t09g02-4.gif)

## Screenshot 5 – Wagon Animation

![Wagon Animation](screenshots/project-t09g02-5.gif)

---

# Technologies Used

* JavaScript (ES6)
* WebGL
* CGF Framework
* GLSL Shaders

---

# AI Use

AI tools were used as a development aid throughout the project.

AI was used to research and understand geometry batching techniques, which were later adapted and applied to several scene elements, including objects rendered with custom GLSL shaders.

AI was also used to explore alternative wagon steering and movement approaches, as well as to assist in debugging and understanding implementation issues encountered during development.

All final design decisions, implementations, integrations, and adaptations were performed by the project authors.