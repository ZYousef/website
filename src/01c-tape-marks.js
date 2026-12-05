// src/01c-tape-marks.js · Written by tools/tape_marks.py from the recordings in audio/ and audio/ar/: run it again after
// re-recording a chapter. Per chapter (oldest first) and language, in seconds into the recording:
// marks = the same points of the story in both recordings (its start, where each paragraph starts, the last word);
// phrases = where the voice starts again after each pause. Switching the tapes' language mid-tape maps the place through
// the marks and starts the other voice at the start of that phrase (tapeAt and voiceTo, 33).
// The site is these files joined in name order into one module (build.py, dev.py): top-level names are shared across files.
const TAPE_MARKS = [
  { // chapter 1
    en: { marks: [5.2, 15.33, 20.06, 37.42, 43.28, 50.93, 58.3], phrases: [1.91, 5.16, 6.69, 11.33, 13.57, 15.3, 17.3, 20.04, 21.86, 25.53, 26.81, 31.13, 37.39, 43.25, 47.87, 49.82, 50.9, 52.03, 53.96, 55.82, 56.73, 59.78] },
    ar: { marks: [4.9, 14.42, 19.4, 37.55, 43.59, 51.52, 59.4], phrases: [1.97, 4.84, 6.65, 8.34, 10.71, 12.91, 14.39, 16.39, 19.37, 22.16, 24.56, 25.95, 37.82, 41.66, 43.56, 51.49, 52.3, 55.01, 57.21, 60.9] },
  },
  { // chapter 2
    en: { marks: [4.8, 8.8, 22.04, 35.88, 44.24, 50.41, 54.9], phrases: [1.84, 4.72, 6.92, 8.77, 11.8, 14.51, 18.6, 22.01, 22.93, 25.33, 30.97, 32.05, 33.21, 35.85, 40.37, 41.57, 44.21, 46.77, 50.38, 52.87, 54.04, 56.42] },
    ar: { marks: [4.5, 9.16, 24.02, 37.62, 46.22, 51.65, 56.7], phrases: [1.87, 4.4, 6.98, 9.13, 12.01, 14.9, 16.55, 19.45, 23.99, 25.68, 26.87, 32.57, 33.85, 35.63, 37.59, 42.58, 43.85, 46.19, 48.77, 51.62, 54.5, 55.54, 58.18] },
  },
  { // chapter 3
    en: { marks: [5.5, 8.31, 24.04, 32.55, 48.61, 54], phrases: [1.92, 5.41, 8.28, 10.42, 16.48, 17.62, 20.63, 24.01, 26.26, 28.31, 29.87, 32.52, 36.86, 41.89, 44.12, 48.58, 50.96, 52.64, 55.54] },
    ar: { marks: [5.4, 8.02, 23.61, 32.84, 49.89, 55.6], phrases: [1.9, 5.3, 7.99, 10.03, 16.15, 17.13, 20.33, 23.58, 27.91, 29.71, 32.81, 37.45, 43.29, 45.29, 49.86, 52.09, 54.57, 57.22] },
  },
  { // chapter 4
    en: { marks: [5, 8.74, 16.47, 27.06, 42.02, 50.28, 51.2], phrases: [1.96, 4.97, 7.87, 8.71, 11.78, 13.12, 16.44, 19.14, 23.55, 27.03, 28.03, 29.52, 30.9, 33.51, 36.03, 38.16, 39.64, 41.99, 43.36, 47.25, 50.25, 52.66] },
    ar: { marks: [4.8, 8.83, 16.91, 27.8, 42.01, 50.53, 52], phrases: [1.88, 4.75, 7.94, 8.8, 12.26, 14.09, 16.88, 19.19, 23.14, 26.63, 27.77, 28.97, 30.41, 33.28, 36.42, 41.98, 50.5, 53.46] },
  },
];
