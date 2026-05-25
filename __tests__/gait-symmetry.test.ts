import { GaitAnalysisService } from '../api/services';

describe('步态对称性评分测试', () => {
  const SAMPLE_RATE = 100;

  const generateSymmetricData = (duration: number, amplitude: number = 15) => {
    const data: { timestamp: number; x: number; y: number; z: number }[] = [];
    const totalSamples = duration * SAMPLE_RATE;
    const stepFrequency = 3;

    for (let i = 0; i < totalSamples; i++) {
      const t = i / SAMPLE_RATE;
      const phase = (t * stepFrequency * Math.PI) % Math.PI;
      const stepPulse = Math.pow(Math.sin(phase), 4) * amplitude;

      data.push({
        timestamp: i * 10,
        x: (Math.random() - 0.5) * 2 + stepPulse * 0.1,
        y: 9.81 + stepPulse + (Math.random() - 0.5) * 0.5,
        z: (Math.random() - 0.5) * 2 + stepPulse * 0.1
      });
    }

    return data;
  };

  const generateAsymmetricData = (duration: number, amplitude: number = 15, asymmetryRatio: number = 0.3) => {
    const data: { timestamp: number; x: number; y: number; z: number }[] = [];
    const totalSamples = duration * SAMPLE_RATE;
    const stepFrequency = 3;

    for (let i = 0; i < totalSamples; i++) {
      const t = i / SAMPLE_RATE;
      const phase = (t * stepFrequency * Math.PI) % Math.PI;
      const stepCycle = Math.floor(t * stepFrequency) % 2;
      const stepPulse = Math.pow(Math.sin(phase), 4) * amplitude;

      const amplitudeMod = stepCycle === 0 ? 1 : (1 - asymmetryRatio);

      data.push({
        timestamp: i * 10,
        x: (Math.random() - 0.5) * 2 + stepPulse * 0.1 * amplitudeMod,
        y: 9.81 + stepPulse * amplitudeMod + (Math.random() - 0.5) * 0.5,
        z: (Math.random() - 0.5) * 2 + stepPulse * 0.1 * amplitudeMod
      });
    }

    return data;
  };

  test('对称步态数据 - 对称性评分应 > 90', () => {
    const duration = 30;
    const symmetricData = generateSymmetricData(duration);
    const analysis = GaitAnalysisService.analyze(symmetricData, SAMPLE_RATE, duration);

    console.log(`对称步态 - 对称性评分: ${analysis.symmetryScore}`);
    console.log(`步频: ${analysis.cadence} 步/分`);
    console.log(`稳定性评分: ${analysis.stabilityScore}`);

    expect(analysis.symmetryScore).toBeGreaterThan(90);
    expect(analysis.overallScore).toBeGreaterThan(65);
  });

  test('非对称步态数据（幅值差30%）- 对称性评分应明显降低', () => {
    const duration = 30;
    const asymmetricData = generateAsymmetricData(duration, 15, 0.3);
    const analysis = GaitAnalysisService.analyze(asymmetricData, SAMPLE_RATE, duration);

    console.log(`非对称步态 - 对称性评分: ${analysis.symmetryScore}`);
    console.log(`步频: ${analysis.cadence} 步/分`);
    console.log(`稳定性评分: ${analysis.stabilityScore}`);

    expect(analysis.symmetryScore).toBeLessThan(90);
  });

  test('对称性差异验证 - 对称数据评分显著高于非对称数据', () => {
    const duration = 30;
    const symmetricData = generateSymmetricData(duration);
    const asymmetricData = generateAsymmetricData(duration, 15, 0.3);

    const symmetricAnalysis = GaitAnalysisService.analyze(symmetricData, SAMPLE_RATE, duration);
    const asymmetricAnalysis = GaitAnalysisService.analyze(asymmetricData, SAMPLE_RATE, duration);

    const scoreDiff = symmetricAnalysis.symmetryScore - asymmetricAnalysis.symmetryScore;

    console.log(`对称步态评分: ${symmetricAnalysis.symmetryScore}`);
    console.log(`非对称步态评分: ${asymmetricAnalysis.symmetryScore}`);
    console.log(`评分差异: ${scoreDiff}`);

    expect(scoreDiff).toBeGreaterThan(5);
  });

  test('不同不对称程度测试 - 不对称程度越高评分越低', () => {
    const duration = 30;
    const testCases = [0.1, 0.2, 0.4];
    const scores: number[] = [];

    testCases.forEach((ratio) => {
      const data = generateAsymmetricData(duration, 15, ratio);
      const analysis = GaitAnalysisService.analyze(data, SAMPLE_RATE, duration);
      scores.push(analysis.symmetryScore);
      console.log(`不对称率${ratio * 100}% - 对称性评分: ${analysis.symmetryScore}`);
    });

    for (let i = 1; i < scores.length; i++) {
      expect(scores[i]).toBeLessThanOrEqual(scores[i - 1] + 5);
    }
  });
});
