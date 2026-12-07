/* Optional pre-recorded voice files. None are shipped; the game uses the browser's SpeechSynthesis.
   To add recordings, list dialogue ids per language and place files at assets/audio/voices/<lang>/<id>.mp3
   Example: MS.VOICE_FILES.hinglish = ['comp_tube','intro_1'];  (language keys: hinglish, english) */
window.MS = window.MS || {};
MS.VOICE_FILES = { hinglish:[], english:[] };
