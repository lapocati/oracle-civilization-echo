import { describe, expect, it } from 'vitest';
import {
  NarrativeValidationError,
  validateWorldSnapshotGrowth,
} from '../narrativeValidation.js';

describe('validateWorldSnapshotGrowth', () => {
  it('accepts round 1 snapshot without bridge word', () => {
    expect(() =>
      validateWorldSnapshotGrowth({
        text: '荒原上人们开始耕作，礼让之风渐起。\n\n长老们定下礼让邻里的规矩。',
        previousText: '荒原刚有人聚居',
        roundNumber: 1,
        events: [
          {
            eventSummary: '礼让之风渐起',
            causal_narrative: '长老们定下礼让邻里的规矩。',
          },
        ],
      }),
    ).not.toThrow();
  });

  it('requires bridge word from round 2', () => {
    const summary =
      '荒原上人们开始耕作，邻里间礼让成风，村巷间笑声渐起。';

    expect(() =>
      validateWorldSnapshotGrowth({
        text: `${summary}\n\n每月初一各户出工修墙，墙垣愈固人心愈齐。`,
        previousText: summary,
        roundNumber: 2,
        events: [
          {
            eventSummary: '修墙成惯例',
            causal_narrative: '每月初一修墙补漏渐成惯例。',
          },
        ],
      }),
    ).toThrow(NarrativeValidationError);

    expect(() =>
      validateWorldSnapshotGrowth({
        text: `${summary}\n\n在此基础上，每月初一各户出工修墙，议事日亦由此确立。`,
        previousText: summary,
        roundNumber: 2,
        events: [
          {
            eventSummary: '修墙成惯例',
            causal_narrative: '每月初一修墙补漏渐成惯例。',
          },
        ],
      }),
    ).not.toThrow();
  });

  it('rejects summary or supplement exceeding limits', () => {
    const longSummary = '荒'.repeat(151);
    expect(() =>
      validateWorldSnapshotGrowth({
        text: `${longSummary}\n\n在此基础上，修墙渐成惯例。`,
        previousText: '荒原刚有人聚居',
        roundNumber: 2,
        events: [
          {
            eventSummary: '修墙成惯例',
            causal_narrative: '每月初一修墙补漏渐成惯例。',
          },
        ],
      }),
    ).toThrow(NarrativeValidationError);

    const longSupplement = '在此基础上，' + '墙'.repeat(80);
    expect(() =>
      validateWorldSnapshotGrowth({
        text: `荒原上人们开始耕作。\n\n${longSupplement}`,
        previousText: '荒原刚有人聚居',
        roundNumber: 2,
        events: [
          {
            eventSummary: '修墙成惯例',
            causal_narrative: '每月初一修墙补漏渐成惯例。',
          },
        ],
      }),
    ).toThrow(NarrativeValidationError);
  });

  it('rejects text exceeding total max', () => {
    const text = '荒'.repeat(200) + '\n\n' + '墙'.repeat(60);
    expect(() =>
      validateWorldSnapshotGrowth({
        text,
        previousText: '荒原刚有人聚居',
        roundNumber: 2,
        events: [
          {
            eventSummary: '修墙成惯例',
            causal_narrative: '每月初一修墙补漏渐成惯例。',
          },
        ],
      }),
    ).toThrow(NarrativeValidationError);
  });

  it('requires round event keywords in text', () => {
    expect(() =>
      validateWorldSnapshotGrowth({
        text:
          '荒原上人们开始耕作。\n\n在此基础上，聚落继续扩张，但与本事件无关。',
        previousText: '荒原刚有人聚居',
        roundNumber: 2,
        events: [
          {
            eventSummary: '技艺传授立门规',
            causal_narrative: '木匠铁匠开课，学艺者须立契。',
          },
        ],
      }),
    ).toThrow(NarrativeValidationError);
  });
});
