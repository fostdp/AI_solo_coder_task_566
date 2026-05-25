import { describe, it, expect, beforeEach } from 'vitest';

const removeGravity = (data: number[]): number[] => {
  const result: number[] = [];
  const alpha = 0.8;
  let gravity = data[0] || 0;
  
  for (let i = 0; i < data.length; i++) {
    gravity = alpha * gravity + (1 - alpha) * data[i];
    result.push(data[i] - gravity);
  }
  return result;
};

const calculateMagnitude = (x: number[], y: number[], z: number[]): number[] => {
  const result: number[] = [];
  for (let i = 0; i < x.length; i++) {
    result.push(Math.sqrt(x[i] ** 2 + y[i] ** 2 + z[i] ** 2));
  }
  return result;
};

const findPeaks = (data: number[], threshold: number = 1.5): number[] => {
  const peaks: number[] = [];
  for (let i = 1; i < data.length - 1; i++) {
    if (data[i] > data[i - 1] && data[i] > data[i + 1] && data[i] > threshold) {
      peaks.push(i);
    }
  }
  return peaks;
};

const calculateCadence = (peaks: number[], sampleRate: number, duration: number): number => {
  if (peaks.length < 2 || duration <= 0) return 0;
  const steps = peaks.length;
  return Math.round((steps / duration) * 60);
};

const calculateSymmetry = (peaks: number[], data: number[]): number => {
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
};

interface AccelerationPoint {
  timestamp: number;
  x: number;
  y: number;
  z: number;
}

const generateSymmetricGaitData = (
  duration: number, 
  sampleRate: number, 
  amplitude: number = 15, 
  stepsPerMinute: number = 180
): AccelerationPoint[] => {
  const data: AccelerationPoint[] = [];
  const totalSamples = duration * sampleRate;
  const stepFrequency = stepsPerMinute / 60;

  for (let i = 0; i < totalSamples; i++) {
    const t = i / sampleRate;
    const phase = (t * stepFrequency * Math.PI) % Math.PI;
    const stepPulse = Math.pow(Math.sin(phase), 4) * amplitude;

    data.push({
      timestamp: i * (1000 / sampleRate),
      x: (Math.random() - 0.5) * 2 + stepPulse * 0.1,
      y: 9.81 + stepPulse + (Math.random() - 0.5) * 0.5,
      z: (Math.random() - 0.5) * 2 + stepPulse * 0.1
    });
  }

  return data;
};

const generateAsymmetricGaitData = (
  duration: number, 
  sampleRate: number, 
  amplitude: number = 15, 
  asymmetryRatio: number = 0.3,
  stepsPerMinute: number = 180
): AccelerationPoint[] => {
  const data: AccelerationPoint[] = [];
  const totalSamples = duration * sampleRate;
  const stepFrequency = stepsPerMinute / 60;

  for (let i = 0; i < totalSamples; i++) {
    const t = i / sampleRate;
    const phase = (t * stepFrequency * Math.PI) % Math.PI;
    const stepCycle = Math.floor(t * stepFrequency) % 2;
    const stepPulse = Math.pow(Math.sin(phase), 4) * amplitude;
    
    const amplitudeMod = stepCycle === 0 ? 1 : (1 - asymmetryRatio);

    data.push({
      timestamp: i * (1000 / sampleRate),
      x: (Math.random() - 0.5) * 2 + stepPulse * 0.1 * amplitudeMod,
      y: 9.81 + stepPulse * amplitudeMod + (Math.random() - 0.5) * 0.5,
      z: (Math.random() - 0.5) * 2 + stepPulse * 0.1 * amplitudeMod
    });
  }

  return data;
};

describe('信号处理算法测试', () => {
  describe('基础信号处理函数', () => {
    it('removeGravity 应正确去除重力分量', () => {
      const data = [10, 10, 10, 10, 10];
      const result = removeGravity(data);
      
      expect(result).toHaveLength(data.length);
      const avgResult = result.reduce((a, b) => a + b, 0) / result.length;
      expect(Math.abs(avgResult)).toBeLessThan(1);
    });

    it('calculateMagnitude 应正确计算向量模长', () => {
      const x = [1, 2, 3];
      const y = [1, 2, 3];
      const z = [1, 2, 3];
      
      const result = calculateMagnitude(x, y, z);
      
      expect(result).toHaveLength(3);
      expect(result[0]).toBeCloseTo(Math.sqrt(3));
      expect(result[1]).toBeCloseTo(Math.sqrt(12));
      expect(result[2]).toBeCloseTo(Math.sqrt(27));
    });

    it('findPeaks 应正确识别峰值', () => {
      const data = [0, 1, 3, 2, 0, 2, 5, 3, 1];
      const peaks = findPeaks(data, 2);
      
      expect(peaks).toContain(2);
      expect(peaks).toContain(6);
      expect(peaks).toHaveLength(2);
    });
  });

  describe('步态对称性评分', () => {
    it('对称步态数据应获得高对称性评分', () => {
      const duration = 30;
      const sampleRate = 100;
      const data = generateSymmetricGaitData(duration, sampleRate, 15, 180);

      const xData = data.map(d => d.x);
      const yData = data.map(d => d.y);
      const zData = data.map(d => d.z);

      const magnitude = calculateMagnitude(xData, yData, zData);
      const filtered = removeGravity(magnitude);
      const peaks = findPeaks(filtered, 2);

      const symmetryScore = calculateSymmetry(peaks, filtered);

      console.log(`对称步态 - 峰值数量: ${peaks.length}, 对称性评分: ${symmetryScore}`);

      expect(peaks.length).toBeGreaterThan(10);
      expect(symmetryScore).toBeGreaterThan(90);
    });

    it('非对称步态数据（幅值差30%）应获得低对称性评分', () => {
      const duration = 30;
      const sampleRate = 100;
      const data = generateAsymmetricGaitData(duration, sampleRate, 15, 0.3, 180);

      const xData = data.map(d => d.x);
      const yData = data.map(d => d.y);
      const zData = data.map(d => d.z);

      const magnitude = calculateMagnitude(xData, yData, zData);
      const filtered = removeGravity(magnitude);
      const peaks = findPeaks(filtered, 2);

      const symmetryScore = calculateSymmetry(peaks, filtered);

      console.log(`非对称步态(30%差) - 峰值数量: ${peaks.length}, 对称性评分: ${symmetryScore}`);

      expect(peaks.length).toBeGreaterThan(10);
      expect(symmetryScore).toBeLessThan(85);
    });

    it('对称与非对称步态的评分差异应显著', () => {
      const duration = 30;
      const sampleRate = 100;
      
      const symmetricData = generateSymmetricGaitData(duration, sampleRate, 15, 180);
      const asymmetricData = generateAsymmetricGaitData(duration, sampleRate, 15, 0.3, 180);

      const analyze = (data: AccelerationPoint[]) => {
        const xData = data.map(d => d.x);
        const yData = data.map(d => d.y);
        const zData = data.map(d => d.z);
        const magnitude = calculateMagnitude(xData, yData, zData);
        const filtered = removeGravity(magnitude);
        const peaks = findPeaks(filtered, 2);
        return calculateSymmetry(peaks, filtered);
      };

      const symmetricScore = analyze(symmetricData);
      const asymmetricScore = analyze(asymmetricData);

      console.log(`对称评分: ${symmetricScore}, 非对称评分: ${asymmetricScore}, 差异: ${symmetricScore - asymmetricScore}`);

      expect(symmetricScore).toBeGreaterThan(asymmetricScore);
      expect(symmetricScore - asymmetricScore).toBeGreaterThan(5);
    });
  });

  describe('采样率元数据传递验证', () => {
    it('不同采样率应正确计算步频', () => {
      const testCases = [
        { sampleRate: 50, duration: 30, expectedCadence: 180 },
        { sampleRate: 100, duration: 30, expectedCadence: 180 },
        { sampleRate: 200, duration: 30, expectedCadence: 180 },
      ];

      for (const { sampleRate, duration, expectedCadence } of testCases) {
        const data = generateSymmetricGaitData(duration, sampleRate, 15, expectedCadence);

        const xData = data.map(d => d.x);
        const yData = data.map(d => d.y);
        const zData = data.map(d => d.z);

        const magnitude = calculateMagnitude(xData, yData, zData);
        const filtered = removeGravity(magnitude);
        const peaks = findPeaks(filtered, 2);
        const cadence = calculateCadence(peaks, sampleRate, duration);

        console.log(`采样率 ${sampleRate}Hz - 峰值: ${peaks.length}, 步频: ${cadence} 步/分`);

        expect(cadence).toBeGreaterThan(expectedCadence * 0.8);
        expect(cadence).toBeLessThan(expectedCadence * 1.2);
      }
    });

    it('采样率应正确影响峰值间隔计算', () => {
      const sampleRate1 = 50;
      const sampleRate2 = 100;
      const duration = 30;

      const data1 = generateSymmetricGaitData(duration, sampleRate1, 15, 180);
      const data2 = generateSymmetricGaitData(duration, sampleRate2, 15, 180);

      const getPeaks = (data: AccelerationPoint[]) => {
        const xData = data.map(d => d.x);
        const yData = data.map(d => d.y);
        const zData = data.map(d => d.z);
        const magnitude = calculateMagnitude(xData, yData, zData);
        const filtered = removeGravity(magnitude);
        return findPeaks(filtered, 2);
      };

      const peaks1 = getPeaks(data1);
      const peaks2 = getPeaks(data2);

      const avgInterval1 = peaks1.length > 1 
        ? (peaks1[peaks1.length - 1] - peaks1[0]) / (peaks1.length - 1)
        : 0;
      const avgInterval2 = peaks2.length > 1
        ? (peaks2[peaks2.length - 1] - peaks2[0]) / (peaks2.length - 1)
        : 0;

      console.log(`50Hz平均峰值间隔: ${avgInterval1.toFixed(2)}, 100Hz平均峰值间隔: ${avgInterval2.toFixed(2)}`);

      expect(avgInterval2).toBeCloseTo(avgInterval1 * 2, 0);
    });
  });

  describe('大数据量性能测试', () => {
    it('1小时数据处理应正确执行且采样率元数据完整', () => {
      const duration = 3600;
      const sampleRate = 100;
      const data = generateSymmetricGaitData(duration, sampleRate, 15, 180);

      console.log(`数据点数量: ${data.length}, 预期: ${duration * sampleRate}`);

      const startTime = performance.now();

      const xData = data.map(d => d.x);
      const yData = data.map(d => d.y);
      const zData = data.map(d => d.z);

      const magnitude = calculateMagnitude(xData, yData, zData);
      const filtered = removeGravity(magnitude);
      const peaks = findPeaks(filtered, 2);
      const cadence = calculateCadence(peaks, sampleRate, duration);
      const symmetryScore = calculateSymmetry(peaks, filtered);

      const endTime = performance.now();
      const processingTime = endTime - startTime;

      console.log(`处理时间: ${processingTime.toFixed(2)}ms, 步频: ${cadence}, 对称性: ${symmetryScore}`);

      expect(data.length).toBe(duration * sampleRate);
      expect(peaks.length).toBeGreaterThan(1000);
      expect(cadence).toBeGreaterThan(140);
      expect(cadence).toBeLessThan(220);
      expect(processingTime).toBeLessThan(10000);
    });
  });

  describe('不同不对称程度下的评分表现', () => {
    it('不同不对称率应产生相应梯度的评分', () => {
      const duration = 30;
      const sampleRate = 100;
      const asymmetryRates = [0, 0.1, 0.2, 0.3, 0.4, 0.5];
      const scores: number[] = [];

      for (const asymmetry of asymmetryRates) {
        const data = asymmetry === 0
          ? generateSymmetricGaitData(duration, sampleRate, 15, 180)
          : generateAsymmetricGaitData(duration, sampleRate, 15, asymmetry, 180);

        const xData = data.map(d => d.x);
        const yData = data.map(d => d.y);
        const zData = data.map(d => d.z);
        const magnitude = calculateMagnitude(xData, yData, zData);
        const filtered = removeGravity(magnitude);
        const peaks = findPeaks(filtered, 2);
        const score = calculateSymmetry(peaks, filtered);

        scores.push(score);
        console.log(`不对称率 ${(asymmetry * 100).toFixed(0)}% - 对称性评分: ${score}`);
      }

      for (let i = 1; i < scores.length; i++) {
        expect(scores[i]).toBeLessThanOrEqual(scores[i - 1]);
      }

      expect(scores[0]).toBeGreaterThan(90);
      expect(scores[3]).toBeLessThan(85);
    });
  });
});
