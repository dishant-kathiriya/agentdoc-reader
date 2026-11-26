import {
  parseHostMessage,
  type HostToWebviewMessage,
  type WebviewToHostMessage,
} from '../../../src/shared/ipc';

interface VsCodeWebviewApi {
  postMessage(message: unknown): void;
  getState<T>(): T | undefined;
  setState<T>(state: T): void;
}

declare function acquireVsCodeApi(): VsCodeWebviewApi;

let cachedApi: VsCodeWebviewApi | null = null;

function getApi(): VsCodeWebviewApi {
  if (!cachedApi) {
    cachedApi = acquireVsCodeApi();
  }
  return cachedApi;
}

export function postToHost(message: WebviewToHostMessage): void {
  getApi().postMessage(message);
}

export function onHostMessage(
  handler: (message: HostToWebviewMessage) => void
): () => void {
  const listener = (event: MessageEvent<unknown>) => {
    const parsed = parseHostMessage(event.data);
    if (parsed) {
      handler(parsed);
    }
  };

  window.addEventListener('message', listener);
  return () => window.removeEventListener('message', listener);
}
