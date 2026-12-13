<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# FLY VR — Sri Lanka FPV Experiences

Explore procedurally generated FPV scenes across Sri Lanka. Open a destination page
for its description and locally served photo gallery, then launch its flight.

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Run the app:
   `npm run dev`

## Flight experience

Choose from 18 destination pages, including Colombo, Bentota, Unawatuna,
Hikkaduwa, and Arugam Bay beaches, alongside Sri Lanka's heritage sites,
highlands, and wildlife.
The landing page includes a raised 3D terrain map: drag to rotate, use the wheel to
tilt, and hover or focus a marker for its photo preview.

The map uses [Natural Earth 1:10m public-domain country boundaries](https://www.naturalearthdata.com/downloads/10m-cultural-vectors/10m-admin-0-countries/)
and a downsampled NASA SRTM 1-arc-second elevation grid, hosted by
[AWS Open Data](https://registry.opendata.aws/terrain-tiles/). SRTM data courtesy
of the U.S. Geological Survey. Terrain height is vertically exaggerated for
readability; rivers and vegetation are illustrative.

Switch between cinematic flight paths or select **Manual FPV**. Use **W/A/S/D**,
**Space/C**, and **Q/E** on a keyboard; on-screen touch controls appear in manual
mode, and standard gamepads use the left stick to fly, right stick to yaw, and
triggers to climb or dive.

Open the camera settings to adjust lens field of view, gimbal tilt, stabilization,
motion blur, lighting, and color grade. Use the **VR** button with a WebXR-compatible
browser and headset for immersive stereoscopic flight.

Destination photos and three-image galleries are served locally from `public/images`;
each image links to its Wikimedia Commons source and displays the photographer and
license.
