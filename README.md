# Orbit

[Open the local preview](https://waximhq-spec.github.io/orbit/)

Open your personal invitation on a trusted device to join the shared space. The link grants ongoing access to one profile. Keep it private. The browser remembers the link after removing it from the address bar. Disconnect in Settings to remove it from that browser. Disconnecting does not revoke the link.

The two clocks tick every second. Supabase Realtime signals changes and the app fetches the latest authorized rows, with automatic catch-up after reconnecting. Drawing syncs on stroke completion. Android push alerts for mood changes and pings require pairing and notification permission. A green Live label indicates a server connection, not the other person's presence.

Shared entries are saved in Supabase. Local preview data stays in the browser and is never automatically uploaded. Weather requests send marker coordinates to [Open-Meteo](https://open-meteo.com/) every 15 minutes. A one-time optional location lookup finds a nearby city on-device. The shared marker uses its city center. The city data is filtered to India and the Philippines and rounded from [GeoNames](https://www.geonames.org/) via cities.json under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

## Development

Run npm ci and npm run build with Node.js installed. Edit files in src and commit the generated docs/index.html for GitHub Pages. The static page includes Manrope, Lucide icons, Supabase Realtime and Earth textures from the Three.js examples. Never commit invitation links or server keys. The Supabase publishable key in the browser is intentionally public. Database policies check separate profile credentials.

## Android releases

Starting with Orbit 1.2, Settings offers a manual update check. On opening or resuming, the Android app checks GitHub at most once every six hours after a successful check. Later postpones the same version for 24 hours.

For native updates, increment the Android version code, set a newer numeric version name, and sign using the original signing key. Publish a stable GitHub Release marked latest with a tag matching the version name prefixed by v (for example v1.3) and one signed asset named Orbit.apk. The updater checks the release SHA-256 digest, package name, signer and version before handing installation to Android. Keep signing credentials and private links outside this repository.

## Orbit 1.4

Hold Send ping for a heartbeat. Tap your card to choose a mood or a four-hour activity. Presence uses Supabase Realtime and can be hidden from Settings. The globe models sunlight and the profile sky uses weather observations and the current lunar phase.

Together includes shared dates, signals, postcards, the love jar, photo prompts, drawing, games, a shared pet, and audio/video rooms. Use direct HTTPS media files that both partners have permission to play. Each person joins before playback. Play, pause and seek events are shared. The host of the selected file receives media requests. Synchronization is approximate.

Memories includes the daily photo diary, scrapbook, On This Day, time capsules and yearly recap. Anniversary letters open at midnight in Kashmir. Daily photo reminders are opt-in on Android and delivery can vary with battery settings. Add the two Orbit widgets through your Android launcher. Widgets and lock-screen notifications may display shared content.

Sunlight and moon calculations use SunCalc (BSD-2-Clause, license included in the generated page).

The sky uses the current lunar phase and solar position. Cloud drift and the Moon's 108-second orbit are illustrative. Globe motion can be paused per device and respects reduced motion. The Moon texture is bundled from https://threejs.org/examples/textures/planets/moon_1024.jpg.
