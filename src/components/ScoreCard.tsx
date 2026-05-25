interface ScoreCardProps {
  score?: number | null;
  label: string;
  icon?: React.ReactNode;
  size?: 'sm' | 'md' | 'lg';
}

const getScoreColor = (score: number): string => {
  if (score >= 80) return 'text-green-500';
  if (score >= 60) return 'text-yellow-500';
  return 'text-red-500';
};

const getRingColor = (score: number): string => {
  if (score >= 80) return '#1A936F';
  if (score >= 60) return '#F4D35E';
  return '#EF476F';
};

export const ScoreCard = ({ score, label, icon, size = 'md' }: ScoreCardProps) => {
  const safeScore = Math.max(0, Math.min(100, score ?? 0));

  const sizeClasses = {
    sm: {
      container: 'w-20 h-20',
      text: 'text-xl',
      stroke: 8
    },
    md: {
      container: 'w-32 h-32',
      text: 'text-3xl',
      stroke: 10
    },
    lg: {
      container: 'w-40 h-40',
      text: 'text-5xl',
      stroke: 12
    }
  };

  const sizeConfig = sizeClasses[size];
  const ringColor = getRingColor(safeScore);
  const circumference = 2 * Math.PI * 45;
  const offset = circumference - (safeScore / 100) * circumference;

  return (
    <div className="flex flex-col items-center">
      <div className={`${sizeConfig.container} relative`}>
        <svg className="w-full h-full transform -rotate-90">
          <circle
            cx="50%"
            cy="50%"
            r="45%"
            stroke="#374151"
            strokeWidth={sizeConfig.stroke}
            fill="none"
          />
          <circle
            cx="50%"
            cy="50%"
            r="45%"
            stroke={ringColor}
            strokeWidth={sizeConfig.stroke}
            fill="none"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
            className="transition-all duration-1000"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          {icon}
          <span className={`${sizeConfig.text} font-bold ${getScoreColor(safeScore)}`}>
            {safeScore}
          </span>
        </div>
      </div>
      <span className="mt-2 text-gray-400 text-sm font-medium">{label}</span>
    </div>
  );
};
