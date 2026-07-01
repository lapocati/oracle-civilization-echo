export interface DemoMisreadExample {
  title: string;
  oracles: [string, string, string];
  misread: string;
  outcome: string;
}

export const DEMO_MISREAD_EXAMPLES: DemoMisreadExample[] = [
  {
    title: '分享变充公',
    oracles: ['储粮备荒', '勤劳为本', '分享有余'],
    misread: '「分享有余」被听成凡有余粮须先入公仓，再由公仓均分。',
    outcome: '私下留粮成违谕，邻里互察，分享之礼竟成充公之争。',
  },
  {
    title: '水引祭坛',
    oracles: ['引流灌溉', '协作耕耘', '观察天象'],
    misread: '观天示旱，祭司穿凿附会：水须引至祭台近天之处，方合灌溉之旨。',
    outcome: '劳力转修祭渠，田埂仍旱，坊间各执一词，皆曰己在遵谕。',
  },
  {
    title: '不迁不互助',
    oracles: ['互助筑屋', '礼让邻里', '聚居为安'],
    misread: '「聚居为安」被断章取义：不迁村心者不算安分，不得沾互助之礼。',
    outcome: '散居几户或迁或孤，礼让与聚居竟成排斥边缘之规。',
  },
];
