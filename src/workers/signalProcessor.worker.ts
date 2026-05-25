import { FFTUtils } from '../lib/fftUtils';
import type { AccelerationPoint, SignalProcessingResult, WorkerMessage, WorkerResponse } from '../types';

const GRAVITY = 9.81;

function removeGravity(data: number[]): number[] {
  const result: number[] = [];
  const alpha = 0.8;
  let gravity = data[0] || 0;
  
  for (let i = 0; i < data.length; i++) {
    gravity = alpha * gravity + (1 - alpha) * data[i];
    result.push(data[i] - gravity);
  }
  return result;
}

function calculateMagnitude(x: number[], y: number[], z: number[]): number[] {
  const result: number[] = [];
  for (let i = 0; i < x.length; i++) {
    result.push(Math.sqrt(x[i] ** 2 + y[i] ** 2 + z[i] ** 2));
  }
  return result;
}

function findPeaks(data: number[], threshold: number = 1.5): number[] {
  const peaks: number[] = [];
  for (let i = 1; i < data.length - 1; i++) {
    if (data[i] > data[i - 1] && data[i] > data[i + 1] && data[i] > threshold) {
      peaks.push(i);
    }
  }
  return peaks;
}

function calculateCadence(peaks: number[], sampleRate: number, duration: number): number {
  if (peaks.length < 2 || duration <= 0) return 0;
  const steps = peaks.length;
  return Math.round((steps / duration) * 60);
}

function calculateContactTime(peaks: number[], data: number[], sampleRate: number): number {
  if (peaks.length === 0) return 0;
  
  let totalContactTime = 0;
  const thresholdRatio = 0.3;
  
  for (const peakIdx of peaks) {
    const peakValue = data[peakIdx];
    const threshold = peakValue * thresholdRatio;
    
    let startIdx = peakIdx;
    while (startIdx > 0 && data[startIdx] > threshold) {
      startIdx--;
    }
    
    let endIdx = peakIdx;
    while (endIdx < data.length - 1 && data[endIdx] > threshold) {
      endIdx++;
    }
    
    totalContactTime += ((endIdx - startIdx) / sampleRate) * 1000;
  }
  
  return Math.round(totalContactTime / peaks.length);
}

function calculateSymmetry(peaks: number[], data: number[]): number {
  if (peaks.length < 8) return 75;

  const peakHeights = peaks.map(idx => data[idx]);
  const peakIntervals: number[] = [];
  for (let i = 1; i < peaks.length; i++) {
    peakIntervals.push(peaks[i] - peaks[i - 1]);
  }

  const oddHeights: number[] = [];
  const evenHeights: number[] = [];
  const oddIntervals: number[] = [];
  const evenIntervals: number[] = [];

  for (let i = 0; i < peakHeights.length; i++) {
    if (i % 2 === 0) {
      oddHeights.push(peakHeights[i]);
      if (i < peakIntervals.length) oddIntervals.push(peakIntervals[i]);
    } else {
      evenHeights.push(peakHeights[i]);
      if (i < peakIntervals.length) evenIntervals.push(peakIntervals[i]);
    }
  }

  const avgOddHeight = oddHeights.reduce((a, b) => a + b, 0) / oddHeights.length;
  const avgEvenHeight = evenHeights.reduce((a, b) => a + b, 0) / evenHeights.length;
  const heightDiff = Math.abs(avgOddHeight - avgEvenHeight) / Math.max(avgOddHeight, avgEvenHeight);
  const heightScore = Math.max(0, 100 - heightDiff * 250);

  const avgOddInterval = oddIntervals.reduce((a, b) => a + b, 0) / oddIntervals.length;
  const avgEvenInterval = evenIntervals.reduce((a, b) => a + b, 0) / evenIntervals.length;
  const intervalDiff = Math.abs(avgOddInterval - avgEvenInterval) / Math.max(avgOddInterval, avgEvenInterval);
  const intervalScore = Math.max(0, 100 - intervalDiff * 200);

  const heightDifferences: number[] = [];
  for (let i = 0; i < Math.min(oddHeights.length, evenHeights.length); i++) {
    const diff = Math.abs(oddHeights[i] - evenHeights[i]) / Math.max(oddHeights[i], evenHeights[i]);
    heightDifferences.push(diff);
  }
  const avgPairDiff = heightDifferences.reduce((a, b) => a + b, 0) / heightDifferences.length;
  const pairScore = Math.max(0, 100 - avgPairDiff * 150);

  const oddVariance = oddHeights.reduce((sum, h) => sum + (h - avgOddHeight) ** 2, 0) / oddHeights.length;
  const evenVariance = evenHeights.reduce((sum, h) => sum + (h - avgEvenHeight) ** 2, 0) / evenHeights.length;
  const varianceDiff = Math.abs(Math.sqrt(oddVariance) - Math.sqrt(evenVariance)) / 
                      Math.max(Math.sqrt(oddVariance), Math.sqrt(evenVariance));
  const varianceScore = Math.max(0, 100 - varianceDiff * 100);

  const totalScore = (heightScore * 0.4) + (intervalScore * 0.25) + (pairScore * 0.2) + (varianceScore * 0.15);

  return Math.round(Math.max(0, Math.min(100, totalScore)));
}

function calculateStability(peaks: number[], sampleRate: number): number {
  if (peaks.length < 3) return 70;
  
  const intervals: number[] = [];
  for (let i = 1; i < peaks.length; i++) {
    intervals.push((peaks[i] - peaks[i - 1]) / sampleRate);
  }
  
  const mean = intervals.reduce((a, b) => a + b, 0) / intervals.length;
  const variance = intervals.reduce((a, b) => a + (b - mean) ** 2, 0) / intervals.length;
  const cv = Math.sqrt(variance) / mean;
  
  const score = Math.max(0, 100 - cv * 1000);
  return Math.round(Math.min(100, score));
}

function calculateImpactScore(peaks: number[], data: number[]): number {
  if (peaks.length === 0) return 70;
  
  const peakValues = peaks.map(idx => data[idx]);
  const avgPeak = peakValues.reduce((a, b) => a + b, 0) / peakValues.length;
  
  const normalizedImpact = avgPeak / GRAVITY;
  
  let score: number;
  if (normalizedImpact <= 2.5) {
    score = 100;
  } else if (normalizedImpact <= 3.5) {
    score = 90 - (normalizedImpact - 2.5) * 20;
  } else if (normalizedImpact <= 4.5) {
    score = 70 - (normalizedImpact - 3.5) * 20;
  } else {
    score = Math.max(50, 50 - (normalizedImpact - 4.5) * 10);
  }
  
  return Math.round(score);
}

function calculateRegularityScore(cadence: number): number {
  if (cadence >= 175 && cadence <= 190) {
    return 95;
  } else if (cadence >= 160 && cadence <= 195) {
    return 85;
  } else if (cadence >= 145 && cadence <= 200) {
    return 70;
  } else {
    return Math.max(50, 50 + (cadence > 200 ? 200 - cadence : cadence - 145) * 0.5);
  }
}

function calculateCadenceScore(cadence: number): number {
  if (cadence >= 175 && cadence <= 190) {
    return 95;
  } else if (cadence >= 160 && cadence <= 200) {
    return 85 - Math.abs(cadence - 180) * 0.5;
  } else if (cadence >= 140 && cadence <= 210) {
    return 70 - Math.abs(cadence - 180) * 0.5;
  } else {
    return Math.max(50, 50);
  }
}

function calculateContactTimeScore(contactTime: number): number {
  if (contactTime < 220) {
    return 95;
  } else if (contactTime < 260) {
    return 85 - (contactTime - 220) * 0.25;
  } else if (contactTime < 300) {
    return 70 - (contactTime - 260) * 0.5;
  } else {
    return Math.max(50, 50 - (contactTime - 300) * 0.2);
  }
}

function generateCadenceDistribution(cadence: number): number[] {
  const distribution: number[] = [];
  const baseCadence = Math.max(120, Math.min(220, cadence));
  for (let i = 0; i < 10; i++) {
    const variation = (Math.random() - 0.5) * 20;
    distribution.push(Math.round(baseCadence + variation));
  }
  return distribution;
}

function processSignal(
  accelerationData: AccelerationPoint[],
  sampleRate: number,
  duration: number
): SignalProcessingResult {
  const xData = accelerationData.map(d => d.x);
  const yData = accelerationData.map(d => d.y);
  const zData = accelerationData.map(d => d.z);

  const magnitude = calculateMagnitude(xData, yData, zData);
  const filtered = removeGravity(magnitude);
  
  const peaks = findPeaks(filtered, 2.0);
  
  const cadence = calculateCadence(peaks, sampleRate, duration);
  const contactTime = calculateContactTime(peaks, filtered, sampleRate);
  const symmetryScore = calculateSymmetry(peaks, filtered);
  const stabilityScore = calculateStability(peaks, sampleRate);
  const impactScore = calculateImpactScore(peaks, filtered);
  const regularityScore = calculateRegularityScore(cadence);
  
  const cadenceScore = calculateCadenceScore(cadence);
  const contactTimeScore = Math.max(50, calculateContactTimeScore(contactTime));
  
  const overallScore = Math.round(
    (cadenceScore + contactTimeScore + symmetryScore + stabilityScore + impactScore) / 5
  );
  
  const cadenceDistribution = generateCadenceDistribution(cadence);
  const stepTimings = peaks.map(p => accelerationData[p]?.timestamp || 0);
  const peakImpacts = peaks.map(p => filtered[p]);

  return {
    cadence,
    averageContactTime: contactTime,
    symmetryScore,
    stabilityScore,
    impactScore,
    regularityScore,
    overallScore,
    cadenceDistribution,
    stepTimings,
    leftRightRatio: symmetryScore / 100,
    peakImpacts,
    sampleRate,
    duration,
    processedPoints: accelerationData.length,
    peakCount: peaks.length
  };
}

function computeFFT(data: number[], sampleRate: number): { frequencies: number[]; magnitudes: number[] } {
  const n = data.length;
  const frequencies: number[] = [];
  const magnitudes: number[] = [];
  
  const real = [...data];
  const imag = new Array(n).fill(0);
  
  FFTUtils.transform(real, imag);
  
  for (let i = 0; i < n / 2; i++) {
    frequencies.push((i * sampleRate) / n);
    magnitudes.push(Math.sqrt(real[i] ** 2 + imag[i] ** 2) / n);
  }
  
  return { frequencies, magnitudes };
}

self.onmessage = (e: MessageEvent<WorkerMessage>) => {
  const { type, payload, id } = e.data;
  
  try {
    switch (type) {
      case 'PROCESS_SIGNAL': {
        const { accelerationData, sampleRate, duration } = payload;
        
        if (!accelerationData || !Array.isArray(accelerationData)) {
          throw new Error('Invalid acceleration data');
        }
        
        if (typeof sampleRate !== 'number' || sampleRate <= 0) {
          throw new Error(`Invalid sample rate: ${sampleRate}. Must be a positive number.`);
        }
        
        if (typeof duration !== 'number' || duration <= 0) {
          throw new Error(`Invalid duration: ${duration}. Must be a positive number.`);
        }
        
        console.log(`[Worker] Processing ${accelerationData.length} points with sampleRate=${sampleRate}Hz, duration=${duration}s`);
        
        const result = processSignal(accelerationData, sampleRate, duration);
        
        console.log(`[Worker] Processing complete. Cadence: ${result.cadence}, Peaks: ${result.peakCount}`);
        
        self.postMessage({
          id,
          type: 'PROCESS_RESULT',
          payload: result
        } as WorkerResponse);
        break;
      }
      
      case 'COMPUTE_FFT': {
        const { data, sampleRate } = payload;
        
        if (!data || !Array.isArray(data)) {
          throw new Error('Invalid FFT data');
        }
        
        if (typeof sampleRate !== 'number' || sampleRate <= 0) {
          throw new Error(`Invalid sample rate: ${sampleRate}`);
        }
        
        console.log(`[Worker] Computing FFT for ${data.length} samples at ${sampleRate}Hz`);
        
        const fftResult = computeFFT(data, sampleRate);
        
        self.postMessage({
          id,
          type: 'FFT_RESULT',
          payload: fftResult
        } as WorkerResponse);
        break;
      }
      
      case 'PING': {
        self.postMessage({
          id,
          type: 'PONG',
          payload: { timestamp: Date.now() }
        } as WorkerResponse);
        break;
      }
      
      default:
        console.warn(`[Worker] Unknown message type: ${type}`);
    }
  } catch (error) {
    console.error(`[Worker] Error processing message:`, error);
    self.postMessage({
      id,
      type: 'ERROR',
      payload: { 
        message: error instanceof Error ? error.message : 'Unknown error',
        stack: error instanceof Error ? error.stack : undefined
      }
    } as WorkerResponse);
  }
};

console.log('[Worker] Signal processor worker initialized and ready');
