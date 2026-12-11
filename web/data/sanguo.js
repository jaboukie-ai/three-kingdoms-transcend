/* 由 tools/build-web-content.mjs 自动生成，请勿手改。
 * 源目录：content/sanguo
 * 生成时间：2026-12-11T08:12:58.022Z
 */
window.SG_CONTENT_PACKS = window.SG_CONTENT_PACKS || {};
window.SG_CONTENT_PACKS.sanguo = {
  "manifest": {
    "formatVersion": "0.1",
    "id": "sanguo",
    "title": "三国穿越录",
    "subtitle": "序章·涿郡三日（Demo）",
    "version": "0.5.1",
    "authors": [
      "《三国穿越录》项目组"
    ],
    "license": "CC BY-NC-SA 4.0",
    "description": "中平元年春，幽州涿郡。你从现代醒来，正撞上传军报的驿马冲街；一个素衣汉子把你推开，自己倒在石阶上。救他，还是拦官军？救，他活，桃园里还有一场结义；拦，他死，你只能亲手埋了他，以无名之身入世。\n\n场面与时间感取自《三国演义》第一回，属文学演绎，不是信史。",
    "startNode": "intro_black",
    "stages": [
      "prologue",
      "county",
      "day2",
      "day3",
      "taoyuan",
      "career"
    ],
    "saveMigrations": {
      "0.3.0": {
        "note": "补齐统一世界状态：旧档没有人物生死记录，按旧线索把刘备的生死补记成同一个人（liubei）。",
        "characterFacts": {
          "liubei": {
            "deadIfFlag": "nameless_wanderer",
            "aliveIfFlag": "saved_liubei",
            "cause": "legacy",
            "event": "ev_liubei_died",
            "text": "那个买鞋汉子没能熬过去。你亲手埋了他。"
          }
        }
      },
      "0.4.0": {
        "note": "0.5.0 起人物菜单增加通用关系动作（拜师/结拜/义父/提亲），序章「拜为义父」改为好感判定；旧档结构不变，可继续。"
      },
      "0.5.0": {
        "note": "0.5.1 起第二日「庄客受伤」之后新增张飞庄夜宴与席上接诗（feast_* 节点），节点结构未变，旧档可继续。"
      }
    },
    "legacyFacts": {
      "liubei": {
        "deadIfFlag": "nameless_wanderer",
        "aliveIfFlag": "saved_liubei",
        "cause": "legacy",
        "event": "ev_liubei_died",
        "text": "那个买鞋汉子没能熬过去。你亲手埋了他。"
      }
    },
    "playerCreation": {
      "title": "开辟你的道路",
      "namePrompt": "你叫什么名字？（这个名字会留在汉末）",
      "defaultName": "无名客",
      "genderPrompt": "性别",
      "genderOptions": [
        {
          "id": "male",
          "label": "男"
        },
        {
          "id": "female",
          "label": "女"
        }
      ],
      "defaultGender": "male"
    },
    "rules": {
      "skillExpPerLevel": 5,
      "relationMax": 100,
      "relationMin": -100
    },
    "variables": [
      {
        "id": "gold",
        "name": "钱财",
        "kind": "number",
        "start": 0,
        "min": 0,
        "max": 99999,
        "display": true
      },
      {
        "id": "prestige",
        "name": "名望",
        "kind": "number",
        "start": 0,
        "min": 0,
        "max": 999,
        "display": true
      },
      {
        "id": "infamy",
        "name": "恶名",
        "kind": "number",
        "start": 0,
        "min": 0,
        "max": 100,
        "display": true
      },
      {
        "id": "hp",
        "name": "血条",
        "kind": "number",
        "start": 100,
        "min": 0,
        "max": 110,
        "display": true
      },
      {
        "id": "troops",
        "name": "兵力",
        "kind": "number",
        "start": 0,
        "min": 0,
        "max": 9999,
        "display": true
      },
      {
        "id": "provisions",
        "name": "粮草",
        "kind": "number",
        "start": 0,
        "min": 0,
        "max": 9999,
        "display": true
      },
      {
        "id": "history_drift",
        "name": "历史偏移值",
        "kind": "number",
        "start": 0,
        "min": 0,
        "max": 100,
        "display": true
      },
      {
        "id": "identity",
        "name": "身份",
        "kind": "string",
        "start": "来历不明之人",
        "display": true
      },
      {
        "id": "player.name",
        "name": "姓名",
        "kind": "string",
        "start": "无名客",
        "display": false
      },
      {
        "id": "player.gender",
        "name": "性别",
        "kind": "string",
        "start": "male",
        "display": false
      },
      {
        "id": "ending_rank",
        "name": "入场档位",
        "kind": "string",
        "start": "旁观者",
        "display": false
      },
      {
        "id": "epilogue",
        "name": "尾声",
        "kind": "string",
        "start": "",
        "display": false
      },
      {
        "id": "day",
        "name": "天数",
        "kind": "number",
        "start": 1,
        "min": 1,
        "max": 9999,
        "display": false
      },
      {
        "id": "hour",
        "name": "时辰",
        "kind": "number",
        "start": 4,
        "min": 0,
        "max": 11,
        "display": false
      },
      {
        "id": "time",
        "name": "时辰名",
        "kind": "string",
        "start": "清晨",
        "display": false
      }
    ],
    "theme": {
      "fontFamily": [
        "Microsoft YaHei",
        "Noto Sans CJK SC",
        "SimHei"
      ],
      "colors": {
        "accent": "#8a2b1d",
        "backgroundTop": "#f4ecdc",
        "backgroundBottom": "#e3d3b3",
        "panel": "#fbf6ea",
        "text": "#2b2118",
        "muted": "#7a6a58"
      }
    },
    "files": {
      "characters": "characters.json",
      "skills": "skills.json",
      "items": "items.json",
      "locations": "locations.json",
      "careers": "careers.json",
      "memoryTypes": "memoryTypes.json",
      "story": [
        "story/01_prologue.json",
        "story/02_confront.json",
        "story/03_day2.json",
        "story/04_day3.json",
        "story/05_county_city.json",
        "story/06_present_talk.json",
        "story/07_dead_course.json",
        "story/08_shanfei.json",
        "story/09_career_hub.json",
        "story/10_guan.json",
        "story/11_shijia.json",
        "story/12_youxia.json",
        "story/13_daoshi.json",
        "story/14_feast.json"
      ],
      "skillCards": "skillCards.json",
      "npcActions": "npcActions.json"
    },
    "assets": {
      "imageFormat": "webp"
    }
  },
  "characters": [
    {
      "id": "player",
      "name": "玩家",
      "type": "主角",
      "desc": "现代穿越者，本作可控主角。界面显示的姓名取变量 player.name。",
      "portraits": [
        {
          "id": "modern_tee",
          "image": "portraits/player/modern_tee/portrait.png",
          "label": "初临·现代短袖",
          "default": true
        },
        {
          "id": "ragged_cloth",
          "image": "portraits/player/ragged_cloth/portrait.png",
          "label": "乞所一夜·破旧布衣"
        }
      ]
    },
    {
      "id": "vendor_road",
      "name": "路边小贩",
      "type": "路人NPC",
      "color": "#7a6a58",
      "desc": "涿郡街边摆摊的百姓。嘴碎，眼尖，见谁都敢评一句。",
      "gender": "male",
      "service": true,
      "portraits": [
        {
          "id": "default",
          "image": "portraits/vendor_road/default/portrait.png",
          "label": "街边小贩·嘴碎眼尖",
          "default": true
        }
      ]
    },
    {
      "id": "soldier_horse",
      "name": "骑马兵痞",
      "type": "冲突NPC",
      "color": "#8a2b1d",
      "desc": "传递州府军报的驿马官军。蛮横跋扈，视百姓如草芥。",
      "gender": "male",
      "portraits": [
        {
          "id": "default",
          "image": "portraits/soldier_horse/default/portrait.png",
          "label": "驿马兵痞·蛮横跋扈",
          "default": true
        }
      ]
    },
    {
      "id": "townsfolk_normal",
      "name": "路人百姓",
      "type": "群演NPC",
      "color": "#5b6b7a",
      "desc": "涿郡围观的普通民众。胆小畏事，只敢在远处低声说话。",
      "gender": "male",
      "portraits": [
        {
          "id": "default",
          "image": "portraits/townsfolk_normal/default/portrait.png",
          "label": "涿郡百姓·怯懦存善",
          "default": true
        }
      ]
    },
    {
      "id": "liubei_hidden",
      "name": "买鞋汉子",
      "type": "关键隐藏NPC",
      "canonical": "liubei",
      "color": "#2f6b4f",
      "desc": "未揭示身份的刘备。前期匿名的救人者，被驿马撞成重伤。生死与关系都记在同一个人（liubei）身上。",
      "gender": "male",
      "portraits": [
        {
          "id": "default",
          "image": "portraits/liubei_hidden/default/portrait.png",
          "label": "买鞋汉子·未揭示身份的刘备",
          "default": true
        }
      ]
    },
    {
      "id": "liubei",
      "name": "刘备",
      "title": "织席贩履之人",
      "type": "关键角色",
      "color": "#2f6b4f",
      "desc": "涿县人，自称汉室宗亲。寡言，记恩，也记仇。",
      "gender": "male",
      "portraits": [
        {
          "id": "young",
          "image": "portraits/liubei/young/portrait.png",
          "label": "青年·落魄仁厚",
          "default": true
        },
        {
          "id": "wounded",
          "image": "portraits/liubei/wounded/portrait.png",
          "label": "额角带血·勉力端坐"
        }
      ],
      "gifts": [
        {
          "item": "medicine",
          "friendliness": 8,
          "familiarity": 1,
          "once": true,
          "showIf": {
            "not": {
              "flag": "gift_liubei_medicine"
            }
          }
        },
        {
          "item": "fruit_gift",
          "friendliness": 5,
          "familiarity": 1
        }
      ]
    },
    {
      "id": "guanyu",
      "name": "关羽",
      "title": "逃难的外乡人",
      "type": "关键角色",
      "color": "#b03a2e",
      "desc": "河东解良人，因杀了势豪流落至此。话少，看重义气。",
      "gender": "male",
      "portraits": [
        {
          "id": "default",
          "image": "portraits/guanyu/default/portrait.png",
          "label": "青年·孤高持刀",
          "default": true
        }
      ]
    },
    {
      "id": "zhangfei",
      "name": "张飞",
      "title": "涿郡庄主",
      "type": "关键角色",
      "color": "#8a5a2b",
      "desc": "世居涿郡，卖酒屠猪，颇有庄田。嗓门大，性子直。",
      "gender": "male",
      "portraits": [
        {
          "id": "default",
          "image": "portraits/zhangfei/default/portrait.png",
          "label": "豪直·环眼虬须",
          "default": true
        },
        {
          "id": "laugh",
          "image": "portraits/zhangfei/laugh/portrait.png",
          "label": "拊掌大笑"
        }
      ]
    },
    {
      "id": "doctor",
      "name": "医者",
      "title": "集坊医馆",
      "type": "配角",
      "color": "#5b6b7a",
      "desc": "白须老者，手上有真功夫，嘴上没有客气话。",
      "gender": "male",
      "service": true,
      "portraits": [
        {
          "id": "default",
          "image": "portraits/doctor/default/portrait.png",
          "label": "白须·寡言",
          "default": true
        }
      ],
      "gifts": [
        {
          "item": "wine_gift",
          "friendliness": 10,
          "familiarity": 1,
          "once": true
        },
        {
          "item": "medicine",
          "friendliness": 3,
          "familiarity": 1
        }
      ]
    },
    {
      "id": "bandit_chief",
      "name": "黑风寨头目",
      "title": "落草为寇",
      "type": "试探NPC",
      "color": "#4a3b2a",
      "desc": "城外黑风寨的头目。招人入伙先要看胆色，肯不肯对官府粮队下手，是他的试探。无立绘，以文字徽章示人。",
      "gender": "male"
    },
    {
      "id": "constable",
      "name": "捕头",
      "title": "涿县衙门",
      "type": "试探NPC",
      "color": "#3a4a5a",
      "desc": "县衙捕头，专管缉盗招安。山匪若想洗白转官身，需过他这一关。无立绘，以文字徽章示人。",
      "gender": "male"
    },
    {
      "id": "taishou",
      "name": "太守",
      "title": "涿郡太守",
      "type": "试探NPC",
      "color": "#6b4a2a",
      "desc": "涿郡太守。欲入仕途者，先过他一桩背黑锅的考验：肯担责者入仕，陈情者抬门槛，顶撞者结仇。无立绘，以文字徽章示人。",
      "gender": "male"
    },
    {
      "id": "daozhang",
      "name": "道长",
      "title": "城外道观",
      "type": "试探NPC",
      "color": "#4a5a4a",
      "desc": "城外道观的老道长。以心性与悟性相试：诚心向道者入门，贪图方术者抬门槛，亵渎道场者结仇。无立绘，以文字徽章示人。",
      "gender": "male"
    },
    {
      "id": "jianyong",
      "name": "简雍",
      "title": "涿郡故交",
      "type": "配角",
      "color": "#6b5b8a",
      "desc": "字宪和，涿郡人，少与刘备有旧，后来随其周旋。嘴利、好谐谑，席上最能接话，也最爱挑人多说两句。无立绘，以文字徽章示人。",
      "gender": "male"
    },
    {
      "id": "liuderan",
      "name": "刘德然",
      "title": "涿郡刘氏",
      "type": "配角",
      "color": "#3f6b5b",
      "desc": "刘备同宗，涿郡刘氏子弟；其父刘元起常资助刘备。少年读书，说话还带着书生气，起句往往比旁人规整。无立绘，以文字徽章示人。",
      "gender": "male"
    }
  ],
  "skills": [
    {
      "id": "wuyi",
      "name": "武艺",
      "desc": "阵前格斗、单挑、护身。",
      "maxLevel": 10
    },
    {
      "id": "qishe",
      "name": "骑射",
      "desc": "骑战、追逐、长途奔袭。",
      "maxLevel": 10
    },
    {
      "id": "jiuliang",
      "name": "酒量",
      "desc": "宴饮结交、酒令、失言判定。",
      "maxLevel": 10
    },
    {
      "id": "xingying",
      "name": "行营",
      "desc": "部队移动、补给、扎营、夜袭。",
      "maxLevel": 10
    },
    {
      "id": "zhentu",
      "name": "阵图",
      "desc": "战场布阵、以少胜多。",
      "maxLevel": 10
    },
    {
      "id": "yuewu",
      "name": "乐舞",
      "desc": "宴席表演、雅集。",
      "maxLevel": 10
    },
    {
      "id": "gewu",
      "name": "格物",
      "desc": "器物制作、工艺改良、发明树。",
      "maxLevel": 10
    },
    {
      "id": "xuanmen",
      "name": "玄门",
      "desc": "方术、炼丹、道门人脉。",
      "maxLevel": 10
    },
    {
      "id": "zhoushi",
      "name": "舟师",
      "desc": "水战、航运、江防。",
      "maxLevel": 10
    },
    {
      "id": "hanmo",
      "name": "翰墨",
      "desc": "文书起草、题字、士林声望。",
      "maxLevel": 10
    },
    {
      "id": "danqing",
      "name": "丹青",
      "desc": "绘画、鉴藏、以画结交。",
      "maxLevel": 10
    },
    {
      "id": "biancai",
      "name": "辩才",
      "desc": "论辩、游说、诗句问答。",
      "maxLevel": 10
    },
    {
      "id": "qihuang",
      "name": "岐黄",
      "desc": "疗伤、行医、制药、疫病处置。",
      "maxLevel": 10
    }
  ],
  "items": [
    {
      "id": "medicine",
      "name": "伤药",
      "desc": "跌打损伤敷用的药末，内伤病气治不了。",
      "kind": "consumable"
    },
    {
      "id": "wine_gift",
      "name": "一坛浊酒",
      "desc": "街市酒肆打的散酒，待客或送礼都拿得出手。",
      "kind": "gift"
    },
    {
      "id": "fruit_gift",
      "name": "一篮鲜果",
      "desc": "时令果子，寻常却讨喜。",
      "kind": "gift"
    },
    {
      "id": "grain",
      "name": "粮草",
      "desc": "军需的根本；集市买入后直接补作军中粮草（每件 5 粮）。",
      "kind": "other"
    },
    {
      "id": "cloth",
      "name": "布匹",
      "desc": "民生日用，集市买卖的寻常货物。",
      "kind": "other"
    },
    {
      "id": "salt",
      "name": "盐",
      "desc": "民生要紧，产地与销地价差不小。",
      "kind": "other"
    },
    {
      "id": "iron",
      "name": "铁器",
      "desc": "农具兵刃的料子，价钱随行情浮动。",
      "kind": "other"
    },
    {
      "id": "horse",
      "name": "马匹",
      "desc": "北地良马，行军与交易都用得着。",
      "kind": "other"
    },
    {
      "id": "fur",
      "name": "皮毛",
      "desc": "北方出产的裘皮，御寒保暖。",
      "kind": "other"
    },
    {
      "id": "silk",
      "name": "丝帛",
      "desc": "南方产的细绢，轻软值钱。",
      "kind": "other"
    },
    {
      "id": "wood",
      "name": "木材",
      "desc": "筑屋造船的料子。",
      "kind": "other"
    }
  ],
  "locations": [
    {
      "id": "zhuo_road",
      "name": "涿县城外官道",
      "region": "幽州涿郡",
      "backgroundImage": "zhuo_road"
    },
    {
      "id": "street_market",
      "name": "涿县街市",
      "region": "涿县",
      "backgroundImage": "street_market"
    },
    {
      "id": "clinic",
      "name": "集坊医馆",
      "region": "幽州涿郡",
      "backgroundImage": "clinic",
      "presentCharacters": [
        {
          "char": "doctor",
          "label": "坐堂医者",
          "talkNode": "talk_doctor_clinic_1",
          "order": 0
        }
      ]
    },
    {
      "id": "graveyard",
      "name": "乱葬岗",
      "region": "涿县城外",
      "backgroundImage": "graveyard"
    },
    {
      "id": "notice_board",
      "name": "城门榜下",
      "region": "涿县",
      "backgroundImage": "notice_board"
    },
    {
      "id": "tavern",
      "name": "张飞庄前酒肆",
      "region": "涿县",
      "backgroundImage": "tavern",
      "presentCharacters": [
        {
          "char": "zhangfei",
          "label": "庄主"
        }
      ]
    },
    {
      "id": "taoyuan",
      "name": "桃园",
      "region": "张飞庄后",
      "backgroundImage": "taoyuan"
    },
    {
      "id": "county_inn",
      "name": "客栈",
      "region": "涿县城内",
      "backgroundImage": "county_inn"
    },
    {
      "id": "county_brothel",
      "name": "青楼",
      "region": "涿县城内",
      "backgroundImage": "county_brothel"
    },
    {
      "id": "county_tavern",
      "name": "酒肆",
      "region": "涿县城内",
      "backgroundImage": "county_tavern",
      "presentCharacters": [
        {
          "char": "vendor_road",
          "label": "掌柜",
          "talkNode": "talk_vendor_tavern_1"
        }
      ]
    },
    {
      "id": "county_house",
      "name": "民房",
      "region": "涿县城内",
      "backgroundImage": "county_house"
    },
    {
      "id": "county_casino",
      "name": "赌场",
      "region": "涿县城内",
      "backgroundImage": "county_casino"
    },
    {
      "id": "county_shelter",
      "name": "乞所",
      "region": "涿县城内",
      "backgroundImage": "county_shelter"
    },
    {
      "id": "county_inner",
      "name": "内城",
      "region": "涿县城内",
      "backgroundImage": "county_inner"
    },
    {
      "id": "county_exit",
      "name": "出城",
      "region": "涿县城门",
      "backgroundImage": "county_exit"
    },
    {
      "id": "bandit_camp",
      "name": "黑风寨",
      "region": "涿县城外·山道",
      "presentCharacters": [
        {
          "char": "bandit_chief",
          "label": "寨主"
        }
      ]
    },
    {
      "id": "county_yamen",
      "name": "县衙",
      "region": "涿县城内",
      "presentCharacters": [
        {
          "char": "constable",
          "label": "捕头"
        }
      ]
    }
  ],
  "story": [
    {
      "id": "intro_black",
      "chapter": "序章·天降",
      "location": "zhuo_road",
      "day": 1,
      "time": "清晨",
      "stage": "prologue",
      "text": "【音效：耳鸣声，意识苏醒的沙沙声】\n【画面：纯黑缓慢淡入白光，场景现世】",
      "next": "intro_wake",
      "__source": "story/01_prologue.json"
    },
    {
      "id": "intro_wake",
      "speaker": "player",
      "voice": "thought",
      "text": "嘶……，头好痛！\n咦？这是哪？\n我刚刚不是在电脑前打游戏吗？\n怎么突然整这来了？",
      "next": "intro_vendor",
      "__source": "story/01_prologue.json"
    },
    {
      "id": "intro_vendor",
      "speaker": "vendor_road",
      "text": "这后生穿的怪模怪样，是哪来的夷子？",
      "next": "intro_thought_film",
      "__source": "story/01_prologue.json"
    },
    {
      "id": "intro_thought_film",
      "speaker": "player",
      "voice": "thought",
      "text": "……古装群演？\n我莫名其妙跑片场来了？",
      "next": "intro_hoof",
      "__source": "story/01_prologue.json"
    },
    {
      "id": "intro_hoof",
      "text": "【音效：远处急促马蹄声，咚咚咚，由远及近】",
      "next": "intro_soldier",
      "__source": "story/01_prologue.json"
    },
    {
      "id": "intro_soldier",
      "speaker": "soldier_horse",
      "text": "州府军报！滚开——挡道者死！",
      "next": "intro_townsfolk",
      "__source": "story/01_prologue.json"
    },
    {
      "id": "intro_townsfolk",
      "speaker": "townsfolk_normal",
      "text": "快起开起开！别挡路！",
      "next": "intro_thought_camera",
      "__source": "story/01_prologue.json"
    },
    {
      "id": "intro_thought_camera",
      "speaker": "player",
      "voice": "thought",
      "text": "这演的还挺真，道具、氛围拉满……让我找找摄像机在哪。",
      "next": "intro_look",
      "__source": "story/01_prologue.json"
    },
    {
      "id": "intro_look",
      "text": "【动作提示：玩家环顾四周，茫然驻足不动】",
      "next": "intro_warn",
      "__source": "story/01_prologue.json"
    },
    {
      "id": "intro_warn",
      "speaker": "liubei_hidden",
      "text": "小心！",
      "next": "intro_charge",
      "__source": "story/01_prologue.json"
    },
    {
      "id": "intro_charge",
      "text": "【音效：烈马嘶鸣、马蹄重击地面声、人群惊呼声】\n【动作提示：失控驿马直冲玩家，玩家当场愣住，僵在原地】",
      "next": "intro_push",
      "__source": "story/01_prologue.json"
    },
    {
      "id": "intro_push",
      "text": "【动作提示：素衣汉子快步冲来，全力一把将玩家狠狠推开。他本人躲闪不及，被马身擦撞，整个人重重磕在街边石阶上，瞬间重伤倒地、动弹不得】",
      "next": "intro_impact",
      "__source": "story/01_prologue.json"
    },
    {
      "id": "intro_impact",
      "text": "【音效：人马摔倒闷响、盔甲磕碰声】",
      "next": "intro_soldier_up",
      "__source": "story/01_prologue.json"
    },
    {
      "id": "intro_soldier_up",
      "text": "【动作提示：兵痞摔马起身，怒气冲冲，无大碍】",
      "next": "soldier_angry",
      "__source": "story/01_prologue.json"
    },
    {
      "id": "soldier_angry",
      "speaker": "soldier_horse",
      "text": "不长眼的东西！敢挡官军驿马去路！",
      "next": "intro_disgust",
      "__source": "story/01_prologue.json"
    },
    {
      "id": "intro_disgust",
      "text": "【动作提示：兵痞转头看见石阶上重伤不起的素衣汉子，面露嫌弃，毫无怜悯】",
      "next": "soldier_spit",
      "__source": "story/01_prologue.json"
    },
    {
      "id": "soldier_spit",
      "speaker": "soldier_horse",
      "text": "晦气！",
      "next": "intro_ride",
      "__source": "story/01_prologue.json"
    },
    {
      "id": "intro_ride",
      "text": "【动作提示：兵痞翻身上马，策马欲走，马蹄带起滚烫黄泥，飞溅在玩家脸上】",
      "next": "mud_realization",
      "__source": "story/01_prologue.json"
    },
    {
      "id": "mud_realization",
      "speaker": "player",
      "voice": "thought",
      "text": "飞溅到脸上的泥土是热的……\n\n地上的人一动不动。\n胸口几乎看不出起伏。\n\n百姓全往后缩，低着头，没人敢上前。",
      "next": "not_filming",
      "__source": "story/01_prologue.json"
    },
    {
      "id": "not_filming",
      "speaker": "player",
      "voice": "thought",
      "text": "这不是拍戏。\n\n……是真的穿越了。",
      "next": "dead_silence",
      "__source": "story/01_prologue.json"
    },
    {
      "id": "dead_silence",
      "text": "【动作提示：全场死寂，百姓畏缩围观，无人敢施救】",
      "next": "first_choice",
      "__source": "story/01_prologue.json"
    },
    {
      "id": "first_choice",
      "text": "【动作提示：石阶上的汉子气息越来越弱，血从额角淌进泥里】",
      "choices": [
        {
          "id": "save",
          "text": "救人！背起汉子赶往医馆",
          "hint": "先不管那个兵痞，把人送到集坊医馆",
          "effects": [
            {
              "op": "setFlag",
              "name": "saved_liubei"
            },
            {
              "op": "markAlive",
              "char": "liubei_hidden",
              "fact": "liubei_saved",
              "event": "ev_liubei_saved",
              "eventKind": "rescue",
              "text": "你从驿马蹄下救走了那个买鞋汉子。"
            },
            {
              "op": "journal",
              "text": "从驿马蹄下救走素衣汉子，背他去集坊医馆。"
            }
          ],
          "goto": "rescue_carry"
        },
        {
          "id": "confront",
          "text": "上前与兵痞理论",
          "hint": "拦住他，替地上的人讨个说法",
          "effects": [
            {
              "op": "setFlag",
              "name": "path_confront"
            },
            {
              "op": "journal",
              "text": "拦住骑马兵痞理论。"
            }
          ],
          "goto": "confront_block"
        }
      ],
      "__source": "story/01_prologue.json"
    },
    {
      "id": "rescue_carry",
      "location": "zhuo_road",
      "time": "上午",
      "text": "【动作提示：你把汉子的胳膊架在肩上，半拖半抱，往集坊方向走】",
      "next": "rescue_pant",
      "__source": "story/01_prologue.json"
    },
    {
      "id": "rescue_pant",
      "speaker": "player",
      "text": "撑住……喂，别睡！\n医馆还有多远？",
      "next": "rescue_villager",
      "__source": "story/01_prologue.json"
    },
    {
      "id": "rescue_villager",
      "speaker": "townsfolk_normal",
      "text": "前头，集坊有个医者！\n快些！",
      "next": "rescue_clinic",
      "__source": "story/01_prologue.json"
    },
    {
      "id": "rescue_clinic",
      "location": "clinic",
      "time": "近午",
      "text": "【场景转场：集坊医馆】\n【动作提示：医者把伤者翻过来看了一眼，没问多余的话】",
      "next": "rescue_doctor1",
      "__source": "story/01_prologue.json"
    },
    {
      "id": "rescue_doctor1",
      "speaker": "doctor",
      "text": "按住这里。对，就这儿。\n别松手。松了，他就没了。",
      "next": "rescue_doctor2",
      "__source": "story/01_prologue.json"
    },
    {
      "id": "rescue_doctor2",
      "speaker": "player",
      "text": "按住了！然后呢？",
      "next": "rescue_doctor3",
      "__source": "story/01_prologue.json"
    },
    {
      "id": "rescue_doctor3",
      "speaker": "doctor",
      "text": "布。药末。手别抖。",
      "next": "rescue_learn",
      "__source": "story/01_prologue.json"
    },
    {
      "id": "rescue_learn",
      "text": "【动作提示：医者几道手法干净利落，血慢慢止住了】",
      "onEnter": [
        {
          "op": "addSkillExp",
          "skill": "qihuang",
          "amount": 1
        },
        {
          "op": "addSkillCard",
          "id": "zhixue"
        },
        {
          "op": "addItem",
          "item": "medicine",
          "count": 2
        },
        {
          "op": "journal",
          "text": "记住医者的止血手法，得【止血】卡与两包伤药。"
        }
      ],
      "next": "rescue_thought",
      "__source": "story/01_prologue.json"
    },
    {
      "id": "rescue_thought",
      "speaker": "player",
      "voice": "thought",
      "text": "这手法……我记住了。",
      "next": "rescue_wait",
      "__source": "story/01_prologue.json"
    },
    {
      "id": "rescue_wait",
      "text": "【场景转场：一个时辰后，医馆内】",
      "next": "rescue_wake",
      "__source": "story/01_prologue.json"
    },
    {
      "id": "rescue_wake",
      "speaker": "liubei",
      "portrait": "wounded",
      "text": "恩公。\n备，姓刘，名备，字玄德，涿县人。今日若非恩公，备已死在道旁。\n敢问恩公高姓大名？",
      "onEnter": [
        {
          "op": "addRelation",
          "char": "liubei",
          "familiarity": 5
        },
        {
          "op": "journal",
          "text": "在医馆得知救下的汉子是刘备。"
        }
      ],
      "present": {
        "mode": "set",
        "characters": [
          {
            "char": "liubei",
            "portrait": "wounded",
            "label": "重伤卧榻",
            "talkNode": "talk_liubei_clinic_1",
            "showIf": {
              "flag": "saved_liubei"
            },
            "order": 10
          }
        ]
      },
      "next": "rescue_recognize",
      "__source": "story/01_prologue.json"
    },
    {
      "id": "rescue_recognize",
      "speaker": "player",
      "voice": "thought",
      "text": "刘备？\n刘玄德？\n……不是吧。",
      "next": "rescue_name",
      "__source": "story/01_prologue.json"
    },
    {
      "id": "rescue_name",
      "speaker": "player",
      "text": "我叫{player.name}。",
      "next": "rescue_react",
      "__source": "story/01_prologue.json"
    },
    {
      "id": "rescue_react",
      "speaker": "liubei",
      "portrait": "wounded",
      "text": "刘备受教了。\n这条命，是{player.name}给的。",
      "next": "rescue_choice",
      "__source": "story/01_prologue.json"
    },
    {
      "id": "rescue_choice",
      "text": "【动作提示：刘备撑着想坐起来，等你开口】",
      "choices": [
        {
          "id": "leave",
          "text": "无声离去",
          "hint": "不留名，也不结怨，走得干净",
          "effects": [
            {
              "op": "setVar",
              "name": "identity",
              "value": "无声离去的救命恩人"
            },
            {
              "op": "setFlag",
              "name": "path_quiet"
            },
            {
              "op": "addRelation",
              "char": "liubei",
              "familiarity": 3
            },
            {
              "op": "journal",
              "text": "救了刘备，没有留下姓名就走了。"
            }
          ],
          "goto": "rescue_leave"
        },
        {
          "id": "adopt",
          "text": "拜为义父",
          "hint": "认一个靠山，也认一份人情",
          "showIf": {
            "not": {
              "flag": "liubei_refused_adopt"
            }
          },
          "goto": "rescue_adopt_ask"
        },
        {
          "id": "demand",
          "text": "索要钱财",
          "hint": "立刻拿到现钱，但人情就淡了",
          "effects": [
            {
              "op": "addVar",
              "name": "gold",
              "amount": 30
            },
            {
              "op": "addVar",
              "name": "prestige",
              "amount": -3
            },
            {
              "op": "setVar",
              "name": "identity",
              "value": "索过财的救命恩人"
            },
            {
              "op": "setFlag",
              "name": "path_demanded"
            },
            {
              "op": "addRelation",
              "char": "liubei",
              "friendliness": -15
            },
            {
              "op": "journal",
              "text": "救了刘备，并开口要了钱。"
            }
          ],
          "goto": "rescue_demand"
        }
      ],
      "__source": "story/01_prologue.json"
    },
    {
      "id": "rescue_leave",
      "speaker": "player",
      "text": "我走了。\n你的命，自己看紧点。",
      "next": "rescue_leave_lb",
      "__source": "story/01_prologue.json"
    },
    {
      "id": "rescue_leave_lb",
      "speaker": "liubei",
      "portrait": "wounded",
      "text": "恩公，涿县地方不大。\n若有一日玄德能报，必报。",
      "next": "rescue_leave_thought",
      "__source": "story/01_prologue.json"
    },
    {
      "id": "rescue_leave_thought",
      "speaker": "player",
      "voice": "thought",
      "text": "别报了。\n你活着，就当我还了那一下。",
      "next": "rescue_leave_night",
      "__source": "story/01_prologue.json"
    },
    {
      "id": "rescue_leave_night",
      "location": "street_market",
      "time": "夜里",
      "text": "【场景转场：当夜，涿县街市屋檐下】",
      "next": "rescue_leave_night2",
      "__source": "story/01_prologue.json"
    },
    {
      "id": "rescue_leave_night2",
      "speaker": "player",
      "voice": "thought",
      "text": "没名没姓，也没钱。\n明天去城门口看看，总得找条活路。",
      "next": "county_city_enter",
      "__source": "story/01_prologue.json"
    },
    {
      "id": "rescue_adopt_ask",
      "location": "clinic",
      "text": "【动作提示：你话一出口，刘备握药碗的手停了停】",
      "branches": [
        {
          "if": {
            "rel": "liubei",
            "kind": "friendliness",
            "gte": 50
          },
          "goto": "rescue_adopt"
        }
      ],
      "next": "rescue_adopt_refused",
      "__source": "story/01_prologue.json"
    },
    {
      "id": "rescue_adopt_refused",
      "speaker": "liubei",
      "portrait": "wounded",
      "text": "义父二字，备不敢当。\n恩公的救命之恩，备记着。只是这名分……且容日后。",
      "onEnter": [
        {
          "op": "setFlag",
          "name": "liubei_refused_adopt"
        },
        {
          "op": "addRelation",
          "char": "liubei",
          "friendliness": 20
        },
        {
          "op": "journal",
          "text": "想拜刘备为义父，他婉拒了，只说记着救命之恩。"
        }
      ],
      "next": "rescue_adopt_refused_back",
      "__source": "story/01_prologue.json"
    },
    {
      "id": "rescue_adopt_refused_back",
      "text": "【动作提示：他把话收住，等你另作打算】",
      "next": "rescue_choice",
      "__source": "story/01_prologue.json"
    },
    {
      "id": "rescue_adopt",
      "location": "clinic",
      "text": "【动作提示：刘备看了你一眼，又看了看自己身上的布带，郑重坐正】",
      "branches": [
        {
          "if": {
            "var": "player.gender",
            "eq": "female"
          },
          "goto": "rescue_adopt_f"
        }
      ],
      "onEnter": [
        {
          "op": "setVar",
          "name": "identity",
          "value": "刘备义子"
        },
        {
          "op": "setFlag",
          "name": "path_adopted"
        },
        {
          "op": "addRelation",
          "char": "liubei",
          "familiarity": 10,
          "friendliness": 30
        },
        {
          "op": "journal",
          "text": "与刘备结为义父子。"
        }
      ],
      "next": "rescue_adopt_m",
      "__source": "story/01_prologue.json"
    },
    {
      "id": "rescue_adopt_m",
      "speaker": "liubei",
      "portrait": "wounded",
      "text": "吾儿。",
      "next": "rescue_adopt_oath",
      "__source": "story/01_prologue.json"
    },
    {
      "id": "rescue_adopt_f",
      "speaker": "liubei",
      "portrait": "wounded",
      "onEnter": [
        {
          "op": "setVar",
          "name": "identity",
          "value": "刘备义女"
        }
      ],
      "text": "吾女。",
      "next": "rescue_adopt_oath",
      "__source": "story/01_prologue.json"
    },
    {
      "id": "rescue_adopt_oath",
      "speaker": "liubei",
      "portrait": "wounded",
      "text": "备今日一无所有，只有这条命是你给的。\n你若不嫌弃，从今往后，我便是你的父亲。他日富贵，绝不相负。",
      "next": "rescue_adopt_bow",
      "__source": "story/01_prologue.json"
    },
    {
      "id": "rescue_adopt_bow",
      "text": "【动作提示：你对着药柜磕了三个头，刘备受了】",
      "next": "rescue_adopt_done",
      "__source": "story/01_prologue.json"
    },
    {
      "id": "rescue_adopt_done",
      "speaker": "liubei",
      "portrait": "wounded",
      "text": "明日一早，随我去看榜。",
      "next": "county_city_enter",
      "__source": "story/01_prologue.json"
    },
    {
      "id": "rescue_demand",
      "speaker": "liubei",
      "portrait": "wounded",
      "text": "……恩公救命之恩，备本不该吝惜身外之物。\n只是备织席贩履，囊中实在无多。这里是三十钱，请恩公收下。",
      "next": "rescue_demand_coins",
      "__source": "story/01_prologue.json"
    },
    {
      "id": "rescue_demand_coins",
      "text": "【动作提示：他数钱数得很慢，每一枚都放到你手心里。数到最后一枚，手停了一下】",
      "next": "rescue_demand_player",
      "__source": "story/01_prologue.json"
    },
    {
      "id": "rescue_demand_player",
      "speaker": "player",
      "voice": "thought",
      "text": "……行吧。",
      "next": "rescue_demand_after",
      "__source": "story/01_prologue.json"
    },
    {
      "id": "rescue_demand_after",
      "text": "【场景转场：次日清晨，涿县城门】",
      "next": "county_city_enter",
      "__source": "story/01_prologue.json"
    },
    {
      "id": "confront_block",
      "location": "zhuo_road",
      "speaker": "player",
      "text": "站住！\n人被你撞成这样，你连头都不回？",
      "next": "confront_soldier",
      "__source": "story/02_confront.json"
    },
    {
      "id": "confront_soldier",
      "speaker": "soldier_horse",
      "text": "一介野民，也敢拦官军？\n找死！",
      "next": "confront_hit",
      "__source": "story/02_confront.json"
    },
    {
      "id": "confront_hit",
      "text": "【动作提示：兵痞蛮横动手，将玩家殴打推倒，骂骂咧咧上马走了】",
      "next": "confront_leg",
      "__source": "story/02_confront.json"
    },
    {
      "id": "confront_leg",
      "text": "【动作提示：你被打伤了腿，一瘸一拐挪到石阶旁】\n\n地上的人还在流血，你却已经误了救治的时机。",
      "next": "confront_dying_action",
      "__source": "story/02_confront.json"
    },
    {
      "id": "confront_dying_action",
      "text": "【动作提示：买鞋汉子气若游丝，血沫从嘴角涌出来】",
      "next": "confront_dying",
      "__source": "story/02_confront.json"
    },
    {
      "id": "confront_dying",
      "speaker": "liubei_hidden",
      "text": "我中山靖王之后……乱世未平……吾不甘心……\n后生……你要……",
      "next": "confront_dead",
      "__source": "story/02_confront.json"
    },
    {
      "id": "confront_dead",
      "text": "【动作提示：话音落，彻底断气】",
      "onEnter": [
        {
          "op": "markDead",
          "char": "liubei_hidden",
          "cause": "confront",
          "event": "ev_liubei_died",
          "text": "买鞋汉子断了气。你后来才知道，他叫刘备，字玄德。"
        }
      ],
      "next": "confront_tag",
      "__source": "story/02_confront.json"
    },
    {
      "id": "confront_tag",
      "text": "尸身旁落着一枚木牌。你捡起来，上头写着：涿郡刘备玄德。",
      "next": "confront_shock",
      "__source": "story/02_confront.json"
    },
    {
      "id": "confront_shock",
      "speaker": "player",
      "voice": "thought",
      "text": "……刘备？\n玄德？\n这是三国？！\n我、我竟然害死了刘备？！",
      "next": "confront_oldman",
      "__source": "story/02_confront.json"
    },
    {
      "id": "confront_oldman",
      "speaker": "townsfolk_normal",
      "text": "这位是涿郡刘皇叔，素来仁厚。\n可惜……世道如此，无人敢得罪官军啊。",
      "next": "confront_oldman2",
      "__source": "story/02_confront.json"
    },
    {
      "id": "confront_oldman2",
      "speaker": "townsfolk_normal",
      "text": "后生，人死不能复生。\n还是寻个荒地，好好安葬了吧。",
      "next": "graveyard",
      "__source": "story/02_confront.json"
    },
    {
      "id": "graveyard",
      "location": "graveyard",
      "time": "午后",
      "text": "【场景转场：乱葬岗】\n【动作提示：路人指了路便走了。荒草没膝，四下无人】",
      "next": "graveyard_thought",
      "__source": "story/02_confront.json"
    },
    {
      "id": "graveyard_thought",
      "speaker": "player",
      "voice": "thought",
      "text": "他救了我一命。\n现在他躺在这儿，连个收尸的人都没有。",
      "next": "burial_action",
      "__source": "story/02_confront.json"
    },
    {
      "id": "burial_action",
      "text": "【动作提示：尸身旁落着那枚木牌，还有一双没卖完的草鞋】",
      "onEnter": [
        {
          "op": "setFlag",
          "name": "nameless_wanderer"
        },
        {
          "op": "setFlag",
          "name": "destroyed_credential"
        },
        {
          "op": "setVar",
          "name": "identity",
          "value": "无名野民"
        },
        {
          "op": "addVar",
          "name": "history_drift",
          "amount": 20
        },
        {
          "op": "journal",
          "text": "亲手埋葬刘备，烧掉木牌与草鞋，以无名之身入世。"
        }
      ],
      "next": "bury_scene",
      "__source": "story/02_confront.json"
    },
    {
      "id": "bury_scene",
      "text": "【动作提示：你用草席裹了他，挖了个浅坑。木牌丢进火里，草鞋一并烧了】",
      "next": "nameless_ending",
      "__source": "story/02_confront.json"
    },
    {
      "id": "nameless_ending",
      "location": "graveyard",
      "time": "傍晚",
      "text": "【动作提示：火灭了，你站起身，往涿县的方向走】\n\n城门口，守门兵卒看你一身灰土、面容憔悴，只冷冷瞥了一眼，便不再多问。",
      "next": "county_city_enter_dead",
      "__source": "story/02_confront.json"
    },
    {
      "id": "day2_router",
      "text": "天亮了。",
      "stage": "day2",
      "branches": [
        {
          "if": {
            "dead": "liubei"
          },
          "goto": "dead2_board"
        }
      ],
      "next": "day2_arrive",
      "__source": "story/03_day2.json"
    },
    {
      "id": "day2_arrive",
      "chapter": "第二日·榜下",
      "location": "notice_board",
      "day": 2,
      "time": "清晨",
      "stage": "day2",
      "requires": {
        "alive": "liubei"
      },
      "cast": [
        "liubei"
      ],
      "fallback": "dead2_board",
      "text": "第二日，涿县城门。\n\n榜文前围满了人。榜上写的是：黄巾倡乱，州郡募兵。",
      "next": "day2_lb_sigh",
      "__source": "story/03_day2.json"
    },
    {
      "id": "day2_lb_sigh",
      "location": "notice_board",
      "text": "一个头上缠着布条的人挤到榜前，把榜文从头到尾看了一遍，长长地叹了一口气。\n\n你认得他。",
      "next": "day2_zf_intro",
      "__source": "story/03_day2.json"
    },
    {
      "id": "day2_zf_intro",
      "location": "notice_board",
      "text": "一个身长八尺、豹头环眼、满脸胡须的大汉从他身后开口。嗓门比马还响。",
      "next": "day2_zf",
      "__source": "story/03_day2.json"
    },
    {
      "id": "day2_zf",
      "speaker": "zhangfei",
      "text": "大丈夫不与国家出力，何故长叹？",
      "next": "day2_lb",
      "__source": "story/03_day2.json"
    },
    {
      "id": "day2_lb",
      "speaker": "liubei",
      "text": "我本汉室宗亲，姓刘，名备。今闻黄巾倡乱，有志欲破贼安民，恨力不能，故长叹耳。",
      "next": "day2_zf2",
      "__source": "story/03_day2.json"
    },
    {
      "id": "day2_zf2",
      "speaker": "zhangfei",
      "text": "正合我意！\n\n俺姓张，名飞，字翼德。世居涿郡，颇有庄田，卖酒屠猪。俺庄上可以招募乡勇，与你同举大事。\n\n走，先去吃酒！",
      "branches": [
        {
          "if": {
            "flag": "path_adopted"
          },
          "goto": "day2_intro_adopt"
        },
        {
          "if": {
            "flag": "path_demanded"
          },
          "goto": "day2_intro_demand"
        },
        {
          "if": {
            "flag": "path_quiet"
          },
          "goto": "day2_intro_quiet"
        }
      ],
      "next": "day2_intro_quiet",
      "__source": "story/03_day2.json"
    },
    {
      "id": "day2_intro_adopt",
      "speaker": "liubei",
      "text": "翼德，慢一些。这位是我的义子。",
      "branches": [
        {
          "if": {
            "var": "player.gender",
            "eq": "female"
          },
          "goto": "day2_intro_adopt_f"
        }
      ],
      "onEnter": [
        {
          "op": "addRelation",
          "char": "zhangfei",
          "familiarity": 15,
          "friendliness": 20
        },
        {
          "op": "journal",
          "text": "刘备在榜下向张飞引见了你。"
        }
      ],
      "next": "day2_intro_adopt_tail",
      "__source": "story/03_day2.json"
    },
    {
      "id": "day2_intro_adopt_f",
      "speaker": "liubei",
      "text": "翼德，慢一些。这位是我的义女。",
      "next": "day2_intro_adopt_tail",
      "__source": "story/03_day2.json"
    },
    {
      "id": "day2_intro_adopt_tail",
      "speaker": "liubei",
      "text": "前日道旁，若非此人，备已不在了。",
      "next": "day2_zf3",
      "__source": "story/03_day2.json"
    },
    {
      "id": "day2_intro_demand",
      "speaker": "liubei",
      "text": "翼德。这位……曾经救过备。\n\n一同去罢。",
      "onEnter": [
        {
          "op": "addRelation",
          "char": "zhangfei",
          "familiarity": 15,
          "friendliness": 5
        },
        {
          "op": "journal",
          "text": "刘备在榜下向张飞提起了你。"
        }
      ],
      "next": "day2_zf3",
      "__source": "story/03_day2.json"
    },
    {
      "id": "day2_intro_quiet",
      "speaker": "liubei",
      "text": "翼德，这位壮士前日救过我的命。只在医馆配药的工夫，人便走了。\n\n不想今日又遇见。",
      "onEnter": [
        {
          "op": "addRelation",
          "char": "zhangfei",
          "familiarity": 15,
          "friendliness": 20
        },
        {
          "op": "journal",
          "text": "刘备在榜下向张飞提起了你。"
        }
      ],
      "next": "day2_zf3",
      "__source": "story/03_day2.json"
    },
    {
      "id": "day2_zf3",
      "speaker": "zhangfei",
      "text": "救人一命，好汉子！\n\n走，吃酒去。",
      "next": "day2_help_choice",
      "__source": "story/03_day2.json"
    },
    {
      "id": "day2_help_choice",
      "location": "tavern",
      "time": "上午",
      "text": "去酒肆的路要经过张飞的庄前。几个庄客正把一车猪肉往院里推，不知怎么惊了拉车的马。\n\n车翻了，一个庄客的小腿被刀架划开，血一下子涌出来。\n\n张飞皱起眉：「这帮笨手笨脚的……」",
      "choices": [
        {
          "id": "help",
          "text": "上前止血",
          "hint": "用医馆里学的那一手",
          "enabledIf": {
            "card": "zhixue",
            "usable": true
          },
          "disabledHint": "需要【止血】卡与伤药",
          "effects": [
            {
              "op": "useCard",
              "id": "zhixue"
            },
            {
              "op": "addRelation",
              "char": "zhangfei",
              "familiarity": 10,
              "friendliness": 15
            },
            {
              "op": "addSkillExp",
              "skill": "qihuang",
              "amount": 2
            },
            {
              "op": "journal",
              "text": "在张飞庄前为受伤的庄客止血。"
            }
          ],
          "goto": "day2_help_done"
        },
        {
          "id": "watch",
          "text": "站在一边看",
          "hint": "不多事",
          "goto": "day2_watch"
        }
      ],
      "__source": "story/03_day2.json"
    },
    {
      "id": "day2_help_done",
      "location": "tavern",
      "text": "你蹲下去，按那天医者的手法把布带扎紧。血止住了。庄客疼得龇牙，却连声道谢。\n\n张飞在旁边看着，没说话，拍了拍你的肩。",
      "next": "feast_call",
      "__source": "story/03_day2.json"
    },
    {
      "id": "day2_watch",
      "location": "tavern",
      "text": "你站在一边。庄客们七手八脚把人抬了进去。\n\n张飞摆摆手：「不碍事。走。」",
      "next": "feast_call",
      "__source": "story/03_day2.json"
    },
    {
      "id": "day3_start",
      "chapter": "第三日·桃园",
      "location": "tavern",
      "day": 3,
      "time": "清晨",
      "stage": "day3",
      "requires": {
        "alive": "liubei"
      },
      "fallback": "dead3_wine",
      "text": "第三日，张飞庄前的酒肆。\n\n张飞要了一桌酒肉。",
      "next": "day3_with_liubei",
      "__source": "story/04_day3.json"
    },
    {
      "id": "day3_with_liubei",
      "location": "tavern",
      "text": "张飞把刘备让到上座，你在旁边坐下。刘备头上的伤布还没有拆。\n\n楼下传来推车的声音。",
      "next": "day3_guanyu",
      "__source": "story/04_day3.json"
    },
    {
      "id": "day3_guanyu",
      "location": "tavern",
      "text": "一个推着车的大汉走进来，把车往门口一放，坐到另一张桌边，喊道：",
      "next": "day3_gy1",
      "__source": "story/04_day3.json"
    },
    {
      "id": "day3_gy1",
      "speaker": "guanyu",
      "text": "酒保，快斟酒来吃。我等赶入城去投军。",
      "next": "day3_look",
      "__source": "story/04_day3.json"
    },
    {
      "id": "day3_look",
      "location": "tavern",
      "text": "那人身高九尺，胡须长到胸前，面色像重枣，眼睛细长，样子很威风。\n\n张飞低声说：「这人看着像个好汉。」",
      "next": "day3_gy_lb",
      "__source": "story/04_day3.json"
    },
    {
      "id": "day3_gy_lb",
      "location": "tavern",
      "text": "刘备起身，邀那人过来同席。",
      "next": "day3_gy_ask_liubei",
      "__source": "story/04_day3.json"
    },
    {
      "id": "day3_gy_ask_liubei",
      "speaker": "liubei",
      "text": "壮士可愿同席？我等正欲招募乡勇，共破黄巾。",
      "next": "day3_gy_answer",
      "__source": "story/04_day3.json"
    },
    {
      "id": "day3_gy_answer",
      "speaker": "guanyu",
      "text": "关某，姓关名羽，字云长，河东解良人。\n\n因本处势豪倚势凌人，被吾杀了，逃难江湖五六年。闻此处招军破贼，特来应募。",
      "next": "day3_gy_talk",
      "__source": "story/04_day3.json"
    },
    {
      "id": "day3_gy_talk",
      "location": "tavern",
      "time": "上午",
      "text": "关羽说到「势豪」二字，声音没变，眼睛却亮了一下。\n\n他喝了一大碗酒，把碗放下。",
      "choices": [
        {
          "id": "wine",
          "text": "献酒",
          "hint": "再上一角好酒，推到他面前",
          "enabledIf": {
            "var": "gold",
            "gte": 10
          },
          "disabledHint": "需要钱财 ≥ 10",
          "effects": [
            {
              "op": "addVar",
              "name": "gold",
              "amount": -10
            },
            {
              "op": "addRelation",
              "char": "guanyu",
              "familiarity": 10,
              "friendliness": 15
            },
            {
              "op": "journal",
              "text": "向关羽献酒。"
            }
          ],
          "goto": "day3_gy_wine"
        },
        {
          "id": "sword",
          "text": "请教刀法",
          "hint": "问起他车上那把刀",
          "effects": [
            {
              "op": "addSkillExp",
              "skill": "wuyi",
              "amount": 2
            },
            {
              "op": "addRelation",
              "char": "guanyu",
              "familiarity": 10,
              "friendliness": 10
            },
            {
              "op": "journal",
              "text": "向关羽请教刀法。"
            }
          ],
          "goto": "day3_gy_sword"
        },
        {
          "id": "listen",
          "text": "静听",
          "hint": "不插嘴",
          "goto": "day3_gy_listen"
        }
      ],
      "__source": "story/04_day3.json"
    },
    {
      "id": "day3_gy_wine",
      "location": "tavern",
      "text": "你叫酒保再上一角好酒，推到关羽面前。\n\n关羽看了你一眼，没有客气：「痛快。」",
      "next": "day3_plan",
      "__source": "story/04_day3.json"
    },
    {
      "id": "day3_gy_sword",
      "location": "tavern",
      "text": "你问起他车上那把刀。关羽把刀抽出一截，又推了回去。\n\n「刀不轻出。你要学，先学会什么时候不拔。」\n\n他说一句，你记一句。",
      "next": "day3_plan",
      "__source": "story/04_day3.json"
    },
    {
      "id": "day3_gy_listen",
      "location": "tavern",
      "text": "你在一旁听他们说话，没有插嘴。关羽注意到你，微微点了点头。",
      "next": "day3_plan",
      "__source": "story/04_day3.json"
    },
    {
      "id": "day3_plan",
      "speaker": "zhangfei",
      "portrait": "laugh",
      "text": "我庄后有一桃园，花开正盛。\n\n今日就在园中祭告天地，我三人结为兄弟，协力同心，然后可图大事！",
      "next": "ty_enter",
      "__source": "story/04_day3.json"
    },
    {
      "id": "ty_enter",
      "location": "taoyuan",
      "time": "午后",
      "stage": "taoyuan",
      "text": "桃园里落了一地花瓣。庄客们摆下乌牛白马祭礼，青烟笔直地往上走。",
      "branches": [
        {
          "if": {
            "all": [
              {
                "alive": "liubei"
              },
              {
                "flag": "saved_liubei"
              },
              {
                "rel": "liubei",
                "kind": "friendliness",
                "gte": 20
              },
              {
                "any": [
                  {
                    "rel": "zhangfei",
                    "kind": "friendliness",
                    "gte": 40
                  },
                  {
                    "rel": "guanyu",
                    "kind": "friendliness",
                    "gte": 40
                  },
                  {
                    "all": [
                      {
                        "rel": "zhangfei",
                        "kind": "friendliness",
                        "gte": 35
                      },
                      {
                        "rel": "guanyu",
                        "kind": "friendliness",
                        "gte": 5
                      }
                    ]
                  },
                  {
                    "all": [
                      {
                        "rel": "zhangfei",
                        "kind": "friendliness",
                        "gte": 30
                      },
                      {
                        "rel": "guanyu",
                        "kind": "friendliness",
                        "gte": 10
                      }
                    ]
                  },
                  {
                    "all": [
                      {
                        "rel": "zhangfei",
                        "kind": "friendliness",
                        "gte": 25
                      },
                      {
                        "rel": "guanyu",
                        "kind": "friendliness",
                        "gte": 15
                      }
                    ]
                  },
                  {
                    "all": [
                      {
                        "rel": "zhangfei",
                        "kind": "friendliness",
                        "gte": 20
                      },
                      {
                        "rel": "guanyu",
                        "kind": "friendliness",
                        "gte": 20
                      }
                    ]
                  },
                  {
                    "all": [
                      {
                        "rel": "zhangfei",
                        "kind": "friendliness",
                        "gte": 15
                      },
                      {
                        "rel": "guanyu",
                        "kind": "friendliness",
                        "gte": 25
                      }
                    ]
                  },
                  {
                    "all": [
                      {
                        "rel": "zhangfei",
                        "kind": "friendliness",
                        "gte": 10
                      },
                      {
                        "rel": "guanyu",
                        "kind": "friendliness",
                        "gte": 30
                      }
                    ]
                  },
                  {
                    "all": [
                      {
                        "rel": "zhangfei",
                        "kind": "friendliness",
                        "gte": 5
                      },
                      {
                        "rel": "guanyu",
                        "kind": "friendliness",
                        "gte": 35
                      }
                    ]
                  }
                ]
              }
            ]
          },
          "goto": "ty_four_invite"
        },
        {
          "if": {
            "all": [
              {
                "flag": "nameless_wanderer"
              },
              {
                "any": [
                  {
                    "rel": "zhangfei",
                    "kind": "friendliness",
                    "gte": 40
                  },
                  {
                    "rel": "guanyu",
                    "kind": "friendliness",
                    "gte": 40
                  },
                  {
                    "all": [
                      {
                        "rel": "zhangfei",
                        "kind": "friendliness",
                        "gte": 35
                      },
                      {
                        "rel": "guanyu",
                        "kind": "friendliness",
                        "gte": 5
                      }
                    ]
                  },
                  {
                    "all": [
                      {
                        "rel": "zhangfei",
                        "kind": "friendliness",
                        "gte": 30
                      },
                      {
                        "rel": "guanyu",
                        "kind": "friendliness",
                        "gte": 10
                      }
                    ]
                  },
                  {
                    "all": [
                      {
                        "rel": "zhangfei",
                        "kind": "friendliness",
                        "gte": 25
                      },
                      {
                        "rel": "guanyu",
                        "kind": "friendliness",
                        "gte": 15
                      }
                    ]
                  },
                  {
                    "all": [
                      {
                        "rel": "zhangfei",
                        "kind": "friendliness",
                        "gte": 20
                      },
                      {
                        "rel": "guanyu",
                        "kind": "friendliness",
                        "gte": 20
                      }
                    ]
                  },
                  {
                    "all": [
                      {
                        "rel": "zhangfei",
                        "kind": "friendliness",
                        "gte": 15
                      },
                      {
                        "rel": "guanyu",
                        "kind": "friendliness",
                        "gte": 25
                      }
                    ]
                  },
                  {
                    "all": [
                      {
                        "rel": "zhangfei",
                        "kind": "friendliness",
                        "gte": 10
                      },
                      {
                        "rel": "guanyu",
                        "kind": "friendliness",
                        "gte": 30
                      }
                    ]
                  },
                  {
                    "all": [
                      {
                        "rel": "zhangfei",
                        "kind": "friendliness",
                        "gte": 5
                      },
                      {
                        "rel": "guanyu",
                        "kind": "friendliness",
                        "gte": 35
                      }
                    ]
                  }
                ]
              }
            ]
          },
          "goto": "ty_dead_oath"
        },
        {
          "if": {
            "dead": "liubei"
          },
          "goto": "ty_dead_solo"
        }
      ],
      "next": "ty_alive_three",
      "__source": "story/04_day3.json"
    },
    {
      "id": "ty_four_invite",
      "location": "taoyuan",
      "requires": {
        "alive": "liubei"
      },
      "fallback": "ty_dead_solo",
      "text": "张飞拍着案角：「今日桃园，也算你一个！」\n\n刘备先走过来，把你从席边扶起。\n\n「认你做儿女，是怕没人给你撑腰。」他顿了顿，「今日桃园，备要的是能一起走到黑的人。」\n\n关张已立在案前。祭礼备好，青烟直上。",
      "choices": [
        {
          "id": "join",
          "text": "共誓入盟",
          "hint": "跪下去，认这个大哥，也认这份差事",
          "effects": [
            {
              "op": "addRelation",
              "char": "liubei",
              "familiarity": 5,
              "friendliness": 10
            },
            {
              "op": "addRelation",
              "char": "guanyu",
              "familiarity": 10,
              "friendliness": 20
            },
            {
              "op": "addRelation",
              "char": "zhangfei",
              "familiarity": 10,
              "friendliness": 20
            },
            {
              "op": "addVar",
              "name": "prestige",
              "amount": 15
            },
            {
              "op": "setFlag",
              "name": "sworn_fourth"
            },
            {
              "op": "setVar",
              "name": "identity",
              "value": "刘备麾下·桃园第四人"
            },
            {
              "op": "setVar",
              "name": "ending_rank",
              "value": "桃园四结义"
            },
            {
              "op": "journal",
              "text": "在桃园共誓，成为刘备麾下的第四人。"
            }
          ],
          "goto": "ty_ceremony"
        },
        {
          "id": "decline",
          "text": "不入此盟",
          "hint": "谢过他的好意，自己走自己的路",
          "effects": [
            {
              "op": "setVar",
              "name": "identity",
              "value": "涿郡独行客"
            },
            {
              "op": "setFlag",
              "name": "stayed_independent"
            },
            {
              "op": "setVar",
              "name": "ending_rank",
              "value": "桃园三结义"
            },
            {
              "op": "journal",
              "text": "桃园里谢绝了刘备的邀请，没有入盟。"
            }
          ],
          "goto": "ty_declined"
        }
      ],
      "__source": "story/04_day3.json"
    },
    {
      "id": "ty_ceremony",
      "location": "taoyuan",
      "text": "礼成。庄客们抬上酒来。",
      "next": "ty_feast",
      "__source": "story/04_day3.json"
    },
    {
      "id": "ty_feast",
      "location": "taoyuan",
      "time": "傍晚",
      "text": "酒到半酣，张飞来了兴致：「光喝酒没意思，行个酒令！以《诗》句相对，对不上的罚酒！」\n\n关羽抚着胡须，没有反对。",
      "choices": [
        {
          "id": "quiz",
          "text": "行酒令",
          "hint": "诗句接续，看你的记诵与急智",
          "goto": "ty_quiz_1"
        },
        {
          "id": "drink",
          "text": "安静喝酒",
          "hint": "不逞这个能",
          "effects": [
            {
              "op": "addSkillExp",
              "skill": "jiuliang",
              "amount": 3
            },
            {
              "op": "addRelation",
              "char": "zhangfei",
              "familiarity": 5,
              "friendliness": 5
            },
            {
              "op": "journal",
              "text": "在桃园陪着喝酒，没有行酒令。"
            }
          ],
          "goto": "ty_wrap"
        }
      ],
      "__source": "story/04_day3.json"
    },
    {
      "id": "ty_quiz_1",
      "location": "taoyuan",
      "challenge": {
        "type": "quiz",
        "title": "行酒令·诗句接续",
        "skill": "biancai",
        "prompt": "张飞：岂曰无衣？",
        "options": [
          "与子同袍",
          "与子同泽",
          "与子偕老",
          "修我戈矛"
        ],
        "answer": 0,
        "success": {
          "text": "你接得干脆。张飞一拍桌子：「好！」关羽抚着胡须点头：「《秦风·无衣》。王于兴师，修我戈矛。好句子。」",
          "effects": [
            {
              "op": "addRelation",
              "char": "guanyu",
              "friendliness": 10
            }
          ],
          "goto": "ty_quiz_2"
        },
        "failure": {
          "text": "张飞愣了一下：「不对罢？」关羽替你把那碗罚酒喝了：「下次记住了。」",
          "effects": [
            {
              "op": "addRelation",
              "char": "zhangfei",
              "friendliness": 3
            }
          ],
          "goto": "ty_wrap"
        }
      },
      "text": "张飞把碗一放，起了个头。",
      "__source": "story/04_day3.json"
    },
    {
      "id": "ty_quiz_2",
      "location": "taoyuan",
      "challenge": {
        "type": "quiz",
        "title": "行酒令·再对一句",
        "skill": "biancai",
        "prompt": "关羽：蒹葭苍苍，",
        "options": [
          "白露为霜",
          "白露未晞",
          "杨柳依依",
          "风雨如晦"
        ],
        "answer": 0,
        "success": {
          "text": "「蒹葭苍苍，白露为霜。所谓伊人，在水一方。」你接得稳稳的。关羽多看了你一眼，把自己面前的酒推了过来。",
          "effects": [
            {
              "op": "addRelation",
              "char": "guanyu",
              "familiarity": 5,
              "friendliness": 10
            },
            {
              "op": "addVar",
              "name": "prestige",
              "amount": 5
            }
          ],
          "goto": "ty_wrap"
        },
        "failure": {
          "text": "你接错了。张飞哈哈大笑，替你把罚酒喝了：「不对不对，是「白露为霜」！这都不会？」",
          "effects": [
            {
              "op": "addRelation",
              "char": "zhangfei",
              "familiarity": 5
            }
          ],
          "goto": "ty_wrap"
        }
      },
      "text": "张飞还不肯放过：「再来一句！」关羽却先开了口。",
      "__source": "story/04_day3.json"
    },
    {
      "id": "ty_wrap",
      "location": "taoyuan",
      "text": "酒到后来，话渐渐少了。风把落花卷进席来，落在每个人的衣襟上。\n\n没有人去拂。",
      "next": "ending_four",
      "__source": "story/04_day3.json"
    },
    {
      "id": "ty_declined",
      "location": "taoyuan",
      "text": "你退了一步。\n\n刘备看了你一会儿，没有再劝，只把手里那炷香插回案上。\n\n「路远，自己当心。」\n\n三个人在案前跪下去。",
      "next": "ending_three",
      "__source": "story/04_day3.json"
    },
    {
      "id": "ty_alive_three",
      "location": "taoyuan",
      "requires": {
        "alive": "liubei"
      },
      "cast": [
        "liubei"
      ],
      "fallback": "ty_dead_solo",
      "onEnter": [
        {
          "op": "setVar",
          "name": "ending_rank",
          "value": "桃园三结义"
        }
      ],
      "text": "园子里摆了三张席。\n\n没有你的。\n\n刘备、关羽、张飞在案前跪下。誓词一句一句传过来，风把花瓣吹到你的鞋面上。\n\n没有人赶你走，也没有人叫你过去。",
      "next": "ending_three",
      "__source": "story/04_day3.json"
    },
    {
      "id": "ty_dead_oath",
      "location": "taoyuan",
      "onEnter": [
        {
          "op": "setVar",
          "name": "ending_rank",
          "value": "关羽为长"
        }
      ],
      "text": "张飞把三炷香插进案上的土里。\n\n「我三人今日结为兄弟，不求同年同月同日生，只愿同年同月同日死。」\n\n关羽念完，抬眼看你：「长幼还没定。」\n\n张飞已经挽起了袖子：「比武！谁赢谁当大哥！」",
      "next": "ty_duel_1",
      "__source": "story/04_day3.json"
    },
    {
      "id": "ty_duel_1",
      "location": "taoyuan",
      "challenge": {
        "type": "quiz",
        "title": "桃园比武·第一合",
        "skill": "wuyi",
        "prompt": "张飞当胸一拳打来，你——",
        "options": [
          "侧身卸力，顺势带他半步",
          "硬接这一拳",
          "后退三步避其锋芒",
          "低头去抱他的腰"
        ],
        "answer": 0,
        "success": {
          "text": "你顺着他的力道一带，张飞收不住脚，自己踉跄了半步。\n\n「好！」他甩着手腕大笑，「有点门道！」",
          "effects": [
            {
              "op": "addRelation",
              "char": "zhangfei",
              "familiarity": 5,
              "friendliness": 5
            }
          ],
          "goto": "ty_duel_2"
        },
        "failure": {
          "text": "你硬接了这一拳，退了两步，胸口发闷。\n\n张飞收了手：「力气差些，胆子不小。」",
          "effects": [
            {
              "op": "addRelation",
              "char": "zhangfei",
              "familiarity": 5
            }
          ],
          "goto": "ty_duel_2"
        }
      },
      "text": "张飞把外袍一脱，往地上一扔。",
      "__source": "story/04_day3.json"
    },
    {
      "id": "ty_duel_2",
      "location": "taoyuan",
      "challenge": {
        "type": "quiz",
        "title": "桃园比武·第二合",
        "skill": "wuyi",
        "prompt": "关羽拔刀，刀风横扫，你——",
        "options": [
          "抢步贴近，不让他把刀抡开",
          "横刀硬架",
          "退开等他劈空",
          "转身跑开"
        ],
        "answer": 0,
        "success": {
          "text": "你抢进半步，关羽的刀没抡开，只得收势。\n\n他看着你，眼里第一次有了笑意：「有点意思。」",
          "effects": [
            {
              "op": "addRelation",
              "char": "guanyu",
              "familiarity": 5,
              "friendliness": 5
            }
          ],
          "goto": "ty_duel_3"
        },
        "failure": {
          "text": "刀风擦着肩头过去，你退了两步。\n\n关羽收刀：「胆气可嘉。」",
          "effects": [
            {
              "op": "addRelation",
              "char": "guanyu",
              "familiarity": 5
            }
          ],
          "goto": "ty_duel_3"
        }
      },
      "text": "关羽把刀从车上取下来，刀鞘上还沾着路上的土。",
      "__source": "story/04_day3.json"
    },
    {
      "id": "ty_duel_3",
      "location": "taoyuan",
      "challenge": {
        "type": "quiz",
        "title": "桃园比武·第三合",
        "skill": "wuyi",
        "prompt": "张飞的枪杆横压过来，关羽的刀从侧面跟上，你——",
        "options": [
          "先卸张飞的枪，再借势撞开刀背",
          "硬接两人这一下",
          "跳出圈外认输",
          "喊一声停"
        ],
        "answer": 0,
        "success": {
          "text": "你卸了枪，肩头一撞，刀背偏开。两人同时退了半步。\n\n张飞把枪一扔：「不打了！这小子滑得很！」",
          "effects": [
            {
              "op": "setFlag",
              "name": "duel_won"
            },
            {
              "op": "addVar",
              "name": "prestige",
              "amount": 10
            }
          ],
          "goto": "ty_duel_result"
        },
        "failure": {
          "text": "两股力道夹上来，你被掀翻在地。\n\n张飞一把把你拉起来，拍着你背上的土大笑：「有种！有种！」",
          "effects": [
            {
              "op": "addRelation",
              "char": "zhangfei",
              "familiarity": 5
            }
          ],
          "goto": "ty_duel_result"
        }
      },
      "text": "三炷香的青烟在案子上升起来。张飞和关羽对了一个眼色。",
      "__source": "story/04_day3.json"
    },
    {
      "id": "ty_duel_result",
      "location": "taoyuan",
      "branches": [
        {
          "if": {
            "flag": "duel_won"
          },
          "goto": "ty_duel_yield"
        }
      ],
      "next": "ty_duel_guan",
      "text": "三合已过，园子里静下来。",
      "__source": "story/04_day3.json"
    },
    {
      "id": "ty_duel_yield",
      "location": "taoyuan",
      "text": "张飞把枪一扔，嚷道：「你赢了！大哥你来当！」\n\n关羽没有说话，只是看着你。\n\n你拍了拍衣上的土：「我年纪最轻，又是外乡人。这个大哥，该云长兄来当。」\n\n关羽看了你很久，才吐出两个字：「承让。」",
      "next": "ty_dead_seat",
      "__source": "story/04_day3.json"
    },
    {
      "id": "ty_duel_guan",
      "location": "taoyuan",
      "text": "关羽收刀入鞘。\n\n「承让。」\n\n张飞挠了挠头，倒也服气：「云长当大哥，俺没话说。」",
      "next": "ty_dead_seat",
      "__source": "story/04_day3.json"
    },
    {
      "id": "ty_dead_seat",
      "location": "taoyuan",
      "onEnter": [
        {
          "op": "setFlag",
          "name": "sworn_three"
        },
        {
          "op": "setVar",
          "name": "identity",
          "value": "桃园三结义·主事者"
        },
        {
          "op": "addVar",
          "name": "history_drift",
          "amount": 10
        },
        {
          "op": "journal",
          "text": "在桃园与关张结义，比武之后关羽为长，实权在自己手里。"
        }
      ],
      "text": "香插进土里，三拜之后，座次排定：关羽上首，张飞次之，你在末座。\n\n关羽没有多说场面话，只把刀横在膝上：「名分是名分。往后往哪走、打谁、投谁，你拿主意。」\n\n张飞一拍大腿：「对！他脑子好使！」",
      "next": "ending_oath_brothers",
      "__source": "story/04_day3.json"
    },
    {
      "id": "ty_dead_solo",
      "location": "taoyuan",
      "requires": {
        "dead": "liubei"
      },
      "fallback": "ty_alive_three",
      "onEnter": [
        {
          "op": "setFlag",
          "name": "lone_wolf"
        },
        {
          "op": "setVar",
          "name": "ending_rank",
          "value": "独立行事"
        },
        {
          "op": "journal",
          "text": "桃园里没有自己的席位，独自离开。"
        }
      ],
      "text": "园子里摆了两张席。\n\n没有你的。\n\n张飞看了你一眼，像是想说什么，最后只是把手一挥：「你……先看着罢。」\n\n他和关羽在案前跪下。誓词被风吹得断断续续。\n\n你站在园子最外边，背后是拴马的木桩。",
      "next": "ending_solo",
      "__source": "story/04_day3.json"
    },
    {
      "id": "ending_four",
      "location": "taoyuan",
      "ending": {
        "title": "序章·终·桃园四结义",
        "rank": "桃园四结义",
        "text": "「不求同年同月同日生」——誓词念到这里，张飞的声音最大，关羽的最低，刘备的最稳。\n你跪在最末。三个人背对着你，谁也不回头。\n礼成之后，刘备把你扶起来，只说了四个字：「你是我的人。」\n关张与你抱拳平礼——不是义弟，是同袍。\n张飞散了庄上的钱粮，三日之内凑起数百乡勇。刘备带着这支队伍往北，去幽州投刘焉。\n你走在队伍里，回头看了一眼桃园。花已经落尽了。\n—— 序章·终 ——\n（钱财 {gold}，声望 {prestige}，历史偏移 {history_drift}）"
      },
      "text": "礼成。",
      "__source": "story/04_day3.json"
    },
    {
      "id": "ending_three",
      "location": "taoyuan",
      "ending": {
        "title": "序章·终·桃园三结义",
        "rank": "桃园三结义",
        "text": "桃园的席上，最终只坐了三个人。\n\n刘关张在案前跪下去，誓词一句一句传过来。风把花瓣吹到你的鞋面上，没有人替你拂。\n\n礼成之后，刘备邀你同行。你摇了头。\n\n出了涿郡，你去过范阳，也去过代郡。郡兵说你来得太晚，豪强的私兵问你有没有引荐，有一处连门都没让你进。\n\n你身上只剩一把从乱葬岗带出来的土。\n\n—— 序章·终 ——\n（钱财 {gold}，声望 {prestige}，历史偏移 {history_drift}）\n\n黄巾那边的事，还在后面（待续）。"
      },
      "text": "礼成。",
      "__source": "story/04_day3.json"
    },
    {
      "id": "ending_oath_brothers",
      "location": "taoyuan",
      "ending": {
        "title": "序章·终·关羽为长",
        "rank": "关羽为长",
        "text": "三合过去，你没有输。张飞把枪一扔，嚷着让你当大哥。\n关羽收刀而立，胡须上沾着一片桃花。「我年纪最轻，又是外乡人。这个大哥该云长兄来当。」他只回两个字：「承让。」\n座次排定：关羽上首，张飞次之，你末座。可事情都由你拿主意——关羽总先看你一眼，张飞嚷：「问他！」\n三人凑起的百来号人去投城外义军，头目只说：「来路不明，不敢收。」\n回程撞见那队兵痞：男人被踹进水沟，粟米被抢，草房被点火。领头的正是撞死刘备的人。你动手最快，关羽的刀还没出鞘，那人已经倒在你脚边。\n「杀了官军，就回不了头了。」「那就别回头。」\n七天之后你们走进黄巾的营寨。渠帅扔来三面黄旗，你成了最低级的军官——管十个人。\n—— 序章·终 ——\n（钱财 {gold}，声望 {prestige}，历史偏移 {history_drift}）"
      },
      "text": "礼成。",
      "__source": "story/04_day3.json"
    },
    {
      "id": "ending_solo",
      "location": "taoyuan",
      "ending": {
        "title": "序章·终·独行",
        "rank": "独立行事",
        "text": "你转身走了。身后誓词还在念，没有人叫住你。\n涿郡城门在你背后合上。你身上没有一个钱，也没有路引。\n走到第三日，你在官道边撞见那队兵痞。领头的那个，正是当日纵马撞死刘备的人。\n男人被按在地上，女人被拖进草棚，孩子在哭。你抄起路边的锄头。等他不动了，你才发现自己的手在抖。\n官军不会放过杀官军的人。你分了那户人家的粟米往南走，七天之后走进黄巾的营寨——一面黄旗，十个人。最低级的军官，从这儿开始。\n—— 序章·终 ——\n（钱财 {gold}，声望 {prestige}，历史偏移 {history_drift}）"
      },
      "text": "礼成。",
      "__source": "story/04_day3.json"
    },
    {
      "id": "county_city_enter",
      "chapter": "第二日·县城内",
      "location": "street_market",
      "day": 2,
      "time": "清晨",
      "stage": "county",
      "text": "街边的招幌在风里晃。你低头看看这身怪衣裳，摸了摸空空的怀袖。",
      "next": "county_city_hub",
      "__source": "story/05_county_city.json"
    },
    {
      "id": "county_city_enter_dead",
      "chapter": "第一日·县城内",
      "location": "street_market",
      "day": 1,
      "time": "夜里",
      "stage": "county",
      "text": "城门在身后合上。你一身灰土，怀里没有一个钱，也没有一张路引。\n\n街角有间破败的乞所，檐下能避风。",
      "next": "county_city_hub",
      "__source": "story/05_county_city.json"
    },
    {
      "id": "county_city_hub",
      "location": "street_market",
      "stage": "county",
      "entrances": "street_market",
      "text": "【涿县城内】\n\n你在街上站定，一时拿不定主意。",
      "choices": [
        {
          "id": "go_shelter",
          "text": "进【乞所】",
          "hint": "没钱没身份，这里总能避一避风雨",
          "goto": "shelter_enter"
        },
        {
          "id": "go_clinic",
          "text": "回【医馆】",
          "hint": "也许医者还有话要说，或能再学点手艺",
          "goto": "clinic_enter"
        },
        {
          "id": "go_inn",
          "text": "进【客栈】",
          "hint": "歇脚、打听消息、或许能找活计",
          "goto": "inn_rejected"
        },
        {
          "id": "go_brothel",
          "text": "进【青楼】",
          "hint": "花柳地头，看看这世道的风月",
          "goto": "brothel_rejected"
        },
        {
          "id": "go_tavern",
          "text": "进【酒肆】",
          "hint": "喝两碗，搏个脸熟，赌场也在旁边",
          "goto": "tavern_enter"
        },
        {
          "id": "go_house",
          "text": "敲【民房】门",
          "hint": "讨口水喝，或打听个住处",
          "goto": "house_rejected"
        },
        {
          "id": "go_casino",
          "text": "进【赌场】",
          "hint": "手气好能翻身，手气不好连裤子都得输",
          "enabledIf": {
            "var": "gold",
            "gte": 5
          },
          "disabledHint": "需要钱财 ≥ 5 才敢进场",
          "goto": "casino_enter"
        },
        {
          "id": "go_inner",
          "text": "往【内城】去",
          "hint": "官府衙门在那边，或许有招募的榜文",
          "goto": "inner_rejected"
        },
        {
          "id": "go_exit",
          "text": "【出城】",
          "hint": "出城去城外看看，说不定有别的路",
          "goto": "exit_rejected"
        },
        {
          "id": "go_bandit_camp",
          "text": "出城寻【黑风寨】",
          "hint": "有人嚼舌根，说城外山上有伙剪径的正在招人",
          "enabledIf": {
            "career": ""
          },
          "disabledHint": "你已有一份身份，不必再寻山寨",
          "goto": "sf_intro"
        },
        {
          "id": "go_career_hub",
          "text": "寻访【机缘】",
          "hint": "城里有人说，乱世里有几条路可走：入仕、投世家、做游侠、求道",
          "enabledIf": {
            "career": ""
          },
          "disabledHint": "你已有身份，不必再寻机缘",
          "goto": "career_hub"
        }
      ],
      "__source": "story/05_county_city.json"
    },
    {
      "id": "clinic_enter",
      "location": "clinic",
      "time": "上午",
      "text": "你折回医馆。白须老者正对着药柜发呆，见你进来，头也不抬：",
      "next": "clinic_doctor",
      "__source": "story/05_county_city.json"
    },
    {
      "id": "clinic_doctor",
      "speaker": "doctor",
      "text": "怎么，伤好了还想学？\n止血法你已经会了。想学别的，得自己摸索——或者去别处拜师。\n\n除非……你有钱买药，或有伤再来找我。",
      "choices": [
        {
          "id": "clinic_learn",
          "text": "请教内伤调养",
          "hint": "花费 10 钱，学一点养生之法（获得技能卡：养生）",
          "enabledIf": {
            "var": "gold",
            "gte": 10
          },
          "disabledHint": "需要钱财 ≥ 10",
          "effects": [
            {
              "op": "addVar",
              "name": "gold",
              "amount": -10
            },
            {
              "op": "addSkillCard",
              "id": "yangsheng"
            },
            {
              "op": "addSkillExp",
              "skill": "qihuang",
              "amount": 1
            },
            {
              "op": "journal",
              "text": "在医馆花钱请教内伤调养之法。"
            }
          ],
          "goto": "clinic_learn_done"
        },
        {
          "id": "clinic_buy",
          "text": "买点伤药",
          "hint": "花费 5 钱，获得「伤药」一瓶",
          "enabledIf": {
            "var": "gold",
            "gte": 5
          },
          "disabledHint": "需要钱财 ≥ 5",
          "effects": [
            {
              "op": "addVar",
              "name": "gold",
              "amount": -5
            },
            {
              "op": "addItem",
              "item": "medicine"
            },
            {
              "op": "journal",
              "text": "在医馆买了伤药。"
            }
          ],
          "goto": "clinic_buy_done"
        },
        {
          "id": "clinic_leave",
          "text": "告辞离开",
          "goto": "county_city_hub"
        }
      ],
      "__source": "story/05_county_city.json"
    },
    {
      "id": "clinic_learn_done",
      "location": "clinic",
      "speaker": "doctor",
      "text": "「养生」二字，说穿了就是：饿不死、累不垮、病不倒。\n饮食有节、起居有常、不妄作劳、精气神内守。\n\n你记好了，药钱不退。",
      "choices": [
        {
          "id": "clinic_rest",
          "text": "按他说的调息一遍",
          "hint": "用【养生】卡：血条 +8",
          "showIf": {
            "card": "yangsheng",
            "usable": true
          },
          "effects": [
            {
              "op": "useCard",
              "id": "yangsheng"
            }
          ],
          "goto": "clinic_rest_done"
        },
        {
          "id": "clinic_learn_leave",
          "text": "谢过老者，回街上",
          "goto": "county_city_hub"
        }
      ],
      "__source": "story/05_county_city.json"
    },
    {
      "id": "clinic_rest_done",
      "location": "clinic",
      "text": "你在药柜前闭目坐了半晌。\n\n气顺了，肩背也松下来——方才挨的那顿打，疼得轻了。",
      "next": "county_city_hub",
      "__source": "story/05_county_city.json"
    },
    {
      "id": "clinic_buy_done",
      "location": "clinic",
      "speaker": "doctor",
      "text": "跌打损伤、刀剑外伤，敷上裹紧。\n内伤、病气，这药治不了。\n\n拿去吧。",
      "next": "county_city_hub",
      "__source": "story/05_county_city.json"
    },
    {
      "id": "inn_rejected",
      "location": "county_inn",
      "text": "你推开客栈的门，伙计正擦桌子，抬眼一看你这身打扮，眉头一皱：",
      "next": "inn_rejected2",
      "__source": "story/05_county_city.json"
    },
    {
      "id": "inn_rejected2",
      "speaker": "vendor_road",
      "text": "客官……您这身衣裳，怕是住不起咱们这儿吧？\n前头乞所招收流民，您往那边走走。",
      "choices": [
        {
          "id": "inn_leave",
          "text": "灰溜溜退出来",
          "goto": "county_city_hub"
        }
      ],
      "__source": "story/05_county_city.json"
    },
    {
      "id": "brothel_rejected",
      "location": "county_brothel",
      "text": "你刚踏上青楼的台阶，门口的龟奴伸手一拦，上下打量：",
      "next": "brothel_rejected2",
      "__source": "story/05_county_city.json"
    },
    {
      "id": "brothel_rejected2",
      "speaker": "townsfolk_normal",
      "text": "呦，这位爷，咱们这儿是清倌人等消遣的地界。\n您这副模样……还是去乞所凑合凑合吧，别坏了姑娘们的雅兴。",
      "choices": [
        {
          "id": "brothel_leave",
          "text": "悻悻而退",
          "goto": "county_city_hub"
        }
      ],
      "__source": "story/05_county_city.json"
    },
    {
      "id": "house_rejected",
      "location": "county_house",
      "text": "你敲了敲一户民房的门。门缝里露出一张惊恐的脸，随即「砰」地关上了，里头传来低声骂骂咧咧：",
      "next": "house_rejected2",
      "__source": "story/05_county_city.json"
    },
    {
      "id": "house_rejected2",
      "speaker": "townsfolk_normal",
      "text": "哪来的怪人……这年月，门都不敢随便开啊。",
      "choices": [
        {
          "id": "house_leave",
          "text": "无奈离去",
          "goto": "county_city_hub"
        }
      ],
      "__source": "story/05_county_city.json"
    },
    {
      "id": "inner_rejected",
      "location": "county_inner",
      "text": "你往北走，想进内城看看。还没靠近城墙根，两名持戟士兵便横枪拦住：",
      "next": "inner_rejected2",
      "__source": "story/05_county_city.json"
    },
    {
      "id": "inner_rejected2",
      "speaker": "soldier_horse",
      "text": "内城非允许不得擅入！\n你是哪户人家的？手里有路引没有？\n没有就滚回外城去！",
      "choices": [
        {
          "id": "inner_leave",
          "text": "不敢造次，退回街道",
          "goto": "county_city_hub"
        }
      ],
      "__source": "story/05_county_city.json"
    },
    {
      "id": "exit_rejected",
      "location": "county_exit",
      "time": "上午",
      "text": "你走到城门口，透过门洞往外望。\n\n城外尘土飞扬，兵马聚集，旗帜猎猎。喊杀声、马嘶声混着风声。\n\n逃难的百姓抱头冲进城来，哭声震天。\n\n守门兵卒推着拒马，横戈拦住去路：",
      "next": "exit_rejected2",
      "__source": "story/05_county_city.json"
    },
    {
      "id": "exit_rejected2",
      "speaker": "soldier_horse",
      "text": "城外兵荒马乱，黄巾贼离这儿不过百里！\n没军令、没路引，一律不准出城！\n乖乖在城里待着，别添乱！",
      "choices": [
        {
          "id": "exit_leave",
          "text": "打消出城念头，转回街道",
          "goto": "county_city_hub"
        }
      ],
      "__source": "story/05_county_city.json"
    },
    {
      "id": "tavern_enter",
      "location": "county_tavern",
      "time": "上午",
      "text": "你推开酒肆的门。角落里几个人围着掷骰子，赢的拍桌，输的骂娘。\n\n掌柜的从柜台后探出头：",
      "next": "tavern_menu",
      "__source": "story/05_county_city.json"
    },
    {
      "id": "tavern_menu",
      "speaker": "vendor_road",
      "text": "客官里请！吃酒？住店？还是去后头赌场试试手气？\n吃酒五钱一碗，住店十钱一夜。赌场起注五钱，输光别赖账。",
      "choices": [
        {
          "id": "tavern_drink",
          "text": "要碗酒喝",
          "hint": "花费 5 钱，恢复些许精力，或许能听到风声",
          "enabledIf": {
            "var": "gold",
            "gte": 5
          },
          "disabledHint": "需要钱财 ≥ 5",
          "effects": [
            {
              "op": "addVar",
              "name": "gold",
              "amount": -5
            },
            {
              "op": "addSkillExp",
              "skill": "jiuliang",
              "amount": 1
            },
            {
              "op": "journal",
              "text": "在酒肆喝了一碗酒。"
            }
          ],
          "goto": "tavern_drink_done"
        },
        {
          "id": "tavern_listen",
          "text": "旁敲侧击打听消息",
          "hint": "不花钱，靠嘴皮子套话（需辩才 ≥ 1）",
          "enabledIf": {
            "skill": "biancai",
            "levelGte": 1
          },
          "disabledHint": "需要辩才 ≥ 1",
          "effects": [
            {
              "op": "addSkillExp",
              "skill": "biancai",
              "amount": 1
            },
            {
              "op": "journal",
              "text": "在酒肆打听到：城外黄巾军逼近，县令正招募乡勇，内城衙门有榜文。"
            }
          ],
          "goto": "tavern_listen_done"
        },
        {
          "id": "tavern_gamble",
          "text": "去赌场碰碰运气",
          "hint": "最小注 5 钱，大胜大败全凭天命",
          "enabledIf": {
            "var": "gold",
            "gte": 5
          },
          "disabledHint": "需要钱财 ≥ 5",
          "goto": "casino_enter"
        },
        {
          "id": "tavern_leave",
          "text": "暂不消费，出门",
          "goto": "county_city_hub"
        }
      ],
      "__source": "story/05_county_city.json"
    },
    {
      "id": "tavern_drink_done",
      "location": "county_tavern",
      "speaker": "vendor_road",
      "text": "好酒！客官海量啊。\n这酒虽烈，喝多了头晕，行路不稳，您自个儿掂量着来。",
      "next": "tavern_menu",
      "__source": "story/05_county_city.json"
    },
    {
      "id": "tavern_listen_done",
      "location": "county_tavern",
      "speaker": "vendor_road",
      "text": "既问到了，老板也不好意思藏着：\n\n「这两日城外不太平，黄巾贼不过百里。\n\n县令在内城挂了榜，招募乡勇讨贼，给钱给粮，还有功名。\n\n只是……进内城要有路引或担保。咱们这些人，难啊。」",
      "next": "tavern_menu",
      "__source": "story/05_county_city.json"
    },
    {
      "id": "casino_enter",
      "location": "county_casino",
      "time": "上午",
      "text": "你穿过酒肆后堂，进了赌场。烟气熏天，骰子声密集。\n\n庄家抬眼看你：",
      "next": "casino_menu",
      "__source": "story/05_county_city.json"
    },
    {
      "id": "casino_menu",
      "speaker": "townsfolk_normal",
      "text": "赌大小、赌单双、赌围骰，规矩你懂。\n最小注五钱，封顶五十。赢了拿钱走人，输了别耍赖。\n\n怎么赌？",
      "choices": [
        {
          "id": "casino_small",
          "text": "压小（押 5 钱）",
          "hint": "先押 5 钱；中了庄家赔你 10 钱",
          "enabledIf": {
            "var": "gold",
            "gte": 5
          },
          "disabledHint": "需要钱财 ≥ 5",
          "goto": "casino_roll_small"
        },
        {
          "id": "casino_big",
          "text": "压大（押 5 钱）",
          "hint": "先押 5 钱；中了庄家赔你 10 钱",
          "enabledIf": {
            "var": "gold",
            "gte": 5
          },
          "disabledHint": "需要钱财 ≥ 5",
          "goto": "casino_roll_big"
        },
        {
          "id": "casino_leave",
          "text": "不赌了，离开",
          "goto": "county_city_hub"
        }
      ],
      "__source": "story/05_county_city.json"
    },
    {
      "id": "casino_roll_small",
      "location": "county_casino",
      "text": "你把五钱铜板推上桌：「压小！」",
      "onEnter": [
        {
          "op": "addVar",
          "name": "gold",
          "amount": -5
        },
        {
          "op": "journal",
          "text": "在赌场压小，押上 5 钱。"
        }
      ],
      "next": "casino_result_small",
      "__source": "story/05_county_city.json"
    },
    {
      "id": "casino_result_small",
      "location": "county_casino",
      "text": "骰子在碗里乱滚，定下的一刻——",
      "branches": [
        {
          "if": {
            "chance": 0.45
          },
          "goto": "casino_win_small"
        },
        {
          "if": null,
          "goto": "casino_lose_small"
        }
      ],
      "__source": "story/05_county_city.json"
    },
    {
      "id": "casino_win_small",
      "location": "county_casino",
      "text": "「小！」\n庄家揭开碗，点数合起来不过十。他不情愿地推给你十钱：「好手气。」",
      "onEnter": [
        {
          "op": "addVar",
          "name": "gold",
          "amount": 10
        },
        {
          "op": "journal",
          "text": "压小中了，赢回 10 钱。"
        }
      ],
      "next": "casino_menu",
      "__source": "story/05_county_city.json"
    },
    {
      "id": "casino_lose_small",
      "location": "county_casino",
      "text": "「大！收钱。」\n庄家揭开碗，点数过了十一。你押的五钱被他扫走。",
      "next": "casino_menu",
      "__source": "story/05_county_city.json"
    },
    {
      "id": "casino_roll_big",
      "location": "county_casino",
      "text": "你把五钱铜板推上桌：「压大！」",
      "onEnter": [
        {
          "op": "addVar",
          "name": "gold",
          "amount": -5
        },
        {
          "op": "journal",
          "text": "在赌场压大，押上 5 钱。"
        }
      ],
      "next": "casino_result_big",
      "__source": "story/05_county_city.json"
    },
    {
      "id": "casino_result_big",
      "location": "county_casino",
      "text": "骰子在碗里乱滚，定下的一刻——",
      "branches": [
        {
          "if": {
            "chance": 0.45
          },
          "goto": "casino_win_big"
        },
        {
          "if": null,
          "goto": "casino_lose_big"
        }
      ],
      "__source": "story/05_county_city.json"
    },
    {
      "id": "casino_win_big",
      "location": "county_casino",
      "text": "「大！」\n庄家揭开碗，点数过了十一。他脸色一沉，推给你十钱。",
      "onEnter": [
        {
          "op": "addVar",
          "name": "gold",
          "amount": 10
        },
        {
          "op": "journal",
          "text": "压大中了，赢回 10 钱。"
        }
      ],
      "next": "casino_menu",
      "__source": "story/05_county_city.json"
    },
    {
      "id": "casino_lose_big",
      "location": "county_casino",
      "text": "「小！收钱。」\n庄家揭开碗，点数不过十。你押的五钱没了。",
      "next": "casino_menu",
      "__source": "story/05_county_city.json"
    },
    {
      "id": "shelter_enter",
      "location": "county_shelter",
      "time": "上午",
      "text": "你拨开破帘子进了乞所。臭气扑面，十几个流民蜷在发霉的草席上，有几个已经不动了。",
      "next": "shelter_squalor",
      "__source": "story/05_county_city.json"
    },
    {
      "id": "shelter_squalor",
      "location": "county_shelter",
      "time": "上午",
      "text": "角落堆着几碗稀粥，清得能照见人影。\n\n一个看管模样的老头瞥了你一眼，懒洋洋地指指空着的草席：",
      "next": "shelter_menu",
      "__source": "story/05_county_city.json"
    },
    {
      "id": "shelter_menu",
      "speaker": "townsfolk_normal",
      "text": "进来就别出去了，外头乱得很。\n想歇一天？草席随便挑，粥想喝自己舀。\n明儿个早些走，别在这儿占地儿。",
      "choices": [
        {
          "id": "shelter_rest",
          "text": "【休息一日】",
          "hint": "歇一夜，天亮接着走",
          "effects": [
            {
              "op": "addVar",
              "name": "day",
              "amount": 1
            },
            {
              "op": "setVar",
              "name": "time",
              "value": "清晨"
            },
            {
              "op": "journal",
              "text": "在乞所度过了一夜。"
            }
          ],
          "goto": "shelter_clothes_change"
        },
        {
          "id": "shelter_stay",
          "text": "暂时不睡，在角落坐着",
          "goto": "shelter_sit"
        },
        {
          "id": "shelter_leave",
          "text": "离开乞所，回街道",
          "goto": "county_city_hub"
        }
      ],
      "__source": "story/05_county_city.json"
    },
    {
      "id": "shelter_sit",
      "location": "county_shelter",
      "time": "午后",
      "text": "你在角落坐了一会儿，听着周围的咳嗽声、呻吟声、细碎的低语。\n\n一个老乞丐凑过来，塞给你半个硬馍：",
      "next": "shelter_sit2",
      "__source": "story/05_county_city.json"
    },
    {
      "id": "shelter_sit2",
      "speaker": "townsfolk_normal",
      "text": "娃娃，初来乍到？\n这涿县啊，城外黄巾近了，城里人心浮动。\n你若没门路、没本事、没钱财……早早想条后路吧。\n\n听说县令在内城招乡勇，有路引才能进。\n张飞庄上也在募人，那是外城，好进些。\n\n馍拿着，别饿坏了。",
      "choices": [
        {
          "id": "shelter_sit_rest",
          "text": "【休息一日】",
          "hint": "歇一夜，天亮接着走",
          "effects": [
            {
              "op": "addVar",
              "name": "day",
              "amount": 1
            },
            {
              "op": "setVar",
              "name": "time",
              "value": "清晨"
            },
            {
              "op": "journal",
              "text": "在乞所度过了一夜。"
            }
          ],
          "goto": "shelter_clothes_change"
        },
        {
          "id": "shelter_sit_leave",
          "text": "道谢离开",
          "goto": "county_city_hub"
        }
      ],
      "__source": "story/05_county_city.json"
    },
    {
      "id": "shelter_clothes_change",
      "location": "county_shelter",
      "time": "清晨",
      "speaker": "player",
      "portrait": "ragged_cloth",
      "text": "天将亮时，你在草席上翻了个身。\n\n老乞丐把一件旧布衣丢在你脚边。补丁摞着补丁，领口磨得起毛，凑近还有股酸腐气。\n\n「穿着吧。你这身怪衣裳，出去要招人盯上的。」\n\n你捏着鼻子换上。不合身，却比原先那身安全得多。",
      "next": "shelter_day_route",
      "__source": "story/05_county_city.json"
    },
    {
      "id": "shelter_day_route",
      "location": "county_shelter",
      "time": "清晨",
      "next": "day2_router",
      "text": "天亮了。",
      "__source": "story/05_county_city.json"
    },
    {
      "id": "talk_liubei_clinic_1",
      "chapter": "访·医馆",
      "location": "clinic",
      "speaker": "liubei",
      "portrait": "wounded",
      "text": "恩公……来得正好。备这身伤，倒药钱倒不急。",
      "next": "talk_liubei_clinic_2",
      "__source": "story/06_present_talk.json"
    },
    {
      "id": "talk_liubei_clinic_2",
      "speaker": "liubei",
      "portrait": "wounded",
      "text": "敢问恩公，何以救一个素不相识的人？",
      "choices": [
        {
          "id": "ask_wound",
          "text": "问他的伤势",
          "hint": "关心一句，不图回报",
          "showIf": {
            "not": {
              "flag": "asked_liubei_wound"
            }
          },
          "goto": "talk_liubei_ask_wound"
        },
        {
          "id": "ask_wound_again",
          "text": "问他的伤势",
          "hint": "这话已经问过了",
          "showIf": {
            "flag": "asked_liubei_wound"
          },
          "goto": "talk_liubei_ask_wound_again"
        },
        {
          "id": "say_rest",
          "text": "劝他好生将养",
          "goto": "talk_liubei_clinic_end"
        }
      ],
      "__source": "story/06_present_talk.json"
    },
    {
      "id": "talk_liubei_ask_wound",
      "speaker": "liubei",
      "portrait": "wounded",
      "text": "皮肉伤罢了。些许药末，敷几日就好。\n倒是你，衣衫单薄，这涿县的秋风可不好受。",
      "onEnter": [
        {
          "op": "addRelation",
          "char": "liubei",
          "familiarity": 1
        },
        {
          "op": "setFlag",
          "name": "asked_liubei_wound"
        },
        {
          "op": "journal",
          "text": "在医馆与刘备闲谈，问起他的伤。"
        }
      ],
      "next": "talk_liubei_clinic_end",
      "__source": "story/06_present_talk.json"
    },
    {
      "id": "talk_liubei_ask_wound_again",
      "speaker": "liubei",
      "portrait": "wounded",
      "text": "还是那句：皮肉伤，敷几日就好。\n\n你问第二遍，他笑了笑，把话岔到别处去了。",
      "next": "talk_liubei_clinic_end",
      "__source": "story/06_present_talk.json"
    },
    {
      "id": "talk_liubei_clinic_end",
      "speaker": "liubei",
      "portrait": "wounded",
      "visitEnd": true,
      "text": "恩公自便。备在此处养伤，想来对谈有期。",
      "__source": "story/06_present_talk.json"
    },
    {
      "id": "talk_doctor_clinic_1",
      "location": "clinic",
      "speaker": "doctor",
      "text": "又来了？药钱先搁柜上。",
      "next": "talk_doctor_clinic_end",
      "__source": "story/06_present_talk.json"
    },
    {
      "id": "talk_doctor_clinic_end",
      "speaker": "doctor",
      "visitEnd": true,
      "text": "医者只管治伤。旁的，老朽不多问。",
      "__source": "story/06_present_talk.json"
    },
    {
      "id": "talk_vendor_tavern_1",
      "location": "county_tavern",
      "speaker": "vendor_road",
      "text": "客官面生。吃酒五钱一碗，打听消息另算——不过今儿个，看你顺眼，先赊你一句：城外不太平。",
      "next": "talk_vendor_tavern_end",
      "__source": "story/06_present_talk.json"
    },
    {
      "id": "talk_vendor_tavern_end",
      "speaker": "vendor_road",
      "visitEnd": true,
      "text": "内城榜文挂着呢。有路引，才进得去。",
      "__source": "story/06_present_talk.json"
    },
    {
      "id": "dead2_board",
      "chapter": "第二日·募兵榜",
      "location": "notice_board",
      "day": 2,
      "time": "清晨",
      "stage": "day2",
      "requires": {
        "dead": "liubei"
      },
      "fallback": "day2_router",
      "text": "第二日，涿县城门。\n\n榜文前照样围满了人。只是这一次，榜下没有那个看完榜文长叹的素衣汉子。\n\n一个身长八尺、豹头环眼的大汉站在人堆里，身后几个庄客抬着两筐酒肉。他扯着嗓子喊：",
      "next": "dead2_board_zf",
      "__source": "story/07_dead_course.json"
    },
    {
      "id": "dead2_board_zf",
      "speaker": "zhangfei",
      "text": "募乡勇！管饭，管酒，敢跟黄巾拼命的，跟俺走！",
      "next": "dead2_board_look",
      "__source": "story/07_dead_course.json"
    },
    {
      "id": "dead2_board_look",
      "location": "notice_board",
      "text": "人群嗡嗡地议论，真正上前的没几个。\n\n大汉的目光扫过来，落在你身上，停住了。",
      "next": "dead2_board_ask",
      "__source": "story/07_dead_course.json"
    },
    {
      "id": "dead2_board_ask",
      "speaker": "zhangfei",
      "text": "站住。\n\n你这后生，细皮嫩肉的，也想来吃这碗刀口饭？",
      "choices": [
        {
          "id": "bold",
          "text": "我不怕死。",
          "hint": "直说，不绕弯子",
          "effects": [
            {
              "op": "addRelation",
              "char": "zhangfei",
              "familiarity": 10,
              "friendliness": 10
            },
            {
              "op": "journal",
              "text": "在募兵榜下应了张飞一句。"
            }
          ],
          "goto": "dead2_manor"
        },
        {
          "id": "plain",
          "text": "有口饭吃就行。",
          "hint": "实话实说",
          "effects": [
            {
              "op": "addRelation",
              "char": "zhangfei",
              "familiarity": 5,
              "friendliness": 5
            },
            {
              "op": "journal",
              "text": "在募兵榜下与张飞搭话。"
            }
          ],
          "goto": "dead2_manor"
        },
        {
          "id": "silent",
          "text": "不答，转身要走。",
          "hint": "不多事",
          "goto": "dead2_silent"
        }
      ],
      "__source": "story/07_dead_course.json"
    },
    {
      "id": "dead2_silent",
      "location": "notice_board",
      "text": "你转身要走。\n\n身后一只大手按住你的肩，力道大得像铁钳。\n\n「站住。」张飞绕到你面前，盯着你看了片刻。\n\n他忽然咧嘴笑了，「哑巴？哑巴也好。俺这儿不缺会说嘴的。」",
      "next": "dead2_manor",
      "__source": "story/07_dead_course.json"
    },
    {
      "id": "dead2_manor",
      "location": "tavern",
      "time": "上午",
      "text": "张飞的庄子就在酒肆后头。\n\n刚到庄前，一辆推猪的车翻了。拉车的马被鞭声惊着，车辕一歪，一个庄客的小腿被划开，血涌出来。\n\n庄客们乱作一团。张飞皱眉：「笨手笨脚的！」",
      "choices": [
        {
          "id": "bind",
          "text": "冲上去按住伤口",
          "hint": "撕下衣襟，死死扎住",
          "effects": [
            {
              "op": "addRelation",
              "char": "zhangfei",
              "familiarity": 10,
              "friendliness": 10
            },
            {
              "op": "addSkillExp",
              "skill": "qihuang",
              "amount": 1
            },
            {
              "op": "addVar",
              "name": "prestige",
              "amount": 5
            },
            {
              "op": "journal",
              "text": "在张飞庄前为受伤的庄客止血。"
            }
          ],
          "goto": "dead2_manor_done"
        },
        {
          "id": "watch",
          "text": "站在一边看",
          "hint": "不多事",
          "goto": "dead2_manor_stand"
        }
      ],
      "__source": "story/07_dead_course.json"
    },
    {
      "id": "dead2_manor_done",
      "location": "tavern",
      "text": "你蹲下去，把衣襟撕成两条，绕过伤口上端死死扎紧。血慢慢止住了。\n\n庄客疼得龇牙，还是冲你点了点头。\n\n张飞在你背后看了一会儿：「手上有准头。学过？」\n\n「见过别人救人。」\n\n他拍了拍你的肩，没有再问。",
      "next": "dead2_night",
      "__source": "story/07_dead_course.json"
    },
    {
      "id": "dead2_manor_stand",
      "location": "tavern",
      "text": "庄客们七手八脚把人抬了进去。\n\n张飞瞥了你一眼，没说什么。",
      "next": "dead2_night",
      "__source": "story/07_dead_course.json"
    },
    {
      "id": "dead2_night",
      "location": "tavern",
      "time": "傍晚",
      "text": "张飞留你在庄上住下。\n\n「今晚庄上摆酒，几个乡里要来。」他把碗一顿，「你也来，别缩着。」",
      "next": "feast_call",
      "__source": "story/07_dead_course.json"
    },
    {
      "id": "dead3_wine",
      "chapter": "第三日·酒肆",
      "location": "tavern",
      "day": 3,
      "time": "上午",
      "stage": "day3",
      "requires": {
        "dead": "liubei"
      },
      "fallback": "day3_start",
      "text": "第三日，酒肆。\n\n日头刚过檐角，一个推着车的大汉走进来，把车往门口一放，坐到另一张桌边，喊道：",
      "next": "dead3_gy_call",
      "__source": "story/07_dead_course.json"
    },
    {
      "id": "dead3_gy_call",
      "speaker": "guanyu",
      "text": "酒保，快斟酒来吃。我等赶入城去投军。",
      "next": "dead3_gy_look",
      "__source": "story/07_dead_course.json"
    },
    {
      "id": "dead3_gy_look",
      "location": "tavern",
      "text": "那人身高九尺，胡须长到胸前，面色像重枣。\n\n张飞把酒碗一放，站了起来：「好一条大汉！」\n\n他走过去，一拱手：「兄弟，过来同坐。俺正缺你这样的人物。」",
      "next": "dead3_gy_join",
      "__source": "story/07_dead_course.json"
    },
    {
      "id": "dead3_gy_join",
      "speaker": "guanyu",
      "text": "关某，姓关名羽，字云长，河东解良人。\n\n因本处势豪倚势凌人，被吾杀了，逃难江湖五六年。闻此处招军破贼，特来应募。",
      "next": "dead3_gy_talk",
      "__source": "story/07_dead_course.json"
    },
    {
      "id": "dead3_gy_talk",
      "location": "tavern",
      "text": "张飞把关羽让到上座，又拉你坐在旁边。\n\n关羽解下刀，放在膝边，先看了你一眼。",
      "choices": [
        {
          "id": "wine",
          "text": "献酒",
          "hint": "再上一角好酒，推到他面前",
          "enabledIf": {
            "var": "gold",
            "gte": 10
          },
          "disabledHint": "需要钱财 ≥ 10",
          "effects": [
            {
              "op": "addVar",
              "name": "gold",
              "amount": -10
            },
            {
              "op": "addRelation",
              "char": "guanyu",
              "familiarity": 10,
              "friendliness": 15
            },
            {
              "op": "journal",
              "text": "向关羽献酒。"
            }
          ],
          "goto": "dead3_gy_wine"
        },
        {
          "id": "sword",
          "text": "请教刀法",
          "hint": "问起他膝边那把刀",
          "effects": [
            {
              "op": "addSkillExp",
              "skill": "wuyi",
              "amount": 2
            },
            {
              "op": "addRelation",
              "char": "guanyu",
              "familiarity": 10,
              "friendliness": 10
            },
            {
              "op": "journal",
              "text": "向关羽请教刀法。"
            }
          ],
          "goto": "dead3_gy_sword"
        },
        {
          "id": "listen",
          "text": "静听",
          "hint": "不插嘴",
          "effects": [
            {
              "op": "addRelation",
              "char": "guanyu",
              "familiarity": 5,
              "friendliness": 5
            }
          ],
          "goto": "dead3_gy_listen"
        }
      ],
      "__source": "story/07_dead_course.json"
    },
    {
      "id": "dead3_gy_wine",
      "location": "tavern",
      "text": "你叫酒保再上一角好酒，推到关羽面前。\n\n关羽没有客气，一饮而尽：「痛快。」",
      "next": "dead3_gy_deeper",
      "__source": "story/07_dead_course.json"
    },
    {
      "id": "dead3_gy_sword",
      "location": "tavern",
      "text": "你问起他膝边那把刀。关羽把刀抽出一截，又推了回去。\n\n「刀不轻出。你要学，先学会什么时候不拔。」\n\n他说一句，你记一句。",
      "next": "dead3_gy_deeper",
      "__source": "story/07_dead_course.json"
    },
    {
      "id": "dead3_gy_listen",
      "location": "tavern",
      "text": "你没有插嘴，只在一旁听。关羽说完，注意到你，微微点了点头。",
      "next": "dead3_gy_deeper",
      "__source": "story/07_dead_course.json"
    },
    {
      "id": "dead3_gy_deeper",
      "speaker": "guanyu",
      "text": "看你不像种田的。\n\n从哪里来？",
      "choices": [
        {
          "id": "truth",
          "text": "从很远的地方来。回不去了。",
          "hint": "话说一半，也是实话",
          "effects": [
            {
              "op": "addRelation",
              "char": "guanyu",
              "familiarity": 5,
              "friendliness": 10
            },
            {
              "op": "journal",
              "text": "对关羽说了半句实话：回不去了。"
            }
          ],
          "goto": "dead3_zf_test"
        },
        {
          "id": "vague",
          "text": "家乡遭了兵灾，一路逃过来的。",
          "hint": "把来历含糊过去",
          "effects": [
            {
              "op": "addRelation",
              "char": "guanyu",
              "friendliness": 5
            }
          ],
          "goto": "dead3_zf_test"
        },
        {
          "id": "joke",
          "text": "梦里来的。",
          "hint": "半句玩笑",
          "effects": [
            {
              "op": "addRelation",
              "char": "guanyu",
              "friendliness": 5
            },
            {
              "op": "addRelation",
              "char": "zhangfei",
              "friendliness": 5
            }
          ],
          "goto": "dead3_zf_test"
        }
      ],
      "__source": "story/07_dead_course.json"
    },
    {
      "id": "dead3_zf_test",
      "speaker": "zhangfei",
      "text": "光说话不顶用！\n\n来，跟俺搭把手！",
      "choices": [
        {
          "id": "arm",
          "text": "上前，与他掰腕",
          "hint": "在酒桌上见个真章",
          "effects": [
            {
              "op": "addSkillExp",
              "skill": "wuyi",
              "amount": 2
            },
            {
              "op": "addRelation",
              "char": "zhangfei",
              "familiarity": 10,
              "friendliness": 10
            },
            {
              "op": "journal",
              "text": "在酒肆与张飞掰腕。"
            }
          ],
          "goto": "dead3_arm_done"
        },
        {
          "id": "pass",
          "text": "摆手：我不是对手。",
          "hint": "认个怂，不逞强",
          "effects": [
            {
              "op": "addRelation",
              "char": "zhangfei",
              "friendliness": 5
            }
          ],
          "goto": "dead3_pass_done"
        }
      ],
      "__source": "story/07_dead_course.json"
    },
    {
      "id": "dead3_arm_done",
      "location": "tavern",
      "text": "两只手臂抵在桌上，桌腿咯咯作响。张飞猛地一使劲，你被压下去半寸，又硬扳回来一点。\n\n最后是他先松了手，甩着手腕笑：「行啊你！看着瘦，骨头挺硬。」",
      "next": "dead3_plan",
      "__source": "story/07_dead_course.json"
    },
    {
      "id": "dead3_pass_done",
      "location": "tavern",
      "text": "张飞把手一摆：「怂了？」\n\n他给自己倒了碗酒，「算了。能站在俺面前说这话，也算实诚。」",
      "next": "dead3_plan",
      "__source": "story/07_dead_course.json"
    },
    {
      "id": "dead3_plan",
      "speaker": "zhangfei",
      "portrait": "laugh",
      "text": "我庄后有一桃园，花开正盛。\n\n今日就在园中祭告天地，结个兄弟！",
      "next": "ty_enter",
      "__source": "story/07_dead_course.json"
    },
    {
      "id": "sf_intro",
      "location": "bandit_camp",
      "text": "【城外·黑风寨】\n\n你循着山道走了半日，在一处歪斜的木栅前被人拦下。\n\n栅上挂着几串风干的玉米，栅后是几间歪扭的木屋。\n\n一个满脸横肉的汉子坐在磨盘上，拿刀削着木棍。他抬眼看你：「做什么的？」",
      "branches": [
        {
          "if": {
            "career": "shanfei"
          },
          "goto": "sf_bandit_life"
        }
      ],
      "next": "sf_probe_offer",
      "__source": "story/08_shanfei.json"
    },
    {
      "id": "sf_probe_offer",
      "location": "bandit_camp",
      "speaker": "bandit_chief",
      "text": "「想入伙？」汉子把木棍往地上一插，「黑风寨不养闲人。山下正过一队官粮，还有几个偷税的私商。\n\n你若够胆，今晚跟我们去；若不敢，现在下山，我不难为你。」\n\n他眯起眼：「怎么选？」",
      "choices": [
        {
          "id": "rob",
          "text": "「我去。」动手劫官粮，立投名状",
          "hint": "愿意动手 → 通过试探，取得山匪身份",
          "effects": [
            {
              "op": "journal",
              "text": "答应黑风寨，随他们去劫官粮，立投名状。"
            }
          ],
          "goto": "sf_join_success"
        },
        {
          "id": "loot",
          "text": "不入伙，趁乱在旁捡漏",
          "hint": "旁观捡漏 → 得【趁火打劫】标签，山匪好感升，正道门槛抬高",
          "effects": [
            {
              "op": "journal",
              "text": "没有入伙，只在山匪劫掠时趁乱捡了些便宜。"
            }
          ],
          "goto": "sf_loot_end"
        },
        {
          "id": "refuse",
          "text": "拒绝，但不告发",
          "hint": "拒绝但不告发 → 试探失败、冷却、好感下降，不结仇",
          "effects": [
            {
              "op": "journal",
              "text": "拒绝了入伙，也没有去报官。"
            }
          ],
          "goto": "sf_probe_failed"
        },
        {
          "id": "report",
          "text": "下山报官",
          "hint": "主动报官 → 与山寨敌对（敌对关系留待势力系统处理）",
          "effects": [
            {
              "op": "journal",
              "text": "下山向县衙报了黑风寨的动静。"
            }
          ],
          "goto": "sf_probe_hostile"
        }
      ],
      "__source": "story/08_shanfei.json"
    },
    {
      "id": "sf_join_success",
      "location": "bandit_camp",
      "onEnter": [
        {
          "op": "addTag",
          "tag": "lu_cao",
          "label": "落草为寇",
          "note": "劫官粮立投名状"
        },
        {
          "op": "addMemory",
          "char": "bandit_chief",
          "type": "touming_zhi_yi"
        },
        {
          "op": "addRelation",
          "char": "bandit_chief",
          "familiarity": 10,
          "friendliness": 20
        },
        {
          "op": "addVar",
          "name": "prestige",
          "amount": -8
        },
        {
          "op": "addVar",
          "name": "infamy",
          "amount": 10
        },
        {
          "op": "setCareer",
          "career": "shanfei"
        },
        {
          "op": "addSkillCard",
          "id": "jiedao"
        },
        {
          "op": "startTransition",
          "to": "shanfei",
          "days": 4
        },
        {
          "op": "journal",
          "text": "劫官粮立投名状，入黑风寨为寇。四日过渡期内身手未稳。"
        }
      ],
      "text": "当夜你跟着他们下山，刀刃映着月色。官粮队措手不及，你抢了一袋就往回跑。\n\n汉子拍着你的肩，咧嘴笑了：「有种。从今儿起，你就是黑风寨的人。」\n\n可你身上还带着先前那点规矩气，手脚都别扭——这几日，怕是施展不开。",
      "next": "sf_transition_period",
      "__source": "story/08_shanfei.json"
    },
    {
      "id": "sf_transition_period",
      "location": "bandit_camp",
      "text": "旧日的本事一时用不上，新身份的手腕还没练熟。寨里人递来的活计，你做得磕磕绊绊。",
      "choices": [
        {
          "id": "endure",
          "text": "熬过这四日",
          "hint": "推进 4 日，结束过渡期",
          "goto": "sf_transition_end"
        }
      ],
      "__source": "story/08_shanfei.json"
    },
    {
      "id": "sf_transition_end",
      "location": "bandit_camp",
      "onEnter": [
        {
          "op": "addVar",
          "name": "day",
          "amount": 4
        },
        {
          "op": "endTransition"
        },
        {
          "op": "journal",
          "text": "四日过渡期结束，山匪身份稳固。"
        }
      ],
      "text": "第四日头上，寨里的路数你摸清了。刀使得顺，话也学会了那几分狠劲。",
      "next": "sf_raid",
      "__source": "story/08_shanfei.json"
    },
    {
      "id": "sf_raid",
      "location": "zhuo_road",
      "text": "【下山·劫道】\n\n寨里探得一支私商车队，今夜过官道。\n\n寨主把刀往你手里一塞：「头一回，你打前阵。」",
      "choices": [
        {
          "id": "raid_use",
          "text": "按寨里的路数截道",
          "hint": "用【劫道】卡：分到现钱与名气",
          "showIf": {
            "card": "jiedao",
            "usable": true
          },
          "effects": [
            {
              "op": "useCard",
              "id": "jiedao"
            }
          ],
          "goto": "sf_raid_done"
        },
        {
          "id": "raid_follow",
          "text": "跟在后头，不出头",
          "hint": "不抢功，也不掉队",
          "goto": "sf_raid_done"
        }
      ],
      "__source": "story/08_shanfei.json"
    },
    {
      "id": "sf_raid_done",
      "location": "zhuo_road",
      "text": "车队溃散，刀口上了血。\n\n寨主把分好的钱袋抛给你：「手上有点数了。」",
      "next": "sf_bandit_life",
      "__source": "story/08_shanfei.json"
    },
    {
      "id": "sf_bandit_life",
      "location": "bandit_camp",
      "text": "【黑风寨·日常】\n\n几日过去，你在寨里站稳了脚。抢来的钱粮分了些给你，可恶名也在这一带传开。\n\n这日，寨门口来了个县衙的捕头，隔着栅门喊话：「山上哪位肯洗手不干？衙门缺个缉盗的帮手。」",
      "speaker": "bandit_chief",
      "branches": [
        {
          "if": {
            "tag": "chenhuo_dajie"
          },
          "goto": "sf_amnesty_hard"
        }
      ],
      "choices": [
        {
          "id": "amnesty",
          "text": "应声：我愿意受招安",
          "hint": "山匪 → 官阶（二次转职），学会【行军】卡",
          "showIf": {
            "not": {
              "tag": "chenhuo_dajie"
            }
          },
          "goto": "sf_amnesty"
        },
        {
          "id": "stay",
          "text": "继续当山匪",
          "hint": "留在黑风寨，以草莽之身走下去",
          "goto": "ending_bandit"
        }
      ],
      "__source": "story/08_shanfei.json"
    },
    {
      "id": "sf_amnesty_hard",
      "location": "bandit_camp",
      "speaker": "constable",
      "text": "捕头上下打量你，冷笑一声：「趁火打劫的主儿，也配招安？\n\n你身上那点脏事，我打听得到。要洗白可以——先拿三十钱茶水费，往后规矩比别人严一倍。」",
      "choices": [
        {
          "id": "pay",
          "text": "掏钱通融，认下更严的规矩",
          "hint": "行为标签抬高门槛：罚金 + 更严条件，仍可入职",
          "effects": [
            {
              "op": "addVar",
              "name": "gold",
              "amount": -30
            },
            {
              "op": "journal",
              "text": "因趁火打劫的劣迹，缴纳罚金才换得招安机会。"
            }
          ],
          "goto": "sf_amnesty"
        },
        {
          "id": "giveup",
          "text": "不受这鸟气，留在山上",
          "goto": "ending_bandit"
        }
      ],
      "__source": "story/08_shanfei.json"
    },
    {
      "id": "sf_amnesty",
      "location": "county_yamen",
      "speaker": "constable",
      "text": "【涿县衙门】\n\n捕头摊开一纸文书：「签字画押，往日的账一笔勾销。」\n\n「你识得江湖路数，正好替衙门缉盗。」",
      "choices": [
        {
          "id": "accept",
          "text": "签字，受招安转官阶",
          "hint": "转职 → 学会【行军】卡，【劫道】留在身上",
          "goto": "sf_amnesty_accept"
        },
        {
          "id": "decline",
          "text": "「才疏学浅，容后再议。」婉拒",
          "hint": "软着陆：入口不永久关闭，下次门槛抬高、奖励减半",
          "goto": "sf_amnesty_decline"
        }
      ],
      "__source": "story/08_shanfei.json"
    },
    {
      "id": "sf_amnesty_accept",
      "location": "county_yamen",
      "onEnter": [
        {
          "op": "addSkillCard",
          "id": "xingjun"
        },
        {
          "op": "setCareer",
          "career": "guan"
        },
        {
          "op": "startTransition",
          "from": "shanfei",
          "to": "guan",
          "days": 3
        },
        {
          "op": "addMemory",
          "char": "constable",
          "type": "shangshi"
        },
        {
          "op": "addRelation",
          "char": "constable",
          "familiarity": 5,
          "friendliness": 15
        },
        {
          "op": "addVar",
          "name": "prestige",
          "amount": 10
        },
        {
          "op": "addVar",
          "name": "infamy",
          "amount": -5
        },
        {
          "op": "journal",
          "text": "受招安转入官阶，学会【行军】。【劫道】还在，但剪径的权限没了。"
        }
      ],
      "text": "墨迹未干，捕头便递来一身旧号衣。\n\n你仍是那个剪径出身的人，只是如今，这身本事归了官家。",
      "next": "sf_cards_shown",
      "__source": "story/08_shanfei.json"
    },
    {
      "id": "sf_cards_shown",
      "location": "county_yamen",
      "text": "招安不改出身。劫道的本事还在，只是没了那层身份，施展不开；行军则跟着这身官衣使得。",
      "branches": [
        {
          "if": {
            "card": "jiedao"
          },
          "goto": "ending_official"
        }
      ],
      "next": "ending_official",
      "__source": "story/08_shanfei.json"
    },
    {
      "id": "sf_amnesty_decline",
      "location": "county_yamen",
      "onEnter": [
        {
          "op": "addMemory",
          "char": "constable",
          "type": "jujue_zhaolan"
        },
        {
          "op": "setFlag",
          "name": "amnesty_declined"
        },
        {
          "op": "journal",
          "text": "婉拒了招安。捕头记下这一回，但门没关死。"
        }
      ],
      "text": "你把文书推回去：「才疏学浅，容后再议。」\n\n捕头哼了一声，收起纸笔：「想好了再来。只是下回，怕没这么便宜。」",
      "next": "ending_bandit",
      "__source": "story/08_shanfei.json"
    },
    {
      "id": "sf_loot_end",
      "location": "bandit_camp",
      "onEnter": [
        {
          "op": "addTag",
          "tag": "chenhuo_dajie",
          "label": "趁火打劫",
          "note": "山匪劫掠时旁观捡漏"
        },
        {
          "op": "addRelation",
          "char": "bandit_chief",
          "friendliness": 8
        },
        {
          "op": "addVar",
          "name": "prestige",
          "amount": -5
        },
        {
          "op": "addVar",
          "name": "gold",
          "amount": 15
        },
        {
          "op": "journal",
          "text": "趁火打劫，捡了些钱，山匪好感上升，但正道准入更难了。"
        }
      ],
      "text": "你说不入伙，却在乱中顺走两袋散钱，悄悄溜下山。\n\n黑风寨的人看见了，没拦你，反倒笑了笑——这路数，他们认。\n\n只是往后，你走正道会难些：官阶、游侠的准入考验，怕是要格外刁难你。",
      "next": "ending_bandit",
      "__source": "story/08_shanfei.json"
    },
    {
      "id": "sf_probe_failed",
      "location": "bandit_camp",
      "onEnter": [
        {
          "op": "addTag",
          "tag": "shouli_bugaofa",
          "label": "守礼之人",
          "note": "拒绝入伙但不告发"
        },
        {
          "op": "addRelation",
          "char": "bandit_chief",
          "friendliness": -10
        },
        {
          "op": "addMemory",
          "char": "bandit_chief",
          "type": "jujue_zhaolan"
        },
        {
          "op": "setFlag",
          "name": "sf_probe_cooldown"
        },
        {
          "op": "journal",
          "text": "拒绝入伙也未告发，寨主好感下降，短期内不再试探。"
        }
      ],
      "text": "你摇头下山。汉子没追，只在背后嘟囔：「胆子小，倒还讲义气。」\n\n试探没过——寨主记了你一笔，短期内不会再找你。但你没告发，也没结下死仇。",
      "next": "ending_refused",
      "__source": "story/08_shanfei.json"
    },
    {
      "id": "sf_probe_hostile",
      "location": "bandit_camp",
      "onEnter": [
        {
          "op": "addTag",
          "tag": "baoguan_zhe",
          "label": "报官之人",
          "note": "向官府告发山寨"
        },
        {
          "op": "addMemory",
          "char": "bandit_chief",
          "type": "beixin"
        },
        {
          "op": "addRelation",
          "char": "bandit_chief",
          "friendliness": -50
        },
        {
          "op": "setFlag",
          "name": "sf_bandit_hostile"
        },
        {
          "op": "addVar",
          "name": "prestige",
          "amount": 12
        },
        {
          "op": "journal",
          "text": "下山报官，与黑风寨结仇，官府那边记了一功。"
        }
      ],
      "text": "你连夜赶回县衙报了信。官差出了城，端了黑风寨的栅门。\n\n官府记你一功，可山上的人咬牙切齿——黑风寨与你结了死仇。",
      "next": "ending_hostile",
      "__source": "story/08_shanfei.json"
    },
    {
      "id": "ending_bandit",
      "location": "bandit_camp",
      "ending": {
        "title": "支线·黑风寨·草莽",
        "rank": "草莽",
        "text": "你留在了黑风寨，成了这一带走私剪径的一分子。\n\n名望未必好听，日子却也自在。乱世里，身份从来是挣来的。\n\n—— 支线·终 ——\n（钱财 {gold}，名望 {prestige}，恶名 {infamy}，身份 {identity}）"
      },
      "text": "草莽之路，就此走下去。",
      "__source": "story/08_shanfei.json"
    },
    {
      "id": "ending_official",
      "location": "county_yamen",
      "ending": {
        "title": "支线·黑风寨·招安",
        "rank": "招安出身",
        "text": "你从匪徒洗成官身。剪径的权限没了，劫道的本事还留在身上。\n\n身份换了，旧人际关系却还在——山上那些旧相识，未必乐见你高升。\n\n—— 支线·终 ——\n（钱财 {gold}，名望 {prestige}，恶名 {infamy}，身份 {identity}）"
      },
      "text": "招安之路，就此走下去。",
      "__source": "story/08_shanfei.json"
    },
    {
      "id": "ending_refused",
      "location": "bandit_camp",
      "ending": {
        "title": "支线·黑风寨·拒绝",
        "rank": "守礼之人",
        "text": "你没入伙，也没告发，转身回了涿县。\n\n试探没过，寨主记了你一笔；但你守住了底线，没沾血，也没背信。\n\n—— 支线·终 ——\n（钱财 {gold}，名望 {prestige}，恶名 {infamy}）"
      },
      "text": "这一页，翻过去了。",
      "__source": "story/08_shanfei.json"
    },
    {
      "id": "ending_hostile",
      "location": "county_yamen",
      "ending": {
        "title": "支线·黑风寨·结仇",
        "rank": "报官之人",
        "text": "你报了官，官府记你一功，黑风寨与你结下死仇。\n\n—— 支线·终 ——\n（钱财 {gold}，名望 {prestige}，恶名 {infamy}）"
      },
      "text": "这一仇，结下了。",
      "__source": "story/08_shanfei.json"
    },
    {
      "id": "career_hub",
      "location": "street_market",
      "stage": "career",
      "text": "【寻访机缘】\n\n涿县虽小，乱世里却有几条路摆在眼前。\n\n有人招你入仕，有人说世家纳客，有人约你行走江湖，也有人劝你求道。\n\n你想往哪边走？",
      "choices": [
        {
          "id": "to_guan",
          "text": "入仕途——寻太守府",
          "hint": "官阶线：背黑锅考验，担当则入仕",
          "goto": "guan_intro"
        },
        {
          "id": "to_shijia",
          "text": "投世家——访张飞庄",
          "hint": "世家线：门第担当的考校",
          "goto": "shijia_intro"
        },
        {
          "id": "to_youxia",
          "text": "做游侠——城外寻义士",
          "hint": "游侠线：一场仗义或守信之事相试",
          "goto": "youxia_intro"
        },
        {
          "id": "to_daoshi",
          "text": "求道——寻城外道观",
          "hint": "道士线：师尊以心性与悟性相试",
          "goto": "daoshi_intro"
        }
      ],
      "__source": "story/09_career_hub.json"
    },
    {
      "id": "guan_intro",
      "location": "county_inner",
      "text": "【涿县内城·太守府】\n\n府衙外贴着招募榜文，你说得上几句文墨，被引到堂前。\n\n太守坐在案后，眼神在你身上停了停：「你识得字？正好，府里有桩麻烦事。」",
      "branches": [
        {
          "if": {
            "career": "guan"
          },
          "goto": "guan_career_life"
        }
      ],
      "next": "guan_probe",
      "__source": "story/10_guan.json"
    },
    {
      "id": "guan_probe",
      "location": "county_inner",
      "speaker": "taishou",
      "text": "「前日押运的官粮短了三十石，上头要个交代。」太守把卷宗推到你面前。\n\n「这事总得有人担下。担了，本府保你个一官半职；不担……你自己掂量。」\n\n他盯着你：「怎么说？」",
      "choices": [
        {
          "id": "shoulder",
          "text": "「我担。」替府里顶下这口锅",
          "hint": "主动担责 → 通过试探，入官阶",
          "effects": [
            {
              "op": "journal",
              "text": "替太守担下官粮短亏的罪责。"
            }
          ],
          "goto": "guan_join_success"
        },
        {
          "id": "plead",
          "text": "陈情实情，不顶罪也不顶撞",
          "hint": "得【正直】标签，延后准入、门槛抬高，不结仇",
          "effects": [
            {
              "op": "journal",
              "text": "据实陈情，没有顶罪，也没有顶撞太守。"
            }
          ],
          "goto": "guan_probe_hard"
        },
        {
          "id": "expose",
          "text": "当场顶撞，揭发太守授意",
          "hint": "考验失败，太守敌视",
          "effects": [
            {
              "op": "journal",
              "text": "当堂揭发太守，被逐出府衙。"
            }
          ],
          "goto": "guan_probe_failed"
        }
      ],
      "__source": "story/10_guan.json"
    },
    {
      "id": "guan_join_success",
      "location": "county_inner",
      "onEnter": [
        {
          "op": "addTag",
          "tag": "dan_dang",
          "label": "担当",
          "note": "替府里担下官粮短亏"
        },
        {
          "op": "addMemory",
          "char": "taishou",
          "type": "shangshi"
        },
        {
          "op": "addRelation",
          "char": "taishou",
          "familiarity": 8,
          "friendliness": 20
        },
        {
          "op": "addVar",
          "name": "prestige",
          "amount": 12
        },
        {
          "op": "setCareer",
          "career": "guan"
        },
        {
          "op": "addSkillCard",
          "id": "xingjun"
        },
        {
          "op": "startTransition",
          "to": "guan",
          "days": 3
        },
        {
          "op": "journal",
          "text": "替太守担责，补了个书吏的缺。三日过渡期内官场规矩未熟。"
        }
      ],
      "text": "太守脸色缓下来，当堂划了押：「痛快。府里正缺个办事的。」\n\n你换了身旧官服，可衙门的规矩、上下的眼色，你一样摸不透。\n\n这几日，怕是要处处碰壁。",
      "next": "guan_transition_period",
      "__source": "story/10_guan.json"
    },
    {
      "id": "guan_transition_period",
      "location": "county_inner",
      "text": "旧日的自在收了，官场的规矩还没摸熟。上官递来的文书，你批得磕磕绊绊。",
      "choices": [
        {
          "id": "endure",
          "text": "熬过这三日",
          "hint": "推进 3 日，结束过渡期",
          "goto": "guan_transition_end"
        }
      ],
      "__source": "story/10_guan.json"
    },
    {
      "id": "guan_transition_end",
      "location": "county_inner",
      "onEnter": [
        {
          "op": "addVar",
          "name": "day",
          "amount": 3
        },
        {
          "op": "endTransition"
        },
        {
          "op": "journal",
          "text": "三日过渡期结束，官阶身份稳固。"
        }
      ],
      "text": "第三日头上，公文总算批得像个样子。这身官服，穿得稳了。",
      "next": "guan_errand",
      "__source": "story/10_guan.json"
    },
    {
      "id": "guan_errand",
      "location": "zhuo_road",
      "text": "【官道·押粮】\n\n府里派你押十车粮去城西仓。\n\n官道上车马挤成一串，照这走法，天黑前到不了。",
      "choices": [
        {
          "id": "fast",
          "text": "抄小路，赶在天黑前到",
          "hint": "用【行军】卡：省下脚程与粮草",
          "showIf": {
            "card": "xingjun",
            "usable": true
          },
          "effects": [
            {
              "op": "useCard",
              "id": "xingjun"
            }
          ],
          "goto": "guan_errand_done"
        },
        {
          "id": "slow",
          "text": "跟着车马慢慢挪",
          "hint": "不求功，只求不出错",
          "goto": "guan_errand_done"
        }
      ],
      "__source": "story/10_guan.json"
    },
    {
      "id": "guan_errand_done",
      "location": "zhuo_road",
      "text": "你在城门落锁前交了粮。\n\n仓吏点了数，多出两石，只当是你路上省下来的。",
      "next": "guan_career_life",
      "__source": "story/10_guan.json"
    },
    {
      "id": "guan_career_life",
      "location": "county_inner",
      "text": "【官阶·日常】\n\n你替府里跑了几趟腿，渐渐摸清这官场的门道——也看清了它的腌臜。\n\n这日，黑风寨的人暗中递来话：寨主敬你是条汉子，若肯弃官入伙，许你坐第二把交椅。",
      "choices": [
        {
          "id": "defect",
          "text": "动了心思：弃官落草",
          "hint": "官阶 → 山匪（二次转职），学会【劫道】卡",
          "showIf": {
            "not": {
              "tag": "zhengzhi"
            }
          },
          "goto": "guan_second_offer"
        },
        {
          "id": "order",
          "text": "持太守木牌，去街市传令",
          "hint": "特殊剧情：得【号令】卡，当场试一回",
          "showIf": {
            "not": {
              "flag": "guan_order_done"
            }
          },
          "goto": "guan_order"
        },
        {
          "id": "stay",
          "text": "守着这身官服",
          "hint": "留在官阶，走下去",
          "goto": "ending_guan_career"
        }
      ],
      "__source": "story/10_guan.json"
    },
    {
      "id": "guan_order",
      "location": "county_inner",
      "onEnter": [
        {
          "op": "addSkillCard",
          "id": "haoling"
        },
        {
          "op": "journal",
          "text": "太守赐下传令木牌，记下【号令】。"
        }
      ],
      "text": "【府里传令】\n\n太守把一面木牌推过来：「街市那头闹起来了。」\n\n「你持牌去传句话。」牌上刻着一个「令」字。",
      "choices": [
        {
          "id": "use_order",
          "text": "持牌上街，当众宣令",
          "hint": "用【号令】卡：借官身压住场面",
          "showIf": {
            "card": "haoling",
            "usable": true
          },
          "effects": [
            {
              "op": "useCard",
              "id": "haoling"
            }
          ],
          "goto": "guan_order_done"
        },
        {
          "id": "hold_order",
          "text": "收进袖里，改日再用",
          "goto": "guan_order_done"
        }
      ],
      "__source": "story/10_guan.json"
    },
    {
      "id": "guan_order_done",
      "location": "county_inner",
      "onEnter": [
        {
          "op": "setFlag",
          "name": "guan_order_done"
        },
        {
          "op": "journal",
          "text": "持牌传令，街市复归安静。木牌留在手里。"
        }
      ],
      "text": "你回到府衙复命。\n\n太守点头：「牌子先留在你手里。」",
      "next": "guan_career_life",
      "__source": "story/10_guan.json"
    },
    {
      "id": "guan_probe_hard",
      "location": "county_inner",
      "speaker": "taishou",
      "text": "太守听完，冷笑一声：「倒是个正直的。既不肯担，也别想白拿俸禄。」\n\n「想入仕？先交二十钱赎罪，再从最杂的差事做起。往后规矩，比别人严一倍。」",
      "choices": [
        {
          "id": "pay",
          "text": "认下苛条件，交钱入职",
          "hint": "【正直】抬门槛：罚金 + 更严条件，仍可入职",
          "effects": [
            {
              "op": "addTag",
              "tag": "zhengzhi",
              "label": "正直",
              "note": "据实陈情，不顶罪不顶撞"
            },
            {
              "op": "addVar",
              "name": "gold",
              "amount": -20
            },
            {
              "op": "journal",
              "text": "因不肯顶罪，缴纳罚金才换得入仕机会。"
            }
          ],
          "goto": "guan_join_success"
        },
        {
          "id": "giveup",
          "text": "不受这鸟气，转身走人",
          "goto": "ending_guan_refused"
        }
      ],
      "__source": "story/10_guan.json"
    },
    {
      "id": "guan_second_offer",
      "location": "county_inner",
      "text": "【弃官落草的引子】\n\n那封密信压在案头：官府与山匪本是一丘之貉，你替他们担的锅，转头就进了私囊。\n\n寨主的话在耳边绕——「来我这儿，你的本事才用得其所。」",
      "choices": [
        {
          "id": "accept",
          "text": "弃官，投黑风寨",
          "hint": "二次转职 → 学会【劫道】卡，旧的【行军】不问出身",
          "goto": "guan_second_accept"
        },
        {
          "id": "decline",
          "text": "「容我再想想。」婉拒",
          "hint": "软着陆：入口不永久关闭，下次门槛抬高、奖励减半",
          "goto": "guan_second_decline"
        }
      ],
      "__source": "story/10_guan.json"
    },
    {
      "id": "guan_second_accept",
      "location": "bandit_camp",
      "onEnter": [
        {
          "op": "addSkillCard",
          "id": "jiedao"
        },
        {
          "op": "setCareer",
          "career": "shanfei"
        },
        {
          "op": "startTransition",
          "from": "guan",
          "to": "shanfei",
          "days": 4
        },
        {
          "op": "addMemory",
          "char": "bandit_chief",
          "type": "touming_zhi_yi"
        },
        {
          "op": "addRelation",
          "char": "bandit_chief",
          "familiarity": 5,
          "friendliness": 15
        },
        {
          "op": "addVar",
          "name": "prestige",
          "amount": -8
        },
        {
          "op": "addVar",
          "name": "infamy",
          "amount": 8
        },
        {
          "op": "journal",
          "text": "弃官入伙，学会【劫道】。旧日的【行军】还在，传令的权限随官身没了。"
        }
      ],
      "text": "你摘下官帽，当夜上了黑风寨。\n\n旧日的行军本事没丢——只是官身一卸，传令的权限也就没了。",
      "next": "guan_cards_shown",
      "__source": "story/10_guan.json"
    },
    {
      "id": "guan_cards_shown",
      "location": "bandit_camp",
      "text": "学过的本事丢不了。行军还使得；号令要官身，眼下却没处使。",
      "branches": [
        {
          "if": {
            "card": "xingjun"
          },
          "goto": "ending_guan_defected"
        }
      ],
      "next": "ending_guan_defected",
      "__source": "story/10_guan.json"
    },
    {
      "id": "guan_second_decline",
      "location": "county_inner",
      "onEnter": [
        {
          "op": "addMemory",
          "char": "bandit_chief",
          "type": "jujue_zhaolan"
        },
        {
          "op": "setFlag",
          "name": "guan_defect_declined"
        },
        {
          "op": "journal",
          "text": "婉拒了落草的邀请。寨主记下这一回，但门没关死。"
        }
      ],
      "text": "你把密信压回案下：「容我再想想。」\n\n来人哼了一声，收起话头：「想好了再来。只是下回，怕没这么便宜。」",
      "next": "ending_guan_career",
      "__source": "story/10_guan.json"
    },
    {
      "id": "guan_probe_failed",
      "location": "county_inner",
      "onEnter": [
        {
          "op": "addTag",
          "tag": "ding_zhuang",
          "label": "顶撞之人",
          "note": "当堂揭发太守"
        },
        {
          "op": "addMemory",
          "char": "taishou",
          "type": "beixin"
        },
        {
          "op": "addRelation",
          "char": "taishou",
          "friendliness": -50
        },
        {
          "op": "setFlag",
          "name": "guan_taishou_hostile"
        },
        {
          "op": "journal",
          "text": "当堂揭发太守，被逐出府衙，结下梁子。"
        }
      ],
      "text": "你当堂抖出太守授意的底细。满堂皆静，太守的脸由白转青。\n\n你被乱棒赶出府衙。名声是清白了，可这位太守，从此与你势同水火。",
      "next": "ending_guan_hostile",
      "__source": "story/10_guan.json"
    },
    {
      "id": "ending_guan_career",
      "location": "county_inner",
      "ending": {
        "title": "支线·太守府·仕途",
        "rank": "入仕",
        "text": "你留在府衙，成了一名书吏。\n\n名望慢慢积累，只是这官场的浑水，越趟越深。\n\n—— 支线·终 ——\n（钱财 {gold}，名望 {prestige}，恶名 {infamy}，身份 {identity}）"
      },
      "text": "仕途之路，就此走下去。",
      "__source": "story/10_guan.json"
    },
    {
      "id": "ending_guan_defected",
      "location": "bandit_camp",
      "ending": {
        "title": "支线·太守府·弃官",
        "rank": "弃官落草",
        "text": "你从官身洗成草寇。传令的权限没了，行军与劫道的本事还留在身上。\n\n身份换了，衙门里那些旧上司，未必乐见你高升——或者说，落草。\n\n—— 支线·终 ——\n（钱财 {gold}，名望 {prestige}，恶名 {infamy}，身份 {identity}）"
      },
      "text": "落草之路，就此走下去。",
      "__source": "story/10_guan.json"
    },
    {
      "id": "ending_guan_refused",
      "location": "county_inner",
      "ending": {
        "title": "支线·太守府·辞官",
        "rank": "正直之人",
        "text": "你没肯顶罪，也不愿折腰，转身回了街市。\n\n试探没过，太守记了你一笔；但你守住了底线。\n\n—— 支线·终 ——\n（钱财 {gold}，名望 {prestige}，恶名 {infamy}）"
      },
      "text": "这一页，翻过去了。",
      "__source": "story/10_guan.json"
    },
    {
      "id": "ending_guan_hostile",
      "location": "county_inner",
      "ending": {
        "title": "支线·太守府·结仇",
        "rank": "顶撞之人",
        "text": "你揭发了太守，名声清白，却与府衙结下死仇。\n\n—— 支线·终 ——\n（钱财 {gold}，名望 {prestige}，恶名 {infamy}）"
      },
      "text": "这一仇，结下了。",
      "__source": "story/10_guan.json"
    },
    {
      "id": "shijia_intro",
      "location": "tavern",
      "text": "【张飞庄前·酒肆】\n\n庄主张飞正与人议事，声如洪钟。见你立在一旁，他把酒碗一顿：「你也想入我门下？」\n\n「我张家在涿郡有些田庄。想投靠，先看你怎么处事。」",
      "branches": [
        {
          "if": {
            "career": "shijia"
          },
          "goto": "shijia_career_life"
        }
      ],
      "next": "shijia_probe",
      "__source": "story/11_shijia.json"
    },
    {
      "id": "shijia_probe",
      "location": "tavern",
      "speaker": "zhangfei",
      "text": "「前日庄里丢了两头牛，管事的说是佃户偷的，要打折他的腿。」张飞盯着你。\n\n「你说说，这事该怎么办？」\n\n他拍着桌子：「俺要看的，是你的心性。」",
      "choices": [
        {
          "id": "justice",
          "text": "查明实情，替佃户主持公道",
          "hint": "有担当、重门第名声 → 通过试探，入世家",
          "effects": [
            {
              "op": "journal",
              "text": "主张查明真相，不冤枉佃户。"
            }
          ],
          "goto": "shijia_join_success"
        },
        {
          "id": "selfinterest",
          "text": "顺着庄主，趁机讨好谋利",
          "hint": "得【趋利】标签，门槛抬高、不结仇",
          "effects": [
            {
              "op": "journal",
              "text": "只顾逢迎谋利，没有替佃户说话。"
            }
          ],
          "goto": "shijia_probe_hard"
        },
        {
          "id": "insult",
          "text": "当众讥讽张飞有勇无谋",
          "hint": "辱没门风，试探失败、结仇",
          "effects": [
            {
              "op": "journal",
              "text": "当众讥讽庄主，被撵出酒肆。"
            }
          ],
          "goto": "shijia_probe_failed"
        }
      ],
      "__source": "story/11_shijia.json"
    },
    {
      "id": "shijia_join_success",
      "location": "tavern",
      "onEnter": [
        {
          "op": "addTag",
          "tag": "men_di_dan_dang",
          "label": "门第担当",
          "note": "替佃户主持公道"
        },
        {
          "op": "addMemory",
          "char": "zhangfei",
          "type": "shangshi"
        },
        {
          "op": "addRelation",
          "char": "zhangfei",
          "familiarity": 8,
          "friendliness": 20
        },
        {
          "op": "addVar",
          "name": "prestige",
          "amount": 12
        },
        {
          "op": "setCareer",
          "career": "shijia"
        },
        {
          "op": "addSkillCard",
          "id": "shouzu"
        },
        {
          "op": "startTransition",
          "to": "shijia",
          "days": 4
        },
        {
          "op": "journal",
          "text": "替佃户查明真相，得张飞赏识，入籍庄田。四日过渡期内产业未稳。"
        }
      ],
      "text": "张飞听完，拊掌大笑：「有种！俺就喜欢不欺负老实人的。」\n\n他拨了你一间庄屋、几亩田。可世家的大事小情，你一样没经手过。\n\n这几日，且学怎么当这个庄主。",
      "next": "shijia_transition_period",
      "__source": "story/11_shijia.json"
    },
    {
      "id": "shijia_transition_period",
      "location": "tavern",
      "text": "佃户的账、管事的话，样样都要你拿主意。世家排场摆得足，内里却是一团乱麻。",
      "choices": [
        {
          "id": "endure",
          "text": "熬过这四日",
          "hint": "推进 4 日，结束过渡期",
          "goto": "shijia_transition_end"
        }
      ],
      "__source": "story/11_shijia.json"
    },
    {
      "id": "shijia_transition_end",
      "location": "tavern",
      "onEnter": [
        {
          "op": "addVar",
          "name": "day",
          "amount": 4
        },
        {
          "op": "endTransition"
        },
        {
          "op": "journal",
          "text": "四日过渡期结束，世家身份稳固。"
        }
      ],
      "text": "第四日，佃户们见你都恭恭敬敬。这份家业，你算是接住了。",
      "next": "shijia_rent",
      "__source": "story/11_shijia.json"
    },
    {
      "id": "shijia_rent",
      "location": "tavern",
      "text": "【下乡收租】\n\n佃户的租子拖了半月，管事说年景不好。\n\n你带着斗斛下乡，一户户走。",
      "choices": [
        {
          "id": "rent_use",
          "text": "按庄里的规矩收齐",
          "hint": "用【收租】卡：看天时、算斗斛",
          "showIf": {
            "card": "shouzu",
            "usable": true
          },
          "effects": [
            {
              "op": "useCard",
              "id": "shouzu"
            }
          ],
          "goto": "shijia_rent_done"
        },
        {
          "id": "rent_walk",
          "text": "只走一趟，意思到了就行",
          "hint": "不得罪人，也收不全",
          "goto": "shijia_rent_done"
        }
      ],
      "__source": "story/11_shijia.json"
    },
    {
      "id": "shijia_rent_done",
      "location": "tavern",
      "text": "租子收齐，账上还多出两斗。\n\n管事合上账本：「这账，你算得比我清。」",
      "next": "shijia_career_life",
      "__source": "story/11_shijia.json"
    },
    {
      "id": "shijia_career_life",
      "location": "tavern",
      "text": "【世家·日常】\n\n你替张飞管了几处田庄，渐渐懂得世家二字，既是田产，也是人脉。\n\n这日，一个江湖客找上门：天下要乱，守着田庄是死路，何不携家带口闯荡江湖？",
      "choices": [
        {
          "id": "defect",
          "text": "动了心思：散产去做游侠",
          "hint": "世家 → 游侠（二次转职），学会【仗义】卡",
          "showIf": {
            "not": {
              "tag": "qu_li"
            }
          },
          "goto": "shijia_second_offer"
        },
        {
          "id": "stay",
          "text": "守着田庄过日子",
          "hint": "留在世家，走下去",
          "goto": "ending_shijia_career"
        }
      ],
      "__source": "story/11_shijia.json"
    },
    {
      "id": "shijia_probe_hard",
      "location": "tavern",
      "speaker": "zhangfei",
      "text": "张飞脸色淡下来：「原来是个趋炎附势的。也罢，张家不缺人。」\n\n「想入门可以——先拿二十钱入庄费，再从最苦的庄务做起。往后规矩，比别人严一倍。」",
      "choices": [
        {
          "id": "pay",
          "text": "交钱入门，认下更严的规矩",
          "hint": "【趋利】抬门槛：罚金 + 更严条件，仍可入职",
          "effects": [
            {
              "op": "addTag",
              "tag": "qu_li",
              "label": "趋利",
              "note": "逢迎庄主谋取私利"
            },
            {
              "op": "addVar",
              "name": "gold",
              "amount": -20
            },
            {
              "op": "journal",
              "text": "因趋利逢迎，缴纳入庄费才换得入门机会。"
            }
          ],
          "goto": "shijia_join_success"
        },
        {
          "id": "giveup",
          "text": "不受这气，转身走人",
          "goto": "ending_shijia_refused"
        }
      ],
      "__source": "story/11_shijia.json"
    },
    {
      "id": "shijia_second_offer",
      "location": "tavern",
      "text": "【散产闯荡的引子】\n\n那江湖客说得恳切：黄巾一起，田庄最先遭殃。\n\n你看着账册，又望向庄外——守着这份家业，真能守得住吗？",
      "choices": [
        {
          "id": "accept",
          "text": "散去田产，随他闯江湖",
          "hint": "二次转职 → 学会【仗义】卡，【收租】留在身上",
          "goto": "shijia_second_accept"
        },
        {
          "id": "decline",
          "text": "「容我再想想。」婉拒",
          "hint": "软着陆：入口不永久关闭，下次门槛抬高、奖励减半",
          "goto": "shijia_second_decline"
        }
      ],
      "__source": "story/11_shijia.json"
    },
    {
      "id": "shijia_second_accept",
      "location": "zhuo_road",
      "onEnter": [
        {
          "op": "addSkillCard",
          "id": "zhangyi"
        },
        {
          "op": "setCareer",
          "career": "youxia"
        },
        {
          "op": "startTransition",
          "from": "shijia",
          "to": "youxia",
          "days": 3
        },
        {
          "op": "addMemory",
          "char": "guanyu",
          "type": "touming_zhi_yi"
        },
        {
          "op": "addRelation",
          "char": "guanyu",
          "familiarity": 5,
          "friendliness": 15
        },
        {
          "op": "addVar",
          "name": "prestige",
          "amount": 8
        },
        {
          "op": "journal",
          "text": "散产闯荡，学会【仗义】。【收租】还在，只是庄客的权限没了。"
        }
      ],
      "text": "你把田契分给佃户，背起行囊上路。\n\n世家的排场丢了，学下的本事还在。",
      "next": "shijia_cards_shown",
      "__source": "story/11_shijia.json"
    },
    {
      "id": "shijia_cards_shown",
      "location": "zhuo_road",
      "text": "学过的收租还在，只是没了庄客的身份，施展不开；新学的仗义，正合这身江湖衣衫。",
      "branches": [
        {
          "if": {
            "card": "shouzu"
          },
          "goto": "ending_shijia_defected"
        }
      ],
      "next": "ending_shijia_defected",
      "__source": "story/11_shijia.json"
    },
    {
      "id": "shijia_second_decline",
      "location": "tavern",
      "onEnter": [
        {
          "op": "addMemory",
          "char": "guanyu",
          "type": "jujue_zhaolan"
        },
        {
          "op": "setFlag",
          "name": "shijia_defect_declined"
        },
        {
          "op": "journal",
          "text": "婉拒了闯荡的邀请。门没关死。"
        }
      ],
      "text": "你摇头：「容我再想想。」\n\n江湖客抱拳而去：「想好了，城外官道寻我。」",
      "next": "ending_shijia_career",
      "__source": "story/11_shijia.json"
    },
    {
      "id": "shijia_probe_failed",
      "location": "tavern",
      "onEnter": [
        {
          "op": "addTag",
          "tag": "ru_men_feng",
          "label": "辱门之人",
          "note": "当众讥讽庄主"
        },
        {
          "op": "addMemory",
          "char": "zhangfei",
          "type": "beixin"
        },
        {
          "op": "addRelation",
          "char": "zhangfei",
          "friendliness": -50
        },
        {
          "op": "setFlag",
          "name": "shijia_zhangfei_hostile"
        },
        {
          "op": "journal",
          "text": "当众讥讽张飞，被撵出庄，结下梁子。"
        }
      ],
      "text": "你话一出口，满座皆静。张飞豹眼圆睁，一把掀翻酒桌。\n\n你被乱拳撵出庄门。张飞庄的门，从此对你关了。",
      "next": "ending_shijia_hostile",
      "__source": "story/11_shijia.json"
    },
    {
      "id": "ending_shijia_career",
      "location": "tavern",
      "ending": {
        "title": "支线·张飞庄·世家",
        "rank": "世家子弟",
        "text": "你留在张飞庄，成了一个有田有分的世家子弟。\n\n只是乱世将至，这份家业能守多久，谁也说不准。\n\n—— 支线·终 ——\n（钱财 {gold}，名望 {prestige}，恶名 {infamy}，身份 {identity}）"
      },
      "text": "世家之路，就此走下去。",
      "__source": "story/11_shijia.json"
    },
    {
      "id": "ending_shijia_defected",
      "location": "zhuo_road",
      "ending": {
        "title": "支线·张飞庄·游侠",
        "rank": "世家游侠",
        "text": "你散尽田产，成了江湖人。田契散了，收租的权限也没了。\n\n新学的【仗义】倒正合江湖。只是张飞庄的旧关系，随田契一同散了。\n\n—— 支线·终 ——\n（钱财 {gold}，名望 {prestige}，恶名 {infamy}，身份 {identity}）"
      },
      "text": "江湖之路，就此走下去。",
      "__source": "story/11_shijia.json"
    },
    {
      "id": "ending_shijia_refused",
      "location": "tavern",
      "ending": {
        "title": "支线·张飞庄·辞门",
        "rank": "清白人",
        "text": "你没肯逢迎，也不愿折腰，转身离了酒肆。\n\n试探没过，庄主记了你一笔；但你没沾那点私利。\n\n—— 支线·终 ——\n（钱财 {gold}，名望 {prestige}，恶名 {infamy}）"
      },
      "text": "这一页，翻过去了。",
      "__source": "story/11_shijia.json"
    },
    {
      "id": "ending_shijia_hostile",
      "location": "tavern",
      "ending": {
        "title": "支线·张飞庄·结仇",
        "rank": "辱门之人",
        "text": "你讥讽了张飞，被撵出庄门，与张飞庄结下梁子。\n\n—— 支线·终 ——\n（钱财 {gold}，名望 {prestige}，恶名 {infamy}）"
      },
      "text": "这一仇，结下了。",
      "__source": "story/11_shijia.json"
    },
    {
      "id": "youxia_intro",
      "location": "zhuo_road",
      "text": "【城外·官道】\n\n一个河东口音的汉子在路边歇脚，手边一把大刀，眉眼冷峻。\n\n他见你打量，开口道：「想走江湖？俺关某只认一条——义字。」",
      "branches": [
        {
          "if": {
            "career": "youxia"
          },
          "goto": "youxia_career_life"
        }
      ],
      "next": "youxia_probe",
      "__source": "story/12_youxia.json"
    },
    {
      "id": "youxia_probe",
      "location": "zhuo_road",
      "speaker": "guanyu",
      "text": "正说着，远处一队兵痞揪住个老妇抢粮。关羽按住刀，却不动：「你先说，这事你管不管？」\n\n「管，可能赔上自己；不管，转头就走。」\n\n他看你：「江湖路，就从这一念起。」",
      "choices": [
        {
          "id": "help",
          "text": "上前喝止，替老妇出头",
          "hint": "仗义出手、不计得失 → 通过试探，入游侠",
          "effects": [
            {
              "op": "journal",
              "text": "不计得失，上前替老妇出头。"
            }
          ],
          "goto": "youxia_join_success"
        },
        {
          "id": "bargain",
          "text": "先问老妇能给多少钱",
          "hint": "得【唯利】标签，门槛抬高、不结仇",
          "effects": [
            {
              "op": "journal",
              "text": "先讲价钱，没有仗义出手。"
            }
          ],
          "goto": "youxia_probe_hard"
        },
        {
          "id": "betray",
          "text": "转身向兵痞告密邀功",
          "hint": "背信告密，试探失败、结仇",
          "effects": [
            {
              "op": "journal",
              "text": "向兵痞告密，背弃了求助的人。"
            }
          ],
          "goto": "youxia_probe_failed"
        }
      ],
      "__source": "story/12_youxia.json"
    },
    {
      "id": "youxia_join_success",
      "location": "zhuo_road",
      "onEnter": [
        {
          "op": "addTag",
          "tag": "zhang_yi",
          "label": "仗义",
          "note": "替老妇出头，不计得失"
        },
        {
          "op": "addMemory",
          "char": "guanyu",
          "type": "shangshi"
        },
        {
          "op": "addRelation",
          "char": "guanyu",
          "familiarity": 8,
          "friendliness": 20
        },
        {
          "op": "addVar",
          "name": "prestige",
          "amount": 12
        },
        {
          "op": "setCareer",
          "career": "youxia"
        },
        {
          "op": "addSkillCard",
          "id": "zhangyi"
        },
        {
          "op": "startTransition",
          "to": "youxia",
          "days": 3
        },
        {
          "op": "journal",
          "text": "仗义出手，得关羽赏识，入了江湖。三日过渡期内名声未稳。"
        }
      ],
      "text": "你抄起扁担冲上去，关羽刀光一闪，兵痞抱头鼠窜。\n\n老妇千恩万谢，关羽只淡淡看你一眼：「还算个人。」\n\n可江湖的规矩、各路的门道，你还摸不清。",
      "next": "youxia_transition_period",
      "__source": "story/12_youxia.json"
    },
    {
      "id": "youxia_transition_period",
      "location": "zhuo_road",
      "text": "仗义容易，活下去难。各路江湖人找上门，你不知该信谁、该防谁。",
      "choices": [
        {
          "id": "endure",
          "text": "熬过这三日",
          "hint": "推进 3 日，结束过渡期",
          "goto": "youxia_transition_end"
        }
      ],
      "__source": "story/12_youxia.json"
    },
    {
      "id": "youxia_transition_end",
      "location": "zhuo_road",
      "onEnter": [
        {
          "op": "addVar",
          "name": "day",
          "amount": 3
        },
        {
          "op": "endTransition"
        },
        {
          "op": "journal",
          "text": "三日过渡期结束，游侠身份稳固。"
        }
      ],
      "text": "第三日，哪条路能走、哪条路是坑，你已能分清。江湖上有了你这一号。",
      "next": "youxia_deed",
      "__source": "story/12_youxia.json"
    },
    {
      "id": "youxia_deed",
      "location": "street_market",
      "text": "【街市·平事】\n\n街口围了一圈人：屠户短了伙计的工钱，还扬言要打断他的腿。\n\n伙计蹲在地上，手抱着头。",
      "choices": [
        {
          "id": "deed_use",
          "text": "过去把事平了",
          "hint": "用【仗义】卡：不问价钱，先平不平事",
          "showIf": {
            "card": "zhangyi",
            "usable": true
          },
          "effects": [
            {
              "op": "useCard",
              "id": "zhangyi"
            }
          ],
          "goto": "youxia_deed_done"
        },
        {
          "id": "deed_walk",
          "text": "绕开走，不惹麻烦",
          "hint": "江湖也有绕不过去的时候",
          "goto": "youxia_deed_done"
        }
      ],
      "__source": "story/12_youxia.json"
    },
    {
      "id": "youxia_deed_done",
      "location": "street_market",
      "text": "屠户骂了几句，到底把工钱数了。\n\n围观的人散开时，有人冲你抱了抱拳。",
      "next": "youxia_career_life",
      "__source": "story/12_youxia.json"
    },
    {
      "id": "youxia_career_life",
      "location": "zhuo_road",
      "text": "【游侠·日常】\n\n你替人平了几桩不平事，名声渐起。\n\n这日张飞庄派人来请：庄主敬你重义，愿招你入庄做护卫，掌一庄的武事。",
      "choices": [
        {
          "id": "defect",
          "text": "应邀入庄，做个世家护卫",
          "hint": "游侠 → 世家（二次转职），学会【收租】卡",
          "showIf": {
            "not": {
              "tag": "wei_li"
            }
          },
          "goto": "youxia_second_offer"
        },
        {
          "id": "stay",
          "text": "继续做江湖游侠",
          "hint": "留在江湖，走下去",
          "goto": "ending_youxia_career"
        }
      ],
      "__source": "story/12_youxia.json"
    },
    {
      "id": "youxia_probe_hard",
      "location": "zhuo_road",
      "speaker": "guanyu",
      "text": "关羽皱眉：「原来是唯利之徒。也罢，江湖路各走各的。」\n\n「想入伙可以——先拿二十钱香火费，往后接活规矩比别人严一倍。」",
      "choices": [
        {
          "id": "pay",
          "text": "交钱入伙，认下更严的规矩",
          "hint": "【唯利】抬门槛：罚金 + 更严条件，仍可入职",
          "effects": [
            {
              "op": "addTag",
              "tag": "wei_li",
              "label": "唯利",
              "note": "办事先讲价钱"
            },
            {
              "op": "addVar",
              "name": "gold",
              "amount": -20
            },
            {
              "op": "journal",
              "text": "因唯利是图，缴纳香火费才换得入伙机会。"
            }
          ],
          "goto": "youxia_join_success"
        },
        {
          "id": "giveup",
          "text": "不受这气，转身走人",
          "goto": "ending_youxia_refused"
        }
      ],
      "__source": "story/12_youxia.json"
    },
    {
      "id": "youxia_second_offer",
      "location": "zhuo_road",
      "text": "【入庄的引子】\n\n张飞庄的护卫统领位子，给你留着。\n\n可入了庄，就得守世家的规矩——江湖的自在，怕是要收一收了。",
      "choices": [
        {
          "id": "accept",
          "text": "入庄做护卫",
          "hint": "二次转职 → 学会【收租】卡，【仗义】留在身上",
          "goto": "youxia_second_accept"
        },
        {
          "id": "decline",
          "text": "「容我再想想。」婉拒",
          "hint": "软着陆：入口不永久关闭，下次门槛抬高、奖励减半",
          "goto": "youxia_second_decline"
        }
      ],
      "__source": "story/12_youxia.json"
    },
    {
      "id": "youxia_second_accept",
      "location": "tavern",
      "onEnter": [
        {
          "op": "addSkillCard",
          "id": "shouzu"
        },
        {
          "op": "setCareer",
          "career": "shijia"
        },
        {
          "op": "startTransition",
          "from": "youxia",
          "to": "shijia",
          "days": 4
        },
        {
          "op": "addMemory",
          "char": "zhangfei",
          "type": "shangshi"
        },
        {
          "op": "addRelation",
          "char": "zhangfei",
          "familiarity": 5,
          "friendliness": 15
        },
        {
          "op": "addVar",
          "name": "prestige",
          "amount": 10
        },
        {
          "op": "journal",
          "text": "入庄做护卫，学会【收租】。【仗义】还在，只是游侠的权限没了。"
        }
      ],
      "text": "你收起刀，穿上了庄里的护卫号衣。\n\n江湖的自在收了，学过的本事没收。",
      "next": "youxia_cards_shown",
      "__source": "story/12_youxia.json"
    },
    {
      "id": "youxia_cards_shown",
      "location": "tavern",
      "text": "学过的仗义还在，只是没了游侠的名分，施展不开；收租则跟着这身护卫号衣使得。",
      "branches": [
        {
          "if": {
            "card": "zhangyi"
          },
          "goto": "ending_youxia_defected"
        }
      ],
      "next": "ending_youxia_defected",
      "__source": "story/12_youxia.json"
    },
    {
      "id": "youxia_second_decline",
      "location": "zhuo_road",
      "onEnter": [
        {
          "op": "addMemory",
          "char": "zhangfei",
          "type": "jujue_zhaolan"
        },
        {
          "op": "setFlag",
          "name": "youxia_defect_declined"
        },
        {
          "op": "journal",
          "text": "婉拒了入庄的邀请。门没关死。"
        }
      ],
      "text": "你抱拳道：「容我再想想。」\n\n来人点头：「想好了，张飞庄寻我。」",
      "next": "ending_youxia_career",
      "__source": "story/12_youxia.json"
    },
    {
      "id": "youxia_probe_failed",
      "location": "zhuo_road",
      "onEnter": [
        {
          "op": "addTag",
          "tag": "bei_xin",
          "label": "背信之人",
          "note": "向兵痞告密"
        },
        {
          "op": "addMemory",
          "char": "guanyu",
          "type": "beixin"
        },
        {
          "op": "addRelation",
          "char": "guanyu",
          "friendliness": -50
        },
        {
          "op": "setFlag",
          "name": "youxia_guanyu_hostile"
        },
        {
          "op": "journal",
          "text": "告密背信，关羽与你割席，江湖名声受损。"
        }
      ],
      "text": "你转身凑到兵痞耳边。老妇的哭声戛然而止。\n\n关羽看你的眼神彻底冷了：「俺认错了人。」他翻身上马，再不回头。",
      "next": "ending_youxia_hostile",
      "__source": "story/12_youxia.json"
    },
    {
      "id": "ending_youxia_career",
      "location": "zhuo_road",
      "ending": {
        "title": "支线·官道·游侠",
        "rank": "江湖游侠",
        "text": "你留在江湖，成了一名凭武艺与信义行走的游侠。\n\n只是乱世里的义气，能换几口饭吃，谁也说不准。\n\n—— 支线·终 ——\n（钱财 {gold}，名望 {prestige}，恶名 {infamy}，身份 {identity}）"
      },
      "text": "江湖之路，就此走下去。",
      "__source": "story/12_youxia.json"
    },
    {
      "id": "ending_youxia_defected",
      "location": "tavern",
      "ending": {
        "title": "支线·官道·入庄",
        "rank": "世家护卫",
        "text": "你从游侠成了世家护卫。仗义的权限没了，那身江湖本事还留着。\n\n新学的【收租】正好管庄上的账。只是旧日江湖朋友，未必乐见你换了门庭。\n\n—— 支线·终 ——\n（钱财 {gold}，名望 {prestige}，恶名 {infamy}，身份 {identity}）"
      },
      "text": "护卫之路，就此走下去。",
      "__source": "story/12_youxia.json"
    },
    {
      "id": "ending_youxia_refused",
      "location": "zhuo_road",
      "ending": {
        "title": "支线·官道·辞伙",
        "rank": "清白人",
        "text": "你没肯唯利，也不愿折腰，转身走了。\n\n试探没过，关羽记了你一笔；但你没沾那点便宜。\n\n—— 支线·终 ——\n（钱财 {gold}，名望 {prestige}，恶名 {infamy}）"
      },
      "text": "这一页，翻过去了。",
      "__source": "story/12_youxia.json"
    },
    {
      "id": "ending_youxia_hostile",
      "location": "zhuo_road",
      "ending": {
        "title": "支线·官道·割席",
        "rank": "背信之人",
        "text": "你告密背信，关羽与你割席，江湖名声受损。\n\n—— 支线·终 ——\n（钱财 {gold}，名望 {prestige}，恶名 {infamy}）"
      },
      "text": "这一席，割断了。",
      "__source": "story/12_youxia.json"
    },
    {
      "id": "daoshi_intro",
      "location": "county_inn",
      "text": "【城外·道观】\n\n一处清静道观，松柏掩映。老道长坐在蒲团上，见你进来，也不起身。\n\n「入我道门，不图富贵。你为何而来？」",
      "branches": [
        {
          "if": {
            "career": "daoshi"
          },
          "goto": "daoshi_career_life"
        }
      ],
      "next": "daoshi_probe",
      "__source": "story/13_daoshi.json"
    },
    {
      "id": "daoshi_probe",
      "location": "county_inn",
      "speaker": "daozhang",
      "text": "「我观中有一株药圃，昨夜被人踩坏。」道长睁开眼。\n\n「管园的说是外人所为。你若向道，先说说——这桩事，你如何看待？」\n\n「莫急着答，想想你真正求的是什么。」",
      "choices": [
        {
          "id": "sincerity",
          "text": "坦诚：求的是心安，愿查清此事",
          "hint": "心性诚、有悟性 → 通过试探，入道士",
          "effects": [
            {
              "op": "journal",
              "text": "坦诚求道之心，愿意查清药圃之事。"
            }
          ],
          "goto": "daoshi_join_success"
        },
        {
          "id": "gain",
          "text": "盘算：学会了方术能卖多少钱",
          "hint": "得【贪术】标签，门槛抬高、不结仇",
          "effects": [
            {
              "op": "journal",
              "text": "只惦记方术的价钱，没有诚心。"
            }
          ],
          "goto": "daoshi_probe_hard"
        },
        {
          "id": "profane",
          "text": "嗤笑方术虚妄，出言亵渎道场",
          "hint": "亵渎道场，试探失败、结仇",
          "effects": [
            {
              "op": "journal",
              "text": "出言亵渎道场，被老道长逐出。"
            }
          ],
          "goto": "daoshi_probe_failed"
        }
      ],
      "__source": "story/13_daoshi.json"
    },
    {
      "id": "daoshi_join_success",
      "location": "county_inn",
      "onEnter": [
        {
          "op": "addTag",
          "tag": "cheng_xin",
          "label": "诚心",
          "note": "坦诚求道，愿查清药圃之事"
        },
        {
          "op": "addMemory",
          "char": "daozhang",
          "type": "shangshi"
        },
        {
          "op": "addRelation",
          "char": "daozhang",
          "familiarity": 8,
          "friendliness": 20
        },
        {
          "op": "addVar",
          "name": "prestige",
          "amount": 10
        },
        {
          "op": "setCareer",
          "career": "daoshi"
        },
        {
          "op": "addSkillCard",
          "id": "huafu"
        },
        {
          "op": "startTransition",
          "to": "daoshi",
          "days": 4
        },
        {
          "op": "journal",
          "text": "诚心求道，得道长收留。四日过渡期内术法未熟。"
        }
      ],
      "text": "道长听罢，微微颔首：「心不欺，便可入门。」\n\n他授你经卷与丹炉。可符箓怎么画、丹火如何控，你还一窍不通。\n\n这几日，且慢慢摸索。",
      "next": "daoshi_transition_period",
      "__source": "story/13_daoshi.json"
    },
    {
      "id": "daoshi_transition_period",
      "location": "county_inn",
      "text": "打坐念咒，腰酸腿麻。丹炉的火候、符箓的笔法，样样都得从头学。",
      "choices": [
        {
          "id": "endure",
          "text": "熬过这四日",
          "hint": "推进 4 日，结束过渡期",
          "goto": "daoshi_transition_end"
        }
      ],
      "__source": "story/13_daoshi.json"
    },
    {
      "id": "daoshi_transition_end",
      "location": "county_inn",
      "onEnter": [
        {
          "op": "addVar",
          "name": "day",
          "amount": 4
        },
        {
          "op": "endTransition"
        },
        {
          "op": "journal",
          "text": "四日过渡期结束，道士身份稳固。"
        }
      ],
      "text": "第四日，你画出的符箓总算像个样子。道门中人，这名分是坐实了。",
      "next": "daoshi_talisman",
      "__source": "story/13_daoshi.json"
    },
    {
      "id": "daoshi_talisman",
      "location": "county_inn",
      "text": "【道观·画符】\n\n乡民来求一道安宅符，说家里夜夜有响动。\n\n师父把朱砂推到你面前，不开口。",
      "choices": [
        {
          "id": "talisman_use",
          "text": "提笔画一道",
          "hint": "用【画符】卡：一气画成，不回头改笔",
          "showIf": {
            "card": "huafu",
            "usable": true
          },
          "effects": [
            {
              "op": "useCard",
              "id": "huafu"
            }
          ],
          "goto": "daoshi_talisman_done"
        },
        {
          "id": "talisman_pass",
          "text": "推给师兄代笔",
          "hint": "手还没稳，不逞强",
          "goto": "daoshi_talisman_done"
        }
      ],
      "__source": "story/13_daoshi.json"
    },
    {
      "id": "daoshi_talisman_done",
      "location": "county_inn",
      "text": "符画成，乡民捧着走了。\n\n师父看了一眼：「笔没抖。」",
      "next": "daoshi_alchemy",
      "__source": "story/13_daoshi.json"
    },
    {
      "id": "daoshi_alchemy",
      "location": "county_inn",
      "onEnter": [
        {
          "op": "addSkillCard",
          "id": "liandan"
        },
        {
          "op": "journal",
          "text": "师尊守炉三日，传下【炼丹】。"
        }
      ],
      "text": "【道观·丹房】\n\n师尊领你进丹房，指着炉子：「看火。三日不许离人。」\n\n药香慢慢起来了。",
      "choices": [
        {
          "id": "alchemy_use",
          "text": "守着炉，炼一炉伤药",
          "hint": "用【炼丹】卡：得伤药一包",
          "showIf": {
            "card": "liandan",
            "usable": true
          },
          "effects": [
            {
              "op": "useCard",
              "id": "liandan"
            }
          ],
          "goto": "daoshi_alchemy_done"
        },
        {
          "id": "alchemy_skip",
          "text": "只守炉，不插手",
          "hint": "火候不到，不添乱",
          "goto": "daoshi_alchemy_done"
        }
      ],
      "__source": "story/13_daoshi.json"
    },
    {
      "id": "daoshi_alchemy_done",
      "location": "county_inn",
      "text": "炉开，得了一包药末。\n\n师尊收走大半，留下一包给你。",
      "next": "daoshi_career_life",
      "__source": "story/13_daoshi.json"
    },
    {
      "id": "daoshi_career_life",
      "location": "county_inn",
      "text": "【道士·日常】\n\n你随道长做了几场法事，乡里渐渐知道观里有位年轻的道人。\n\n这日县衙的人来请：府里缺个懂祭祀的，问你肯不肯还俗入仕，专管官家祭坛。",
      "choices": [
        {
          "id": "defect",
          "text": "应允：还俗入仕，掌官家祭坛",
          "hint": "道士 → 官阶（二次转职），学会【行军】卡",
          "showIf": {
            "not": {
              "tag": "tan_shu"
            }
          },
          "goto": "daoshi_second_offer"
        },
        {
          "id": "stay",
          "text": "留在道观修行",
          "hint": "留在道门，走下去",
          "goto": "ending_daoshi_career"
        }
      ],
      "__source": "story/13_daoshi.json"
    },
    {
      "id": "daoshi_probe_hard",
      "location": "county_inn",
      "speaker": "daozhang",
      "text": "道长叹了口气：「原来求的是财。也罢，道门也讲个缘分。」\n\n「想学可以——先拿二十钱香火钱，往后功课比别人重一倍。心不净，术难成。」",
      "choices": [
        {
          "id": "pay",
          "text": "交香火钱，认下更重的功课",
          "hint": "【贪术】抬门槛：罚金 + 更严条件，仍可入职",
          "effects": [
            {
              "op": "addTag",
              "tag": "tan_shu",
              "label": "贪术",
              "note": "求方术只为牟利"
            },
            {
              "op": "addVar",
              "name": "gold",
              "amount": -20
            },
            {
              "op": "journal",
              "text": "因贪图方术之利，缴纳香火钱才换得入门机会。"
            }
          ],
          "goto": "daoshi_join_success"
        },
        {
          "id": "giveup",
          "text": "无利可图，转身走人",
          "goto": "ending_daoshi_refused"
        }
      ],
      "__source": "story/13_daoshi.json"
    },
    {
      "id": "daoshi_second_offer",
      "location": "county_inn",
      "text": "【还俗入仕的引子】\n\n县衙的差事体面，俸禄也稳。\n\n可一旦还俗，观里的师父、同门，怕是要与你生分了。",
      "choices": [
        {
          "id": "accept",
          "text": "还俗，入仕掌祭坛",
          "hint": "二次转职 → 学会【行军】卡，符火留在身上",
          "goto": "daoshi_second_accept"
        },
        {
          "id": "decline",
          "text": "「容我再想想。」婉拒",
          "hint": "软着陆：入口不永久关闭，下次门槛抬高、奖励减半",
          "goto": "daoshi_second_decline"
        }
      ],
      "__source": "story/13_daoshi.json"
    },
    {
      "id": "daoshi_second_accept",
      "location": "county_yamen",
      "onEnter": [
        {
          "op": "addSkillCard",
          "id": "xingjun"
        },
        {
          "op": "setCareer",
          "career": "guan"
        },
        {
          "op": "startTransition",
          "from": "daoshi",
          "to": "guan",
          "days": 3
        },
        {
          "op": "addMemory",
          "char": "constable",
          "type": "shangshi"
        },
        {
          "op": "addRelation",
          "char": "constable",
          "familiarity": 5,
          "friendliness": 15
        },
        {
          "op": "addVar",
          "name": "prestige",
          "amount": 12
        },
        {
          "op": "journal",
          "text": "还俗入仕，学会【行军】。【画符】【炼丹】还在，但道门权限没了。"
        }
      ],
      "text": "你脱下道袍，换上官服。\n\n祭祷的本事丢不得，只是从今往后，它归了官家。",
      "next": "daoshi_cards_shown",
      "__source": "story/13_daoshi.json"
    },
    {
      "id": "daoshi_cards_shown",
      "location": "county_yamen",
      "text": "画符、炼丹的本事还在，只是道门那层身份没了，施展不开；新学的行军，跟着这身官衣使得。",
      "branches": [
        {
          "if": {
            "card": "huafu"
          },
          "goto": "ending_daoshi_defected"
        }
      ],
      "next": "ending_daoshi_defected",
      "__source": "story/13_daoshi.json"
    },
    {
      "id": "daoshi_second_decline",
      "location": "county_inn",
      "onEnter": [
        {
          "op": "addMemory",
          "char": "constable",
          "type": "jujue_zhaolan"
        },
        {
          "op": "setFlag",
          "name": "daoshi_defect_declined"
        },
        {
          "op": "journal",
          "text": "婉拒了还俗的邀请。门没关死。"
        }
      ],
      "text": "你摇头：「容我再想想。」\n\n来人拱手：「想好了，县衙寻我。」",
      "next": "ending_daoshi_career",
      "__source": "story/13_daoshi.json"
    },
    {
      "id": "daoshi_probe_failed",
      "location": "county_inn",
      "onEnter": [
        {
          "op": "addTag",
          "tag": "xie_du",
          "label": "亵道之人",
          "note": "出言亵渎道场"
        },
        {
          "op": "addMemory",
          "char": "daozhang",
          "type": "beixin"
        },
        {
          "op": "addRelation",
          "char": "daozhang",
          "friendliness": -50
        },
        {
          "op": "setFlag",
          "name": "daozhang_hostile"
        },
        {
          "op": "journal",
          "text": "亵渎道场，被逐出观，与道门结下梁子。"
        }
      ],
      "text": "你话一出口，道长手中拂尘一顿。\n\n「道不同，不相为谋。」他闭目，再不看你。观门在身后合上。",
      "next": "ending_daoshi_hostile",
      "__source": "story/13_daoshi.json"
    },
    {
      "id": "ending_daoshi_career",
      "location": "county_inn",
      "ending": {
        "title": "支线·道观·修行",
        "rank": "道门中人",
        "text": "你留在道观，成了一名年轻的道人。\n\n青灯古卷，岁月清静——只是乱世要来了，这份清静能维持多久？\n\n—— 支线·终 ——\n（钱财 {gold}，名望 {prestige}，恶名 {infamy}，身份 {identity}）"
      },
      "text": "修行之路，就此走下去。",
      "__source": "story/13_daoshi.json"
    },
    {
      "id": "ending_daoshi_defected",
      "location": "county_yamen",
      "ending": {
        "title": "支线·道观·还俗",
        "rank": "祭坛官",
        "text": "你从道人成了官身。符箓与丹火的权限没了，画符、炼丹的本事还在身上。\n\n新学的【行军】倒正合官府调度。只是观里的旧同门，未必乐见你还俗高升。\n\n—— 支线·终 ——\n（钱财 {gold}，名望 {prestige}，恶名 {infamy}，身份 {identity}）"
      },
      "text": "还俗之路，就此走下去。",
      "__source": "story/13_daoshi.json"
    },
    {
      "id": "ending_daoshi_refused",
      "location": "county_inn",
      "ending": {
        "title": "支线·道观·辞道",
        "rank": "清白人",
        "text": "你无利不起早，也无意求道，转身下了山。\n\n试探没过，道长记了你一笔；至少你没装那副诚心。\n\n—— 支线·终 ——\n（钱财 {gold}，名望 {prestige}，恶名 {infamy}）"
      },
      "text": "这一页，翻过去了。",
      "__source": "story/13_daoshi.json"
    },
    {
      "id": "ending_daoshi_hostile",
      "location": "county_inn",
      "ending": {
        "title": "支线·道观·结仇",
        "rank": "亵道之人",
        "text": "你亵渎道场，被逐出观门，与道门结下梁子。\n\n—— 支线·终 ——\n（钱财 {gold}，名望 {prestige}，恶名 {infamy}）"
      },
      "text": "这一仇，结下了。",
      "__source": "story/13_daoshi.json"
    },
    {
      "id": "feast_call",
      "chapter": "第二日·夜宴",
      "location": "tavern",
      "day": 2,
      "time": "傍晚",
      "stage": "day2",
      "text": "天擦黑，庄上点起灯来。\n\n张飞把一坛酒墩在桌上：「今日见了血，该喝一场。几个乡里，我一并请了。」",
      "next": "feast_guests",
      "__source": "story/14_feast.json"
    },
    {
      "id": "feast_guests",
      "location": "tavern",
      "text": "先到的是个瘦长汉子，进门先笑。\n\n「简雍，字宪和。」张飞拍他肩，「俺们涿郡的老相识，一张嘴比刀还快。」",
      "next": "feast_deran",
      "__source": "story/14_feast.json"
    },
    {
      "id": "feast_deran",
      "location": "tavern",
      "text": "后脚进来一个后生，衣冠齐整，先向席上拱手。\n\n「刘德然，涿郡刘家的。」",
      "branches": [
        {
          "if": {
            "alive": "liubei"
          },
          "goto": "feast_deran_alive"
        }
      ],
      "next": "feast_deran_dead",
      "__source": "story/14_feast.json"
    },
    {
      "id": "feast_deran_alive",
      "location": "tavern",
      "speaker": "liubei",
      "text": "德然与备同宗。小时候同在一处读书，他背书比备快。",
      "next": "feast_seat",
      "__source": "story/14_feast.json"
    },
    {
      "id": "feast_deran_dead",
      "location": "tavern",
      "text": "「刘家的后生，俺庄上的酒他从小喝到大。」\n\n那后生朝你拱了拱手，在末席坐了。",
      "next": "feast_seat",
      "__source": "story/14_feast.json"
    },
    {
      "id": "feast_seat",
      "location": "tavern",
      "text": "酒过三巡，简雍把杯子转了半圈。\n\n「光喝酒，可惜了这灯。」\n\n张飞一拍桌子：「对！一人一句诗，接不上的罚酒！」",
      "choices": [
        {
          "id": "poem",
          "text": "接这一场",
          "hint": "一人一句，接到你为止",
          "goto": "feast_poem_1"
        },
        {
          "id": "drink",
          "text": "只喝酒",
          "hint": "不逞这个能",
          "effects": [
            {
              "op": "addSkillExp",
              "skill": "jiuliang",
              "amount": 3
            },
            {
              "op": "addRelation",
              "char": "zhangfei",
              "familiarity": 5,
              "friendliness": 5
            },
            {
              "op": "addRelation",
              "char": "jianyong",
              "familiarity": 5
            },
            {
              "op": "journal",
              "text": "在张飞庄上的宴席只喝酒，没有接诗。"
            }
          ],
          "goto": "feast_drink"
        }
      ],
      "__source": "story/14_feast.json"
    },
    {
      "id": "feast_poem_1",
      "location": "tavern",
      "challenge": {
        "type": "quiz",
        "title": "席上接诗·第一句",
        "skill": "biancai",
        "prompt": "简雍：呦呦鹿鸣，食野之苹。",
        "options": [
          "我有嘉宾，鼓瑟吹笙",
          "我有旨酒，以燕乐嘉宾之心",
          "既见君子，云胡不喜",
          "所谓伊人，在水一方"
        ],
        "answer": 0,
        "success": {
          "text": "你接得干脆。简雍点头：「《小雅·鹿鸣》。接得干净。」",
          "effects": [
            {
              "op": "addRelation",
              "char": "jianyong",
              "familiarity": 10,
              "friendliness": 10
            },
            {
              "op": "addSkillExp",
              "skill": "biancai",
              "amount": 2
            },
            {
              "op": "addVar",
              "name": "prestige",
              "amount": 3
            }
          ],
          "goto": "feast_poem_2"
        },
        "failure": {
          "text": "简雍笑：「罚酒。」\n\n张飞把你的碗满上，一点没手软。",
          "effects": [
            {
              "op": "addRelation",
              "char": "jianyong",
              "familiarity": 5,
              "friendliness": 3
            },
            {
              "op": "addSkillExp",
              "skill": "jiuliang",
              "amount": 1
            }
          ],
          "goto": "feast_poem_2"
        }
      },
      "text": "简雍先起。他把酒樽一放，念得很慢。",
      "__source": "story/14_feast.json"
    },
    {
      "id": "feast_poem_2",
      "location": "tavern",
      "challenge": {
        "type": "quiz",
        "title": "席上接诗·第二句",
        "skill": "biancai",
        "prompt": "刘德然：昔我往矣，杨柳依依。",
        "options": [
          "今我来思，雨雪霏霏",
          "行道迟迟，载渴载饥",
          "王于兴师，修我戈矛",
          "之子于归，远送于野"
        ],
        "answer": 0,
        "success": {
          "text": "「今我来思，雨雪霏霏。」\n\n刘德然眼睛亮了一下：「你也读过《采薇》？」",
          "effects": [
            {
              "op": "addRelation",
              "char": "liuderan",
              "familiarity": 10,
              "friendliness": 10
            },
            {
              "op": "addSkillExp",
              "skill": "biancai",
              "amount": 2
            },
            {
              "op": "addVar",
              "name": "prestige",
              "amount": 3
            }
          ],
          "goto": "feast_poem_3"
        },
        "failure": {
          "text": "刘德然替你解围：「是我这句子生僻。」\n\n酒还是罚了。",
          "effects": [
            {
              "op": "addRelation",
              "char": "liuderan",
              "familiarity": 5,
              "friendliness": 3
            },
            {
              "op": "addSkillExp",
              "skill": "jiuliang",
              "amount": 1
            }
          ],
          "goto": "feast_poem_3"
        }
      },
      "text": "轮到刘德然。他想了想，念起《采薇》。",
      "__source": "story/14_feast.json"
    },
    {
      "id": "feast_poem_3",
      "location": "tavern",
      "challenge": {
        "type": "quiz",
        "title": "席上接诗·第三句",
        "skill": "biancai",
        "prompt": "张飞：死生契阔，与子成说。",
        "options": [
          "执子之手，与子偕老",
          "于嗟阔兮，不我活兮",
          "不我以归，忧心有忡",
          "宴尔新婚，如兄如弟"
        ],
        "answer": 0,
        "success": {
          "text": "满席静了一瞬，随即笑起来。\n\n张飞把碗底朝天：「好！就这句好！」",
          "effects": [
            {
              "op": "addRelation",
              "char": "zhangfei",
              "familiarity": 5,
              "friendliness": 10
            },
            {
              "op": "addRelation",
              "char": "jianyong",
              "familiarity": 5,
              "friendliness": 5
            },
            {
              "op": "addRelation",
              "char": "liuderan",
              "familiarity": 5,
              "friendliness": 5
            },
            {
              "op": "addVar",
              "name": "prestige",
              "amount": 5
            },
            {
              "op": "setFlag",
              "name": "feast_poem_clear"
            },
            {
              "op": "journal",
              "text": "在张飞庄上的宴席接下三人起的诗，一句没错。"
            }
          ],
          "goto": "feast_wrap"
        },
        "failure": {
          "text": "你把下句念歪了。张飞乐得直拍桌子：「罚！罚！」\n\n简雍把酒推过来：「《邶风·击鼓》，记着。」",
          "effects": [
            {
              "op": "addRelation",
              "char": "zhangfei",
              "familiarity": 5
            },
            {
              "op": "addRelation",
              "char": "jianyong",
              "familiarity": 5
            },
            {
              "op": "addSkillExp",
              "skill": "jiuliang",
              "amount": 1
            },
            {
              "op": "journal",
              "text": "在张飞庄上的宴席接诗，末一句接错了，罚了酒。"
            }
          ],
          "goto": "feast_wrap"
        }
      },
      "text": "张飞把袖子一挽：「俺也来一句！」",
      "__source": "story/14_feast.json"
    },
    {
      "id": "feast_drink",
      "location": "tavern",
      "text": "你把酒碗一推，只作听客。\n\n简雍也不勉强，转头与刘德然对了两句。灯火把影子拉得很长。",
      "next": "feast_wrap",
      "__source": "story/14_feast.json"
    },
    {
      "id": "feast_wrap",
      "location": "tavern",
      "time": "夜里",
      "text": "夜渐渐深了。简雍先辞，说改日再来叨扰一场。\n\n刘德然走到门口，回头朝你一拱手：「后生，有意思。」",
      "next": "day3_start",
      "__source": "story/14_feast.json"
    }
  ],
  "careers": [
    {
      "id": "guan",
      "name": "官阶",
      "identity": "书吏",
      "desc": "入仕途、领官身。以官署的令与名分行事。",
      "permissions": [
        {
          "id": "diaodu",
          "name": "调度"
        },
        {
          "id": "chuanling",
          "name": "传令"
        },
        {
          "id": "zhengji",
          "name": "征兵"
        }
      ],
      "probe": "太守安排背黑锅的考验：主动担责则入仕；陈情不顶撞得【正直】标签、门槛抬高；当场揭发则结仇。",
      "betrayal": "海捕文书：原势力城池守军主动攻击，无法正常入城。"
    },
    {
      "id": "shanfei",
      "name": "山匪",
      "identity": "寨中弟兄",
      "desc": "落草为寇，劫粮队、偷税商。来去自在，但与正道职业结盟的山寨会转为敌对。",
      "permissions": [
        {
          "id": "jianjing",
          "name": "剪径"
        },
        {
          "id": "diaodu",
          "name": "调度"
        },
        {
          "id": "xiaozang",
          "name": "销赃"
        }
      ],
      "probe": "劫掠官府押运粮队或偷税私商：愿意动手则通过；拒绝但不告发则失败冷却、好感下降；主动报官则与山寨敌对。",
      "betrayal": "所有结盟山寨自动转为敌对，派出匪队搜寻袭击。"
    },
    {
      "id": "shijia",
      "name": "世家",
      "identity": "庄客",
      "desc": "依托宗族田庄，有资产与人望。转职时按阶位收回资产。",
      "permissions": [
        {
          "id": "shouzu",
          "name": "收租"
        },
        {
          "id": "mendi",
          "name": "门第"
        },
        {
          "id": "zhuangding",
          "name": "庄丁"
        }
      ],
      "probe": "家主考校心性与门第担当，设多灰度分支。",
      "betrayal": "派出精锐追杀。"
    },
    {
      "id": "youxia",
      "name": "游侠",
      "identity": "江湖客",
      "desc": "凭武艺与信义行走江湖，重然诺、轻生死。",
      "permissions": [
        {
          "id": "zhangyi",
          "name": "仗义"
        },
        {
          "id": "jianghu",
          "name": "江湖"
        }
      ],
      "probe": "以一场仗义或守信之事相试，设多灰度分支。",
      "betrayal": "江湖声名受损，旧日人脉离散。"
    },
    {
      "id": "daoshi",
      "name": "道士",
      "identity": "道童",
      "desc": "师承道脉，通方术、炼丹、祭祷。叛出道脉会引来追索。",
      "permissions": [
        {
          "id": "fulu",
          "name": "符箓"
        },
        {
          "id": "danhuo",
          "name": "丹火"
        },
        {
          "id": "zhaijiao",
          "name": "斋醮"
        }
      ],
      "probe": "师尊以心性与悟性相试，设多灰度分支。",
      "betrayal": "道脉派出精锐追杀。"
    }
  ],
  "skillCards": [
    {
      "id": "zhixue",
      "name": "止血",
      "origin": "practice",
      "originText": "序章街边，医者按住伤口示范的那一手",
      "desc": "撕布条压住出血口，缠紧，别松手。",
      "scene": [
        "clinic",
        "tavern",
        "zhuo_road"
      ],
      "resource": {
        "item": "medicine",
        "count": 1
      },
      "effects": [
        {
          "op": "addVar",
          "name": "prestige",
          "amount": 2
        }
      ]
    },
    {
      "id": "yangsheng",
      "name": "养生",
      "origin": "mentor",
      "originText": "医馆老者收了十钱才肯讲的内伤调养",
      "desc": "饮食有节，起居有常，不妄作劳。",
      "scene": [
        "clinic",
        "county_inn"
      ],
      "effects": [
        {
          "op": "addVar",
          "name": "hp",
          "amount": 8
        }
      ]
    },
    {
      "id": "xingjun",
      "name": "行军",
      "origin": "career",
      "originText": "官阶当差，押粮押出来的脚程",
      "desc": "抄近道、算脚程，把队伍带在点上。",
      "scene": [
        "zhuo_road"
      ],
      "permission": "diaodu",
      "effects": [
        {
          "op": "addVar",
          "name": "provisions",
          "amount": 2
        },
        {
          "op": "addSkillExp",
          "skill": "xingying",
          "amount": 1
        }
      ]
    },
    {
      "id": "haoling",
      "name": "号令",
      "origin": "story",
      "originText": "太守赐下传令木牌，当街试过一回",
      "desc": "持牌当众宣令，借官身压住场面。",
      "scene": [
        "county_inner",
        "county_yamen"
      ],
      "permission": "chuanling",
      "effects": [
        {
          "op": "addVar",
          "name": "prestige",
          "amount": 4
        }
      ]
    },
    {
      "id": "jiedao",
      "name": "劫道",
      "origin": "career",
      "originText": "黑风寨入伙，跟着下山练出来的",
      "desc": "踩点、截道、分赃，山路上的一整套。",
      "scene": [
        "zhuo_road"
      ],
      "permission": "jianjing",
      "effects": [
        {
          "op": "addVar",
          "name": "gold",
          "amount": 8
        },
        {
          "op": "addVar",
          "name": "infamy",
          "amount": 4
        }
      ]
    },
    {
      "id": "shouzu",
      "name": "收租",
      "origin": "career",
      "originText": "庄上管账，一村村走出来的",
      "desc": "看天时、算斗斛，把租子收齐。",
      "scene": [
        "tavern"
      ],
      "permission": "shouzu",
      "effects": [
        {
          "op": "addVar",
          "name": "gold",
          "amount": 10
        },
        {
          "op": "addVar",
          "name": "prestige",
          "amount": 2
        }
      ]
    },
    {
      "id": "zhangyi",
      "name": "仗义",
      "origin": "career",
      "originText": "江湖上替人平事挣下的名头",
      "desc": "不问价钱，先把不平的事平了。",
      "scene": [
        "street_market",
        "zhuo_road"
      ],
      "permission": "zhangyi",
      "effects": [
        {
          "op": "addVar",
          "name": "prestige",
          "amount": 5
        },
        {
          "op": "addVar",
          "name": "infamy",
          "amount": -2
        }
      ]
    },
    {
      "id": "huafu",
      "name": "画符",
      "origin": "career",
      "originText": "道观里一笔一笔描了百十张",
      "desc": "朱砂落纸，一气画成，不回头改笔。",
      "scene": [
        "county_inn"
      ],
      "permission": "fulu",
      "effects": [
        {
          "op": "addVar",
          "name": "gold",
          "amount": 5
        },
        {
          "op": "addVar",
          "name": "prestige",
          "amount": 2
        }
      ]
    },
    {
      "id": "liandan",
      "name": "炼丹",
      "origin": "mentor",
      "originText": "师尊守炉三日，才让你看火候",
      "desc": "药性相生相克，火候差一分就废。",
      "scene": [
        "county_inn"
      ],
      "permission": "danhuo",
      "effects": [
        {
          "op": "addItem",
          "item": "medicine"
        }
      ]
    }
  ],
  "memoryTypes": [
    {
      "id": "jiuming_zhi_en",
      "name": "救命之恩",
      "weight": "high",
      "expireDays": 0,
      "text": "曾救过我的命，这份恩情记一辈子。",
      "desc": "恩情：永久"
    },
    {
      "id": "shaqin_zhi_chou",
      "name": "杀亲之仇",
      "weight": "high",
      "expireDays": 0,
      "text": "你杀了我至亲，此仇不共戴天。",
      "desc": "高权重仇恨：永久"
    },
    {
      "id": "beixin",
      "name": "背信",
      "weight": "mid",
      "expireDays": 90,
      "text": "你曾背弃承诺，我记着，但日子久了会淡。",
      "desc": "中权重：90 日后淡化"
    },
    {
      "id": "jujue_zhaolan",
      "name": "拒绝招揽",
      "weight": "mid",
      "expireDays": 60,
      "text": "我曾请你来，你不肯。",
      "desc": "中权重：60 日后淡化"
    },
    {
      "id": "xiaoshang",
      "name": "小过节",
      "weight": "low",
      "expireDays": 30,
      "text": "有过些不痛快，但也快忘了。",
      "desc": "低权重：30 日后淡化"
    },
    {
      "id": "touming_zhi_yi",
      "name": "投名之谊",
      "weight": "mid",
      "expireDays": 180,
      "text": "一同劫过官粮、算过命的交情，短期内不会忘。",
      "desc": "中权重：180 日后淡化（山匪入伙正向记忆）"
    },
    {
      "id": "shangshi",
      "name": "赏识",
      "weight": "mid",
      "expireDays": 120,
      "text": "此人有些胆色，我记住了。",
      "desc": "中权重：120 日后淡化（试探通过正向记忆）"
    }
  ],
  "npcActions": {
    "version": 1,
    "note": "通用人物关系动作。只在非剧情对话（点在场人物卡片 → 人物菜单）出现；主线剧情节点里的选项由剧情自己配置，不读这张表。service:true 的服务性角色（医者、酒肆小二）不出现这些选项。",
    "actions": [
      {
        "id": "mentor",
        "label": "拜师",
        "order": 10,
        "minFriendliness": 30,
        "requiresOppositeGender": false,
        "single": false,
        "friendliness": 5,
        "familiarity": 2,
        "accept": "既叫一声师父，我便教你。\n学不成，别怪我不留情面。",
        "refuse": "拜师不是磕个头就完的。\n先让我看看你这人，再说传不传。",
        "journal": "拜{name}为师。"
      },
      {
        "id": "sworn",
        "label": "结拜为兄弟",
        "order": 20,
        "minFriendliness": 40,
        "requiresOppositeGender": false,
        "single": false,
        "friendliness": 8,
        "familiarity": 2,
        "accept": "好。今日你我结为兄弟。\n往后有难同当，有酒同喝。",
        "refuse": "结拜是要换命的。\n交情还没到，这碗酒先不喝。",
        "journal": "与{name}结为义兄弟。"
      },
      {
        "id": "adopt",
        "label": "拜为义父",
        "order": 30,
        "minFriendliness": 50,
        "requiresOppositeGender": false,
        "single": true,
        "singleBlockedHint": "已有义父",
        "friendliness": 10,
        "familiarity": 3,
        "accept": "你既开口，我便应了。\n从今往后，我拿你当自家孩儿看。",
        "refuse": "义父二字，不是随口叫的。\n你我还没到这份上。",
        "journal": "拜{name}为义父。"
      },
      {
        "id": "betroth",
        "label": "提亲",
        "order": 40,
        "minFriendliness": 60,
        "requiresOppositeGender": true,
        "single": true,
        "singleBlockedHint": "已有婚约",
        "friendliness": 5,
        "familiarity": 2,
        "accept": "……你既认真，我便记下了。\n余下的事，容我慢慢回你。",
        "refuse": "这话说得太早。\n我与你，还没到谈婚论嫁的地步。",
        "journal": "向{name}提亲，对方应下了。"
      }
    ]
  },
  "presentation": {
    "note": "呈现层词表：题材相关的地名别名、音效/画面对应关系、街景招牌坐标。改内容不必改代码。",
    "sceneAliases": {
      "集坊医馆": "clinic",
      "医馆": "clinic",
      "乱葬岗": "graveyard",
      "当夜": "street_market",
      "涿县街市": "street_market",
      "街市": "street_market",
      "屋檐下": "street_market",
      "次日清晨": "county_exit",
      "涿县城门": "county_exit",
      "城门": "county_exit",
      "官道": "zhuo_road",
      "涿县城外官道": "zhuo_road",
      "张飞庄前酒肆": "tavern",
      "酒肆": "tavern",
      "涿县客栈": "county_inn",
      "客栈": "county_inn",
      "涿县青楼": "county_brothel",
      "青楼": "county_brothel",
      "涿县民房": "county_house",
      "民房": "county_house",
      "涿县内城": "county_inner",
      "内城": "county_inner",
      "桃园": "taoyuan",
      "赌场": "county_casino",
      "乞所": "county_shelter"
    },
    "sounds": {
      "耳鸣": "tinnitus",
      "意识苏醒": "awakening",
      "马蹄声": "horseHooves",
      "急促马蹄": "horseHoovesFast",
      "烈马嘶鸣": "horseNeigh",
      "马蹄重击": "horseImpact",
      "人群惊呼": "crowdGasp",
      "人马摔倒": "fallImpact",
      "盔甲磕碰": "armorClank",
      "泥土飞溅": "mudSplash",
      "死寂": "silence",
      "医馆": "clinicAmbience",
      "街市": "marketAmbience",
      "夜晚": "nightAmbience",
      "风声": "wind",
      "雨声": "rain",
      "火把": "torch",
      "敲门": "knock",
      "推门": "doorOpen",
      "关门": "doorClose",
      "翻纸": "paper",
      "印章": "stamp",
      "落子": "click",
      "选项": "choice",
      "默认": "click"
    },
    "visuals": {
      "纯黑缓慢淡入白光": {
        "type": "fadeIn",
        "from": "black",
        "to": "white",
        "duration": 1500
      },
      "场景现世": {
        "type": "fadeIn",
        "from": "black",
        "duration": 1000
      },
      "淡出": {
        "type": "fadeOut",
        "duration": 800
      },
      "淡入": {
        "type": "fadeIn",
        "duration": 800
      },
      "震动": {
        "type": "shake",
        "intensity": 10,
        "duration": 500
      },
      "剧烈震动": {
        "type": "shake",
        "intensity": 20,
        "duration": 800
      },
      "闪白": {
        "type": "flash",
        "color": "white",
        "duration": 200
      },
      "闪红": {
        "type": "flash",
        "color": "red",
        "duration": 300
      },
      "闪黑": {
        "type": "flash",
        "color": "black",
        "duration": 200
      },
      "模糊": {
        "type": "blur",
        "amount": 5,
        "duration": 1000
      },
      "聚焦": {
        "type": "focus",
        "duration": 500
      }
    },
    "entrances": {
      "street_market": {
        "wide": {
          "go_brothel": [
            215,
            350
          ],
          "go_clinic": [
            900,
            620
          ],
          "go_shelter": [
            150,
            745
          ],
          "go_house": [
            700,
            400
          ],
          "go_inner": [
            1150,
            262
          ],
          "go_exit": [
            1352,
            240
          ],
          "go_inn": [
            1700,
            415
          ],
          "go_tavern": [
            1560,
            620
          ],
          "go_casino": [
            1850,
            530
          ],
          "go_bandit_camp": [
            1520,
            320
          ],
          "go_career_hub": [
            420,
            250
          ]
        },
        "narrow": {
          "go_inner": [
            900,
            275
          ],
          "go_exit": [
            1165,
            258
          ],
          "go_house": [
            830,
            400
          ],
          "go_brothel": [
            740,
            470
          ],
          "go_shelter": [
            712,
            618
          ],
          "go_clinic": [
            880,
            636
          ],
          "go_inn": [
            1060,
            480
          ],
          "go_tavern": [
            1130,
            575
          ],
          "go_casino": [
            1195,
            500
          ],
          "go_bandit_camp": [
            1010,
            225
          ],
          "go_career_hub": [
            540,
            300
          ]
        }
      }
    }
  },
  "worldmap": {
    "formatVersion": "0.1",
    "kind": "worldmap",
    "generatedBy": "tools/gen-worldmap.mjs",
    "source": "资料/03-设计草稿/三国地图/index.html",
    "projection": {
      "lon0": 101.5,
      "lat0": 42.2,
      "k": 65.88,
      "cos": 0.832
    },
    "speed": {
      "road": 9,
      "trail": 6.5,
      "water": 11.5,
      "plank": 4.5
    },
    "victory": {
      "province": "幽州",
      "need": 6,
      "cities": [
        "zhuojun",
        "ji",
        "yuyang",
        "shanggu",
        "daijun",
        "youbeiping",
        "liaoxi",
        "liaodong"
      ]
    },
    "nodes": [
      {
        "id": "zhuojun",
        "name": "涿郡",
        "type": "city",
        "province": "幽州",
        "lon": 115.97,
        "lat": 39.48,
        "size": 2,
        "desc": "刘备织席贩履、张飞卖酒屠猪之地。城后有庄园林木，桃园之约将在此成形。玩家坠落于城西官道。",
        "home": true,
        "garrison": 50,
        "owner": "han",
        "products": [
          {
            "item": "horse",
            "stock": 30,
            "demand": 25
          },
          {
            "item": "fur",
            "stock": 45,
            "demand": 20
          },
          {
            "item": "grain",
            "stock": 70,
            "demand": 90
          }
        ]
      },
      {
        "id": "lousang",
        "name": "楼桑村",
        "type": "site",
        "province": "幽州",
        "lon": 116.03,
        "lat": 39.26,
        "size": 1,
        "desc": "刘备故里。村中有大桑树，远望如车盖，乡人以为此家必出贵人。",
        "hidden": false,
        "dug": false,
        "loot": {
          "kind": "blessing",
          "text": "桑下旧碑"
        }
      },
      {
        "id": "ji",
        "name": "蓟",
        "type": "city",
        "province": "幽州",
        "lon": 116.4,
        "lat": 39.9,
        "size": 3,
        "desc": "幽州刺史治所。北接乌桓，东连辽东，是河北门户。官府募兵榜文亦从此处下发。",
        "garrison": 70,
        "owner": "han",
        "products": [
          {
            "item": "horse",
            "stock": 30,
            "demand": 25
          },
          {
            "item": "fur",
            "stock": 45,
            "demand": 20
          },
          {
            "item": "grain",
            "stock": 70,
            "demand": 90
          }
        ]
      },
      {
        "id": "yuyang",
        "name": "渔阳",
        "type": "city",
        "province": "幽州",
        "lon": 116.85,
        "lat": 40.38,
        "size": 1,
        "desc": "北边郡县，民风骁勇，多骑射之士。骑射修习的北方起点。",
        "garrison": 35,
        "owner": "han",
        "products": [
          {
            "item": "horse",
            "stock": 30,
            "demand": 25
          },
          {
            "item": "fur",
            "stock": 45,
            "demand": 20
          },
          {
            "item": "grain",
            "stock": 70,
            "demand": 90
          }
        ]
      },
      {
        "id": "shanggu",
        "name": "上谷",
        "type": "city",
        "province": "幽州",
        "lon": 115.52,
        "lat": 40.42,
        "size": 1,
        "desc": "边郡，与乌桓杂处。马市兴旺，也是走私铁器的小道。",
        "garrison": 35,
        "owner": "han",
        "products": [
          {
            "item": "horse",
            "stock": 30,
            "demand": 25
          },
          {
            "item": "fur",
            "stock": 45,
            "demand": 20
          },
          {
            "item": "grain",
            "stock": 70,
            "demand": 90
          }
        ]
      },
      {
        "id": "daijun",
        "name": "代郡",
        "type": "city",
        "province": "幽州",
        "lon": 114.59,
        "lat": 39.84,
        "size": 1,
        "desc": "燕代故地，出良马与勇士。离塞外只隔一道边墙。",
        "garrison": 35,
        "owner": "han",
        "products": [
          {
            "item": "horse",
            "stock": 30,
            "demand": 25
          },
          {
            "item": "fur",
            "stock": 45,
            "demand": 20
          },
          {
            "item": "grain",
            "stock": 70,
            "demand": 90
          }
        ]
      },
      {
        "id": "youbeiping",
        "name": "右北平",
        "type": "city",
        "province": "幽州",
        "lon": 117.96,
        "lat": 40.19,
        "size": 1,
        "desc": "李广旧治，边塞要地。城外即汉塞，塞外是乌桓牧地。",
        "garrison": 35,
        "owner": "han",
        "products": [
          {
            "item": "horse",
            "stock": 30,
            "demand": 25
          },
          {
            "item": "fur",
            "stock": 45,
            "demand": 20
          },
          {
            "item": "grain",
            "stock": 70,
            "demand": 90
          }
        ]
      },
      {
        "id": "liaoxi",
        "name": "辽西",
        "type": "city",
        "province": "幽州",
        "lon": 120.45,
        "lat": 41.57,
        "size": 1,
        "desc": "乌桓所居，汉廷羁縻之地。公孙氏崛起前的缓冲带。",
        "garrison": 35,
        "owner": "han",
        "products": [
          {
            "item": "horse",
            "stock": 30,
            "demand": 25
          },
          {
            "item": "fur",
            "stock": 45,
            "demand": 20
          },
          {
            "item": "grain",
            "stock": 70,
            "demand": 90
          }
        ]
      },
      {
        "id": "liaodong",
        "name": "辽东",
        "type": "city",
        "province": "幽州",
        "lon": 123.17,
        "lat": 41.27,
        "size": 2,
        "desc": "襄平城。远离中原纷争，是乱世里少见的安稳后方，也是流亡者的去处。",
        "garrison": 50,
        "owner": "han",
        "products": [
          {
            "item": "horse",
            "stock": 30,
            "demand": 25
          },
          {
            "item": "fur",
            "stock": 45,
            "demand": 20
          },
          {
            "item": "grain",
            "stock": 70,
            "demand": 90
          }
        ]
      },
      {
        "id": "ye",
        "name": "邺城",
        "type": "city",
        "province": "冀州",
        "lon": 114.62,
        "lat": 36.32,
        "size": 3,
        "desc": "冀州治所，漳水之北。日后袁绍以此为霸府，曹操营为都城。城郭坚厚，仓廪充实。",
        "garrison": 70,
        "owner": "han",
        "products": [
          {
            "item": "grain",
            "stock": 150,
            "demand": 60
          },
          {
            "item": "cloth",
            "stock": 90,
            "demand": 50
          },
          {
            "item": "iron",
            "stock": 40,
            "demand": 45
          }
        ]
      },
      {
        "id": "handan",
        "name": "邯郸",
        "type": "city",
        "province": "冀州",
        "lon": 114.49,
        "lat": 36.6,
        "size": 1,
        "desc": "赵都旧城，市井繁华不及往昔，然豪族仍在。",
        "garrison": 35,
        "owner": "han",
        "products": [
          {
            "item": "grain",
            "stock": 150,
            "demand": 60
          },
          {
            "item": "cloth",
            "stock": 90,
            "demand": 50
          },
          {
            "item": "iron",
            "stock": 40,
            "demand": 45
          }
        ]
      },
      {
        "id": "changshan",
        "name": "常山",
        "type": "city",
        "province": "冀州",
        "lon": 114.57,
        "lat": 38.14,
        "size": 1,
        "desc": "真定古城，井陉之东。赵云故乡在常山真定。",
        "garrison": 35,
        "owner": "han",
        "products": [
          {
            "item": "grain",
            "stock": 150,
            "demand": 60
          },
          {
            "item": "cloth",
            "stock": 90,
            "demand": 50
          },
          {
            "item": "iron",
            "stock": 40,
            "demand": 45
          }
        ]
      },
      {
        "id": "zhongshan",
        "name": "中山",
        "type": "city",
        "province": "冀州",
        "lon": 114.99,
        "lat": 38.51,
        "size": 1,
        "desc": "中山靖王之后散居于此。刘备常自称中山靖王苗裔，这条血脉在此可查。",
        "garrison": 35,
        "owner": "han",
        "products": [
          {
            "item": "grain",
            "stock": 150,
            "demand": 60
          },
          {
            "item": "cloth",
            "stock": 90,
            "demand": 50
          },
          {
            "item": "iron",
            "stock": 40,
            "demand": 45
          }
        ]
      },
      {
        "id": "hejian",
        "name": "河间",
        "type": "city",
        "province": "冀州",
        "lon": 116.13,
        "lat": 38.28,
        "size": 1,
        "desc": "河间国故地，经学兴盛，多儒士。",
        "garrison": 35,
        "owner": "han",
        "products": [
          {
            "item": "grain",
            "stock": 150,
            "demand": 60
          },
          {
            "item": "cloth",
            "stock": 90,
            "demand": 50
          },
          {
            "item": "iron",
            "stock": 40,
            "demand": 45
          }
        ]
      },
      {
        "id": "bohai",
        "name": "渤海",
        "type": "city",
        "province": "冀州",
        "lon": 116.7,
        "lat": 38.04,
        "size": 2,
        "desc": "南皮城，渤海郡治。袁绍一族起家于此，门生故吏遍布天下。",
        "garrison": 50,
        "owner": "han",
        "products": [
          {
            "item": "grain",
            "stock": 150,
            "demand": 60
          },
          {
            "item": "cloth",
            "stock": 90,
            "demand": 50
          },
          {
            "item": "iron",
            "stock": 40,
            "demand": 45
          }
        ]
      },
      {
        "id": "pingyuan",
        "name": "平原",
        "type": "city",
        "province": "冀州",
        "lon": 116.43,
        "lat": 37.16,
        "size": 2,
        "desc": "刘备曾为平原令、平原相。城小民贫，却是黄巾往来要冲。",
        "garrison": 50,
        "owner": "han",
        "products": [
          {
            "item": "grain",
            "stock": 150,
            "demand": 60
          },
          {
            "item": "cloth",
            "stock": 90,
            "demand": 50
          },
          {
            "item": "iron",
            "stock": 40,
            "demand": 45
          }
        ]
      },
      {
        "id": "julu",
        "name": "巨鹿",
        "type": "city",
        "province": "冀州",
        "lon": 114.98,
        "lat": 37.06,
        "size": 1,
        "desc": "张角起事之地。太平道的根在这里，乡间符水治病之风仍未绝。",
        "garrison": 35,
        "owner": "han",
        "products": [
          {
            "item": "grain",
            "stock": 150,
            "demand": 60
          },
          {
            "item": "cloth",
            "stock": 90,
            "demand": 50
          },
          {
            "item": "iron",
            "stock": 40,
            "demand": 45
          }
        ]
      },
      {
        "id": "guangzong",
        "name": "广宗",
        "type": "site",
        "province": "冀州",
        "lon": 115.27,
        "lat": 36.98,
        "size": 1,
        "desc": "黄巾主战场。张角据城病殁，官军围之三月不下。战后尸骨遍野。",
        "hidden": false,
        "dug": false,
        "loot": {
          "kind": "formation",
          "text": "太平要术残页"
        }
      },
      {
        "id": "jieqiao",
        "name": "界桥",
        "type": "site",
        "province": "冀州",
        "lon": 115.32,
        "lat": 37.22,
        "size": 1,
        "desc": "袁绍与公孙瓒决战于此。白马义从折于此地，河北归属自此定。",
        "hidden": false,
        "dug": false,
        "loot": {
          "kind": "formation",
          "text": "白马阵图"
        }
      },
      {
        "id": "heishan",
        "name": "黑山营",
        "type": "fort",
        "province": "冀州",
        "lon": 114.2,
        "lat": 36.55,
        "size": 1,
        "desc": "张燕黑山军巢穴，众至百万，依山为寨，官军不能制。可剿、可盟、可占。",
        "threat": 2,
        "recruits": 60,
        "payback": 0,
        "special": {
          "var": "prestige",
          "gte": 60,
          "text": "张燕黑山军众至百万，须先有足够名声"
        }
      },
      {
        "id": "jinyang",
        "name": "晋阳",
        "type": "city",
        "province": "并州",
        "lon": 112.55,
        "lat": 37.87,
        "size": 2,
        "desc": "并州治所，表里山河。北御胡骑，东扼井陉，素为用武之地。",
        "garrison": 50,
        "owner": "han",
        "products": [
          {
            "item": "horse",
            "stock": 40,
            "demand": 20
          },
          {
            "item": "iron",
            "stock": 50,
            "demand": 30
          },
          {
            "item": "grain",
            "stock": 50,
            "demand": 70
          }
        ]
      },
      {
        "id": "baibo",
        "name": "白波谷",
        "type": "fort",
        "province": "并州",
        "lon": 111.44,
        "lat": 35.88,
        "size": 1,
        "desc": "白波黄巾据谷为寨，众十余万，劫掠河东、太原之间。",
        "threat": 2,
        "recruits": 60,
        "payback": 0,
        "special": {
          "var": "prestige",
          "gte": 45,
          "text": "白波谷据险自重，须先有声望"
        }
      },
      {
        "id": "linzi",
        "name": "临淄",
        "type": "city",
        "province": "青州",
        "lon": 118.31,
        "lat": 36.86,
        "size": 2,
        "desc": "青州治所，齐故都。工商繁盛，织造、冶铁、鱼盐之利甲于东方。",
        "garrison": 50,
        "owner": "han",
        "products": [
          {
            "item": "salt",
            "stock": 120,
            "demand": 40
          },
          {
            "item": "cloth",
            "stock": 110,
            "demand": 45
          },
          {
            "item": "grain",
            "stock": 80,
            "demand": 70
          }
        ]
      },
      {
        "id": "beihai",
        "name": "北海",
        "type": "city",
        "province": "青州",
        "lon": 119.1,
        "lat": 36.7,
        "size": 2,
        "desc": "孔融为北海相，兴学校、举贤才。城中有讲经之堂。",
        "garrison": 50,
        "owner": "han",
        "products": [
          {
            "item": "salt",
            "stock": 120,
            "demand": 40
          },
          {
            "item": "cloth",
            "stock": 110,
            "demand": 45
          },
          {
            "item": "grain",
            "stock": 80,
            "demand": 70
          }
        ]
      },
      {
        "id": "puyang",
        "name": "濮阳",
        "type": "city",
        "province": "兖州",
        "lon": 115.03,
        "lat": 35.76,
        "size": 2,
        "desc": "东郡治所，曹操为兖州牧后据此。大河横其北，为南北往来之枢。",
        "garrison": 50,
        "owner": "han",
        "products": [
          {
            "item": "grain",
            "stock": 130,
            "demand": 60
          },
          {
            "item": "cloth",
            "stock": 70,
            "demand": 55
          },
          {
            "item": "salt",
            "stock": 60,
            "demand": 50
          }
        ]
      },
      {
        "id": "chenliu",
        "name": "陈留",
        "type": "city",
        "province": "兖州",
        "lon": 114.4,
        "lat": 34.75,
        "size": 2,
        "desc": "曹操散家财、合义兵起事之地。城中多豪杰，孝廉卫兹曾助其资财。",
        "garrison": 50,
        "owner": "han",
        "products": [
          {
            "item": "grain",
            "stock": 130,
            "demand": 60
          },
          {
            "item": "cloth",
            "stock": 70,
            "demand": 55
          },
          {
            "item": "salt",
            "stock": 60,
            "demand": 50
          }
        ]
      },
      {
        "id": "guandu",
        "name": "官渡",
        "type": "site",
        "province": "兖州",
        "lon": 114.05,
        "lat": 34.72,
        "size": 1,
        "desc": "鸿沟水畔的渡口，日后曹操以少破众之地。此刻只是一片荒滩与土垒。",
        "hidden": false,
        "dug": false,
        "loot": {
          "kind": "logistics",
          "text": "鸿沟漕运图"
        }
      },
      {
        "id": "xiapi",
        "name": "下邳",
        "type": "city",
        "province": "徐州",
        "lon": 117.96,
        "lat": 34.32,
        "size": 3,
        "desc": "徐州重镇，泗水之滨。陶谦、刘备、吕布相继据之，城高池深，围之难下。",
        "garrison": 70,
        "owner": "han",
        "products": [
          {
            "item": "grain",
            "stock": 120,
            "demand": 55
          },
          {
            "item": "cloth",
            "stock": 85,
            "demand": 50
          },
          {
            "item": "salt",
            "stock": 70,
            "demand": 45
          }
        ]
      },
      {
        "id": "pengcheng",
        "name": "彭城",
        "type": "city",
        "province": "徐州",
        "lon": 117.18,
        "lat": 34.26,
        "size": 2,
        "desc": "徐州州治。四战之地，无险可守，得之易，守之难。",
        "garrison": 50,
        "owner": "han",
        "products": [
          {
            "item": "grain",
            "stock": 120,
            "demand": 55
          },
          {
            "item": "cloth",
            "stock": 85,
            "demand": 50
          },
          {
            "item": "salt",
            "stock": 70,
            "demand": 45
          }
        ]
      },
      {
        "id": "mifu",
        "name": "糜氏府邸",
        "type": "manor",
        "province": "徐州",
        "lon": 118.75,
        "lat": 34.45,
        "size": 1,
        "desc": "东海糜氏，祖产殷富，僮客万人，资产巨亿。糜竺、糜芳兄弟以资财助刘备。",
        "support": 0,
        "products": [
          {
            "item": "grain",
            "stock": 48,
            "demand": 22
          },
          {
            "item": "cloth",
            "stock": 34,
            "demand": 20
          }
        ]
      },
      {
        "id": "zhuge",
        "name": "诸葛氏府邸",
        "type": "manor",
        "province": "徐州",
        "lon": 118.3,
        "lat": 35.12,
        "size": 1,
        "desc": "琅琊阳都诸葛氏。父诸葛珪早卒，兄弟寄食于叔。族中藏书甚富，子弟皆有名望。",
        "support": 0,
        "products": [
          {
            "item": "grain",
            "stock": 48,
            "demand": 22
          },
          {
            "item": "cloth",
            "stock": 34,
            "demand": 20
          }
        ]
      },
      {
        "id": "xu",
        "name": "许",
        "type": "city",
        "province": "豫州",
        "lon": 113.85,
        "lat": 34.03,
        "size": 3,
        "desc": "颍川之野的小县。此刻平淡无奇，数年后献帝东迁，这里会成为许都。",
        "garrison": 70,
        "owner": "han",
        "products": [
          {
            "item": "grain",
            "stock": 140,
            "demand": 65
          },
          {
            "item": "cloth",
            "stock": 80,
            "demand": 50
          },
          {
            "item": "iron",
            "stock": 45,
            "demand": 40
          }
        ]
      },
      {
        "id": "runan",
        "name": "汝南",
        "type": "city",
        "province": "豫州",
        "lon": 114.5,
        "lat": 32.99,
        "size": 2,
        "desc": "汝南袁氏四世三公，门生故吏遍天下。郡中士人极盛，月旦评之风由此起。",
        "garrison": 50,
        "owner": "han",
        "products": [
          {
            "item": "grain",
            "stock": 140,
            "demand": 65
          },
          {
            "item": "cloth",
            "stock": 80,
            "demand": 50
          },
          {
            "item": "iron",
            "stock": 45,
            "demand": 40
          }
        ]
      },
      {
        "id": "xunfu",
        "name": "荀氏府邸",
        "type": "manor",
        "province": "豫州",
        "lon": 113.18,
        "lat": 34.34,
        "size": 1,
        "desc": "颍阴荀氏，累世经学。荀氏八龙之后，家藏典籍甚富，子弟多俊才。",
        "support": 0,
        "products": [
          {
            "item": "grain",
            "stock": 56,
            "demand": 26
          },
          {
            "item": "cloth",
            "stock": 32,
            "demand": 20
          }
        ]
      },
      {
        "id": "yuanshi",
        "name": "袁氏府邸",
        "type": "manor",
        "province": "豫州",
        "lon": 114.98,
        "lat": 32.72,
        "size": 1,
        "desc": "汝南袁氏，四世四公，门生故吏遍布州郡。府中宾客盈门，一纸家书可动一郡之兵。",
        "support": 0,
        "products": [
          {
            "item": "grain",
            "stock": 56,
            "demand": 26
          },
          {
            "item": "cloth",
            "stock": 32,
            "demand": 20
          }
        ]
      },
      {
        "id": "luoyang",
        "name": "洛阳",
        "type": "city",
        "province": "司隶",
        "lon": 112.45,
        "lat": 34.62,
        "size": 3,
        "desc": "京师。南宫北宫、太学、灵台、市肆，天下财货所聚。此刻尚是盛世余晖，六年后董卓一炬，尽为焦土。",
        "garrison": 70,
        "owner": "han",
        "products": [
          {
            "item": "silk",
            "stock": 60,
            "demand": 80
          },
          {
            "item": "grain",
            "stock": 100,
            "demand": 110
          },
          {
            "item": "iron",
            "stock": 55,
            "demand": 50
          }
        ]
      },
      {
        "id": "changan",
        "name": "长安",
        "type": "city",
        "province": "司隶",
        "lon": 108.94,
        "lat": 34.34,
        "size": 3,
        "desc": "西京。未央、长乐二宫残存，关中沃野千里，潼关之西自成一域。",
        "garrison": 70,
        "owner": "han",
        "products": [
          {
            "item": "silk",
            "stock": 60,
            "demand": 80
          },
          {
            "item": "grain",
            "stock": 100,
            "demand": 110
          },
          {
            "item": "iron",
            "stock": 55,
            "demand": 50
          }
        ]
      },
      {
        "id": "xiangyang",
        "name": "襄阳",
        "type": "city",
        "province": "荆州",
        "lon": 112.14,
        "lat": 32.04,
        "size": 2,
        "desc": "汉水之南，南船北马交汇。刘表据此，开立学官，博求儒术，一时为天下士人渊薮。城对岸即樊城。",
        "garrison": 50,
        "owner": "han",
        "products": [
          {
            "item": "grain",
            "stock": 160,
            "demand": 55
          },
          {
            "item": "wood",
            "stock": 90,
            "demand": 35
          },
          {
            "item": "silk",
            "stock": 50,
            "demand": 60
          }
        ]
      },
      {
        "id": "wan",
        "name": "宛",
        "type": "city",
        "province": "荆州",
        "lon": 112.53,
        "lat": 33,
        "size": 2,
        "desc": "南阳郡治。光武帝故乡，帝乡多近臣，宗族豪强势力庞大。",
        "garrison": 50,
        "owner": "han",
        "products": [
          {
            "item": "grain",
            "stock": 160,
            "demand": 55
          },
          {
            "item": "wood",
            "stock": 90,
            "demand": 35
          },
          {
            "item": "silk",
            "stock": 50,
            "demand": 60
          }
        ]
      },
      {
        "id": "jiangling",
        "name": "江陵",
        "type": "city",
        "province": "荆州",
        "lon": 112.19,
        "lat": 30.35,
        "size": 2,
        "desc": "南郡治所，长江中游的咽喉。得江陵者得荆州之半，粮秣器械皆聚于此。",
        "garrison": 50,
        "owner": "han",
        "products": [
          {
            "item": "grain",
            "stock": 160,
            "demand": 55
          },
          {
            "item": "wood",
            "stock": 90,
            "demand": 35
          },
          {
            "item": "silk",
            "stock": 50,
            "demand": 60
          }
        ]
      },
      {
        "id": "jiangxia",
        "name": "江夏",
        "type": "city",
        "province": "荆州",
        "lon": 114.6,
        "lat": 30.4,
        "size": 2,
        "desc": "黄祖据此，扼江汉之会。下游即柴桑，上游即夏口，水战之地。",
        "garrison": 50,
        "owner": "han",
        "products": [
          {
            "item": "grain",
            "stock": 160,
            "demand": 55
          },
          {
            "item": "wood",
            "stock": 90,
            "demand": 35
          },
          {
            "item": "silk",
            "stock": 50,
            "demand": 60
          }
        ]
      },
      {
        "id": "changsha",
        "name": "长沙",
        "type": "city",
        "province": "荆州",
        "lon": 112.98,
        "lat": 28.2,
        "size": 2,
        "desc": "长沙郡。孙坚曾为长沙太守，讨区星、平零桂，威名自此而起。",
        "garrison": 50,
        "owner": "han",
        "products": [
          {
            "item": "grain",
            "stock": 160,
            "demand": 55
          },
          {
            "item": "wood",
            "stock": 90,
            "demand": 35
          },
          {
            "item": "silk",
            "stock": 50,
            "demand": 60
          }
        ]
      },
      {
        "id": "longzhong",
        "name": "隆中",
        "type": "site",
        "province": "荆州",
        "lon": 111.85,
        "lat": 31.88,
        "size": 1,
        "desc": "襄阳城西二十里，山不高而秀，水不深而清。有个躬耕的年轻人，自比管仲、乐毅。",
        "hidden": true,
        "unlockIf": {
          "var": "prestige",
          "gte": 40
        },
        "dug": false,
        "loot": {
          "kind": "formation",
          "text": "隆中兵略"
        }
      },
      {
        "id": "chibi",
        "name": "赤壁",
        "type": "site",
        "province": "荆州",
        "lon": 113.9,
        "lat": 29.72,
        "size": 1,
        "desc": "长江南岸的赭色石崖。此刻只是一处江边矶头，日后一场大火将在此烧尽八十万舟。",
        "hidden": true,
        "unlockIf": {
          "var": "prestige",
          "gte": 50
        },
        "dug": false,
        "loot": {
          "kind": "formation",
          "text": "火攻残卷"
        }
      },
      {
        "id": "changban",
        "name": "长坂",
        "type": "site",
        "province": "荆州",
        "lon": 111.85,
        "lat": 30.9,
        "size": 1,
        "desc": "当阳城外的长坂坡。丘陵起伏，林木蔽道，是伏兵与断后的好地形。",
        "hidden": true,
        "unlockIf": {
          "var": "prestige",
          "gte": 30
        },
        "dug": false,
        "loot": {
          "kind": "horse",
          "text": "的卢马种"
        }
      },
      {
        "id": "shouchun",
        "name": "寿春",
        "type": "city",
        "province": "扬州",
        "lon": 116.79,
        "lat": 32.58,
        "size": 2,
        "desc": "淮南重镇，袁术日后在此称帝。城郭坚固，粮道四通，淮上第一要冲。",
        "garrison": 50,
        "owner": "han",
        "products": [
          {
            "item": "salt",
            "stock": 140,
            "demand": 45
          },
          {
            "item": "silk",
            "stock": 70,
            "demand": 65
          },
          {
            "item": "grain",
            "stock": 130,
            "demand": 50
          }
        ]
      },
      {
        "id": "jianye",
        "name": "建业",
        "type": "city",
        "province": "扬州",
        "lon": 118.78,
        "lat": 32.06,
        "size": 2,
        "desc": "秣陵。钟山龙盘，石头虎踞，诸葛亮日后评此为帝王之宅。此刻只是江边小县。",
        "garrison": 50,
        "owner": "han",
        "products": [
          {
            "item": "salt",
            "stock": 140,
            "demand": 45
          },
          {
            "item": "silk",
            "stock": 70,
            "demand": 65
          },
          {
            "item": "grain",
            "stock": 130,
            "demand": 50
          }
        ]
      },
      {
        "id": "wu",
        "name": "吴城",
        "type": "city",
        "province": "扬州",
        "lon": 120.62,
        "lat": 31.3,
        "size": 2,
        "desc": "吴郡，春秋吴国故都。水网纵横，丝织、造船、贩盐之利冠于东南。",
        "garrison": 50,
        "owner": "han",
        "products": [
          {
            "item": "salt",
            "stock": 140,
            "demand": 45
          },
          {
            "item": "silk",
            "stock": 70,
            "demand": 65
          },
          {
            "item": "grain",
            "stock": 130,
            "demand": 50
          }
        ]
      },
      {
        "id": "kuaiji",
        "name": "会稽",
        "type": "city",
        "province": "扬州",
        "lon": 120.58,
        "lat": 30,
        "size": 2,
        "desc": "会稽郡，山阴城。王朗据之，境内多山越，赋税难征。",
        "garrison": 50,
        "owner": "han",
        "products": [
          {
            "item": "salt",
            "stock": 140,
            "demand": 45
          },
          {
            "item": "silk",
            "stock": 70,
            "demand": 65
          },
          {
            "item": "grain",
            "stock": 130,
            "demand": 50
          }
        ]
      },
      {
        "id": "yuzhang",
        "name": "豫章",
        "type": "city",
        "province": "扬州",
        "lon": 115.89,
        "lat": 28.68,
        "size": 2,
        "desc": "豫章郡，南昌城。地广人稀，宗族林立，所谓\"豫章故郡\"即此。",
        "garrison": 50,
        "owner": "han",
        "products": [
          {
            "item": "salt",
            "stock": 140,
            "demand": 45
          },
          {
            "item": "silk",
            "stock": 70,
            "demand": 65
          },
          {
            "item": "grain",
            "stock": 130,
            "demand": 50
          }
        ]
      },
      {
        "id": "chaohu",
        "name": "巢湖水寨",
        "type": "fort",
        "province": "扬州",
        "lon": 117.55,
        "lat": 31.55,
        "size": 1,
        "desc": "巢湖中的水寨，湖汊交错，芦苇连天。水贼、溃兵、走私盐贩皆以此为巢。",
        "threat": 2,
        "recruits": 60,
        "payback": 0,
        "special": {
          "var": "gold",
          "gte": 200,
          "text": "巢湖水寨倚水为生，须以厚利动之"
        }
      },
      {
        "id": "chengdu",
        "name": "成都",
        "type": "city",
        "province": "益州",
        "lon": 104.07,
        "lat": 30.67,
        "size": 3,
        "desc": "益州治所，天府之国。沃野千里，水旱从人，不知饥馑。织锦、盐铁、漆器甲于天下。",
        "garrison": 70,
        "owner": "han",
        "products": [
          {
            "item": "silk",
            "stock": 90,
            "demand": 70
          },
          {
            "item": "iron",
            "stock": 60,
            "demand": 45
          },
          {
            "item": "grain",
            "stock": 120,
            "demand": 50
          }
        ]
      },
      {
        "id": "hanzhong",
        "name": "汉中",
        "type": "city",
        "province": "益州",
        "lon": 107.03,
        "lat": 33.07,
        "size": 2,
        "desc": "南郑城，四塞之地。张鲁以五斗米道治此，政教合一，民夷便乐之。",
        "garrison": 50,
        "owner": "han",
        "products": [
          {
            "item": "silk",
            "stock": 90,
            "demand": 70
          },
          {
            "item": "iron",
            "stock": 60,
            "demand": 45
          },
          {
            "item": "grain",
            "stock": 120,
            "demand": 50
          }
        ]
      },
      {
        "id": "jiangzhou",
        "name": "江州",
        "type": "city",
        "province": "益州",
        "lon": 106.55,
        "lat": 29.56,
        "size": 2,
        "desc": "巴郡治所，嘉陵江入长江处。山城层叠，码头林立，蜀中货物东出必经。",
        "garrison": 50,
        "owner": "han",
        "products": [
          {
            "item": "silk",
            "stock": 90,
            "demand": 70
          },
          {
            "item": "iron",
            "stock": 60,
            "demand": 45
          },
          {
            "item": "grain",
            "stock": 120,
            "demand": 50
          }
        ]
      },
      {
        "id": "wuwei",
        "name": "武威",
        "type": "city",
        "province": "凉州",
        "lon": 102.63,
        "lat": 37.93,
        "size": 2,
        "desc": "凉州刺史治所，姑臧城。丝路商队在此歇脚，胡汉杂处，马驼成群。",
        "garrison": 50,
        "owner": "han",
        "products": [
          {
            "item": "horse",
            "stock": 70,
            "demand": 30
          },
          {
            "item": "fur",
            "stock": 60,
            "demand": 25
          },
          {
            "item": "iron",
            "stock": 40,
            "demand": 35
          }
        ]
      },
      {
        "id": "jincheng",
        "name": "金城",
        "type": "city",
        "province": "凉州",
        "lon": 103.78,
        "lat": 36.06,
        "size": 2,
        "desc": "金城郡，黄河穿城而过。边章、韩遂日后在此举兵，凉州之乱由是而起。",
        "garrison": 50,
        "owner": "han",
        "products": [
          {
            "item": "horse",
            "stock": 70,
            "demand": 30
          },
          {
            "item": "fur",
            "stock": 60,
            "demand": 25
          },
          {
            "item": "iron",
            "stock": 40,
            "demand": 35
          }
        ]
      },
      {
        "id": "jieting",
        "name": "街亭",
        "type": "site",
        "province": "凉州",
        "lon": 105.85,
        "lat": 35.03,
        "size": 1,
        "desc": "陇山道上的小亭，两旁山势夹峙，道口开阔。守之则陇右安，弃之则关中危。",
        "hidden": true,
        "unlockIf": {
          "var": "prestige",
          "gte": 45
        },
        "dug": false,
        "loot": {
          "kind": "iron",
          "text": "陇右铁矿石"
        }
      }
    ],
    "roads": [
      {
        "a": "zhuojun",
        "b": "ji",
        "road": "road",
        "li": 120
      },
      {
        "a": "zhuojun",
        "b": "lousang",
        "road": "trail",
        "li": 50
      },
      {
        "a": "zhuojun",
        "b": "shanggu",
        "road": "trail",
        "li": 220
      },
      {
        "a": "zhuojun",
        "b": "zhongshan",
        "road": "road",
        "li": 270
      },
      {
        "a": "zhuojun",
        "b": "hejian",
        "road": "trail",
        "li": 270
      },
      {
        "a": "ji",
        "b": "yuyang",
        "road": "road",
        "li": 130
      },
      {
        "a": "ji",
        "b": "youbeiping",
        "road": "road",
        "li": 270
      },
      {
        "a": "youbeiping",
        "b": "liaoxi",
        "road": "trail",
        "li": 520
      },
      {
        "a": "liaoxi",
        "b": "liaodong",
        "road": "trail",
        "li": 460
      },
      {
        "a": "shanggu",
        "b": "daijun",
        "road": "trail",
        "li": 200
      },
      {
        "a": "hejian",
        "b": "bohai",
        "road": "trail",
        "li": 110
      },
      {
        "a": "zhongshan",
        "b": "changshan",
        "road": "road",
        "li": 110
      },
      {
        "a": "zhongshan",
        "b": "hejian",
        "road": "trail",
        "li": 210
      },
      {
        "a": "changshan",
        "b": "jinyang",
        "road": "road",
        "li": 360
      },
      {
        "a": "changshan",
        "b": "handan",
        "road": "road",
        "li": 340
      },
      {
        "a": "handan",
        "b": "ye",
        "road": "road",
        "li": 70
      },
      {
        "a": "ye",
        "b": "julu",
        "road": "road",
        "li": 180
      },
      {
        "a": "ye",
        "b": "pingyuan",
        "road": "road",
        "li": 370
      },
      {
        "a": "julu",
        "b": "guangzong",
        "road": "trail",
        "li": 50
      },
      {
        "a": "julu",
        "b": "jieqiao",
        "road": "trail",
        "li": 70
      },
      {
        "a": "jieqiao",
        "b": "pingyuan",
        "road": "trail",
        "li": 200
      },
      {
        "a": "pingyuan",
        "b": "bohai",
        "road": "road",
        "li": 200
      },
      {
        "a": "pingyuan",
        "b": "puyang",
        "road": "road",
        "li": 400
      },
      {
        "a": "pingyuan",
        "b": "linzi",
        "road": "road",
        "li": 340
      },
      {
        "a": "heishan",
        "b": "ye",
        "road": "trail",
        "li": 90
      },
      {
        "a": "heishan",
        "b": "julu",
        "road": "trail",
        "li": 180
      },
      {
        "a": "jinyang",
        "b": "handan",
        "road": "road",
        "li": 440
      },
      {
        "a": "jinyang",
        "b": "baibo",
        "road": "trail",
        "li": 480
      },
      {
        "a": "baibo",
        "b": "luoyang",
        "road": "trail",
        "li": 330
      },
      {
        "a": "linzi",
        "b": "beihai",
        "road": "road",
        "li": 150
      },
      {
        "a": "pingyuan",
        "b": "xiapi",
        "road": "trail",
        "li": 690
      },
      {
        "a": "puyang",
        "b": "chenliu",
        "road": "road",
        "li": 250
      },
      {
        "a": "puyang",
        "b": "pengcheng",
        "road": "trail",
        "li": 510
      },
      {
        "a": "chenliu",
        "b": "luoyang",
        "road": "road",
        "li": 360
      },
      {
        "a": "chenliu",
        "b": "xu",
        "road": "road",
        "li": 190
      },
      {
        "a": "chenliu",
        "b": "guandu",
        "road": "trail",
        "li": 60
      },
      {
        "a": "chenliu",
        "b": "pengcheng",
        "road": "trail",
        "li": 520
      },
      {
        "a": "guandu",
        "b": "xu",
        "road": "trail",
        "li": 160
      },
      {
        "a": "guandu",
        "b": "luoyang",
        "road": "trail",
        "li": 290
      },
      {
        "a": "chenliu",
        "b": "ye",
        "road": "trail",
        "li": 350
      },
      {
        "a": "pengcheng",
        "b": "xiapi",
        "road": "road",
        "li": 140
      },
      {
        "a": "jianye",
        "b": "xiapi",
        "road": "water",
        "li": 530
      },
      {
        "a": "xiapi",
        "b": "mifu",
        "road": "trail",
        "li": 150
      },
      {
        "a": "pengcheng",
        "b": "xu",
        "road": "road",
        "li": 620
      },
      {
        "a": "xu",
        "b": "runan",
        "road": "road",
        "li": 260
      },
      {
        "a": "xu",
        "b": "luoyang",
        "road": "road",
        "li": 290
      },
      {
        "a": "xu",
        "b": "wan",
        "road": "trail",
        "li": 340
      },
      {
        "a": "xu",
        "b": "xunfu",
        "road": "trail",
        "li": 140
      },
      {
        "a": "xunfu",
        "b": "luoyang",
        "road": "trail",
        "li": 150
      },
      {
        "a": "runan",
        "b": "shouchun",
        "road": "road",
        "li": 440
      },
      {
        "a": "pengcheng",
        "b": "runan",
        "road": "trail",
        "li": 570
      },
      {
        "a": "luoyang",
        "b": "changan",
        "road": "road",
        "li": 650
      },
      {
        "a": "changan",
        "b": "jincheng",
        "road": "road",
        "li": 1010
      },
      {
        "a": "changan",
        "b": "hanzhong",
        "road": "plank",
        "li": 450
      },
      {
        "a": "wan",
        "b": "xiangyang",
        "road": "road",
        "li": 230
      },
      {
        "a": "wan",
        "b": "luoyang",
        "road": "trail",
        "li": 360
      },
      {
        "a": "xiangyang",
        "b": "jiangling",
        "road": "road",
        "li": 380
      },
      {
        "a": "xiangyang",
        "b": "longzhong",
        "road": "trail",
        "li": 70
      },
      {
        "a": "jiangling",
        "b": "changban",
        "road": "trail",
        "li": 140
      },
      {
        "a": "changsha",
        "b": "jiangling",
        "road": "water",
        "li": 500
      },
      {
        "a": "jiangling",
        "b": "jiangxia",
        "road": "water",
        "li": 460
      },
      {
        "a": "jiangling",
        "b": "chibi",
        "road": "water",
        "li": 360
      },
      {
        "a": "chibi",
        "b": "jiangxia",
        "road": "water",
        "li": 200
      },
      {
        "a": "jiangxia",
        "b": "yuzhang",
        "road": "water",
        "li": 460
      },
      {
        "a": "changsha",
        "b": "yuzhang",
        "road": "trail",
        "li": 580
      },
      {
        "a": "shouchun",
        "b": "xiapi",
        "road": "road",
        "li": 440
      },
      {
        "a": "shouchun",
        "b": "jianye",
        "road": "road",
        "li": 390
      },
      {
        "a": "shouchun",
        "b": "yuzhang",
        "road": "water",
        "li": 880
      },
      {
        "a": "jianye",
        "b": "wu",
        "road": "road",
        "li": 390
      },
      {
        "a": "wu",
        "b": "kuaiji",
        "road": "road",
        "li": 290
      },
      {
        "a": "chaohu",
        "b": "shouchun",
        "road": "water",
        "li": 270
      },
      {
        "a": "chaohu",
        "b": "jianye",
        "road": "water",
        "li": 260
      },
      {
        "a": "hanzhong",
        "b": "chengdu",
        "road": "trail",
        "li": 770
      },
      {
        "a": "chengdu",
        "b": "jiangzhou",
        "road": "road",
        "li": 540
      },
      {
        "a": "jiangzhou",
        "b": "hanzhong",
        "road": "trail",
        "li": 790
      },
      {
        "a": "jiangzhou",
        "b": "jiangling",
        "road": "water",
        "li": 1100
      },
      {
        "a": "jincheng",
        "b": "hanzhong",
        "road": "plank",
        "li": 890
      },
      {
        "a": "jincheng",
        "b": "jieting",
        "road": "trail",
        "li": 440
      },
      {
        "a": "jieting",
        "b": "changan",
        "road": "trail",
        "li": 590
      },
      {
        "a": "jincheng",
        "b": "wuwei",
        "road": "road",
        "li": 460
      },
      {
        "a": "zhuge",
        "b": "xiapi",
        "road": "trail",
        "li": 190
      },
      {
        "a": "yuanshi",
        "b": "runan",
        "road": "trail",
        "li": 110
      }
    ]
  }
};
