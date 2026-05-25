import app from './app.js';
import { connectInfluxDB, disconnectInfluxDB } from './influxdb';

const PORT = process.env.PORT || 3001;

try {
  connectInfluxDB();
} catch (error) {
  console.error('Failed to connect to InfluxDB:', error);
  process.exit(1);
}

const server = app.listen(PORT, () => {
  console.log(`Server ready on port ${PORT}`);
});

process.on('SIGTERM', () => {
  console.log('SIGTERM signal received');
  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  console.log('SIGINT signal received');
  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});

export default app;
