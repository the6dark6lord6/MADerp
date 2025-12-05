/**
 * Media Components
 * 
 * Export all media capture and upload components
 */

export { VideoRecorder } from './VideoRecorder';
export type { VideoMetadata } from './VideoRecorder';

export { PhotoCapture } from './PhotoCapture';
export type { CapturedPhoto, PhotoMetadata } from './PhotoCapture';

export { AudioRecorder } from './AudioRecorder';
export type { AudioMetadata } from './AudioRecorder';

export { MediaItem } from './MediaItem';
export type { MediaData } from './MediaItem';

export { MediaManager, photoToMediaData, videoToMediaData, audioToMediaData } from './MediaManager';

export { MediaViewer } from './MediaViewer';
