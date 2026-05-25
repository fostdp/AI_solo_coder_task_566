import { useCallback, useEffect, useRef, useState } from 'react';
import type { AccelerationPoint } from '../types';

interface AccelerometerOptions {
  onData?: (data: AccelerationPoint) => void;
  onBatchData?: (data: AccelerationPoint[]) => void;
  batchSize?: number;
  includeGravity?: boolean;
  enableHighPassFilter?: boolean;
}

interface AccelerometerState {
  isSupported: boolean;
  permissionGranted: boolean;
  isRecording: boolean;
  sampleCount: number;
  lastSampleTime: number | null;
  currentSampleRate: number;
}

export const useAccelerometer = (
  isRecording: boolean,
  sampleRate: number = 50,
  options: AccelerometerOptions = {}
) => {
  const {
    onData,
    onBatchData,
    batchSize = 10,
    includeGravity = true,
    enableHighPassFilter = false
  } = options;

  const [state, setState] = useState<AccelerometerState>({
    isSupported: false,
    permissionGranted: false,
    isRecording: false,
    sampleCount: 0,
    lastSampleTime: null,
    currentSampleRate: sampleRate
  });

  const lastSampleTimeRef = useRef<number>(0);
  const sampleIntervalRef = useRef<number>(1000 / sampleRate);
  const batchBufferRef = useRef<AccelerationPoint[]>([]);
  const highPassFilterRef = useRef<{ x: number; y: number; z: number }>({ x: 0, y: 0, z: 0 });

  useEffect(() => {
    if (typeof DeviceMotionEvent !== 'undefined') {
      setState(prev => ({ ...prev, isSupported: true }));
    } else if (typeof window !== 'undefined') {
      console.warn('[Accelerometer] DeviceMotionEvent is not supported');
    }
  }, []);

  useEffect(() => {
    sampleIntervalRef.current = 1000 / sampleRate;
    setState(prev => ({ ...prev, currentSampleRate: sampleRate }));
  }, [sampleRate]);

  const requestPermission = useCallback(async (): Promise<boolean> => {
    if (typeof DeviceMotionEvent === 'undefined') {
      return false;
    }

    if (typeof (DeviceMotionEvent as any).requestPermission !== 'function') {
      setState(prev => ({ ...prev, permissionGranted: true }));
      return true;
    }

    try {
      const permission = await (DeviceMotionEvent as any).requestPermission();
      const granted = permission === 'granted';
      setState(prev => ({ ...prev, permissionGranted: granted }));
      return granted;
    } catch (error) {
      console.error('[Accelerometer] Error requesting motion permission:', error);
      return false;
    }
  }, []);

  const applyHighPassFilter = useCallback((x: number, y: number, z: number, alpha: number = 0.8) => {
    highPassFilterRef.current.x = alpha * highPassFilterRef.current.x + (1 - alpha) * x;
    highPassFilterRef.current.y = alpha * highPassFilterRef.current.y + (1 - alpha) * y;
    highPassFilterRef.current.z = alpha * highPassFilterRef.current.z + (1 - alpha) * z;
    
    return {
      x: x - highPassFilterRef.current.x,
      y: y - highPassFilterRef.current.y,
      z: z - highPassFilterRef.current.z
    };
  }, []);

  const handleMotion = useCallback((event: DeviceMotionEvent) => {
    const now = Date.now();
    
    if (now - lastSampleTimeRef.current < sampleIntervalRef.current) return;
    lastSampleTimeRef.current = now;

    const acceleration = includeGravity 
      ? event.accelerationIncludingGravity 
      : event.acceleration;
    
    if (!acceleration || acceleration.x === null || acceleration.y === null || acceleration.z === null) {
      return;
    }

    let { x, y, z } = acceleration;
    
    if (enableHighPassFilter) {
      const filtered = applyHighPassFilter(x, y, z);
      x = filtered.x;
      y = filtered.y;
      z = filtered.z;
    }

    const point: AccelerationPoint = {
      timestamp: now,
      x,
      y,
      z,
      magnitude: Math.sqrt(x ** 2 + y ** 2 + z ** 2)
    };

    onData?.(point);

    batchBufferRef.current.push(point);

    if (batchBufferRef.current.length >= batchSize) {
      onBatchData?.([...batchBufferRef.current]);
      batchBufferRef.current = [];
    }

    setState(prev => ({
      ...prev,
      sampleCount: prev.sampleCount + 1,
      lastSampleTime: now
    }));
  }, [includeGravity, enableHighPassFilter, applyHighPassFilter, onData, onBatchData, batchSize]);

  useEffect(() => {
    if (!isRecording || !state.isSupported) return;

    console.log(`[Accelerometer] Starting recording at ${sampleRate}Hz`);
    batchBufferRef.current = [];
    highPassFilterRef.current = { x: 0, y: 0, z: 0 };
    setState(prev => ({ ...prev, isRecording: true, sampleCount: 0 }));

    window.addEventListener('devicemotion', handleMotion);
    
    return () => {
      console.log(`[Accelerometer] Stopping recording. Total samples: ${state.sampleCount}`);
      window.removeEventListener('devicemotion', handleMotion);
      setState(prev => ({ ...prev, isRecording: false }));
      
      if (batchBufferRef.current.length > 0) {
        onBatchData?.([...batchBufferRef.current]);
        batchBufferRef.current = [];
      }
    };
  }, [isRecording, state.isSupported, sampleRate, handleMotion, onBatchData, state.sampleCount]);

  const reset = useCallback(() => {
    batchBufferRef.current = [];
    highPassFilterRef.current = { x: 0, y: 0, z: 0 };
    setState(prev => ({
      ...prev,
      sampleCount: 0,
      lastSampleTime: null
    }));
  }, []);

  const getEffectiveSampleRate = useCallback((): number => {
    if (!state.lastSampleTime || state.sampleCount < 2) return 0;
    const elapsed = (state.lastSampleTime - (state.lastSampleTime - state.sampleCount * sampleIntervalRef.current)) / 1000;
    return state.sampleCount / elapsed;
  }, [state.lastSampleTime, state.sampleCount, sampleIntervalRef.current]);

  return {
    ...state,
    requestPermission,
    reset,
    getEffectiveSampleRate,
    batchBufferSize: batchBufferRef.current.length
  };
};
