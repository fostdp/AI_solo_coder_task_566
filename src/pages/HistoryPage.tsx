import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { History, ArrowLeft, Calendar, TrendingUp, Loader2 } from 'lucide-react';
import { useGaitStore } from '../store/useGaitStore';
import type { RunRecord } from '../types';

const formatDate = (dateStr: string): string => {
  const date = new Date(dateStr);
  return date.toLocaleDateString('zh-CN', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

const formatDuration = (seconds: number): string => {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}'${secs}"`;
};

const getScoreColor = (score: number): string => {
  if (score >= 80) return 'text-green-500';
  if (score >= 60) return 'text-yellow-500';
  return 'text-red-500';
};

const RunCard = ({ run }: { run: RunRecord }) => {
  const navigate = useNavigate();
  
  return (
    <div
      onClick={() => navigate(`/report/${run._id}`)}
      className="bg-gray-800/50 rounded-xl p-4 backdrop-blur cursor-pointer hover:bg-gray-800 transition-colors"
    >
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2 text-gray-400 text-sm">
          <Calendar className="w-4 h-4" />
          {formatDate(run.createdAt || run.startTime)}
        </div>
        {run.analysis && (
          <div className={`text-2xl font-bold ${getScoreColor(run.analysis.overallScore)}`}>
            {run.analysis.overallScore}
          </div>
        )}
      </div>
      
      <div className="grid grid-cols-3 gap-4 text-center">
        <div>
          <p className="text-gray-500 text-xs">时长</p>
          <p className="text-white font-semibold">{formatDuration(run.duration)}</p>
        </div>
        <div>
          <p className="text-gray-500 text-xs">步频</p>
          <p className="text-white font-semibold">
            {run.analysis?.cadence || '-'} 步/分
          </p>
        </div>
        <div>
          <p className="text-gray-500 text-xs">触地时间</p>
          <p className="text-white font-semibold">
            {run.analysis?.averageContactTime || '-'}ms
          </p>
        </div>
      </div>
    </div>
  );
};

export const HistoryPage = () => {
  const navigate = useNavigate();
  const { runHistory, loadRunHistory, isLoading } = useGaitStore();

  useEffect(() => {
    loadRunHistory();
  }, [loadRunHistory]);

  const avgScore = runHistory.length > 0
    ? Math.round(
      runHistory.reduce((sum, run) => sum + (run.analysis?.overallScore || 0), 0) /
      runHistory.length
    )
    : 0;

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 p-4">
      <div className="max-w-lg mx-auto">
        <button
          onClick={() => navigate('/')}
          className="flex items-center gap-2 text-gray-400 hover:text-white mb-6 transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
          返回
        </button>

        <div className="text-center mb-6">
          <div className="inline-flex items-center gap-2 mb-2">
            <History className="w-8 h-8 text-blue-500" />
            <h1 className="text-2xl font-bold text-white">历史记录</h1>
          </div>
          <p className="text-gray-400 text-sm">
            共 {runHistory.length} 次记录
          </p>
        </div>

        {runHistory.length > 0 && (
          <div className="bg-gradient-to-r from-orange-500/20 to-blue-500/20 rounded-xl p-6 mb-6 border border-orange-500/30">
            <div className="flex items-center gap-2 mb-2">
              <TrendingUp className="w-5 h-5 text-orange-500" />
              <span className="text-gray-300 text-sm">平均评分</span>
            </div>
            <div className={`text-4xl font-bold ${getScoreColor(avgScore)}`}>
              {avgScore}
              <span className="text-lg text-gray-500 ml-1">分</span>
            </div>
          </div>
        )}

        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 text-gray-500 animate-spin" />
          </div>
        ) : runHistory.length === 0 ? (
          <div className="text-center py-12">
            <History className="w-16 h-16 text-gray-600 mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-white mb-2">暂无历史记录</h2>
            <p className="text-gray-400 mb-6">完成第一次步态采集后将显示在这里</p>
            <button
              onClick={() => navigate('/')}
              className="px-6 py-3 bg-orange-500 hover:bg-orange-600 text-white rounded-lg font-medium transition-colors"
            >
              开始采集
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {runHistory.map((run) => (
              <RunCard key={run._id} run={run} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
