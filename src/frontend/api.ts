// API functions for communicating with the Typlit server

import type { ExampleInfo, RenderResponse } from './types';

/**
 * Fetch list of available examples from the server.
 */
export async function fetchExamples(): Promise<ExampleInfo[]> {
  const res = await fetch('/api/examples');
  if (!res.ok) {
    throw new Error(`Failed to fetch examples: ${res.statusText}`);
  }
  return res.json();
}

/**
 * Fetch rendered frames for a component with optional config.
 */
export async function fetchRender(
  id: string,
  config?: Record<string, any>
): Promise<RenderResponse> {
  let url = `/api/render/${id}`;
  
  if (config && Object.keys(config).length > 0) {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(config)) {
      if (value !== undefined && value !== null && value !== '') {
        params.set(key, String(value));
      }
    }
    const queryString = params.toString();
    if (queryString) {
      url += `?${queryString}`;
    }
  }
  
  const res = await fetch(url);
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Failed to render ${id}: ${text}`);
  }
  return res.json();
}

export interface PushResult {
  success: boolean;
  error?: string;
}

/**
 * Push a component to Tidbyt device.
 */
export async function pushToTidbyt(id: string, config?: Record<string, any>): Promise<PushResult> {
  let url = `/api/push/${id}`;
  
  if (config && Object.keys(config).length > 0) {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(config)) {
      if (value !== undefined && value !== null && value !== '') {
        params.set(key, String(value));
      }
    }
    const queryString = params.toString();
    if (queryString) {
      url += `?${queryString}`;
    }
  }
  
  const res = await fetch(url, { method: 'POST' });
  const data = await res.json();
  
  if (res.ok) {
    return { success: true };
  } else {
    return { success: false, error: data.error };
  }
}
