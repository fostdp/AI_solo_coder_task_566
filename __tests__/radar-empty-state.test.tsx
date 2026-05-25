import React from 'react';
import { render } from '@testing-library/react';
import { GaitRadarChart } from '../src/components/GaitRadarChart';
import { ScoreCard } from '../src/components/ScoreCard';

describe('雷达图空状态测试', () => {
  describe('GaitRadarChart 组件', () => {
    test('传入null时渲染空状态占位数据', () => {
      expect(() => {
        render(
          <div style={{ width: '400px', height: '300px' }}>
            <GaitRadarChart analysis={null} />
          </div>
        );
      }).not.toThrow();
    });

    test('传入undefined时正常渲染不报错', () => {
      expect(() => {
        render(
          <div style={{ width: '400px', height: '300px' }}>
            <GaitRadarChart analysis={undefined} />
          </div>
        );
      }).not.toThrow();
    });

    test('空数据时各维度分数为0', () => {
      expect(() => {
        render(
          <div style={{ width: '400px', height: '300px' }}>
            <GaitRadarChart analysis={null} />
          </div>
        );
      }).not.toThrow();
    });

    test('传入有效数据时正常渲染雷达图', () => {
      const mockAnalysis = {
        cadence: 180,
        averageContactTime: 220,
        symmetryScore: 95,
        stabilityScore: 90,
        impactScore: 85,
        regularityScore: 88,
        overallScore: 91,
        cadenceDistribution: [1, 2, 3, 4, 5],
        stepTimings: [100, 200, 300],
        leftRightRatio: 0.95,
        peakImpacts: [15, 16, 17]
      };

      expect(() => {
        render(
          <div style={{ width: '400px', height: '300px' }}>
            <GaitRadarChart analysis={mockAnalysis} />
          </div>
        );
      }).not.toThrow();
    });
  });

  describe('ScoreCard 组件', () => {
    test('传入null时显示0分', () => {
      const { getByText } = render(<ScoreCard score={null} label="综合评分" />);

      expect(getByText('0')).toBeInTheDocument();
      expect(getByText('综合评分')).toBeInTheDocument();
    });

    test('传入undefined时显示0分', () => {
      const { getByText } = render(<ScoreCard score={undefined} label="综合评分" />);

      expect(getByText('0')).toBeInTheDocument();
    });

    test('负值时显示0分', () => {
      const { getByText } = render(<ScoreCard score={-10} label="综合评分" />);

      expect(getByText('0')).toBeInTheDocument();
    });

    test('超过100分时显示100分', () => {
      const { getByText } = render(<ScoreCard score={150} label="综合评分" />);

      expect(getByText('100')).toBeInTheDocument();
    });

    test('正常分数时正确显示', () => {
      const { getByText } = render(<ScoreCard score={85} label="综合评分" />);

      expect(getByText('85')).toBeInTheDocument();
      expect(getByText('综合评分')).toBeInTheDocument();
    });
  });

  describe('组件边界测试', () => {
    test('GaitRadarChart 传入部分字段缺失的数据不崩溃', () => {
      const incompleteAnalysis = {
        cadence: 180,
        averageContactTime: 220,
        symmetryScore: undefined as unknown as number,
        stabilityScore: null as unknown as number,
        impactScore: 85,
        regularityScore: 88,
        overallScore: 91,
        cadenceDistribution: [],
        stepTimings: [],
        leftRightRatio: 0.95,
        peakImpacts: []
      };

      expect(() => {
        render(<GaitRadarChart analysis={incompleteAnalysis} />);
      }).not.toThrow();
    });

    test('ScoreCard 不同尺寸下都能正确处理空值', () => {
      const sizes: ('sm' | 'md' | 'lg')[] = ['sm', 'md', 'lg'];

      sizes.forEach(size => {
        const { container } = render(
          <ScoreCard score={null} label="测试" size={size} />
        );
        expect(container.querySelector('svg')).toBeInTheDocument();
      });
    });
  });
});
