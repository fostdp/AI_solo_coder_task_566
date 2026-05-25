import { useCallback, useEffect, useState } from 'react';
import { Activity, Play, Square, Loader2, Smartphone } from 'lucide-react';
import { useGaitAnalysis } from '../providers/GaitAnalysisProvider';
import { useAccelerometer } from '../hooks/useAccelerometer';
import { AccelerationChart } from '../components/AccelerationChart';

export const RecordPage = () => {
  const {
    isRecording,
    isProcessing,
    isWorkerReady,
    accelerationData,
    currentAnalysis,
    lastError,
    sampleRate,
    recordingDuration,
    startRecording,
    stopRecording,
    addAccelerationData,
    setSampleRate,
    clearData
  } = useGaitAnalysis();

  const [hasRequested, setHasRequested] = useState(false);

  const handleData = useCallback(
    (data: any) => {
      addAccelerationData(data);
    },
    [addAccelerationData]
  );

  useEffect(() => {
    if (lastError) {
      const timer = setTimeout(() => clearData(), 5000);
      return () => clearTimeout(timer);
    }
  }, [lastError, clearData]);

  const handleStart = async () => {
    if (!isSupported) {
      console.warn('Accelerometer not supported');
      return;
    }

    if (!permissionGranted && !hasRequested) {
      const granted = await requestPermission();
      setHasRequested(true);
      if (!granted) {
        console.warn('Permission denied');
        return;
      }
    }

    startRecording();
  };

  const handleStop = async () => {
    await stopRecording();
  };

  const formatDuration = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const isLoading = isProcessing;

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 p-4">
      <div className="max-w-lg mx-auto">
        <div className="text-center mb-6">
          <div className="inline-flex items-center gap-2 mb-2">
            <Activity className="w-8 h-8 text-orange-500" />
            <h1 className="text-2xl font-bold text-white">步态分析</h1>
          </div>
          <p className="text-gray-400 text-sm">
            使用手机加速度计分析跑步姿态
          </p>
          {!isWorkerReady && (
            <p className="text-yellow-500 text-xs mt-1">
              ⏳ 信号处理引擎初始化中...
            </p>
          )}
        </div>

        {lastError && (
          <div className="mb-4 p-3 bg-red-500/20 border border-red-500/50 rounded-lg">
            <p className="text-red-400 text-sm text-center">{lastError}</p>
          </div>
        )}

        <div className="mb-6">
          <AccelerationChart data={accelerationData} />
        </div>

        <div className="bg-gray-800/50 rounded-xl p-6 backdrop-blur">
          <div className="text-center mb-6">
            <div className="text-5xl font-mono font-bold text-white mb-2">
              {formatDuration(recordingDuration)}
            </div>
            <p className="text-gray-400 text-sm">
              已采集: {accelerationData.length} 个数据点 @ {sampleRate}Hz
            </p>
            {currentAnalysis && (
              <p className="text-green-400 text-xs mt-2">
                ✓ 分析完成 - 步频: {currentAnalysis.cadence} 步/分
              </p>
            )}
          </div>

          <div className="flex justify-center gap-4 mb-6">
            {!isRecording ? (
              <button
                onClick={handleStart}
                disabled={isLoading || !isWorkerReady}
                className="flex items-center gap-2 px-8 py-4 bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white rounded-full font-semibold text-lg shadow-lg shadow-orange-500/30 transition-all transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isLoading ? (
                  <Loader2 className="w-6 h-6 animate-spin" />
                ) : (
                  <Play className="w-6 h-6" />
                )}
                {isLoading ? '分析中...' : '开始采集'}
              </button>
            ) : (
              <button
                onClick={handleStop}
                disabled={isLoading}
                className="flex items-center gap-2 px-8 py-4 bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white rounded-full font-semibold text-lg shadow-lg shadow-red-500/30 transition-all transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed animate-pulse"
              >
                <Square className="w-6 h-6" />
                停止采集
              </button>
            )}
          </div>

          <div className="flex justify-center gap-3">
            <button
              onClick={clearData}
              disabled={isRecording || accelerationData.length === 0}
              className="flex items-center gap-2 px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg font-medium text-sm transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              清除数据
            </button>
          </div>

          {!isSupported && (
            <div className="mt-4 p-3 bg-yellow-500/20 border border-yellow-500/50 rounded-lg">
              <p className="text-yellow-400 text-sm text-center">
                ⚠️ 您的设备不支持加速度计，请使用移动设备以获得完整功能
              </p>
            </div>
          )}
        </div>

        <div className="mt-6 text-center text-gray-500 text-xs">
          <p>💡 提示: 将手机固定在腰部或手臂上进行跑步</p>
          <p className="mt-1">采集完成后将自动进行步态分析</p>
        </div>
      </div>
    </div>
  );
};
