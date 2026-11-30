export const FilesetResolver = {forVisionTasks: base => globalThis.cameraHarness.resolveFiles(base)};
export const HandLandmarker = {createFromOptions: (files, options) => globalThis.cameraHarness.makeDetector(files, options)};
