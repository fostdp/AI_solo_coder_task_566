import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Settings as SettingsIcon, ArrowLeft, User, Ruler, Weight, Save, Info } from 'lucide-react';
import { useGaitStore } from '../store/useGaitStore';

export const SettingsPage = () => {
  const navigate = useNavigate();
  const { userProfile, updateUserProfile, loadUserProfile, isLoading } = useGaitStore();

  const [name, setName] = useState('');
  const [height, setHeight] = useState(175);
  const [weight, setWeight] = useState(70);
  const [sampleRate, setSampleRate] = useState(100);

  useEffect(() => {
    loadUserProfile();
  }, [loadUserProfile]);

  useEffect(() => {
    if (userProfile) {
      setName(userProfile.name || '');
      setHeight(userProfile.height || 175);
      setWeight(userProfile.weight || 70);
      setSampleRate(userProfile.preferredSampleRate || 100);
    }
  }, [userProfile]);

  const handleSave = async () => {
    await updateUserProfile({
      name,
      height,
      weight,
      preferredSampleRate: sampleRate
    });
  };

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
            <SettingsIcon className="w-8 h-8 text-blue-500" />
            <h1 className="text-2xl font-bold text-white">设置</h1>
          </div>
        </div>

        <div className="bg-gray-800/50 rounded-xl p-6 mb-6 backdrop-blur">
          <div className="flex items-center gap-2 mb-4">
            <User className="w-5 h-5 text-orange-500" />
            <h3 className="text-white font-semibold">个人信息</h3>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-gray-400 text-sm mb-2">姓名</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-4 py-3 bg-gray-900 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-orange-500 transition-colors"
                placeholder="输入您的姓名"
              />
            </div>

            <div>
              <label className="block text-gray-400 text-sm mb-2">
                <div className="flex items-center gap-2">
                  <Ruler className="w-4 h-4" />
                  身高 (cm)
                </div>
              </label>
              <input
                type="number"
                value={height}
                onChange={(e) => setHeight(Number(e.target.value))}
                className="w-full px-4 py-3 bg-gray-900 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-orange-500 transition-colors"
                placeholder="175"
              />
            </div>

            <div>
              <label className="block text-gray-400 text-sm mb-2">
                <div className="flex items-center gap-2">
                  <Weight className="w-4 h-4" />
                  体重 (kg)
                </div>
              </label>
              <input
                type="number"
                value={weight}
                onChange={(e) => setWeight(Number(e.target.value))}
                className="w-full px-4 py-3 bg-gray-900 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-orange-500 transition-colors"
                placeholder="70"
              />
            </div>
          </div>
        </div>

        <div className="bg-gray-800/50 rounded-xl p-6 mb-6 backdrop-blur">
          <div className="flex items-center gap-2 mb-4">
            <Info className="w-5 h-5 text-blue-500" />
            <h3 className="text-white font-semibold">采集设置</h3>
          </div>

          <div>
            <label className="block text-gray-400 text-sm mb-2">采样率 (Hz)</label>
            <select
              value={sampleRate}
              onChange={(e) => setSampleRate(Number(e.target.value))}
              className="w-full px-4 py-3 bg-gray-900 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-orange-500 transition-colors"
            >
              <option value={50}>50 Hz (低功耗)</option>
              <option value={100}>100 Hz (推荐)</option>
              <option value={200}>200 Hz (高精度)</option>
            </select>
            <p className="text-gray-500 text-xs mt-2">
              更高的采样率可以提供更精确的分析结果，但会消耗更多电量
            </p>
          </div>
        </div>

        <button
          onClick={handleSave}
          disabled={isLoading}
          className="w-full flex items-center justify-center gap-2 py-4 bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white rounded-xl font-semibold transition-all disabled:opacity-50"
        >
          <Save className="w-5 h-5" />
          保存设置
        </button>

        <div className="mt-8 text-center text-gray-600 text-xs">
          <p>步态分析器 v1.0.0</p>
          <p className="mt-1">基于加速度计的跑步姿态分析</p>
        </div>
      </div>
    </div>
  );
};
