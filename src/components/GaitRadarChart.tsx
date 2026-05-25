import { useMemo } from 'react';
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer } from 'recharts';
import type { GaitAnalysis, RadarDataPoint } from '../types';

interface GaitRadarChartProps {
  analysis?: GaitAnalysis | null;
}

const getScoreColor = (score: number): string => {
  if (score >= 80) return '#1A936F';
  if (score >= 60) return '#F4D35E';
  return '#EF476F';
};

const DEFAULT_DATA: RadarDataPoint[] = [
  { subject: '步频', score: 0, fullMark: 100 },
  { subject: '对称性', score: 0, fullMark: 100 },
  { subject: '稳定性', score: 0, fullMark: 100 },
  { subject: '冲击力', score: 0, fullMark: 100 },
  { subject: '规律性', score: 0, fullMark: 100 }
];

export const GaitRadarChart = ({ analysis }: GaitRadarChartProps) => {
  const radarData: RadarDataPoint[] = useMemo(() => {
    if (!analysis) return DEFAULT_DATA;
    
    const cadenceScore = Math.min(100, (analysis.cadence || 0) / 2);
    const symmetryScore = analysis.symmetryScore ?? 0;
    const stabilityScore = analysis.stabilityScore ?? 0;
    const impactScore = analysis.impactScore ?? 0;
    const regularityScore = analysis.regularityScore ?? 0;

    return [
      { subject: '步频', score: cadenceScore, fullMark: 100 },
      { subject: '对称性', score: symmetryScore, fullMark: 100 },
      { subject: '稳定性', score: stabilityScore, fullMark: 100 },
      { subject: '冲击力', score: impactScore, fullMark: 100 },
      { subject: '规律性', score: regularityScore, fullMark: 100 }
    ];
  }, [analysis]);

  const overallScore = analysis?.overallScore ?? 0;
  const fillColor = getScoreColor(overallScore);

  return (
    <div className="w-full h-72">
      <ResponsiveContainer width="100%" height="100%">
        <RadarChart 
          data={radarData} 
          cx="50%" 
          cy="50%" 
          outerRadius="70%"
        >
          <PolarGrid stroke="#374151" />
          <PolarAngleAxis 
            dataKey="subject" 
            tick={{ fill: '#9CA3AF', fontSize: 12 }}
          />
          <PolarRadiusAxis 
            angle={90} 
            domain={[0, 100]} 
            tick={{ fill: '#6B7280', fontSize: 10 }}
            tickCount={5}
          />
          <Radar
            name="Score"
            dataKey="score"
            stroke={fillColor}
            fill={fillColor}
            fillOpacity={0.4}
            strokeWidth={2}
          />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
};
