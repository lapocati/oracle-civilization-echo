import type { VillagerSpeech } from '@shared/types';

export const OPENING_ORACLE_SPEECH =
  '聚落尚幼，荒原等待你的第一道谕令。';

export const OPENING_VILLAGER_SPEECHES: Pick<
  VillagerSpeech,
  'text' | 'perspective'
>[] = [
  {
    perspective: '农夫',
    text: '今年的收成比去年好。老人们说，是因为有人在云后面看着我们。我不确定该不该信。',
  },
  {
    perspective: '工匠',
    text: '我用泥土捏了一只鸟。它不会飞，但孩子们相信它会。',
  },
  {
    perspective: '商旅',
    text: '我从河谷那边来。那边的人不信天空，他们信河流。我们不一样，但谁更对呢？',
  },
];

export function buildOpeningVillagerSpeeches(now = Date.now()): VillagerSpeech[] {
  return OPENING_VILLAGER_SPEECHES.map((s, i) => ({
    id: `opening-v-${i}`,
    text: s.text,
    perspective: s.perspective,
    triggeredAt: now + i,
    triggerReason: '首轮开场',
  }));
}
