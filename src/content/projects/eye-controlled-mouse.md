---
title: Eye-controlled mouse
summary: Moves the mouse pointer by following your eye through a webcam, and clicks when you blink.
tech: [Python, OpenCV, MediaPipe, PyAutoGUI]
repo: https://github.com/pradepv/virtualmousecontrol_using_eye
order: 2
---

## What it does

The program reads the webcam, finds your face, and moves the mouse pointer to follow your eye. A blink is a click. It needs no hardware beyond a normal webcam.

## How it works

1. OpenCV reads each webcam frame and mirrors it, so moving left moves the pointer left.
2. MediaPipe Face Mesh finds the landmarks on the face, including the iris.
3. One iris point is scaled to the screen size, and PyAutoGUI moves the pointer there.
4. The code measures the gap between two eyelid points. When the gap is almost zero, it counts as a blink and clicks.

## What I would improve

The pointer follows the raw position in every frame, so it shakes. Averaging the last few positions would make it steadier. The blink threshold is also a fixed number, and a short calibration step would suit more people.
