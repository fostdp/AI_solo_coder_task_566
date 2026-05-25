import { Point } from '@influxdata/influxdb-client';
import { getWriteApi, getQueryApi, getConfig } from '../influxdb';
import type { GaitAnalysis } from '../../src/types';

export interface AccelerationPoint {
  timestamp: number;
  x: number;
  y: number;
  z: number;
  magnitude?: number;
}

export interface RunRecord {
  runId: string;
  userId: string;
  startTime: Date;
  endTime: Date;
  duration: number;
  sampleRate: number;
  dataPoints: number;
  analysis?: GaitAnalysis;
}

export class RunRepository {
  private static MEASUREMENT_ACCELERATION = 'acceleration';
  private static MEASUREMENT_RUN = 'run';
  private static MEASUREMENT_ANALYSIS = 'analysis';

  static async saveRun(
    runId: string,
    userId: string,
    startTime: Date,
    endTime: Date,
    duration: number,
    sampleRate: number,
    dataPoints: number
  ): Promise<void> {
    const writeApi = getWriteApi();
    
    const point = new Point(this.MEASUREMENT_RUN)
      .tag('userId', userId)
      .tag('runId', runId)
      .timestamp(startTime)
      .intField('duration', duration)
      .intField('sampleRate', sampleRate)
      .intField('dataPoints', dataPoints)
      .stringField('endTime', endTime.toISOString());

    writeApi.writePoint(point);
    await writeApi.flush();
  }

  static async saveAccelerationData(
    runId: string,
    userId: string,
    data: AccelerationPoint[]
  ): Promise<void> {
    const writeApi = getWriteApi();
    const points: Point[] = [];

    for (const point of data) {
      const influxPoint = new Point(this.MEASUREMENT_ACCELERATION)
        .tag('userId', userId)
        .tag('runId', runId)
        .timestamp(new Date(point.timestamp))
        .floatField('x', point.x)
        .floatField('y', point.y)
        .floatField('z', point.z);
      
      if (point.magnitude !== undefined) {
        influxPoint.floatField('magnitude', point.magnitude);
      }
      
      points.push(influxPoint);
    }

    writeApi.writePoints(points);
    await writeApi.flush();
  }

  static async saveAnalysis(
    runId: string,
    userId: string,
    analysis: GaitAnalysis
  ): Promise<void> {
    const writeApi = getWriteApi();

    const point = new Point(this.MEASUREMENT_ANALYSIS)
      .tag('userId', userId)
      .tag('runId', runId)
      .timestamp(new Date())
      .intField('cadence', analysis.cadence)
      .floatField('contactTime', analysis.averageContactTime)
      .floatField('symmetryScore', analysis.symmetryScore)
      .floatField('stabilityScore', analysis.stabilityScore)
      .floatField('impactScore', analysis.impactScore)
      .floatField('regularityScore', analysis.regularityScore)
      .floatField('overallScore', analysis.overallScore)
      .stringField('cadenceDistribution', JSON.stringify(analysis.cadenceDistribution))
      .stringField('stepTimings', JSON.stringify(analysis.stepTimings))
      .floatField('leftRightRatio', analysis.leftRightRatio)
      .stringField('peakImpacts', JSON.stringify(analysis.peakImpacts));

    writeApi.writePoint(point);
    await writeApi.flush();
  }

  static async getRunById(runId: string, userId: string): Promise<RunRecord | null> {
    const queryApi = getQueryApi();
    const config = getConfig();

    const fluxQuery = `
      from(bucket: "${config.bucket}")
        |> range(start: -30d)
        |> filter(fn: (r) => r._measurement == "${this.MEASUREMENT_RUN}" and r.runId == "${runId}" and r.userId == "${userId}")
        |> pivot(rowKey:["_time"], columnKey: ["_field"], valueColumn: "_value")
        |> keep(columns: ["_time", "runId", "userId", "duration", "sampleRate", "dataPoints", "endTime"])
        |> limit(n:1)
    `;

    const result = await queryApi.collectRows(fluxQuery);
    
    if (result.length === 0) return null;

    const row = result[0] as any;
    return {
      runId: row.runId,
      userId: row.userId,
      startTime: new Date(row._time),
      endTime: new Date(row.endTime),
      duration: row.duration,
      sampleRate: row.sampleRate,
      dataPoints: row.dataPoints
    };
  }

  static async getRunsByUserId(
    userId: string,
    limit: number = 10,
    offset: number = 0
  ): Promise<RunRecord[]> {
    const queryApi = getQueryApi();
    const config = getConfig();

    const fluxQuery = `
      from(bucket: "${config.bucket}")
        |> range(start: -30d)
        |> filter(fn: (r) => r._measurement == "${this.MEASUREMENT_RUN}" and r.userId == "${userId}")
        |> pivot(rowKey:["_time"], columnKey: ["_field"], valueColumn: "_value")
        |> keep(columns: ["_time", "runId", "userId", "duration", "sampleRate", "dataPoints", "endTime"])
        |> sort(columns: ["_time"], desc: true)
        |> limit(n:${limit}, offset:${offset})
    `;

    const result = await queryApi.collectRows(fluxQuery);
    
    return result.map((row: any) => ({
      runId: row.runId,
      userId: row.userId,
      startTime: new Date(row._time),
      endTime: new Date(row.endTime),
      duration: row.duration,
      sampleRate: row.sampleRate,
      dataPoints: row.dataPoints
    }));
  }

  static async getAccelerationData(runId: string, userId: string): Promise<AccelerationPoint[]> {
    const queryApi = getQueryApi();
    const config = getConfig();

    const fluxQuery = `
      from(bucket: "${config.bucket}")
        |> range(start: -30d)
        |> filter(fn: (r) => r._measurement == "${this.MEASUREMENT_ACCELERATION}" and r.runId == "${runId}" and r.userId == "${userId}")
        |> pivot(rowKey:["_time"], columnKey: ["_field"], valueColumn: "_value")
        |> keep(columns: ["_time", "x", "y", "z", "magnitude"])
        |> sort(columns: ["_time"])
    `;

    const result = await queryApi.collectRows(fluxQuery);
    
    return result.map((row: any) => ({
      timestamp: new Date(row._time).getTime(),
      x: row.x,
      y: row.y,
      z: row.z,
      magnitude: row.magnitude
    }));
  }

  static async getAnalysis(runId: string, userId: string): Promise<GaitAnalysis | null> {
    const queryApi = getQueryApi();
    const config = getConfig();

    const fluxQuery = `
      from(bucket: "${config.bucket}")
        |> range(start: -30d)
        |> filter(fn: (r) => r._measurement == "${this.MEASUREMENT_ANALYSIS}" and r.runId == "${runId}" and r.userId == "${userId}")
        |> pivot(rowKey:["_time"], columnKey: ["_field"], valueColumn: "_value")
        |> keep(columns: ["cadence", "contactTime", "symmetryScore", "stabilityScore", "impactScore", "regularityScore", "overallScore", "cadenceDistribution", "stepTimings", "leftRightRatio", "peakImpacts"])
        |> limit(n:1)
    `;

    const result = await queryApi.collectRows(fluxQuery);
    
    if (result.length === 0) return null;

    const row = result[0] as any;
    return {
      cadence: row.cadence,
      averageContactTime: row.contactTime,
      symmetryScore: row.symmetryScore,
      stabilityScore: row.stabilityScore,
      impactScore: row.impactScore,
      regularityScore: row.regularityScore,
      overallScore: row.overallScore,
      cadenceDistribution: JSON.parse(row.cadenceDistribution || '[]'),
      stepTimings: JSON.parse(row.stepTimings || '[]'),
      leftRightRatio: row.leftRightRatio,
      peakImpacts: JSON.parse(row.peakImpacts || '[]')
    };
  }

  static async deleteRun(runId: string, userId: string): Promise<void> {
    const queryApi = getQueryApi();
    const config = getConfig();

    const deleteQuery = `
      import "experimental"
      
      experimental.delete(
        start: 0,
        stop: now(),
        predicate: (r) => r.runId == "${runId}" and r.userId == "${userId}",
        bucket: "${config.bucket}",
        org: "${config.org}"
      )
    `;

    await queryApi.queryRaw(deleteQuery);
  }
}
