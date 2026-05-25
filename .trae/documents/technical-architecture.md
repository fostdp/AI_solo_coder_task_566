## 1. 架构设计

```mermaid
graph TD
    subgraph "前端 (React + TypeScript + Vite)"
        A["传感器数据采集层 (DeviceMotion API)"]
        B["实时波形渲染 (Recharts)"]
        C["状态管理 (Zustand)"]
        D["UI组件 (TailwindCSS + Lucide)"]
        E["路由 (React Router)"]
        F["雷达图可视化 (Recharts Radar)"]
    end
    
    subgraph "后端 (Node.js + Express + TypeScript)"
        G["API控制器"]
        H["信号处理服务 (FFT)"]
        I["步态分析引擎"]
        J["数据访问层"]
    end
    
    subgraph "数据库 (MongoDB)"
        K["跑步记录表"]
        L["用户表"]
        M["分析结果表"]
    end
    
    A --> B
    A --> C
    C --> D
    D --> E
    D --> G
    G --> H
    H --> I
    I --> J
    J --> K
    J --> L
    J --> M
    I --> G
    G --> F
```

## 2. 技术描述

- **前端**: React@18 + TypeScript + Vite + TailwindCSS@3 + Zustand + Recharts + Lucide React
- **后端**: Node.js + Express@4 + TypeScript + Mongoose (MongoDB ODM)
- **数据库**: MongoDB (NoSQL文档数据库, 适合存储时序数据)
- **信号处理**: FFT (快速傅里叶变换) - 使用 dsp.js 或自定义实现
- **初始化工具**: vite-init (react-express-ts模板)

## 3. 路由定义

### 前端路由

| 路由 | 页面 | 功能 |
|-------|---------|------|
| / | 数据采集页面 | 加速度计数据采集、实时波形显示 |
| /report/:id | 分析报告页面 | 步态分析结果、雷达图、详细指标 |
| /history | 历史记录页面 | 跑步记录列表、趋势分析 |
| /settings | 设置页面 | 用户参数、传感器设置 |

### 后端API路由

| 方法 | 路由 | 功能 |
|-------|-------|------|
| POST | /api/runs | 上传跑步加速度数据 |
| GET | /api/runs | 获取所有跑步记录 |
| GET | /api/runs/:id | 获取单次跑步详情和分析结果 |
| DELETE | /api/runs/:id | 删除跑步记录 |
| POST | /api/analyze | 执行步态分析(FFT处理+特征提取) |
| GET | /api/user/profile | 获取用户信息 |
| PUT | /api/user/profile | 更新用户信息 |

## 4. API定义

### TypeScript 类型定义

```typescript
// 加速度数据点
interface AccelerationPoint {
  timestamp: number;      // 时间戳 (ms)
  x: number;              // X轴加速度 (m/s²)
  y: number;              // Y轴加速度 (m/s²)
  z: number;              // Z轴加速度 (m/s²)
  magnitude?: number;     // 合加速度
}

// 步态分析结果
interface GaitAnalysis {
  cadence: number;              // 步频 (步/分钟)
  averageContactTime: number;   // 平均触地时间 (ms)
  symmetryScore: number;        // 对称性得分 (0-100)
  stabilityScore: number;       // 稳定性得分 (0-100)
  impactScore: number;          // 冲击力得分 (0-100)
  regularityScore: number;      // 规律性得分 (0-100)
  overallScore: number;         // 综合评分 (0-100)
  cadenceDistribution: number[]; // 步频分布
  stepTimings: number[];        // 每步时间点
  leftRightRatio: number;       // 左右脚比例
  peakImpacts: number[];        // 峰值冲击力
}

// 跑步记录
interface RunRecord {
  id: string;
  userId: string;
  startTime: string;
  endTime: string;
  duration: number;             // 时长 (秒)
  sampleRate: number;           // 采样率 (Hz)
  dataPoints: number;           // 数据点数
  accelerationData: AccelerationPoint[];
  analysis?: GaitAnalysis;
  createdAt: string;
  updatedAt: string;
}

// 用户信息
interface UserProfile {
  id: string;
  name: string;
  height: number;               // 身高 (cm)
  weight: number;               // 体重 (kg)
  preferredSampleRate: number;  // 偏好采样率
  createdAt: string;
}
```

### 请求/响应示例

**POST /api/runs**
```typescript
// Request Body
{
  startTime: number;
  endTime: number;
  sampleRate: number;
  accelerationData: AccelerationPoint[];
}

// Response
{
  success: boolean;
  data: {
    runId: string;
    analysis: GaitAnalysis;
  };
}
```

**GET /api/runs/:id**
```typescript
// Response
{
  success: boolean;
  data: RunRecord;
}
```

## 5. 服务器架构

```mermaid
graph TD
    A["API路由层 (Routes)"] --> B["控制器层 (Controllers)"]
    B --> C["信号处理服务 (SignalService)"]
    B --> D["步态分析服务 (GaitService)"]
    C --> E["FFT处理器"]
    D --> F["特征提取器"]
    D --> G["评分计算器"]
    B --> H["数据访问层 (Repositories)"]
    H --> I["MongoDB数据库"]
```

## 6. 数据模型

### 6.1 ER图

```mermaid
erDiagram
    USERS {
        ObjectId id PK
        string name
        int height
        int weight
        int preferred_sample_rate
        datetime created_at
        datetime updated_at
    }
    
    RUN_RECORDS {
        ObjectId id PK
        ObjectId user_id FK
        datetime start_time
        datetime end_time
        int duration
        int sample_rate
        int data_points
        array acceleration_data
        datetime created_at
    }
    
    GAIT_ANALYSES {
        ObjectId id PK
        ObjectId run_id FK
        int cadence
        int average_contact_time
        int symmetry_score
        int stability_score
        int impact_score
        int regularity_score
        int overall_score
        array cadence_distribution
        array step_timings
        float left_right_ratio
        array peak_impacts
        datetime created_at
    }
    
    USERS ||--o{ RUN_RECORDS : has
    RUN_RECORDS ||--|| GAIT_ANALYSES : has
```

### 6.2 Mongoose Schema

```typescript
// User Schema
const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  height: { type: Number, required: true },
  weight: { type: Number, required: true },
  preferredSampleRate: { type: Number, default: 100 },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

// RunRecord Schema
const runRecordSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  startTime: { type: Date, required: true },
  endTime: { type: Date, required: true },
  duration: { type: Number, required: true },
  sampleRate: { type: Number, required: true },
  dataPoints: { type: Number, required: true },
  accelerationData: [{
    timestamp: Number,
    x: Number,
    y: Number,
    z: Number,
    magnitude: Number
  }],
  createdAt: { type: Date, default: Date.now }
});

// GaitAnalysis Schema
const gaitAnalysisSchema = new mongoose.Schema({
  runId: { type: mongoose.Schema.Types.ObjectId, ref: 'RunRecord', required: true, unique: true },
  cadence: { type: Number, required: true },
  averageContactTime: { type: Number, required: true },
  symmetryScore: { type: Number, required: true },
  stabilityScore: { type: Number, required: true },
  impactScore: { type: Number, required: true },
  regularityScore: { type: Number, required: true },
  overallScore: { type: Number, required: true },
  cadenceDistribution: [Number],
  stepTimings: [Number],
  leftRightRatio: Number,
  peakImpacts: [Number],
  createdAt: { type: Date, default: Date.now }
});
```

## 7. 核心计算逻辑

### 7.1 FFT 信号处理

```
1. 预处理：
   - 去除重力影响 (高通滤波)
   - 计算合加速度: magnitude = √(x² + y² + z²)
   - 归一化处理

2. FFT 变换：
   - 将时域信号转换为频域
   - 提取主要频率成分
   - 步频 = 主要频率 × 60 (步/分钟)

3. 峰值检测：
   - 检测合加速度峰值 (脚步着地瞬间)
   - 计算相邻峰值间隔 → 步频
   - 峰值宽度 → 触地时间
```

### 7.2 步态特征提取

**步频计算：**
```
步频 (cadence) = 步数 / 时长 × 60
- 正常范围: 160-180 步/分钟
- 优秀跑者: 180+ 步/分钟
```

**触地时间：**
```
触地时间 = 每个脚步峰值的持续时间
- 精英跑者: <200ms
- 普通跑者: 200-300ms
- 需改进: >300ms
```

**对称性分析：**
```
通过分析垂直加速度的左右偏移和时间间隔变化
对称性得分 = 100 - (左右差异百分比 × 系数)
```

**冲击力评估：**
```
冲击力 = 峰值加速度 - 重力加速度
根据峰值大小和分布计算得分
```

### 7.3 评分标准

| 指标 | 优秀(90-100) | 良好(70-89) | 一般(50-69) | 需改进(<50) |
|--------|-------------|------------|------------|-------------|
| 步频 | 175-190 | 160-174 | 145-159 | <145 或 >190 |
| 触地时间 | <220ms | 220-260ms | 260-300ms | >300ms |
| 对称性 | >95% | 85-94% | 70-84% | <70% |
| 稳定性 | 变异系数<5% | 5-10% | 10-15% | >15% |
| 冲击力 | <2.5g | 2.5-3.5g | 3.5-4.5g | >4.5g |
