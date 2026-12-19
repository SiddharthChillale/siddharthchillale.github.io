---
title: "3D rasterizer with DirectX 11"
date: 2022-07-12T19:14:01-04:00
draft: false
links:
  - kind: repo
    url: "https://github.com/SiddharthChillale/cofe-3d-renderer"
summary: "A journal of what I covered building a 3D rasterizer in Direct3D 11 — rasterization, model loading with normals, texture mapping, Blinn-Phong shading, the shader stages and camera control."
tags: [graphics, Rendering]
cover:
  image: "./images/dx_3df.gif"
  alt: "A stone-walled room rendered in Direct3D 11, with a shaded grey model floating above a fire-textured panel on the floor"
  caption: "A showcase of the 3D rasteriser"
---

## The idea

This is journal noting down the topics I covered through my deep dive into Direct 3D 11.

## How it works

Triangles are converted into pixels on the screen by the graphics processing unit (GPU) through a technique called rasterization. The Direct3D 11 pipeline for rasterization includes three stages: Vertex Shader, Geometry Shader, and Pixel Shader, each with its own role.

![A stone-walled room with a shaded grey model floating above a lava-textured panel](./images/directx_3d_fundamentals.png "The test scene: texture-mapped walls and floor, a model lit with Blinn-Phong shading, and a point of light.")

On top of that pipeline sit model loading with normals for the lighting calculations, texture mapping, Blinn-Phong shading, and a camera the user can move through the scene.

## Tradeoffs

The renderer stops at a basic scene. These are the things I left out.

### No normal mapping

Normal mapping adds fine details to textures, making surfaces appear more realistic.

### No instancing of models

Instancing renders multiple instances of the same model efficiently, which matters for large scenes with repeated objects.

### A basic scene representation

A better scene representation would include things like lighting and shadowing.

### Limited control over objects and lights

The user cannot take extensive control of model objects and scene lights, which would make for a more interactive experience.

## What I got out of it

1.  **Rendering Triangles through rasterization**: Knowledge about the rendering pipeline process where triangles are converted into pixels on the screen by the graphics processing unit (GPU) through a technique called rasterization.

2.  **Model loading with normals**: How to load 3D models into the graphics memory of the GPU and incorporate normal vectors for lighting calculations.

3.  **Texture Mapping**: I gained experience with texture mapping, where images are applied to 3D models to enhance their realism.

4.  **Blinn-Phong shading model**: I gained knowledge about the Blinn-Phong shading model, which is a widely used lighting model in computer graphics. It takes into account surface properties such as ambient, diffuse, and specular lighting.

5.  **Direct3D 11 Pipeline for rasterization**: I learned about the Direct3D 11 Pipeline for rasterization, which includes three stages: Vertex Shader, Geometry Shader, and Pixel Shader. I gained an understanding of the role of each stage and how to write shader code.

6.  **Camera motion control**: I learned how to control the camera in a 3D scene, allowing the user to move and interact with the scene.
