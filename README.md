# Mammography Biomedical Engineer Simulator

A complete 2D browser game (HTML5 + CSS3 + vanilla JavaScript, Canvas + SVG, Web Audio). No build step, no server, no external APIs.
Educational simulation only: all exposures, measurements and repairs are SIMULATED.

## Run
- Double-click `index.html` (Chrome / Edge recommended), or run `python3 -m http.server 8000` in this folder and open http://localhost:8000
- Click "Click to start" once (browsers block audio until the first click).

## Language rules
- Spoken voice: Hinglish (default) or English (Audio Settings -> Voice language).
- All on-screen text, menus, reports and subtitles: English only.

## Controls
| Action | Control |
|---|---|
| Walk | A / D or arrow keys (Shift = run) |
| Walk to a spot | Click in the scene |
| Interact / enter door | E or Enter |
| Map / Toolkit / Controls | M / T / H |
| Pause / back | P or Esc |
| Use a tool on the machine | Click tool, then component (or drag tool onto component) |

## Structure
```
index.html          screens, HUD, dialogue box
css/style.css       theme
data/               components, dialogues, levels, experiments, missions, quiz (JS files, so file:// works)
js/voices.js        optional recorded-voice id lists (empty: none shipped)
js/save.js          LocalStorage save + settings
js/audio.js         procedural music/SFX, speech, ducking
js/characters.js    4 animated characters + player avatars (canvas)
js/dialogue.js      talking dialogue box with English subtitles
js/ui.js            panels, toasts, confirm, drag-and-drop
js/mammography.js   SVG machine (17 components) + phantom image generator
js/experiments.js   13-section experiment engine + 20 activities
js/maintenance.js   workshop, dashboard
js/troubleshooting.js  10 missions
js/quiz.js          quiz center + final exam
js/player.js, world.js, game.js, main.js   movement, 6 rooms, progression, menus
```

## Audio implementation
- Music (9 tracks, crossfaded) and all sound effects are generated live with Web Audio oscillators/noise. Music ducks while someone speaks.
- Voices use the browser's SpeechSynthesis (hi-IN, then en-IN, then any available voice) with per-character pitch/rate. **No recorded voice files are shipped**; Hinglish quality depends on the voices installed on your system. To add recordings, list dialogue ids in `js/voices.js` and place files under `assets/audio/`.
- Every spoken Hinglish line is shown as an English subtitle.

## Experiments (20)
1 Mammography Phantom Test, 2 Compression Force Test, 3 kVp Accuracy Test, 4 Half Value Layer, 5 Radiation Dose Measurement, 6 Automatic Exposure Control Test, 7 Detector Uniformity Test, 8 Spatial Resolution Test, 9 Image Artifact Test, 10 Collimation Test, 11 Exposure Reproducibility, 12 Detector Noise Test, 13 Ghosting Test, 14 Mechanical Alignment Test, 15 Emergency Stop and Interlock Test, 16 Electrical Safety Inspection, 17 Display Monitor Quality Check, 18 Compression Thickness Indicator, 19 Focal Spot and Image Quality, 20 Preventive Maintenance Checklist.
Each has: introduction, objective, theory, instruments, setup, procedure, practical, readings, calculation, result, interpretation, safety, assessment.

## Testing done
Headless Chromium run (no console errors): menu, character select, all 6 rooms and every hotspot, Machine Lab with all 12 tools on all 17 components, all 8 workshop tabs, all 20 experiments to completion, all 10 missions, every quiz category, the 18-question final exam, certificates, achievements, save and Continue.

## Known limitations
- Hinglish speech quality and availability depend on the browser/OS voices; the game is fully playable with subtitles if none exist.
- Reference values are illustrative, not universal clinical limits. Real servicing requires manufacturer training, hospital protocols and AERB compliance; never bypass interlocks or open high-voltage equipment.
- Roles: the biomedical engineer maintains and tests equipment; the medical physicist owns QA acceptance/dose analysis; the radiographer operates the unit clinically.
- Saves live in this browser's LocalStorage only.
- Tested in headless Chromium; not tested on Safari/Firefox or touch screens.
