import type { VillagerSpeech } from '@shared/types';

export const OPENING_ORACLE_SPEECH =
  '他们刚刚学会耕种。他们还不会写字。可他们已经开始仰望天空了——因为他们知道，有人在看着他们。见证者，你来了。聚落尚幼，荒原等待第一道关于耕作、聚居与互助的谕令。他们还不知道你的名字，但他们会知道的。';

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
