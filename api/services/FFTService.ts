export class FFTService {
  private static GRAVITY = 9.81;

  static removeGravity(data: number[]): number[] {
    const result: number[] = [];
    const alpha = 0.8;
    let gravity = data[0] || 0;
    
    for (let i = 0; i < data.length; i++) {
      gravity = alpha * gravity + (1 - alpha) * data[i];
      result.push(data[i] - gravity);
    }
    return result;
  }

  static calculateMagnitude(x: number[], y: number[], z: number[]): number[] {
    const result: number[] = [];
    for (let i = 0; i < x.length; i++) {
      result.push(Math.sqrt(x[i] ** 2 + y[i] ** 2 + z[i] ** 2));
    }
    return result;
  }

  static findPeaks(data: number[], threshold: number = 1.5): number[] {
    const peaks: number[] = [];
    for (let i = 1; i < data.length - 1; i++) {
      if (data[i] > data[i - 1] && data[i] > data[i + 1] && data[i] > threshold) {
        peaks.push(i);
      }
    }
    return peaks;
  }

  static calculateCadence(peaks: number[], sampleRate: number, duration: number): number {
    if (peaks.length < 2 || duration <= 0) return 0;
    const steps = peaks.length;
    return Math.round((steps / duration) * 60);
  }

  static calculateContactTime(peaks: number[], data: number[], sampleRate: number): number {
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

  static calculateSymmetry(peaks: number[], data: number[]): number {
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

    if (oddHeights.length < 4 || evenHeights.length < 4) return 75;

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

  static calculateStability(peaks: number[], sampleRate: number): number {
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

  static calculateImpactScore(peaks: number[], data: number[]): number {
    if (peaks.length === 0) return 70;
    
    const peakValues = peaks.map(idx => data[idx]);
    const avgPeak = peakValues.reduce((a, b) => a + b, 0) / peakValues.length;
    
    const normalizedImpact = avgPeak / this.GRAVITY;
    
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

  static calculateRegularityScore(cadence: number): number {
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

  static calculateCadenceScore(cadence: number): number {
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

  static calculateContactTimeScore(contactTime: number): number {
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
}
