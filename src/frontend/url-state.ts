// URL state management for component selection and playback state

import type { PlaybackState } from './types';

/**
 * Get the component ID from URL query parameters.
 */
export function getComponentFromURL(): string | null {
  const params = new URLSearchParams(window.location.search);
  return params.get('component');
}

/**
 * Update URL with the component ID.
 */
export function setComponentInURL(id: string): void {
  const url = new URL(window.location.href);
  url.searchParams.set('component', id);
  window.history.replaceState({}, '', url.toString());
}

/**
 * Get playback state (frame index and paused status) from URL.
 */
export function getPlaybackStateFromURL(): PlaybackState {
  const params = new URLSearchParams(window.location.search);
  const frame = parseInt(params.get('frame') || '0', 10);
  const paused = params.get('paused') === '1';
  return { frame: isNaN(frame) ? 0 : frame, paused };
}

/**
 * Update URL with playback state.
 */
export function setPlaybackStateInURL(state: PlaybackState): void {
  const url = new URL(window.location.href);
  if (state.frame > 0) {
    url.searchParams.set('frame', String(state.frame));
  } else {
    url.searchParams.delete('frame');
  }
  if (state.paused) {
    url.searchParams.set('paused', '1');
  } else {
    url.searchParams.delete('paused');
  }
  window.history.replaceState({}, '', url.toString());
}
