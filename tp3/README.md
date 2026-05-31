# CG 2025/2026

## Group T09G02

## TP 3 Notes

- In exercise 1, the main difficulties were related to redefining the cube so that normals could be drawn properly. In order to achieve this, we basically had to almost redo the whole MyUnitCube class. Organizing vertices and indices accordingly, especially having to visualize the cube without an immediate visual result, was the most challenging part. It was also somewhat difficult to understand how the color components relate to the final appearance of the object, especially when trying to resemble a natural material like wood. We solved this mostly by trial and error.

![Screenshot 1](screenshots/cg-t09g02-tp3-1.png)
![Screenshot 2](screenshots/cg-t09g02-tp3-2.png)

- In exercise 2, defining the prism with a variable number of sides and stacks was definitely the hardest part after being so used to hardcoding everything. This type of definition has some tricks that are hard to get to, but quite easy to understand when we finally get to the correct solution. 

- Regarding the possibility, in the first definition of the prism, the prism is composed of flat faces, each corresponding to one side. For each face, the normal vectors of its vertices are perpendicular to that face. So all vertices in the same face share the same normal vector. As a consequence, the lighting calculation produces the same illumination across the entire face, producing an effect similar to that obtained with Constant Shading (polygons are shaded with a uniform color).

![Screenshot 3](screenshots/cg-t09g02-tp3-3.png)

- In exercise 3, avoiding the repetition of vertices in the definition of the cyllinder was the hardest part.

- In fact, it is very evident by comparing the screenshots from this and the previous exercise that the colors for the cylinder seem more gradient even on the same face, making it look more rounded.

![Screenshot 4](screenshots/cg-t09g02-tp3-4.png)