import { InfluxDB, Point, WriteApi, QueryApi } from '@influxdata/influxdb-client';

interface InfluxDBConfig {
  url: string;
  token: string;
  org: string;
  bucket: string;
}

const config: InfluxDBConfig = {
  url: process.env.INFLUXDB_URL || 'http://localhost:8086',
  token: process.env.INFLUXDB_TOKEN || 'gait-super-secret-admin-token',
  org: process.env.INFLUXDB_ORG || 'gait-analysis',
  bucket: process.env.INFLUXDB_BUCKET || 'runs'
};

let influxDB: InfluxDB | null = null;
let writeApi: WriteApi | null = null;
let queryApi: QueryApi | null = null;

export const connectInfluxDB = (): void => {
  try {
    influxDB = new InfluxDB({
      url: config.url,
      token: config.token
    });

    writeApi = influxDB.getWriteApi(config.org, config.bucket, 'ns');
    queryApi = influxDB.getQueryApi(config.org);

    console.log(`InfluxDB connected successfully to ${config.url}`);
  } catch (error) {
    console.error('InfluxDB connection error:', error);
    process.exit(1);
  }
};

export const disconnectInfluxDB = async (): Promise<void> => {
  if (writeApi) {
    await writeApi.close();
  }
  console.log('InfluxDB disconnected');
};

export const getWriteApi = (): WriteApi => {
  if (!writeApi) {
    throw new Error('InfluxDB Write API not initialized');
  }
  return writeApi;
};

export const getQueryApi = (): QueryApi => {
  if (!queryApi) {
    throw new Error('InfluxDB Query API not initialized');
  }
  return queryApi;
};

export const getConfig = (): InfluxDBConfig => config;

export { Point };
