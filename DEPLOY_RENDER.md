# Deploy to Render

This project is ready for a Render web service in Frankfurt.

## What is configured

- `render.yaml` provisions a Node web service in the `frankfurt` region.
- `npm start` launches the Express + WebSocket server.
- `/healthz` is available for Render health checks.
- The client and WebSocket share the same origin, so online multiplayer works without extra proxy setup.

## What you need to do once

1. Put this project in a Git repository.
2. Push it to GitHub or GitLab.
3. In Render, create a new Blueprint or Web Service from that repository.
4. Keep the free plan if you want a zero-cost first deployment.

## Important runtime notes

- Rooms live in memory. A deploy, restart, or Render free-tier sleep cycle resets active rooms.
- The free plan can sleep after inactivity, so the first player may wait briefly while the service wakes up.
- Multiplayer traffic uses the same HTTPS/WSS origin served by Render, so friends only need the public game URL.
