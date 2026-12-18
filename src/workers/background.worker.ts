import { removeWhiteBackground } from '../lib/imageProcessing';
import type {
  BackgroundWorkerRequest,
  BackgroundWorkerResponse,
} from '../types';

const workerScope = self as unknown as {
  onmessage: ((event: MessageEvent<BackgroundWorkerRequest>) => void) | null;
  postMessage: (message: BackgroundWorkerResponse, transfer: Transferable[]) => void;
};

workerScope.onmessage = (event) => {
  const { id, image, settings } = event.data;

  try {
    const result = removeWhiteBackground(image, settings);
    workerScope.postMessage({ id, type: 'success', result }, [result.data.buffer]);
  } catch (error) {
    workerScope.postMessage(
      {
        id,
        type: 'error',
        error: error instanceof Error ? error.message : 'Le traitement de l’image a échoué.',
      },
      [],
    );
  }
};
