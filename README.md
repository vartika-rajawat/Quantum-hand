# Quantum Hands

A real-time, browser-based hand-tracking visualizer built with MediaPipe and your webcam — no install, no backend.

![status](https://img.shields.io/badge/status-working-brightgreen)

## Features

- Real-time hand tracking from a live webcam feed
- Two-hand detection
- 21-landmark hand skeleton visualization with a glowing neon style
- Fingertip glow effects
- Thumb–index pinch detection
- Inter-hand visual "ribbons" connecting fingertips across two hands
- Continuous canvas rendering via `requestAnimationFrame`

## Tech Stack

- HTML5
- CSS3
- JavaScript (ES modules, no build step)
- [MediaPipe Tasks Vision](https://developers.google.com/mediapipe) / HandLandmarker
- Canvas API
- Web Camera API (`getUserMedia`)

## How It Works


## Project Demo

### Close-Range Hand Tracking
![Close-range tracking](screenshots/close.png)

### Far-Range Hand Tracking
![Far-range tracking](screenshots/far.png)