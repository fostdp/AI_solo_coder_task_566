import { GaitAnalysisService } from '../api/services';

describe('大数据量上传测试', () => {
  const SAMPLE_RATE = 100;

  test('1小时跑步数据 - 接口不超时且返回正确分析结果', () => {
    const startTime = Date.now();
    const duration = 3600;
    const largeData = GaitAnalysisService.generateDemoData(duration);

    console.log(`数据点数量: ${largeData.length}`);
    console.log(`预估数据大小: ${(JSON.stringify(largeData).length / 1024 / 1024).toFixed(2)} MB`);

    const analysis = GaitAnalysisService.analyze(largeData, SAMPLE_RATE, duration);

    const endTime = Date.now();
    const processingTime = endTime - startTime;

    console.log(`处理时间: ${processingTime}ms`);
    console.log(`步频: ${analysis.cadence} 步/分`);
    console.log(`综合评分: ${analysis.overallScore}`);

    expect(analysis.cadence).toBeGreaterThan(150);
    expect(analysis.cadence).toBeLessThan(300);
    expect(analysis.overallScore).toBeGreaterThan(50);
    expect(processingTime).toBeLessThan(60000);
  }, 120000);

  test('分块上传1小时数据 - 每个分块分析成功', () => {
    const duration = 3600;
    const largeData = GaitAnalysisService.generateDemoData(duration);
    const CHUNK_SIZE = 5000;
    const totalChunks = Math.ceil(largeData.length / CHUNK_SIZE);

    console.log(`总分块数: ${totalChunks}`);

    for (let i = 0; i < totalChunks; i++) {
      const start = i * CHUNK_SIZE;
      const end = Math.min(start + CHUNK_SIZE, largeData.length);
      const chunk = largeData.slice(start, end);

      const chunkStartTime = Date.now();
      const chunkDuration = (chunk.length / SAMPLE_RATE);
      const chunkAnalysis = GaitAnalysisService.analyze(chunk, SAMPLE_RATE, chunkDuration);
      const chunkEndTime = Date.now();

      expect(chunkAnalysis).toBeDefined();
      expect(chunkAnalysis.cadence).toBeDefined();

      if (i % 5 === 0) {
        console.log(`分块 ${i + 1}/${totalChunks} 分析完成 (${chunkEndTime - chunkStartTime}ms) - 步频: ${chunkAnalysis.cadence}`);
      }
    }

    console.log('所有分块分析完成');
  }, 180000);

  test('步频曲线数据点数验证', () => {
    const duration = 300;
    const data = GaitAnalysisService.generateDemoData(duration);
    const analysis = GaitAnalysisService.analyze(data, SAMPLE_RATE, duration);

    console.log(`步频分布数组长度: ${analysis.cadenceDistribution.length}`);
    console.log(`峰值冲击力数量: ${analysis.peakImpacts.length}`);
    console.log(`时间步点数量: ${analysis.stepTimings.length}`);

    expect(analysis.cadenceDistribution).toBeDefined();
    expect(Array.isArray(analysis.cadenceDistribution)).toBe(true);
    expect(analysis.cadenceDistribution.length).toBeGreaterThan(0);

    expect(analysis.stepTimings).toBeDefined();
    expect(Array.isArray(analysis.stepTimings)).toBe(true);
    expect(analysis.stepTimings.length).toBeGreaterThan(100);

    expect(analysis.peakImpacts).toBeDefined();
    expect(Array.isArray(analysis.peakImpacts)).toBe(true);
    expect(analysis.peakImpacts.length).toBeGreaterThan(100);
  }, 60000);

  test('数据量递增性能测试', () => {
    const testDurations = [60, 300, 600, 1800];

    for (const duration of testDurations) {
      const data = GaitAnalysisService.generateDemoData(duration);
      const startTime = Date.now();

      const analysis = GaitAnalysisService.analyze(data, SAMPLE_RATE, duration);

      const endTime = Date.now();
      const processingTime = endTime - startTime;

      console.log(`${duration}秒数据 - ${data.length}点 - 处理时间: ${processingTime}ms`);

      expect(analysis).toBeDefined();
      expect(analysis.cadence).toBeGreaterThan(0);
      expect(processingTime).toBeLessThan(30000);
    }
  }, 180000);

  test('内存使用测试 - 处理大数据量后仍可正常工作', () => {
    const testRounds = 3;
    const results: number[] = [];

    for (let i = 0; i < testRounds; i++) {
      const duration = 600;
      const data = GaitAnalysisService.generateDemoData(duration);
      const startTime = Date.now();

      const analysis = GaitAnalysisService.analyze(data, SAMPLE_RATE, duration);
      const endTime = Date.now();

      results.push(endTime - startTime);
      console.log(`第${i + 1}轮 - ${duration}秒数据 - 处理时间: ${endTime - startTime}ms - 评分: ${analysis.overallScore}`);

      expect(analysis.overallScore).toBeGreaterThan(50);
    }

    const avgTime = results.reduce((a, b) => a + b, 0) / results.length;
    console.log(`平均处理时间: ${avgTime.toFixed(0)}ms`);
    expect(avgTime).toBeLessThan(5000);
  }, 120000);
});
