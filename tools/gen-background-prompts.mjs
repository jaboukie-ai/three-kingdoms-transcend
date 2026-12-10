#!/usr/bin/env node
/**
 * 一次性工具：为 content/sanguo/backgrounds/<id>/ 生成 prompt.txt 与 background.json 骨架。
 * 母版风格段与 prompt-template.md 保持一致；已存在的文件默认不覆盖（--force 强制重写）。
 *
 * 用法：node tools/gen-background-prompts.mjs [--force]
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const bgRoot = path.join(root, 'content', 'sanguo', 'backgrounds');
const force = process.argv.includes('--force');

const STYLE =
  '以纤细、柔和的灰褐色线稿交代轮廓与结构，线条融入物体本身的颜色，不使用醒目的粗黑描边。' +
  '用水粉般的哑光色块铺底，结合水彩般的轻薄叠色，着色细腻，以平滑薄涂为主，保留少量细碎笔触和轻微的手绘不均匀感，纸纹很淡。' +
  '结构转折处清晰，色彩过渡处柔和，清晰边缘与柔化边缘自然结合。' +
  '色彩温和、略带灰调，中等偏低饱和度，明亮但不刺眼，颜色丰富而不艳丽。' +
  '光影平实柔和，依靠细微的冷暖变化与明暗层次塑造体积，阴影保留环境色，不使用大片纯黑，不追求戏剧化打光或强烈反差。' +
  '比例与透视可信，细节经过筛选和概括，用少量准确的线条与色块表现材质，而不是堆砌高频纹理。' +
  '近景刻画细致，远景逐渐简化、减弱对比，空间层次自然。' +
  '整体具有怀旧、朴素、温润的手绘游戏背景质感，画面完整细致，但不过度锐利，也不是松散的水彩速写。';

const TAIL = '横幅 16:9，1920x1080，无文字、无水印、无边框、无签名、无投影、纸纹很淡、无明显纸纤维、无过度饱和、无塑料质感。';

const HEAD =
  '1990年代末至2000年代初电脑游戏的二维手绘背景插画风格，偏写实的造型与适度概括的绘画表现相结合，具有传统商业场景插画的细致感。';

/** id -> { label, scene, elements } */
const SCENES = {
  zhuo_road: {
    label: '涿县城外官道',
    scene: '汉末涿县城外官道全景',
    elements: '宽阔的黄土大道、路旁古槐树、远处城墙轮廓、驿站亭阁、杂草丛生的路肩',
  },
  street_market: {
    label: '涿县街市',
    scene: '汉末三国时期涿县城镇集市全景（白天）',
    elements: '沿街的酒馆、乞所、客栈、医馆，布幌酒旗、货摊、挑担行人、土路车辙、低矮瓦房',
  },
  clinic: {
    label: '集坊医馆',
    scene: '汉末集坊医馆内部',
    elements: '木质药柜、诊床、药臼药杵、柜台、悬挂的草药束、木格窗透光',
  },
  graveyard: {
    label: '乱葬岗',
    scene: '汉末涿县城外乱葬岗（黄昏薄雾）',
    elements: '荒坟土丘、枯树、残破墓碑、纸钱灰烬、杂草、低飞乌鸦',
  },
  notice_board: {
    label: '城门榜下',
    scene: '汉末涿县城门榜下',
    elements: '城门城墙、张贴告示的木牌、围观人群、守门兵卒、石阶',
  },
  tavern: {
    label: '张飞庄前酒肆',
    scene: '汉末张飞庄前酒肆内部',
    elements: '酒缸酒坛、长条案板、长凳、灶台、木格窗、悬挂的腊肉与葫芦',
  },
  taoyuan: {
    label: '桃园',
    scene: '汉末张飞庄后桃园（春日）',
    elements: '盛开的桃树、石桌石凳、落英缤纷、矮土墙、香案',
  },
  county_inn: {
    label: '客栈',
    scene: '汉末涿县客栈大堂',
    elements: '柜台、木楼梯、客房木门、灯笼、长凳、行李包裹',
  },
  county_brothel: {
    label: '青楼',
    scene: '汉末涿县青楼厅堂',
    elements: '雕花木屏风、垂落的帷幔、圆桌、琵琶、灯笼',
  },
  county_tavern: {
    label: '酒肆',
    scene: '汉末涿县酒肆内部',
    elements: '酒缸、方桌长凳、柜台、木格窗、灶台',
  },
  county_house: {
    label: '民房',
    scene: '汉末涿县民房内部',
    elements: '土炕、矮桌、陶罐、木门、窗棂、油灯',
  },
  county_casino: {
    label: '赌场',
    scene: '汉末涿县赌场内部',
    elements: '赌桌、骰盅、铜钱、灯笼、围赌的人群、屏风',
  },
  county_shelter: {
    label: '乞所',
    scene: '汉末涿县乞所院落',
    elements: '破草棚、乞丐铺盖、破碗、篝火、残墙、晾晒的破衣',
  },
  county_inner: {
    label: '内城',
    scene: '汉末涿县内城街景',
    elements: '青砖宅院、旗幡、石狮、车马、店铺门面',
  },
  county_exit: {
    label: '出城',
    scene: '汉末涿县城门出口',
    elements: '城门洞、护城河吊桥、守门兵卒、行商马车、黄土路',
  },
};

function promptFor(s) {
  return `${HEAD}${s.scene}，画面中有${s.elements}。${STYLE}${TAIL}`;
}

function metaFor(id, s) {
  return {
    schemaVersion: 1,
    id,
    label: s.label,
    image: 'background.png',
    promptFile: 'prompt.txt',
    aspect: '16:9',
    size: '1920x1080',
    status: 'pending',
    model: { provider: '', name: '', version: '', mode: 'text-to-image', seed: null },
    generatedAt: '',
    notes: '',
  };
}

let wrote = 0;
let skipped = 0;
for (const [id, s] of Object.entries(SCENES)) {
  const dir = path.join(bgRoot, id);
  fs.mkdirSync(dir, { recursive: true });

  const promptPath = path.join(dir, 'prompt.txt');
  if (force || !fs.existsSync(promptPath)) {
    fs.writeFileSync(promptPath, promptFor(s) + '\n', 'utf8');
    wrote++;
  } else skipped++;

  const metaPath = path.join(dir, 'background.json');
  if (!fs.existsSync(metaPath)) {
    fs.writeFileSync(metaPath, JSON.stringify(metaFor(id, s), null, 2) + '\n', 'utf8');
    wrote++;
  } else skipped++;
}

console.log(`[gen-background-prompts] 场景 ${Object.keys(SCENES).length} 个，写入 ${wrote} 个文件，跳过已有 ${skipped} 个。`);
