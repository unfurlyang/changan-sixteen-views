const sealConfig = {
  categoryEn: 'IMPERIAL HEIRLOOM SEAL',
  titleZh: '传国玉玺',
  aliasEn: 'CHUAN GUO YU XI',
  introZh: '',
  mottoZh: '受命于天，既寿永昌',
  bodyZh: '相传始制于秦，以和氏璧琢成。方寸之间，承载着古代王朝对正统、权力与天命的想象，成为中国历史上最具传奇色彩的帝王信物。',
  features: [],
  palette: [
    { name: '青铜绿', value: '#55766A' }, { name: '鎏金色', value: '#DCA852' },
    { name: '玄黑', value: '#101917' }, { name: '云烟白', value: '#EFE6CF' }
  ],
  craftTags: ['螭龙钮', '云纹', '篆书', '玉质'],
  modelPath: './assets/models/boshan-lu.glb',
  modelRotation: { x: 0, y: 0, z: 0 },
  theme: { bg: '#101917', gold: '#DCA852', jade: '#55766A', ivory: '#EFE6CF' },
  duration: 10,
  particleCount: 180000,
  detailSamplingRatio: 0.15,
  referenceViewport: { width: 1280, height: 720 },
  referencePointSize: 1.35,
  layoutScaleMode: 'safe-min',
  referenceTypography: { eyebrow: 16, title: 64, alias: 20, intro: 24, body: 14, meta: 17, tag: 12 },
  referenceTextLayout: { left: 0.07, top: 0.095, width: 0.34, gap: 0.022, footer: 0.06 }
};
const bronzeConfig = {
  ...sealConfig,
  categoryEn: 'BRONZE RITUAL VESSEL',
  titleZh: '五祀卫鼎',
  aliasEn: 'WU SI WEI DING',
  introZh: '',
  mottoZh: '铸礼于器，铭史于铜',
  bodyZh: '五祀卫鼎为西周中期青铜礼器，造型庄重质朴。内壁铸有十九行、二百零七字铭文，记载一件土地交易事件。青铜的斑驳肌理与古老金文，凝结着西周的礼制秩序与社会记忆。',
  craftTags: ['铸造', '金文', '礼器', '铜锈'],
  palette: [{ name: '铜绿', value: '#6EAA91' }, { name: '古铜', value: '#A68D55' }, { name: '青黑', value: '#253B32' }, { name: '浅锈', value: '#B9C7A2' }],
  modelPath: './assets/models/wusi-weiding.glb',
  page: 'bronze',
  modelSide: 'left'
};
const pearlConfig = {
  ...sealConfig,
  categoryEn: 'ANCIENT LUMINOUS PEARL', titleZh: '随侯珠', aliasEn: 'SUIHOU PEARL', introZh: '',
  mottoZh: '明月之珠，照见千年',
  bodyZh: '随侯珠是中国古代传说中的稀世明珠，相传得于随国。它以温润通透的光泽寄托古人对祥瑞、智慧与长生的想象，在历史叙事中成为可与和氏璧并称的珍宝。',
  features: ['温润通透', '夜光传说', '祥瑞珍宝'],
  palette: [{ name: '月白', value: '#D7E9F4' }, { name: '星蓝', value: '#5D8FC5' }, { name: '玄青', value: '#101D32' }, { name: '冰银', value: '#B8D2E8' }],
  craftTags: ['珠光', '夜明', '祥瑞', '传说'], modelPath: './assets/models/suihou-zhu.glb', page: 'pearl', modelSide: 'right', particleTint: 'blue'
};
const page = new URLSearchParams(location.search).get('page');
const finaleConfig = {
  ...sealConfig,
  page: 'finale', modelSide: 'center', modelScale: .9,
  categoryEn: 'CHANG’AN · THE ART OF CRAFT',
  titleZh: '长安 · 技之巧', aliasEn: '一器一世界，一城一匠心', introZh: '',
  bodyZh: '从玉的琢磨、铜的铸铭，到珠的光华与宫阙的营构，技艺让材料拥有形制，也让时代留下回响。循着器物走进长安，见巧思于毫末，见气象于万千。',
  mottoZh: '以巧成器，以技传世', features: [],
  craftTags: ['琢玉', '铸铜', '营构', '传承'],
  palette: [{name:'朱红',value:'#BC4938'}, {name:'暖金',value:'#E3B768'}, {name:'青瓦',value:'#657183'}, {name:'玄黑',value:'#17151A'}],
  modelPath: './assets/models/changan-finale.glb',
  particleTint: 'palace',
  texturePath: './assets/finale-palace-color.jpg'
};
export const pageConfigs = { seal: sealConfig, bronze: bronzeConfig, pearl: pearlConfig, finale: finaleConfig };
export const config = pageConfigs[page] || sealConfig;
