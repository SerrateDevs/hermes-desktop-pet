/**
 * Hermes Agent API client.
 *
 * Talks to the OpenAI-compatible API server that Hermes Agent exposes.
 * Docs: https://hermes-agent.nousresearch.com/docs/user-guide/features/api-server
 *
 * The endpoint is POST /v1/chat/completions — standard OpenAI format.
 * The Hermes agent runs tools (terminal, file, web, etc.) under the hood
 * and returns the final text response.
 */

import type { HermesConfig } from '../shared/types';

export interface ChatTurn {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

/**
 * Send a chat completion request to the Hermes API server.
 *
 * Uses a manual fetch with AbortController so the caller can cancel.
 * Returns the assistant text, or throws on error.
 */
export async function chatCompletion(
  config: HermesConfig,
  messages: ChatTurn[],
  signal?: AbortSignal,
): Promise<string> {
  const url = `${config.baseUrl.replace(/\/$/, '')}/v1/chat/completions`;

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  if (config.apiKey) {
    headers['Authorization'] = `Bearer ${config.apiKey}`;
  }

  const body = JSON.stringify({
    model: config.model || 'hermes-agent',
    messages,
    stream: false,
  });

  const res = await fetch(url, {
    method: 'POST',
    headers,
    body,
    signal,
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(
      `Hermes API ${res.status}: ${text || res.statusText}`.slice(0, 500),
    );
  }

  const data = await res.json();

  // OpenAI-compatible response shape
  const content: string | undefined = data?.choices?.[0]?.message?.content;
  if (typeof content !== 'string') {
    throw new Error('Hermes API: resposta em formato inesperado');
  }
  return content;
}

/**
 * Health check — hits GET /v1/models to verify the server is alive.
 * Returns the list of model IDs, or throws.
 */
export async function checkHealth(config: HermesConfig): Promise<string[]> {
  const url = `${config.baseUrl.replace(/\/$/, '')}/v1/models`;

  const headers: Record<string, string> = {};
  if (config.apiKey) {
    headers['Authorization'] = `Bearer ${config.apiKey}`;
  }

  const res = await fetch(url, { headers });
  if (!res.ok) {
    throw new Error(`Health check failed: ${res.status}`);
  }

  const data = await res.json();
  const models: string[] = (data?.data ?? []).map((m: any) => m.id);
  return models;
}
