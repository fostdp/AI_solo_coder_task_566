import { useMemo } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import type { AccelerationPoint } from '../types';

interface AccelerationChartProps {
  data: AccelerationPoint[];
  maxPoints?: number;
}

export const AccelerationChart = ({ data, maxPoints = 200 }: AccelerationChartProps) => {
  const chartData = useMemo(() => {
    return data.slice(-maxPoints).map((point, index) => ({
      index,
      x: Number(point.x.toFixed(2)),
      y: Number(point.y.toFixed(2)),
      z: Number(point.z.toFixed(2)),
      magnitude: Number((point.magnitude || 0).toFixed(2))
    }));
  }, [data, maxPoints]);

  return (
    <div className="w-full h-64 bg-gray-900 rounded-lg p-4">
      <h3 className="text-white text-sm font-medium mb-2">Real-time Acceleration (m/s²)</h3>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={chartData}>
          <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
          <XAxis 
            dataKey="index" 
            stroke="#9CA3AF" 
            tick={{ fontSize: 10 }}
            tickLine={false}
          />
          <YAxis 
            stroke="#9CA3AF" 
            tick={{ fontSize: 10 }}
            tickLine={false}
            domain={[-20, 30]}
          />
          <Tooltip 
            contentStyle={{ 
              backgroundColor: '#1F2937', 
              border: 'none',
              borderRadius: '8px',
              color: 'white'
            }}
          />
          <Legend wrapperStyle={{ fontSize: '12px' }} />
          <Line 
            type="monotone" 
            dataKey="x" 
            stroke="#FF6B35" 
            strokeWidth={1.5}
            dot={false}
            name="X Axis"
          />
          <Line 
            type="monotone" 
            dataKey="y" 
            stroke="#1A936F" 
            strokeWidth={1.5}
            dot={false}
            name="Y Axis"
          />
          <Line 
            type="monotone" 
            dataKey="z" 
            stroke="#004E89" 
            strokeWidth={1.5}
            dot={false}
            name="Z Axis"
          />
          <Line 
            type="monotone" 
            dataKey="magnitude" 
            stroke="#F4D35E" 
            strokeWidth={2}
            dot={false}
            name="Magnitude"
            strokeDasharray="5 5"
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};
