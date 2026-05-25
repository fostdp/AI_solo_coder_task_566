import { useCallback, useEffect, useRef, useState } from 'react';
import type { 
  AccelerationPoint, 
  SignalProcessingResult, 
  WorkerResponse 
} from '../types';

interface SignalProcessingState {
  isProcessing: boolean;
  lastResult: SignalProcessingResult | null;
  error: string | null;
  isWorkerReady: boolean;
  pendingRequests: number;
}

interface UseSignalProcessingOptions {
  autoProcess?: boolean;
  processInterval?: number;
  onResult?: (result: SignalProcessingResult) => void;
  onError?: (error: string) => void;
}

const generateRequestId = (): string => {
  return `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
};

export const useSignalProcessing = (options: UseSignalProcessingOptions = {}) => {
  const { autoProcess = false, processInterval = 1000, onResult, onError } = options;
  
  const workerRef = useRef<Worker | null>(null);
  const pendingCallbacksRef = useRef<Map<string, {
    resolve: (result: SignalProcessingResult) => void;
    reject: (error: string) => void;
  }>>(new Map());
  
  const [state, setState] = useState<SignalProcessingState>({
    isProcessing: false,
    lastResult: null,
    error: null,
    isWorkerReady: false,
    pendingRequests: 0
  });

  const dataBufferRef = useRef<AccelerationPoint[]>([]);
  const metadataRef = useRef<{ sampleRate: number; startTime: number | null }>({
    sampleRate: 50,
    startTime: null
  });

  const initWorker = useCallback(() => {
    if (typeof window === 'undefined' || !window.Worker) {
      console.warn('[SignalProcessing] Web Workers are not supported in this environment');
      return false;
    }

    try {
      const worker = new Worker(
        new URL('../workers/signalProcessor.worker.ts', import.meta.url),
        { type: 'module' }
      );

      worker.onmessage = (e: MessageEvent<WorkerResponse>) => {
        const { id, type, payload } = e.data;
        
        switch (type) {
          case 'PROCESS_RESULT': {
            const callback = pendingCallbacksRef.current.get(id);
            if (callback) {
              callback.resolve(payload);
              pendingCallbacksRef.current.delete(id);
            }
            
            setState(prev => ({
              ...prev,
              lastResult: payload,
              isProcessing: false,
              pendingRequests: Math.max(0, prev.pendingRequests - 1),
              error: null
            }));
            
            onResult?.(payload);
            break;
          }
          
          case 'FFT_RESULT': {
            break;
          }
          
          case 'PONG': {
            console.log('[SignalProcessing] Worker ping response received');
            setState(prev => ({ ...prev, isWorkerReady: true }));
            break;
          }
          
          case 'ERROR': {
            const callback = pendingCallbacksRef.current.get(id);
            if (callback) {
              callback.reject(payload.message);
              pendingCallbacksRef.current.delete(id);
            }
            
            const errorMsg = payload.message || 'Unknown worker error';
            console.error('[SignalProcessing] Worker error:', errorMsg);
            
            setState(prev => ({
              ...prev,
              error: errorMsg,
              isProcessing: false,
              pendingRequests: Math.max(0, prev.pendingRequests - 1)
            }));
            
            onError?.(errorMsg);
            break;
          }
        }
      };

      worker.onerror = (error) => {
        console.error('[SignalProcessing] Worker error event:', error);
        const errorMsg = error.message || 'Worker initialization failed';
        setState(prev => ({
          ...prev,
          error: errorMsg,
          isWorkerReady: false
        }));
        onError?.(errorMsg);
      };

      worker.postMessage({
        id: generateRequestId(),
        type: 'PING',
        payload: {}
      });

      workerRef.current = worker;
      console.log('[SignalProcessing] Worker initialized successfully');
      return true;
    } catch (error) {
      console.error('[SignalProcessing] Failed to initialize worker:', error);
      setState(prev => ({
        ...prev,
        error: error instanceof Error ? error.message : 'Failed to initialize worker'
      }));
      return false;
    }
  }, [onResult, onError]);

  const terminateWorker = useCallback(() => {
    if (workerRef.current) {
      workerRef.current.terminate();
      workerRef.current = null;
      console.log('[SignalProcessing] Worker terminated');
    }
    pendingCallbacksRef.current.clear();
    setState(prev => ({
      ...prev,
      isWorkerReady: false,
      isProcessing: false,
      pendingRequests: 0
    }));
  }, []);

  const addData = useCallback((data: AccelerationPoint | AccelerationPoint[]) => {
    const dataArray = Array.isArray(data) ? data : [data];
    dataBufferRef.current.push(...dataArray);
  }, []);

  const setSampleRate = useCallback((rate: number) => {
    if (rate <= 0) {
      console.warn('[SignalProcessing] Invalid sample rate, must be positive');
      return;
    }
    metadataRef.current.sampleRate = rate;
    console.log(`[SignalProcessing] Sample rate set to: ${rate} Hz`);
  }, []);

  const setStartTime = useCallback((time: number) => {
    metadataRef.current.startTime = time;
  }, []);

  const clearBuffer = useCallback(() => {
    dataBufferRef.current = [];
    metadataRef.current.startTime = null;
  }, []);

  const processSignal = useCallback((
    customData?: AccelerationPoint[],
    customSampleRate?: number,
    customDuration?: number
  ): Promise<SignalProcessingResult> => {
    return new Promise((resolve, reject) => {
      if (!workerRef.current) {
        reject('Worker not initialized');
        return;
      }

      const accelerationData = customData || dataBufferRef.current;
      const sampleRate = customSampleRate || metadataRef.current.sampleRate;
      
      let duration = customDuration;
      if (!duration && accelerationData.length > 0) {
        const firstTs = accelerationData[0].timestamp;
        const lastTs = accelerationData[accelerationData.length - 1].timestamp;
        duration = (lastTs - firstTs) / 1000;
      }
      
      if (!duration || duration <= 0) {
        duration = accelerationData.length / sampleRate;
      }

      if (accelerationData.length === 0) {
        reject('No data to process');
        return;
      }

      if (sampleRate <= 0) {
        reject(`Invalid sample rate: ${sampleRate}`);
        return;
      }

      const requestId = generateRequestId();
      
      console.log(`[SignalProcessing] Processing ${accelerationData.length} points, sampleRate=${sampleRate}Hz, duration=${duration.toFixed(2)}s`);

      pendingCallbacksRef.current.set(requestId, { resolve, reject });
      
      setState(prev => ({
        ...prev,
        isProcessing: true,
        pendingRequests: prev.pendingRequests + 1,
        error: null
      }));

      workerRef.current.postMessage({
        id: requestId,
        type: 'PROCESS_SIGNAL',
        payload: {
          accelerationData,
          sampleRate,
          duration
        }
      });
    });
  }, []);

  const computeFFT = useCallback((data: number[], sampleRate: number): Promise<{
    frequencies: number[];
    magnitudes: number[];
  }> => {
    return new Promise((resolve, reject) => {
      if (!workerRef.current) {
        reject('Worker not initialized');
        return;
      }

      const requestId = generateRequestId();
      pendingCallbacksRef.current.set(requestId, {
        resolve: resolve as (result: SignalProcessingResult) => void,
        reject
      });

      workerRef.current.postMessage({
        id: requestId,
        type: 'COMPUTE_FFT',
        payload: { data, sampleRate }
      });
    });
  }, []);

  useEffect(() => {
    initWorker();
    return terminateWorker;
  }, [initWorker, terminateWorker]);

  useEffect(() => {
    if (!autoProcess || !state.isWorkerReady) return;

    const interval = setInterval(() => {
      if (dataBufferRef.current.length > 0 && !state.isProcessing) {
        processSignal().catch(err => {
          console.warn('[SignalProcessing] Auto process failed:', err);
        });
      }
    }, processInterval);

    return () => clearInterval(interval);
  }, [autoProcess, processInterval, state.isWorkerReady, state.isProcessing, processSignal]);

  return {
    ...state,
    addData,
    setSampleRate,
    setStartTime,
    clearBuffer,
    processSignal,
    computeFFT,
    initWorker,
    terminateWorker,
    bufferSize: dataBufferRef.current.length,
    currentSampleRate: metadataRef.current.sampleRate
  };
};
