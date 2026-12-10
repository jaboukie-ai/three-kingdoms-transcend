/* 由 tools/build-web-content.mjs 自动生成，请勿手改。
 * 源目录：content/sanguo
 * 生成时间：2026-12-10T06:12:56.296Z
 */
window.SG_CONTENT_PACKS = window.SG_CONTENT_PACKS || {};
window.SG_CONTENT_PACKS.sanguo = {
  "manifest": {
    "formatVersion": "0.1",
    "id": "sanguo",
    "title": "三国穿越录",
    "subtitle": "序章·涿郡三日（Demo）",
    "version": "0.3.0",
    "authors": [
      "《三国穿越录》项目组"
    ],
    "license": "CC BY-NC-SA 4.0",
    "description": "中平元年春，幽州涿郡。你从现代醒来，正撞上传军报的驿马冲街；一个素衣汉子把你推开，自己倒在石阶上。救他，还是拦官军？救，他活，桃园里还有一场结义；拦，他死，你只能亲手埋了他，以无名之身入世。\n\n场面与时间感取自《三国演义》第一回，属文学演绎，不是信史。",
    "startNode": "intro_black",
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
        "name": "声望",
        "kind": "number",
        "start": 0,
        "min": 0,
        "max": 999,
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
        "display": true
      },
      {
        "id": "time",
        "name": "时辰",
        "kind": "string",
        "start": "清晨",
        "display": true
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
      "story": [
        "story/01_prologue.json",
        "story/02_confront.json",
        "story/03_day2.json",
        "story/04_day3.json",
        "story/05_county_city.json",
        "story/06_present_talk.json",
        "story/07_dead_course.json"
      ]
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
      "color": "#2f6b4f",
      "desc": "未揭示身份的刘备。前期匿名的救人者，被驿马撞成重伤。",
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
      "id": "hemostasis",
      "name": "止血术",
      "desc": "在医馆旁观学来的止血包扎手法。",
      "kind": "technique"
    },
    {
      "id": "yangsheng",
      "name": "养生",
      "desc": "医者传授的内伤调养之法：饮食有节、起居有常、不妄作劳。",
      "kind": "technique"
    },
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
    }
  ],
  "story": [
    {
      "id": "intro_black",
      "chapter": "序章·天降",
      "location": "zhuo_road",
      "day": 1,
      "time": "清晨",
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
          "op": "addItem",
          "item": "hemostasis"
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
          "effects": [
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
          "goto": "rescue_adopt"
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
      "text": "【动作提示：玩家被打伤瘸腿，行动迟缓，一瘸一拐挪到石阶旁】\n【剧情判定：救治时机彻底延误】",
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
      "next": "confront_tag",
      "__source": "story/02_confront.json"
    },
    {
      "id": "confront_tag",
      "text": "【道具触发：尸体旁掉落一枚木质名牌，字样清晰：涿郡 刘备 玄德】",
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
      "next": "bury_line",
      "__source": "story/02_confront.json"
    },
    {
      "id": "bury_line",
      "speaker": "player",
      "text": "刘玄德，你的名字我还给你。\n我这条命是你救的——往后，我自己走。",
      "next": "nameless_ending",
      "__source": "story/02_confront.json"
    },
    {
      "id": "nameless_ending",
      "location": "graveyard",
      "time": "傍晚",
      "text": "【动作提示：火灭了，你站起身，往涿县的方向走】\n\n你拖着疲惫的身躯走进城门，守门兵卒看你一身灰土、面容憔悴，只冷冷瞥了一眼，便不再多问。\n\n踏入县城，映入眼帘的正是那熟悉又陌生的街道景象。",
      "next": "county_city_enter_dead",
      "__source": "story/02_confront.json"
    },
    {
      "id": "day2_arrive",
      "chapter": "第二日·榜下",
      "location": "notice_board",
      "day": 2,
      "time": "清晨",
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
          "friendliness": 10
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
            "item": "hemostasis"
          },
          "disabledHint": "需要先学会止血术",
          "effects": [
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
              "op": "addVar",
              "name": "prestige",
              "amount": 5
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
      "next": "day3_start",
      "__source": "story/03_day2.json"
    },
    {
      "id": "day2_watch",
      "location": "tavern",
      "text": "你站在一边。庄客们七手八脚把人抬了进去。\n\n张飞摆摆手：「不碍事。走。」",
      "next": "day3_start",
      "__source": "story/03_day2.json"
    },
    {
      "id": "day3_start",
      "chapter": "第三日·桃园",
      "location": "tavern",
      "day": 3,
      "time": "清晨",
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
      "text": "桃园里落了一地花瓣。庄客们摆下乌牛白马祭礼，青烟笔直地往上走。\n\n谁站在哪里，由这三天的所作所为决定。",
      "branches": [
        {
          "if": {
            "all": [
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
            "flag": "nameless_wanderer"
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
      "text": "你从集坊医馆出来，站在涿县城内的街道上。\n\n晨雾未散，招幌轻晃。\n\n客栈、青楼、酒肆、民房、赌场，街角还有一座破烂的乞所。远处是内城高墙，身后是城门。\n\n你低头看看这身奇装异服，摸了摸空空的怀袖。",
      "next": "county_city_hub",
      "__source": "story/05_county_city.json"
    },
    {
      "id": "county_city_enter_dead",
      "chapter": "第一日·县城内",
      "location": "street_market",
      "day": 1,
      "time": "夜里",
      "text": "城门在你身后合上。\n\n暮色里的涿县街市，招幌在风里轻晃。你一身灰土，怀里没有一个钱，也没有一张路引。\n\n街角有个破败的乞所，檐下能避风。",
      "next": "county_city_hub",
      "__source": "story/05_county_city.json"
    },
    {
      "id": "county_city_hub",
      "location": "street_market",
      "entrances": "street_market",
      "text": "【涿县城内】\n\n晨雾未散，招幌在风里轻晃。街边各家的招牌都挂在门前——想去哪处，点一下招牌便是。",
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
          "hint": "花费 10 钱，学一点养生之法（获得技艺：养生）",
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
              "op": "addItem",
              "item": "yangsheng"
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
      "text": "你推开酒肆的门，酒肉香扑面而来。\n\n堂里坐着乡勇、商贩，也有几个落魄武师。\n\n墙角一张八仙桌，几个汉子围着掷骰子，赢的拍桌大笑，输的咬牙切齿。\n\n掌柜的从柜台后探出头：",
      "next": "tavern_menu",
      "__source": "story/05_county_city.json"
    },
    {
      "id": "tavern_menu",
      "speaker": "vendor_road",
      "text": "客官里请！吃酒？住店？还是去后头赌场试试手气？\n吃酒五钱一碗，住店十钱一夜。赌场最小注五钱，输光了别赖账。",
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
      "text": "你穿过酒肆后堂，来到赌场。烟气熏天，骰子撞击碗盆的声音急促密集。\n\n一位面目狰狞的庄家推了推眼皮：",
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
          "hint": "骰子点数和 3-10 为小，赢得 5 钱",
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
          "hint": "骰子点数和 11-18 为大，赢得 5 钱",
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
      "text": "你把五钱铜板推上桌：「压小！」\n\n庄家冷笑一声，揭开碗——三颗骰子滚出来：",
      "next": "casino_result_small",
      "__source": "story/05_county_city.json"
    },
    {
      "id": "casino_roll_big",
      "location": "county_casino",
      "text": "你把五钱铜板推上桌：「压大！」\n\n庄家冷笑一声，揭开碗——三颗骰子滚出来：",
      "next": "casino_result_big",
      "__source": "story/05_county_city.json"
    },
    {
      "id": "casino_result_small",
      "challenge": {
        "type": "quiz",
        "title": "赌大小·压小",
        "skill": "jiuliang",
        "prompt": "三颗骰子点数之和为（3-10 为小，11-18 为大）：",
        "options": [
          "4 点（小）",
          "9 点（小）",
          "12 点（大）",
          "16 点（大）"
        ],
        "answer": 1,
        "success": {
          "text": "「小！」庄家不情愿地推给你十钱：「好手气。」",
          "effects": [
            {
              "op": "addVar",
              "name": "gold",
              "amount": 5
            },
            {
              "op": "addSkillExp",
              "skill": "jiuliang",
              "amount": 1
            },
            {
              "op": "journal",
              "text": "在赌场压小赢了 5 钱。"
            }
          ],
          "goto": "casino_menu"
        },
        "failure": {
          "text": "「大！收钱。」庄家毫不客气地把你的五钱扫走。",
          "effects": [
            {
              "op": "addVar",
              "name": "gold",
              "amount": -5
            },
            {
              "op": "journal",
              "text": "在赌场压小输了 5 钱。"
            }
          ],
          "goto": "casino_menu"
        }
      },
      "text": "骰子在碗里乱滚，定下的一刻——",
      "__source": "story/05_county_city.json"
    },
    {
      "id": "casino_result_big",
      "challenge": {
        "type": "quiz",
        "title": "赌大小·压大",
        "skill": "jiuliang",
        "prompt": "三颗骰子点数之和为（3-10 为小，11-18 为大）：",
        "options": [
          "4 点（小）",
          "9 点（小）",
          "12 点（大）",
          "16 点（大）"
        ],
        "answer": 2,
        "success": {
          "text": "「大！」庄家脸色一沉，推给你十钱。",
          "effects": [
            {
              "op": "addVar",
              "name": "gold",
              "amount": 5
            },
            {
              "op": "addSkillExp",
              "skill": "jiuliang",
              "amount": 1
            },
            {
              "op": "journal",
              "text": "在赌场压大赢了 5 钱。"
            }
          ],
          "goto": "casino_menu"
        },
        "failure": {
          "text": "「小！收钱。」你的五钱没了。",
          "effects": [
            {
              "op": "addVar",
              "name": "gold",
              "amount": -5
            },
            {
              "op": "journal",
              "text": "在赌场压大输了 5 钱。"
            }
          ],
          "goto": "casino_menu"
        }
      },
      "text": "骰子在碗里乱滚，定下的一刻——",
      "__source": "story/05_county_city.json"
    },
    {
      "id": "shelter_enter",
      "location": "county_shelter",
      "time": "上午",
      "text": "你拨开破烂的帘子，走进乞所。\n\n臭气扑面。\n\n十几个流民蜷在发霉的草席上，咳的咳，发呆的发呆，有几个已经不动了。",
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
          "hint": "度过这一天，自然进入第二天剧情",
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
          "hint": "度过这一天，自然进入第二天剧情",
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
      "branches": [
        {
          "if": {
            "flag": "nameless_wanderer"
          },
          "goto": "dead2_board"
        }
      ],
      "next": "day2_arrive",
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
          "goto": "talk_liubei_ask_wound"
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
          "op": "journal",
          "text": "在医馆与刘备闲谈，问起他的伤。"
        }
      ],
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
      "time": "夜里",
      "text": "张飞留你在庄上吃了一顿。酒是自家酿的，肉是刚宰的。\n\n「明日晌午，俺在酒肆等个人。」他把酒碗一顿，「你也来。」\n\n你在他庄上的柴房里睡了一夜。",
      "next": "dead3_wine",
      "__source": "story/07_dead_course.json"
    },
    {
      "id": "dead3_wine",
      "chapter": "第三日·酒肆",
      "location": "tavern",
      "day": 3,
      "time": "上午",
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
    }
  ]
};
