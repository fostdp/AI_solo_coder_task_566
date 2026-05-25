import { useNavigate } from 'react-router-dom';
import { BarChart3, Zap, RefreshCw, ArrowLeft, Clock, Footprints, Split } from 'lucide-react';
import { useGaitStore } from '../store/useGaitStore';
import { GaitRadarChart } from '../components/GaitRadarChart';
import { ScoreCard } from '../components/ScoreCard';

const getScoreLabel = (score: number): string => {
  if (score >= 85) return '优秀';
  if (score >= 70) return '良好';
  if (score >= 55) return '一般';
  return '需改进';
};

export const ReportPage = () => {
  const navigate = useNavigate();
  const { currentAnalysis, clearData, loadDemoAnalysis, isLoading } = useGaitStore();

  if (!currentAnalysis) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 p-4 flex items-center justify-center">
        <div className="text-center">
          <BarChart3 className="w-16 h-16 text-gray-600 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-white mb-2">暂无分析结果</h2>
          <p className="text-gray-400 mb-6">请先进行步态采集或加载演示数据</p>
          <div className="flex gap-4 justify-center">
            <button
              onClick={() => navigate('/')}
              className="px-6 py-3 bg-orange-500 hover:bg-orange-600 text-white rounded-lg font-medium transition-colors"
            >
              去采集
            </button>
            <button
              onClick={loadDemoAnalysis}
              disabled={isLoading}
              className="px-6 py-3 bg-gray-700 hover:bg-gray-600 text-white rounded-lg font-medium transition-colors flex items-center gap-2 disabled:opacity-50"
            >
              {isLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : null}
              加载演示
            </button>
          </div>
        </div>
      </div>
    );
  }

  const cadenceScore = Math.min(100, currentAnalysis.cadence / 2);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 p-4">
      <div className="max-w-lg mx-auto">
        <button
          onClick={() => navigate('/')}
          className="flex items-center gap-2 text-gray-400 hover:text-white mb-6 transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
          返回采集
        </button>

        <div className="text-center mb-6">
          <h1 className="text-2xl font-bold text-white mb-2">步态分析报告</h1>
          <p className="text-gray-400 text-sm">
            {new Date().toLocaleDateString('zh-CN', {
              year: 'numeric',
              month: 'long',
              day: 'numeric'
            })}
          </p>
        </div>

        <div className="bg-gray-800/50 rounded-xl p-6 mb-6 backdrop-blur">
          <div className="flex justify-center mb-6">
            <ScoreCard
              score={currentAnalysis.overallScore}
              label="综合评分"
              size="lg"
            />
          </div>
          
          <div className="text-center">
            <span className={`inline-block px-4 py-1 rounded-full text-sm font-medium ${
              currentAnalysis.overallScore >= 85
                ? 'bg-green-500/20 text-green-400'
                : currentAnalysis.overallScore >= 70
                ? 'bg-yellow-500/20 text-yellow-400'
                : 'bg-red-500/20 text-red-400'
            }`}>
              {getScoreLabel(currentAnalysis.overallScore)}
            </span>
          </div>
        </div>

        <div className="bg-gray-800/50 rounded-xl p-6 mb-6 backdrop-blur">
          <h3 className="text-white font-semibold mb-4">雷达图分析</h3>
          <GaitRadarChart analysis={currentAnalysis} />
        </div>

        <div className="grid grid-cols-2 gap-4 mb-6">
          <div className="bg-gray-800/50 rounded-xl p-4 backdrop-blur">
            <div className="flex items-center gap-2 mb-2">
              <Footprints className="w-5 h-5 text-orange-500" />
              <span className="text-gray-400 text-sm">步频</span>
            </div>
            <p className="text-3xl font-bold text-white">
              {currentAnalysis.cadence}
              <span className="text-lg text-gray-500 ml-1">步/分</span>
            </p>
            <p className="text-xs text-gray-500 mt-1">
              得分: {Math.round(cadenceScore)}
            </p>
          </div>

          <div className="bg-gray-800/50 rounded-xl p-4 backdrop-blur">
            <div className="flex items-center gap-2 mb-2">
              <Clock className="w-5 h-5 text-blue-500" />
              <span className="text-gray-400 text-sm">平均触地时间</span>
            </div>
            <p className="text-3xl font-bold text-white">
              {currentAnalysis.averageContactTime}
              <span className="text-lg text-gray-500 ml-1">ms</span>
            </p>
            <p className="text-xs text-gray-500 mt-1">
              {currentAnalysis.averageContactTime < 250 ? '✓ 优秀' : 
               currentAnalysis.averageContactTime < 300 ? '良好' : '需改进'}
            </p>
          </div>

          <div className="bg-gray-800/50 rounded-xl p-4 backdrop-blur">
            <div className="flex items-center gap-2 mb-2">
              <Split className="w-5 h-5 text-green-500" />
              <span className="text-gray-400 text-sm">对称性</span>
            </div>
            <p className="text-3xl font-bold text-white">
              {currentAnalysis.symmetryScore}
              <span className="text-lg text-gray-500 ml-1">%</span>
            </p>
            <p className="text-xs text-gray-500 mt-1">
              左右脚平衡度
            </p>
          </div>

          <div className="bg-gray-800/50 rounded-xl p-4 backdrop-blur">
            <div className="flex items-center gap-2 mb-2">
              <Zap className="w-5 h-5 text-yellow-500" />
              <span className="text-gray-400 text-sm">冲击力</span>
            </div>
            <p className="text-3xl font-bold text-white">
              {currentAnalysis.impactScore}
              <span className="text-lg text-gray-500 ml-1">分</span>
            </p>
            <p className="text-xs text-gray-500 mt-1">
              着地冲击力评估
            </p>
          </div>
        </div>

        <div className="bg-gray-800/50 rounded-xl p-6 mb-6 backdrop-blur">
          <h3 className="text-white font-semibold mb-4">💡 改进建议</h3>
          <ul className="space-y-3">
            {currentAnalysis.cadence < 160 && (
              <li className="flex items-start gap-2 text-gray-300 text-sm">
              <span className="text-orange-500 mt-0.5">•</span>
              步频偏低，建议尝试小步快频训练，目标180步/分钟
            </li>
            )}
            {currentAnalysis.averageContactTime > 280 && (
              <li className="flex items-start gap-2 text-gray-300 text-sm">
              <span className="text-orange-500 mt-0.5">•</span>
              触地时间较长，尝试提高脚掌翻转速度
            </li>
            )}
            {currentAnalysis.symmetryScore < 85 && (
              <li className="flex items-start gap-2 text-gray-300 text-sm">
              <span className="text-orange-500 mt-0.5">•</span>
              左右脚对称性需加强，注意平衡训练
            </li>
            )}
            {currentAnalysis.impactScore < 75 && (
              <li className="flex items-start gap-2 text-gray-300 text-sm">
              <span className="text-orange-500 mt-0.5">•</span>
              冲击力较大，注意着地缓冲，选择合适的跑鞋
            </li>
            )}
            {currentAnalysis.overallScore >= 80 && (
              <li className="flex items-start gap-2 text-green-400 text-sm">
              <span className="text-green-500 mt-0.5">✓</span>
              整体步态良好，继续保持！
            </li>
            )}
          </ul>
        </div>

        <div className="flex gap-4">
          <button
            onClick={clearData}
            className="flex-1 py-3 bg-gray-700 hover:bg-gray-600 text-white rounded-lg font-medium transition-colors"
          >
            清除结果
          </button>
          <button
            onClick={() => navigate('/history')}
            className="flex-1 py-3 bg-orange-500 hover:bg-orange-600 text-white rounded-lg font-medium transition-colors"
          >
            查看历史
          </button>
        </div>
      </div>
    </div>
  );
};
