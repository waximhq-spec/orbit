# Orbit

A rotating Earth connects Kashmir and Tarlac. Tap your card to pick a mood or send a ping across the globe.

[Open Orbit](https://waximhq-spec.github.io/orbit/)

## Local preview

Open two tabs in one browser and choose different profiles in Settings. These profiles simulate two people. Data stays in browser storage and is accessible to anyone using that browser profile. There is no account authentication or cross-device sync. Clearing site data removes saved moments.

Weather requests send marker coordinates to [Open-Meteo](https://open-meteo.com/). Device location is optional and rounded to 0.1 degrees before confirmation. Reset the marker in location settings to return to the default.

## Development

Run npm ci and npm run build with Node.js installed. Edit files in src and commit the generated docs/index.html for GitHub Pages. The static page includes Manrope, Lucide icons and Earth textures from the Three.js examples. Credits and font and icon licenses are embedded in the page.
