import { FFTService } from './FFTService';

interface AccelerationPoint {
  timestamp: number;
  x: number;
  y: number;
  z: number;
  magnitude?: number;
}

export interface GaitAnalysisResult {
  cadence: number;
  averageContactTime: number;
  symmetryScore: number;
  stabilityScore: number;
  impactScore: number;
  regularityScore: number;
  overallScore: number;
  cadenceDistribution: number[];
  stepTimings: number[];
  leftRightRatio: number;
  peakImpacts: number[];
}

export class GaitAnalysisService {
  static analyze(
    accelerationData: AccelerationPoint[],
    sampleRate: number,
    duration: number
  ): GaitAnalysisResult {
    const xData = accelerationData.map(d => d.x);
    const yData = accelerationData.map(d => d.y);
    const zData = accelerationData.map(d => d.z);

    const magnitude = FFTService.calculateMagnitude(xData, yData, zData);
    const filtered = FFTService.removeGravity(magnitude);
    
    const peaks = FFTService.findPeaks(filtered, 2.0);
    
    const cadence = FFTService.calculateCadence(peaks, sampleRate, duration);
    const contactTime = FFTService.calculateContactTime(peaks, filtered, sampleRate);
    const symmetryScore = FFTService.calculateSymmetry(peaks, filtered);
    const stabilityScore = FFTService.calculateStability(peaks, sampleRate);
    const impactScore = FFTService.calculateImpactScore(peaks, filtered);
    const regularityScore = FFTService.calculateRegularityScore(cadence);
    
    const cadenceScore = FFTService.calculateCadenceScore(cadence);
    const contactTimeScore = Math.max(50, FFTService.calculateContactTimeScore(contactTime));
    
    const overallScore = Math.round(
      (cadenceScore + contactTimeScore + symmetryScore + stabilityScore + impactScore) / 5
    );
    
    const cadenceDistribution = this.generateCadenceDistribution(cadence);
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
      peakImpacts
    };
  }
  
  private static generateCadenceDistribution(cadence: number): number[] {
    const distribution: number[] = [];
    const base = cadence - 20;
    for (let i = 0; i < 10; i++) {
      const center = base + i * 5;
      const distance = Math.abs(center - cadence);
      distribution.push(Math.max(0, 10 - distance));
    }
    return distribution;
  }
  
  static generateDemoData(duration: number = 30): AccelerationPoint[] {
    const sampleRate = 100;
    const data: AccelerationPoint[] = [];
    const totalSamples = duration * sampleRate;
    
    const stepFrequency = 3; 
    const amplitude = 15;
    
    for (let i = 0; i < totalSamples; i++) {
      const t = i / sampleRate;
      const stepPhase = (t * stepFrequency * Math.PI) % Math.PI;
      
      const stepPulse = Math.sin(stepPhase) ** 4;
      
      const x = (Math.random() - 0.5) * 2 + stepPulse * 2;
      const y = 9.81 + stepPulse * amplitude + (Math.random() - 0.5) * 1;
      const z = (Math.random() - 0.5) * 2 + stepPulse * 3;
      
      data.push({
        timestamp: i * 10,
        x,
        y,
        z,
        magnitude: Math.sqrt(x ** 2 + y ** 2 + z ** 2)
      });
    }
    
    return data;
  }
}
