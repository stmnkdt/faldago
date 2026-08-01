import React, { useEffect, useRef, useState } from "react";

/* =========================================================
   ファルダゴ乾杯日和 React版 v2
   〜AI会話生成・連作ストーリー・遺跡島遠征〜
   (+天気と季節・関係性・来客・絵日記・立ち絵)

   ▼ 立ち絵の設定方法(2通り)
   1. アプリ内の「設定」タブから画像をアップロード(自動保存されます)
   2. 下の DEFAULT_PORTRAITS に画像URL(または dataURL)を貼る
   ========================================================= */
const DEFAULT_PORTRAITS = {
  leo: "",     // ← ここにレオの立ち絵URLを貼れます
  tierra: "",  // ← ティエラ
  wayne: "",   // ← ウェイン
  romdo: "",   // ← ロムド
};

/* ===================== 基本データ ===================== */
const W = 960, H = 680;

const LOCS = {
  workshop:{ name:"レオの魔導具工房", x:40,  y:66,  w:220, h:158, indoor:true,  floor:"#EFE2CB", wall:"#B98D5A", bed:{x:70, y:96} },
  diner:   { name:"食堂(ウェインの実家)", x:392, y:36,  w:186, h:140, indoor:true,  floor:"#F3E4C6", wall:"#B06A44", bed:{x:548, y:66} },
  shop:    { name:"ティエラの装飾品店", x:706, y:66,  w:212, h:150, indoor:true,  floor:"#F5E7D2", wall:"#C08A9A", bed:{x:888, y:96} },
  bureau:  { name:"遺跡管理局", x:44,  y:344, w:206, h:150, indoor:true,  floor:"#E9E3CF", wall:"#7C8A4F", bed:null },
  guild:   { name:"ギルド連合本部", x:712, y:340, w:206, h:158, indoor:true,  floor:"#EDE0C4", wall:"#8A6B4C", bed:{x:888, y:472} },
  common:  { name:"共用スペース", x:388, y:432, w:200, h:148, indoor:true,  floor:"#F8ECD2", wall:"#C96F4A", bed:null },
  plaza:   { name:"広場", x:306, y:226, w:352, h:158, indoor:false },
  port:    { name:"港", x:120, y:560, w:230, h:56, indoor:false },
};

const CHARS_DEF = [
  { id:"leo", name:"レオ", meta:"20代前半・魔導具エンジニア",
    persona:"知識欲のかたまりの魔導具エンジニア。頭は切れるが、たまに一人で突っ走る。没頭すると寝食を忘れる。実はビビり。",
    hair:"#BFE4EF", hairEdge:"#8FC4D8", skin:"#FFE3C8", outfit:"#5B7FB5", eye:"#3F8A57",
    home:"workshop", work:"workshop" },
  { id:"tierra", name:"ティエラ", meta:"10代後半・装飾品店の店主(代理)",
    persona:"おっとり見えて肝が据わった装飾品店の看板娘。倒れたおばあちゃんに代わって、最近ファルダゴへ。好奇心旺盛。",
    hair:"#F4A24C", hairEdge:"#D97F2E", skin:"#FFE9D2", outfit:"#E8798A", eye:"#45B8C8",
    home:"shop", work:"shop" },
  { id:"wayne", name:"ウェイン", meta:"20代前半・遺跡管理局 職員",
    persona:"楽天的で陽気な遺跡管理局員。実家は食堂で料理上手(食材はときどき謎)。元冒険者で、腕はかなり立つ。",
    hair:"#F3D36B", hairEdge:"#D9B23F", skin:"#FFE3C8", outfit:"#9A7040", eye:"#D08030",
    home:"diner", work:"bureau" },
  { id:"romdo", name:"ロムド", meta:"20代前半・ギルド連合本部 職員",
    persona:"ギルド連合本部の兄貴肌。口は悪いが面倒見がよく、島じゅうに顔が利く。",
    hair:"#2E2438", hairEdge:"#1F1828", skin:"#B5875F", outfit:"#7A6A55", eye:"#8A4A3F",
    wrap:"#6E7F58",
    home:"guild", work:"guild" },
];

/* AI会話用の口調シート */
const AI_STYLE = {
  leo: "一人称は「俺」。理屈っぽく早口だが、照れると口ごもる(「べ、別に…」)。実はビビりで、ロムドの前では少し弱気。",
  tierra: "一人称は「私」。誰に対しても敬語を使わず「〜だよ」「〜だね」。おっとりした話し方だが芯は強い。",
  wayne: "一人称は「俺」。「〜だよ」「〜だね」の柔らかい口調(「〜だぜ」は絶対に使わない)。陽気で世話焼き。料理の話が好き。",
  romdo: "一人称は「俺」。「〜だろ」「〜しろよ」など言葉は粗いが、根は優しい兄貴肌。",
};

/* ===================== シナリオ(固定セリフ) ===================== */
const SCENARIO = {
  charLines: {
    leo: {
      work: ["この回路、もっと軽量化できるはずだ…","閃いた!!俺は天才かもしれない","補給は後回しでいい","冒険者の声、設計に反映しないとな"],
      idle: ["…今、変な物音しなかった?","新しい素材、入荷してないかな","潮風は精密機器の敵なんだよな…"],
      dinner: ["腹減った…","今日の飯はなんだ?"],
    },
    tierra: {
      work: ["いらっしゃいませ〜","この石、遺跡島のものかしら","おばあちゃんの帳簿、読み解けてきたわ","飾り紐、もう少し仕入れようかな"],
      idle: ["ファルダゴの風、気持ちいい…","あの露店、気になる…!","冒険者さんのお話、面白いなあ"],
      dinner: ["いただきます!","この時間、好きだなあ"],
    },
    wayne: {
      work: ["今日の巡回はこのルートだよ","無茶する冒険者が多くて困るなあ","装備チェックはちゃんとしてね","夜ごはん、何作ろうかな"],
      idle: ["いい匂いがする!","ちょっと寄り道してこ","平和が一番だよねえ"],
      dinner: ["はい、あつあつだよ","おかわりあるからね"],
    },
    romdo: {
      work: ["このクエスト、報酬が見合ってねえな。差し戻しだ","次!依頼の受付はこっちだ","商人ギルドと調整しとくか","書類は溜める前に片せ、俺"],
      idle: ["あいつら、元気にしてるか見に行くか","ん、いい風だ","顔つなぎも仕事のうちだ"],
      dinner: ["今日も集まったな","こぼすなよ"],
    },
  },
  talks: {
    pair: {
      "leo|tierra": [
        [["tierra","レオ、それ何を作ってるの?"],["leo","聞いて驚け!片手で灯りと地図が出る魔導具だ"],["tierra","わあ、冒険者さんが喜びそうだね!"]],
        [["leo","ティエラの店の石、研究に貸してくれない?"],["tierra","ふふ、壊さないなら良いよ"]],
        [["tierra","工房の灯り、昨日も遅くまでついてたね"],["leo","み、見てたのか…"]],
      ],
      "leo|wayne": [
        [["wayne","レオ、昨日も徹夜だったでしょ"],["leo","な、なんで分かるんだよ"],["wayne","顔に書いてあるよ。ごはん食べな"]],
        [["leo","この新型、管理局でテストさせてくれ!"],["wayne","良いけど、爆発しないやつにしてよ?"]],
        [["wayne","今夜は煮込みにするよ"],["leo","肉の出どころだけ教えてくれ…頼む…"]],
      ],
      "leo|romdo": [
        [["romdo","レオ、無茶してねえだろうな"],["leo","し、してない…です"],["romdo","敬語になってんぞ"]],
        [["romdo","お前の魔導具、ギルドで評判いいぞ"],["leo","!…そ、そうか。ふふん"]],
      ],
      "tierra|wayne": [
        [["wayne","新作の煮込み、味見してみない?"],["tierra","…この紫色のお肉、なあに?"],["wayne","聞かない方が美味しく食べられるよ"]],
        [["tierra","ウェインは昔、冒険者だったんだよね"],["wayne","うん、まあね。今は支える側が性に合ってるんだ"]],
      ],
      "tierra|romdo": [
        [["romdo","店はどうだ。困りごとがあれば言え"],["tierra","うん!みんな親切にしてくれるよ"],["romdo","そうか。何かあれば俺の顔を使え"]],
        [["tierra","ロムドって、本当に顔が広いんだね"],["romdo","まあな。この島は人の縁でできてんだ"]],
      ],
      "wayne|romdo": [
        [["romdo","例の遺跡の報告書、回しといたぞ"],["wayne","助かるよ。今度なんか奢るね"],["romdo","魔獣肉以外にしろよ"]],
        [["wayne","最近、島が平和で良いねえ"],["romdo","お前がそう言うと、なんか起きそうで怖えな"]],
      ],
    },
    trio: {
      "leo|tierra|wayne": [
        [["tierra","あれ、ロムドは?"],["wayne","本部の仕事が長引いてるみたいだよ"],["leo","あとで差し入れでも持っていくか"]],
      ],
      "romdo|tierra|wayne": [
        [["romdo","レオのやつ、また工房か"],["wayne","ふふ、あとで様子を見てくるよ"],["tierra","ごはん、取っておいてあげようね"]],
      ],
      "leo|romdo|tierra": [
        [["romdo","ウェインがいないと、食卓が静かだな"],["tierra","早く帰ってこないかな"],["leo","…あいつの飯が食いたい、とかじゃないからな"]],
      ],
    },
    quad: [
      [["wayne","今日もたくさん作ったよ"],["romdo","相変わらず量がおかしいだろ"],["tierra","私、おかわりする!"],["leo","…じゃあ俺も"]],
      [["romdo","そういや、来週は市が立つらしいぞ"],["tierra","えっ、行きたい!"],["wayne","じゃあみんなで行こうよ"],["leo","人混みか…まあ、付き合う"]],
    ],
  },
  special: {
    kanpai: { say:"乾杯!!", logAll:"🍻 4人そろって乾杯!今日もいい日だ", logSome:"🍻 今日は3人で乾杯" },
    nightSpecials: [
      { label:"レオの没頭デー", chance:0.3, absentee:"leo", stayAt:"workshop",
        morningLog:"レオの工房から、朝までカタカタと音がしていたらしい…",
        kanpaiLog:"🍻 3人で乾杯。(レオは工房にこもっている…)",
        actionText:"工房にこもって没頭中…", moodText:"集中モード(周りが見えていない)",
        soloLines:["この構造…いける、いけるぞ…!","あと少し、あと少しだけ…","…もう夜?さっき朝だった気がするんだけどな"],
        visits:[
          { visitor:"wayne", time:20.5, log:"ウェインが、工房にこもるレオへ差し入れを持って行った",
            lines:[["wayne","差し入れ。ちゃんと食べなよ、レオ"],["leo","わ、悪い…助かる"]] },
        ] },
    ],
  },
  events: [
    { id:"mystery_meat", chance:0.35, time:[19.4,21], where:"common", need:["wayne","romdo"], requireKanpai:true,
      lines:[["wayne","今日は特製・魔獣スジ肉の煮込みだよ!",0],["romdo","おい、この肉なんだ",8],["tierra","(…意外とおいしい)",16],["leo","俺はスープだけで…",24]],
      log:"ウェインが謎の魔獣肉料理をふるまった。ロムドが遠い目をしている…" },
    { id:"omoide_banashi", chance:0.25, time:[19.6,21], where:"common", need:["romdo","leo"], requireKanpai:true,
      lines:[["romdo","そういや、レオのガキの頃はなあ…",0],["leo","や、やめろって!その話は!",7],["tierra","えっ、聞きたい聞きたい!",14],["wayne","あはは、いいねえ",20]],
      log:"夜ごはんの席で、レオの子どもの頃の話が暴露されそうになった" },
    { id:"festival_yatai", chance:1, festivalOnly:true, time:[19.3,21], where:"plaza", needAny:3, requireKanpai:true,
      lines:[["tierra","屋台がいっぱいだよ!",0],["wayne","あっちの串焼き、おいしそうだね",7],["romdo","はぐれるなよ",14],["leo","(ひ、人混みだ…)",20]],
      log:"みんなで屋台めぐりをした" },
  ],
};

/* 関係性が深まると解放される会話 */
const REL_TALKS = {
  "leo|tierra": {
    s2: [[["tierra","レオの説明、最近わかるようになってきたよ"],["leo","ティエラの飲み込みが早いんだ"]]],
    s3: [[["leo","…この新作、最初にティエラに見せたくてさ"],["tierra","!うん、見せて見せて!"]]],
  },
  "leo|wayne": {
    s2: [[["wayne","はい、夜食。どうせ食べてないでしょ"],["leo","…なんでいつも分かるんだよ"],["wayne","長い付き合いになってきたからね"]]],
    s3: [[["leo","ウェインがいると、なんか安心するんだよな"],["wayne","ふふ、それ本人に言っちゃう?"],["leo","い、今のなし!"]]],
  },
  "leo|romdo": {
    s2: [[["romdo","レオ、今日は顔色いいな"],["leo","ロムドのおかげで生活リズムが…ちょっとだけ"]]],
    s3: [[["romdo","お前の魔導具に、俺の仕事は何度も助けられてる"],["leo","…!俺、もっとすごいの作るから"]]],
  },
  "tierra|wayne": {
    s2: [[["tierra","ウェインの料理、おばあちゃんの味に少し似てるんだ"],["wayne","それ、最高の褒め言葉だね"]]],
    s3: [[["wayne","ティエラは、もうすっかりファルダゴの子だね"],["tierra","えへへ、みんなのおかげだよ"]]],
  },
  "tierra|romdo": {
    s2: [[["romdo","困りごとはないか…って、もう聞き飽きたか"],["tierra","ううん。いつもありがとう、ロムド"]]],
    s3: [[["tierra","ロムドって、島のお兄ちゃんみたいだね"],["romdo","…悪くねえな、それも"]]],
  },
  "wayne|romdo": {
    s2: [[["romdo","昔のお前なら、もっと無茶してた"],["wayne","今は守りたいものが増えたからね"]]],
    s3: [[["wayne","ロムドとなら、どんな厄介ごとも何とかなる気がするよ"],["romdo","おう。任せとけ"]]],
  },
};
function relStage(pts){ return pts >= 7 ? 3 : pts >= 3 ? 2 : 1; }
function relStageLabel(pts){ return pts >= 7 ? "相棒" : pts >= 3 ? "気心知れた" : "なじみ"; }

/* 来客(モブ冒険者) */
const MOB_DEFS = [
  { name:"冒険者ガロ", hair:"#8a5a3a", lines:["遺跡島の帰りだ、腹が減った!","ここの煮込みは絶品なんだよな"] },
  { name:"魔導士ネル", hair:"#7a6ab5", lines:["ファルダゴの魔導具は質がいいのよね","杖の調整、頼もうかしら"] },
  { name:"剣士ダン",   hair:"#4a4a4a", lines:["ギルドに報告だ","今日の遺跡島は荒れてたな…"] },
  { name:"商人ポポ",   hair:"#c9a24a", lines:["装飾品を仕入れに来たよ","いい店だねえ"] },
  { name:"新米リコ",   hair:"#d97f8a", lines:["は、初めての遺跡島…!","装備ってどこで買えますか!?"] },
];
/* 島の顔なじみ(名前つきモブ) */
const NAMED_MOBS = [
  { name:"ハオシェン", hair:"#3F5D8A",
    lines:["僕、遺跡管理局のハオシェンです!","先輩みたいな職員になりたいんです","書類仕事、頑張ります!"],
    prefer:["bureau"],
    greet:{ wayne:{ mob:"先輩!巡回報告の確認、お願いします!",
                    reply:"はいはい。ハオシェンは今日も真面目だねえ",
                    log:"ハオシェンが、管理局のウェイン先輩を訪ねた" } } },
  { name:"ニノン", hair:"#B56A9F",
    lines:["連合の書類は、きっちりしないとね","この島、ほんとにいいところだなあ"],
    prefer:["guild","shop"],
    greet:{ romdo:{ mob:"ロムドさん、こちらの承認をお願いします",
                    reply:"おう、置いとけ。…相変わらず仕事が早えな",
                    log:"ニノンが、本部のロムドに書類を届けた" },
            tierra:{ mob:"ティエラ、新作の飾り、見せて!",
                     reply:"ニノン!いらっしゃい、こっちこっち!",
                     log:"ニノンが、ティエラの店に遊びに来た" } } },
];

/* ===================== 連作ストーリー ===================== */
const STORY_ARCS = [
  {
    id: "obaachan",
    title: "おばあちゃんの便り",
    chapters: [
      { title:"一通の手紙",
        morning:"📮 ティエラのもとに、おばあちゃんから手紙が届いた",
        scenes:[
          { time:19.5, where:"dinner", cast:["leo","tierra","wayne","romdo"],
            lines:[["tierra","おばあちゃん、少しずつ歩けるようになったんだって!",0],
                   ["wayne","よかったねえ。ほら、お祝いにおかわりどうぞ",8],
                   ["romdo","回復したら、一度この島に呼んでやれ",16],
                   ["leo","ばあちゃん譲りの商売上手、見てみたいな",24]],
            log:"みんなでおばあちゃんの回復を喜んだ" },
        ] },
      { title:"返事に添えるもの",
        morning:"ティエラは返事の手紙に、島の花の押し花を添えるらしい",
        moods:{ leo:"なんだかそわそわしている" },
        scenes:[
          { time:17.4, where:"shop", cast:["tierra","leo"],
            lines:[["leo","押し花を長持ちさせる魔導コーティング、試作してみた",0],
                   ["tierra","えっ、レオが?わざわざ?",8],
                   ["leo","ざ、材料が余ってただけだし!",16],
                   ["tierra","ふふ、ありがとう。おばあちゃん喜ぶよ",24]],
            log:"レオがティエラの押し花に、特製コーティングを施した" },
        ] },
      { title:"船出する手紙",
        morning:"⛵ ティエラの手紙が、朝いちばんの船で旅立っていった",
        scenes:[
          { time:19.5, where:"dinner", cast:["leo","tierra","wayne","romdo"],
            lines:[["tierra","手紙にね、『いい仲間ができたね』って書いてあったんだ",0],
                   ["wayne","ふふ、照れるね",8],
                   ["romdo","見る目のあるばあさんだ",16],
                   ["leo","…まあ、悪くない仲間だよな",24]],
            log:"ティエラの手紙の話で、夜がすこし温かくなった" },
        ] },
    ],
    completeLog:"📜 ものがたり『おばあちゃんの便り』おわり",
    relBonus:[["tierra","leo",2],["tierra","wayne",1],["tierra","romdo",1]],
  },
  {
    id: "maryuu",
    title: "魔龍の影",
    chapters: [
      { title:"港のざわめき",
        morning:"⚡ 港がざわついている。『遺跡島の奥で、大きな影を見た』と冒険者たちが話しているらしい",
        moods:{ wayne:"どこか上の空" },
        scenes:[
          { time:19.5, where:"dinner", cast:["leo","tierra","wayne","romdo"],
            lines:[["romdo","連合に報告が上がってる。遺跡島の奥で、でかい影を見たってな",0],
                   ["tierra","大きな影…?",8],
                   ["wayne","…そっか",16],
                   ["leo","(ウェイン、いつもの調子じゃない…)",24]],
            log:"『大きな影』の噂に、ウェインが静かになった" },
        ] },
      { title:"管理局は大忙し",
        morning:"遺跡管理局に冒険者が列を作っている。調査の申請が殺到しているようだ",
        moods:{ wayne:"何かを決めた顔をしている" },
        scenes:[
          { time:12.4, where:"bureau", cast:["wayne","romdo"],
            lines:[["romdo","調査隊は連合で編成する。お前が全部背負うことはねえ",0],
                   ["wayne","…ありがと。でもね、ロムド",8],
                   ["wayne","今度は、逃げたくないんだ",16],
                   ["romdo","…そうか。なら、最強の隊にしてやるよ",24]],
            log:"ロムドが管理局のウェインを訪ねた" },
        ] },
      { title:"夜の工房",
        morning:"レオが工房で何かを作り始めた。材料の注文がいつもの三倍らしい",
        moods:{ leo:"照れ隠しでぶっきらぼう" },
        scenes:[
          { time:20.4, where:"workshop", cast:["leo","wayne"],
            lines:[["leo","ウェイン、これ。魔獣避けの改良型…お守り、みたいなもんだけど",0],
                   ["wayne","…レオ",8],
                   ["leo","べ、別に心配とかじゃなくて!せ、性能テストだから!",16],
                   ["wayne","うん。大事に持っていくね",24]],
            log:"レオがウェインに、特製の魔導具を手渡した" },
        ] },
      { title:"出立の朝",
        morning:"⛵ 調査隊が遺跡島へ出発した。ウェインも同行している",
        expedition:true,
        scenes:[
          { time:19.6, where:"dinner", cast:["leo","tierra","romdo"],
            lines:[["tierra","ウェイン、大丈夫かな…",0],
                   ["romdo","あいつは強い。信じて待つのが俺らの仕事だ",8],
                   ["leo","…帰ったら、うまいもん食わせてやらないとな",16]],
            log:"3人は、ウェインの帰りを待ちながら夜ごはんを囲んだ" },
        ] },
      { title:"いつもより特別な乾杯",
        morning:"島に安堵の空気が流れている。管理局の報告書には『脅威なし』の判が押された",
        scenes:[
          { time:19.4, where:"dinner", cast:["leo","tierra","wayne","romdo"],
            lines:[["wayne","みんな、心配かけてごめんね。それと…ありがとう",0],
                   ["romdo","おかえり。それで十分だ",8],
                   ["tierra","今日はいっぱい食べてね!",16],
                   ["leo","乾杯の音頭は、ウェインな",24]],
            log:"今夜の乾杯は、いつもより少しだけ特別だった" },
        ] },
    ],
    completeLog:"📜 ものがたり『魔龍の影』おわり",
    relBonus:[["wayne","leo",2],["wayne","tierra",2],["wayne","romdo",2]],
  },
];
function arcById(id){ return STORY_ARCS.find(function(a){ return a.id === id; }); }

/* ===================== 遺跡島(遠征) ===================== */
const RUIN_WAYPOINTS = [
  { x:170, y:520 }, { x:330, y:420 }, { x:520, y:470 },
  { x:700, y:360 }, { x:520, y:230 }, { x:330, y:300 },
];
const RUIN_LINES = {
  wayne: ["この道、覚えてるな…","みんな、足元に気をつけて","(レオのお守り、あったかいな)"],
  wayne_sword: ["新しい剣、いい振り心地だ…!","よっ、素振り百回!","刃こぼれなし。いい買い物したなあ"],
  romdo: ["物資は…よし、来週分まで足りてるな","建築ギルドの連中、仕事が早え","キャンプの奴ら、ちゃんと食ってるか?"],
  leo: ["この紋様、持って帰りたい…!","素材の宝庫だ…!","(魔獣…出ないよな?な?)"],
  tierra: ["わあ、きれいな石がいっぱい!","おばあちゃんに話したいなあ","冒険者さんたち、たくましいね"],
  guard: ["静かだな…","壁の紋様が光ってる","気配はなし。順調だ","すごい遺跡…"],
  outing: ["いい天気で遠足日和!","祭壇の前で記念に一枚!","お弁当の時間はまだかな"],
  haoshen: ["先輩、僕がお守りします!","足手まといにはなりません!","メモメモ…勉強になります!"],
  ninon: ["現場チェック、行きましょう","数量、ぴったり合ってますね"],
};
const EXP_KIND_TEXT = {
  quest:"護衛のお仕事で遺跡島へ⛵", sword:"遺跡島で剣の試し斬り中⚔️",
  romdo_supply:"遺跡島で物資チェック中📦", romdo_build:"遺跡島で建設確認中🏗️",
  outing:"みんなで遺跡島へ遠足中🧺", story:"調査隊として遺跡島へ⛵",
};
const RUIN_FINDS = ["淡く光る石","古い魔導具の破片","謎の色のキノコ(たぶん食用)","欠けた石板のかけら","剣の柄に合う飾り石"];

/* 季節と天気 */
const SEASONS = ["春","夏","秋","冬"];
const SEASON_LEN = 6;
const WEATHER_EMOJI = { "晴れ":"☀️", "くもり":"☁️", "雨":"🌧️", "雪":"❄️" };
const SEASON_TINT = {
  "春":"rgba(255,190,215,0.07)", "夏":"rgba(255,238,140,0.07)",
  "秋":"rgba(226,140,70,0.10)",  "冬":"rgba(190,214,255,0.13)",
};
function seasonOf(day){ return SEASONS[Math.floor((day-1)/SEASON_LEN) % 4]; }
function seasonDayOf(day){ return ((day-1) % SEASON_LEN) + 1; }
function rollWeather(season, rng){
  const r = rng();
  if (season === "冬"){ if (r < 0.22) return "雪"; if (r < 0.5) return "くもり"; return "晴れ"; }
  if (season === "春"){ if (r < 0.25) return "雨"; if (r < 0.5) return "くもり"; return "晴れ"; }
  if (season === "夏"){ if (r < 0.12) return "雨"; if (r < 0.32) return "くもり"; return "晴れ"; }
  if (r < 0.30) return "雨"; if (r < 0.60) return "くもり"; return "晴れ";
}

/* ===================== 年中行事カレンダー ===================== */
const CAL_EVENTS = [
  { season:"春", day:2, id:"hanami", label:"🌸 お花見の日",
    gather:[{ from:12, to:13.4, where:"plaza" }],
    scenes:[{ time:12.3, where:"plaza", cast:["leo","tierra","wayne","romdo"],
      lines:[["tierra","広場の花、満開だよ!",0],["wayne","お花見弁当、たくさん作ってきたよ",7],
             ["romdo","春だなあ",14],["leo","花粉が魔導具に…いや、きれいだな",21]],
      log:"🌸 みんなで広場のお花見をした" }] },
  { season:"夏", day:3, id:"umi", label:"🌊 海の日", forceWeather:"晴れ",
    gather:[{ from:15, to:17.6, where:"port" }],
    scenes:[{ time:15.3, where:"port", cast:["leo","tierra","wayne","romdo"],
      lines:[["wayne","夏の海だ!飛びこむよー!",0],["tierra","冷たくて気持ちいい!",7],
             ["romdo","レオ、お前も来い",14],["leo","お、俺は見学で…うわっ!?",21]],
      log:"🌊 海の日!みんなで港から海に飛びこんだ(レオは落とされた)" }] },
  { season:"秋", day:3, id:"ichi", label:"🍇 収穫市", mobBoost:true,
    scenes:[{ time:10.5, where:"shop", cast:["tierra"],
      lines:[["tierra","収穫市の日は、お店も大にぎわい!",0]],
      log:"🍇 収穫市の日。露店と冒険者で島がにぎわっている" }] },
  { season:"冬", day:2, id:"nabe", label:"🍲 鍋の夜",
    kanpaiLog:"🍻 湯気の向こうで乾杯!冬の鍋は最高だ",
    scenes:[{ time:19.4, where:"dinner", cast:["leo","tierra","wayne","romdo"],
      lines:[["wayne","今夜は特製・冬の大鍋だよ!",0],["romdo","この肉は…聞かねえでおくか",7],
             ["tierra","あったまるね〜",14],["leo","締めの雑炊は俺が仕切る",21]],
      log:"🍲 鍋の夜。大鍋を囲んで、締めの雑炊まで完走した" }] },
];
const DEFAULT_BIRTHDAYS = { leo:{s:"春",d:4}, tierra:{s:"夏",d:5}, wayne:{s:"秋",d:2}, romdo:{s:"冬",d:4} };
const BIRTHDAY_WISH = {
  wayne:"特製ケーキ、焼いてきたよ!{name}、おめでとう!",
  romdo:"おう、{name}。また一つ大人になったな",
  tierra:"{name}、お誕生日おめでとう!!",
  leo:"お、おめでとう。プレゼントは新作魔導具でいいか?",
};
const BIRTHDAY_REPLY = {
  leo:"祝われるの、慣れないな…でも、嬉しい",
  tierra:"えへへ、みんなありがとう!",
  wayne:"ありがとう!今日は俺の好きな料理づくしだよ",
  romdo:"…悪くねえ夜だ。ありがとよ",
};

/* ===================== 小さなヘルパ ===================== */
function pk2(a, b){ return [a, b].sort().join("|"); }
function pickOf(arr){ return arr[Math.floor(Math.random()*arr.length)]; }
function shuffleArr(arr){
  for (let i = arr.length-1; i > 0; i--){
    const j = Math.floor(Math.random()*(i+1));
    const t = arr[i]; arr[i] = arr[j]; arr[j] = t;
  }
  return arr;
}
function combosOf(arr, k){
  const res = [];
  (function rec(start, cur){
    if (cur.length === k){ res.push(cur.slice()); return; }
    for (let i = start; i < arr.length; i++){ cur.push(arr[i]); rec(i+1, cur); cur.pop(); }
  })(0, []);
  return res;
}
function pointIn(loc, pad){
  const p = pad || 20;
  return { x: loc.x + p + Math.random()*(loc.w - p*2), y: loc.y + p + Math.random()*(loc.h - p*2) };
}
function insideIndoor(x, y){
  for (const k in LOCS){
    const L = LOCS[k];
    if (L.indoor && x >= L.x && x <= L.x+L.w && y >= L.y && y <= L.y+L.h) return true;
  }
  return false;
}
function whereIsXY(x, y){
  for (const k in LOCS){
    const L = LOCS[k];
    if (x >= L.x && x <= L.x+L.w && y >= L.y && y <= L.y+L.h) return k;
  }
  return "plaza";
}

/* =========================================================
   ゲームエンジン(純JS・Reactから独立)
   hooks: { log(entry), digest(entry), relChange(rels), storyChange(story),
            tick(snapshot), getSelected(), reduceMotion,
            canAI(), generateTalk(ctx) -> Promise<lines> }
   ========================================================= */
function createEngine(canvas, hooks){
  const ctx = canvas.getContext("2d");
  const reduceMotion = !!hooks.reduceMotion;
  const MIN_PER_SEC = 3;

  const chars = CHARS_DEF.map(function(def){
    const hp = pointIn(LOCS[def.home]);
    return Object.assign({}, def, {
      x:hp.x, y:hp.y, tx:hp.x, ty:hp.y,
      st:"idle", locKey:def.home, locKeyTarget:null,
      away:false,
      action:"のんびりしている", bubble:null, lastWords:"…",
      soloCd:0, talkCd:0, idleTimer:0,
      forced:null, forcedUntil:null, deliver:false, deliverAt:null, deliverLines:null,
    });
  });
  function byId(id){ return chars.find(function(c){ return c.id === id; }); }

  const state = {
    day:1, min:6*60, speed:1, paused:false,
    season:"春", weather:"晴れ", festival:false,
    kanpaiDone:false, digestDone:false,
    specialToday:null, visitsDone:[],
    eventDone:{}, eventToday:{},
    talk:null, particles:[], mobs:[],
    rels:{},
    dayNotes:[], dayPairCounts:{}, dayVisitors:0, dayKanpai:"",
    fireworkAt:0,
    aiCd:0,
    story:{ activeId:null, chapter:0, done:[], moods:{} },
    scenes:[],          // 今日の演出シーン(ストーリー章+暦イベント+誕生日)
    calEvent:null, birthdayToday:[], kanpaiLogOverride:"",
    birthdays: JSON.parse(JSON.stringify(DEFAULT_BIRTHDAYS)),
    exp:null,           // 遠征 {members, kind, departH, returnH, phase, found, party, wpIdx}
    view:"island",      // "island" | "ruins"
  };
  const lineQueue = [];

  /* ---- ログと絵日記 ---- */
  function stampStr(){
    const h = Math.floor(state.min/60)%24, m = Math.floor(state.min%60);
    return state.day + "日目 " + String(h).padStart(2,"0") + ":" + String(m).padStart(2,"0");
  }
  function addLog(text){ hooks.log({ t: stampStr(), text: text }); }
  function addNote(text){ state.dayNotes.push(text); addLog(text); }

  function absMin(){ return (state.day-1)*1440 + state.min; }
  function hourNow(){ return (state.min/60) % 24; }
  function phaseName(h){
    if (h < 6) return "深夜";
    if (h < 10) return "朝";
    if (h < 16) return "昼";
    if (h < 19) return "夕方";
    return "夜";
  }
  function dinnerSpot(){ return state.festival ? "plaza" : "common"; }
  function resolveWhere(w){ return w === "dinner" ? dinnerSpot() : w; }
  function rainy(){ return state.weather === "雨" || state.weather === "雪"; }

  /* ---- ストーリー ---- */
  function emitStory(){
    hooks.storyChange({ activeId: state.story.activeId, chapter: state.story.chapter, done: state.story.done.slice() });
  }
  function applyChapterMorning(){
    const arc = arcById(state.story.activeId);
    if (!arc) return;
    const ch = arc.chapters[state.story.chapter];
    if (!ch) return;
    if (ch.morning) addNote(ch.morning);
    state.story.moods = ch.moods || {};
    (ch.scenes || []).forEach(function(s){
      state.scenes.push({ time:s.time, where:s.where, cast:s.cast.slice(), lines:s.lines, log:s.log, stage:0 });
    });
    if (ch.expedition){
      state.specialToday = null;
      startExpedition("story", 9, 21.3, ["wayne"]);
    }
    emitStory();
  }
  function finishArc(){
    const arc = arcById(state.story.activeId);
    if (!arc) return;
    if (state.story.done.indexOf(arc.id) < 0) state.story.done.push(arc.id);
    if (arc.completeLog) addNote(arc.completeLog);
    (arc.relBonus || []).forEach(function(b){
      const key = pk2(b[0], b[1]);
      state.rels[key] = (state.rels[key] || 0) + b[2];
    });
    hooks.relChange(state.rels);
    state.story.activeId = null;
    state.story.chapter = 0;
    state.story.moods = {};
    emitStory();
  }
  function updateScenes(){
    const h = hourNow();
    state.scenes.forEach(function(s){
      if (s.stage === 2) return;
      const where = resolveWhere(s.where);
      if (!LOCS[where]) { s.stage = 2; return; }
      if (s.stage === 0 && h >= s.time){
        s.stage = 1;
        s.cast.forEach(function(id){
          const c = byId(id);
          if (!c || c.away) return;
          c.forced = where;
          c.forcedUntil = absMin() + 55;
        });
      }
      if (s.stage === 1){
        const present = s.cast.filter(function(id){
          const c = byId(id);
          return c && !c.away && c.locKey === where && c.st !== "move";
        });
        const needed = s.cast.filter(function(id){ const c = byId(id); return c && !c.away; });
        if (present.length >= needed.length || h >= s.time + 0.7){
          s.stage = 2;
          (s.lines || []).forEach(function(ln){
            const c = byId(ln[0]);
            if (!c || c.away) return;
            queueLine(c, ln[1], ln[2] || 0);
          });
          if (s.log) addNote(s.log);
          if (s.sfx && hooks.sfx) hooks.sfx(s.sfx);
        }
      }
    });
  }

  /* ---- 遠征 ---- */
  const EXP_OFFS = [[0,0],[-32,16],[32,16],[-58,30],[58,30],[-84,44],[84,44]];
  function ruinLinesFor(id, kind){
    if (kind === "outing") return RUIN_LINES.outing.concat(RUIN_LINES[id] || []);
    if (id === "wayne" && kind === "sword") return RUIN_LINES.wayne_sword;
    return RUIN_LINES[id] || RUIN_LINES.guard;
  }
  function startExpedition(kind, departH, returnH, members){
    members = (members && members.length ? members : ["wayne"]).filter(function(id, i, a){ return a.indexOf(id) === i; });
    const party = members.map(function(id, i){
      const d = CHARS_DEF.find(function(c){ return c.id === id; });
      return { def:{ name:d.name, hair:d.hair, skin:d.skin, outfit:d.outfit, id:d.id },
               x:RUIN_WAYPOINTS[0].x + EXP_OFFS[i][0], y:RUIN_WAYPOINTS[0].y + EXP_OFFS[i][1],
               lines: ruinLinesFor(id, kind), bubble:null, bubbleCd:0 };
    });
    function pushMob(def, lines){
      const i = party.length;
      party.push({ def:{ name:def.name, hair:def.hair, skin:"#F5DCC0", outfit:"#8F8577" },
                   x:RUIN_WAYPOINTS[0].x + EXP_OFFS[i % EXP_OFFS.length][0],
                   y:RUIN_WAYPOINTS[0].y + EXP_OFFS[i % EXP_OFFS.length][1],
                   lines: lines, bubble:null, bubbleCd:0 });
    }
    if (kind === "quest" || kind === "story"){
      if (Math.random() < 0.4) pushMob(NAMED_MOBS[0], RUIN_LINES.haoshen);
      shuffleArr(MOB_DEFS.slice()).slice(0, 2).forEach(function(g){ pushMob(g, RUIN_LINES.guard); });
    }
    if ((kind === "romdo_supply" || kind === "romdo_build") && Math.random() < 0.5){
      pushMob(NAMED_MOBS[1], RUIN_LINES.ninon);
    }
    state.exp = { members:members, kind:kind, departH:departH, returnH:returnH,
                  phase:"scheduled", found:null, wpIdx:0, party:party };
  }
  function expDepartLog(exp){
    const names = exp.members.map(function(id){ return byId(id).name; });
    const extra = exp.members.length > 1 ? "。" + names.slice(1).join("と") + "も同行" : "";
    if (exp.kind === "story") return "⛵ 調査隊が遺跡島へ出発。ウェインも同行している。帰りは夜になりそうだ";
    if (exp.kind === "quest") return "⛵ ウェインは護衛依頼で遺跡島へ。夕方には戻る予定" + extra;
    if (exp.kind === "sword") return "⚔️ ウェインは買ったばかりの剣の試し斬りに遺跡島へ(趣味)" + extra;
    if (exp.kind === "romdo_supply") return "📦 ロムドは冒険者キャンプの物資供給の確認で遺跡島へ" + extra;
    if (exp.kind === "romdo_build") return "🏗️ ロムドは新しい詰所の建設確認で遺跡島へ(建築ギルドと調整)" + extra;
    if (exp.kind === "outing") return "🧺 今日はみんなで遺跡島へ遠足!島はお留守番モード";
    return "⛵ 遠征隊が遺跡島へ出発した";
  }
  function expDeliverLines(exp){
    if (exp.kind === "story") return [
      ["wayne","ただいま!…って、みんな起きて待っててくれたの?"],
      ["tierra","おかえりなさい!!"],
      ["romdo","おう、無事で何よりだ"],
      ["leo","おかえり…!で、何があったんだ!?"],
    ];
    if (exp.kind === "sword") return [
      ["wayne","ただいま!新しい剣、最高の振り心地だったよ"],
      ["leo","素材と重心バランスを教えろ!今すぐ!"],
      ["romdo","相変わらず物騒な趣味してんな…"],
      ["tierra","おかえり!けがはない?"],
    ];
    if (exp.kind === "romdo_supply") return [
      ["romdo","ただいま。キャンプの物資、来週分まで確認済みだ"],
      ["wayne","お疲れさま。はい、あつあつのまかない"],
      ["tierra","ロムドおかえり!"],
      ["leo","キャンプの魔導ランプ、調子どうだった?"],
    ];
    if (exp.kind === "romdo_build") return [
      ["romdo","新しい詰所、来月には建つぞ"],
      ["leo","魔導配線の設計は俺に任せろ"],
      ["wayne","完成したら、みんなで見学に行こうよ"],
      ["tierra","楽しみだね!"],
    ];
    if (exp.kind === "outing") return [
      ["tierra","今日、楽しかったね〜!"],
      ["wayne","お弁当も完食だよ"],
      ["leo","祭壇のルーンの拓本、大収穫だった…!"],
      ["romdo","全員はぐれず帰宅。上出来だ"],
    ];
    return [
      ["wayne","ただいま!遺跡島のお土産だよ"],
      ["leo","!!見せて見せて…じゃなくて、見せろ!"],
      ["tierra","わあ、きれい…!"],
      ["romdo","土産話も聞かせろよ"],
    ];
  }
  function expReturnLog(exp){
    const leader = byId(exp.members[0]);
    if (exp.kind === "story") return "⚓ 夜、調査隊が帰ってきた。魔龍の姿はなく、遺跡の奥で見つかったのは古い巣の跡だけだったという";
    if (exp.kind === "sword") return "⚓ ウェインが上機嫌で帰ってきた。剣の切れ味は上々らしい。お土産は「" + exp.found + "」";
    if (exp.kind === "romdo_supply" || exp.kind === "romdo_build") return "⚓ ロムドが仕事を済ませて帰ってきた。お土産は「" + exp.found + "」";
    if (exp.kind === "outing") return "⚓ 遠足組が帰ってきた。今日いちばんの見つけものは「" + exp.found + "」";
    return "⚓ " + leader.name + "が遺跡島から戻った。お土産は「" + exp.found + "」";
  }
  function updateExpedition(dtMin){
    const exp = state.exp;
    if (!exp) return;
    const h = hourNow();
    if (exp.phase === "scheduled" && h >= exp.departH){
      exp.phase = "away";
      exp.members.forEach(function(id){
        const c = byId(id);
        c.away = true; c.bubble = null; c.st = "idle";
      });
      addNote(expDepartLog(exp));
    }
    if (exp.phase === "away"){
      const leader = exp.party[0];
      const wp = RUIN_WAYPOINTS[exp.wpIdx];
      const sp = 14 * dtMin;
      const dx = wp.x - leader.x, dy = wp.y - leader.y;
      const d = Math.hypot(dx, dy);
      if (d <= sp || d < 2){ exp.wpIdx = (exp.wpIdx + 1) % RUIN_WAYPOINTS.length; }
      else { leader.x += dx/d*sp; leader.y += dy/d*sp; }
      exp.party.forEach(function(u, i){
        if (i === 0) return;
        const off = EXP_OFFS[i % EXP_OFFS.length];
        const tx = leader.x + off[0], ty = leader.y + off[1];
        const ddx = tx - u.x, ddy = ty - u.y;
        const dd = Math.hypot(ddx, ddy);
        if (dd > 2){ u.x += ddx/dd*Math.min(sp*1.15, dd); u.y += ddy/dd*Math.min(sp*1.15, dd); }
      });
      exp.party.forEach(function(u){
        if (u.bubbleCd < absMin() && Math.random() < 0.018*dtMin){
          u.bubble = { text: pickOf(u.lines), until: absMin() + 6 };
          u.bubbleCd = absMin() + 55;
        }
        if (u.bubble && absMin() > u.bubble.until) u.bubble = null;
      });
      if (!exp.found && h >= exp.departH + 2 && Math.random() < 0.01*dtMin){
        exp.found = pickOf(RUIN_FINDS);
        addLog("✨ 遠征隊が「" + exp.found + "」を見つけたらしい");
      }
      if (h >= exp.returnH){
        exp.phase = "returned";
        if (!exp.found) exp.found = pickOf(RUIN_FINDS);
        exp.members.forEach(function(id, i){
          const c = byId(id);
          c.away = false;
          c.x = LOCS.port.x + 90 + i*26; c.y = 600;
          c.st = "idle"; c.idleTimer = 0;
          c.forced = dinnerSpot();
          c.forcedUntil = absMin() + 90;
        });
        const leaderC = byId(exp.members[0]);
        leaderC.deliver = true;
        leaderC.deliverAt = dinnerSpot();
        leaderC.deliverLines = expDeliverLines(exp);
        addNote(expReturnLog(exp));
        state.view = "island";
      }
    }
  }

  /* ---- 一日のはじまり ---- */
  function rollDay(){
    state.kanpaiDone = false;
    state.digestDone = false;
    state.visitsDone = [];
    state.specialToday = null;
    state.eventDone = {};
    state.eventToday = {};
    state.dayNotes = [];
    state.dayPairCounts = {};
    state.dayVisitors = 0;
    state.dayKanpai = "";
    state.exp = null;
    state.view = "island";
    state.scenes = [];
    state.kanpaiLogOverride = "";
    state.story.moods = {};
    state.season = seasonOf(state.day);
    state.festival = seasonDayOf(state.day) === SEASON_LEN;
    state.weather = state.festival ? "晴れ" : rollWeather(state.season, Math.random);
    // 暦イベントと誕生日
    state.calEvent = state.festival ? null : (CAL_EVENTS.find(function(e){
      return e.season === state.season && e.day === seasonDayOf(state.day);
    }) || null);
    if (state.calEvent && state.calEvent.forceWeather) state.weather = state.calEvent.forceWeather;
    state.birthdayToday = chars.filter(function(c){
      const b = state.birthdays[c.id];
      return b && b.s === state.season && b.d === seasonDayOf(state.day);
    }).map(function(c){ return c.id; });
    // ストーリー開始の抽選
    if (!state.story.activeId && !state.festival && state.day >= 5 && Math.random() < 0.2){
      const candidates = STORY_ARCS.filter(function(a){ return state.story.done.indexOf(a.id) < 0; });
      if (candidates.length){
        state.story.activeId = pickOf(candidates).id;
        state.story.chapter = 0;
        emitStory();
      }
    }
    const storyExpToday = (function(){
      const arc = arcById(state.story.activeId);
      return arc && arc.chapters[state.story.chapter] && arc.chapters[state.story.chapter].expedition;
    })();
    const quietDay = !state.festival && !storyExpToday && !state.calEvent && !state.birthdayToday.length;
    if (quietDay){
      for (const nsp of SCENARIO.special.nightSpecials){
        if (Math.random() < (nsp.chance == null ? 0 : nsp.chance)){ state.specialToday = nsp; break; }
      }
      // 遠征のバリエーション(特別デー・進行中のストーリーとは重ならない)
      if (!state.specialToday && !state.story.activeId && state.day >= 4){
        const companion = function(base){
          if (Math.random() < 0.3) base.push(pickOf(["leo","tierra"]));
          return base;
        };
        const r = Math.random();
        if (r < 0.06) startExpedition("quest", 9, 19, ["wayne"]);
        else if (r < 0.11) startExpedition("sword", 10, 17.5, companion(["wayne"]));
        else if (r < 0.17) startExpedition(Math.random() < 0.5 ? "romdo_supply" : "romdo_build", 9.5, 18.5, companion(["romdo"]));
        else if (r < 0.21 && state.weather === "晴れ") startExpedition("outing", 9.5, 18, ["wayne","romdo","leo","tierra"]);
      }
    }
    SCENARIO.events.forEach(function(ev){
      if (!ev || !ev.id) return;
      state.eventToday[ev.id] = Math.random() < (ev.chance == null ? 1 : ev.chance);
    });
  }
  function setupCalendarDay(){
    if (state.calEvent){
      addNote(state.calEvent.label + "。島の暦の特別な日だ");
      (state.calEvent.scenes || []).forEach(function(s){
        state.scenes.push({ time:s.time, where:s.where, cast:s.cast.slice(), lines:s.lines, log:s.log, stage:0 });
      });
      if (state.calEvent.kanpaiLog) state.kanpaiLogOverride = state.calEvent.kanpaiLog;
    }
    state.birthdayToday.forEach(function(bid){
      const bc = byId(bid);
      addNote("🎂 今日は" + bc.name + "の誕生日!");
      const lines = [];
      let dly = 0;
      chars.forEach(function(o){
        if (o.id === bid) return;
        lines.push([o.id, (BIRTHDAY_WISH[o.id] || "おめでとう!").split("{name}").join(bc.name), dly]);
        dly += 7;
      });
      lines.push([bid, BIRTHDAY_REPLY[bid] || "ありがとう!", dly]);
      state.scenes.push({ time:19.4, where:"dinner", cast:chars.map(function(c){ return c.id; }),
        lines:lines, log:"🎂 " + bc.name + "の誕生日会!ささやかだけど、あったかい夜", sfx:"birthday", stage:0 });
      state.kanpaiLogOverride = "🍻 " + bc.name + "の誕生日を祝って、乾杯!";
    });
  }
  function newDay(){
    state.day++;
    if (hooks.dayChange) hooks.dayChange(state.day);
    // ストーリーの章を進める
    if (state.story.activeId){
      state.story.chapter++;
      const arc = arcById(state.story.activeId);
      if (arc && state.story.chapter >= arc.chapters.length){
        finishArc();
      }
    }
    rollDay();
    if (state.story.activeId) applyChapterMorning();
    setupCalendarDay();
    if (state.specialToday && state.specialToday.morningLog) addNote(state.specialToday.morningLog);
    if (state.festival) addNote("🎆 今日は" + state.season + "の祭りの日!夜は広場に集まるらしい");
    else if (state.weather === "雨") addLog("🌧️ 今日は雨。島がしっとりしている");
    else if (state.weather === "雪") addLog("❄️ 今日は雪。島がうっすら白い");
    addLog("☀️ " + state.day + "日目のファルダゴ(" + state.season + ")");
  }

  /* ---- スケジュール ---- */
  function desiredLoc(c, h){
    if (c.forced) return c.forced;
    const nsp = state.specialToday;
    const isAbs = nsp && c.id === nsp.absentee && LOCS[nsp.stayAt];
    if (h < 6 || h >= 22){
      if (isAbs && h >= 22) return nsp.stayAt;
      return c.home;
    }
    if (h < 8)  return c.home;
    if (state.calEvent && state.calEvent.gather){
      for (const g of state.calEvent.gather){
        if (h >= g.from && h < g.to) return g.where;
      }
    }
    if (h < 12) return c.work;
    if (h < 13){
      if (rainy()) return "diner";
      return (Math.random() < 0.6 ? "diner" : "plaza");
    }
    if (h < 17) return c.work;
    if (h < 19){
      if (rainy()) return pickOf(["diner","shop","guild","common"]);
      return pickOf(["plaza","port","shop","diner"]);
    }
    if (isAbs) return nsp.stayAt;
    return dinnerSpot();
  }
  function actionText(c){
    const h = hourNow();
    const nsp = state.specialToday;
    if (c.away) return (state.exp && EXP_KIND_TEXT[state.exp.kind]) || "遺跡島へ遠征中⛵";
    if (c.st === "sleep") return "すやすや眠っている";
    if (c.st === "talk") return "おしゃべり中";
    if (c.st === "move") return LOCS[c.locKeyTarget] ? LOCS[c.locKeyTarget].name + "へ向かっている" : "歩いている";
    if (nsp && c.id === nsp.absentee && c.locKey === nsp.stayAt && h >= 19)
      return nsp.actionText || (LOCS[nsp.stayAt].name + "にこもっている…");
    if (c.locKey === c.work && h >= 8 && h < 17) return LOCS[c.work].name + "でお仕事中";
    if (c.locKey === dinnerSpot() && h >= 19) return state.festival ? "お祭りを満喫中" : "みんなと夜ごはん";
    if (c.locKey === "plaza") return "広場でひとやすみ";
    if (c.locKey === "port") return "港で海を眺めている";
    if (c.locKey === "diner" && h >= 12 && h < 13) return "お昼ごはん";
    return LOCS[c.locKey] ? LOCS[c.locKey].name + "で過ごしている" : "ぶらぶらしている";
  }
  function moodText(c){
    const h = hourNow();
    const nsp = state.specialToday;
    if (c.away) return "遠征に集中している";
    if (state.story.moods[c.id]) return state.story.moods[c.id];
    if (c.st === "sleep") return "すやすや…";
    if (nsp && c.id === nsp.absentee) return nsp.moodText || "何かに夢中(周りが見えていない)";
    if (state.festival && h >= 19) return "お祭り気分ではしゃいでいる";
    if (h >= 19 && c.locKey === dinnerSpot()) return "おなかも心も満たされている";
    if (c.locKey === c.work && h >= 8 && h < 17) return c.id === "romdo" ? "仕事モード" : "はりきり中";
    if (rainy()) return "雨音を聞きながら、まったり";
    return "ごきげん";
  }

  /* ---- 吹き出し ---- */
  function say(c, text, durMin){
    c.bubble = { text: text, until: absMin() + (durMin || 6) };
    c.lastWords = text;
  }
  function queueLine(c, text, delayMin){
    lineQueue.push({ c: c, text: text, at: absMin() + delayMin });
  }
  function stepQueue(){
    for (let i = lineQueue.length-1; i >= 0; i--){
      if (absMin() >= lineQueue[i].at){
        say(lineQueue[i].c, lineQueue[i].text, 8);
        lineQueue.splice(i, 1);
      }
    }
  }

  /* ---- 会話(固定+AI生成) ---- */
  function pairPool(aId, bId){
    const key = pk2(aId, bId);
    const base = SCENARIO.talks.pair[key] || [];
    const stage = relStage(state.rels[key] || 0);
    const extra = REL_TALKS[key] || {};
    let pool = base.slice();
    if (stage >= 2 && Array.isArray(extra.s2)) pool = pool.concat(extra.s2);
    if (stage >= 3 && Array.isArray(extra.s3)) pool = pool.concat(extra.s3);
    return pool;
  }
  function pickFixedScript(group){
    if (group.length >= 4 && SCENARIO.talks.quad.length){
      return { script: pickOf(SCENARIO.talks.quad), members: group.slice(0, 4) };
    }
    if (group.length >= 3){
      const trios = shuffleArr(combosOf(group, 3));
      for (const t of trios){
        const arr = SCENARIO.talks.trio[t.map(function(c){ return c.id; }).sort().join("|")];
        if (arr && arr.length) return { script: pickOf(arr), members: t };
      }
    }
    const pairs = shuffleArr(combosOf(group, 2));
    for (const p of pairs){
      if (Math.hypot(p[0].x-p[1].x, p[0].y-p[1].y) > 78) continue;
      const pool = pairPool(p[0].id, p[1].id);
      if (pool.length) return { script: pickOf(pool), members: p };
    }
    return null;
  }
  function buildTalkContext(members){
    const relInfo = combosOf(members, 2).map(function(p){
      const key = pk2(p[0].id, p[1].id);
      return p[0].name + "と" + p[1].name + ": " + relStageLabel(state.rels[key] || 0);
    });
    return {
      members: members.map(function(c){ return { id:c.id, name:c.name, persona:c.persona, style:AI_STYLE[c.id] || "" }; }),
      place: LOCS[members[0].locKey] ? LOCS[members[0].locKey].name : "島のどこか",
      phase: phaseName(hourNow()),
      season: state.season,
      weather: state.weather,
      festival: state.festival,
      special: state.specialToday ? state.specialToday.label : "",
      story: (function(){ const a = arcById(state.story.activeId); return a ? a.title + " 第" + (state.story.chapter+1) + "章のさなか" : ""; })(),
      recent: state.dayNotes.slice(-3),
      rels: relInfo,
    };
  }
  function tryConversation(){
    if (state.talk) return;
    const now = absMin();
    const free = chars.filter(function(c){ return c.st === "idle" && !c.away && c.talkCd <= now; });
    if (free.length < 2) return;
    let group = [];
    free.forEach(function(seed){
      const g = free.filter(function(c){ return Math.hypot(c.x-seed.x, c.y-seed.y) <= 85; });
      if (g.length > group.length) group = g;
    });
    if (group.length < 2 || Math.random() < 0.45) return;

    // ✨ AI生成会話(2人・3人・4人すべてで発生)
    if (hooks.canAI && hooks.canAI() && hooks.generateTalk && now >= state.aiCd && Math.random() < 0.6){
      state.aiCd = now + 50;
      const members = group.slice(0, 4);
      const token = {};
      state.talk = { members: members, script: null, idx: 0, nextAt: 0, pending: true, token: token,
                     started: now, startedReal: Date.now(), ai: true };
      members.forEach(function(c){ c.st = "talk"; });
      hooks.generateTalk(buildTalkContext(members)).then(function(lines){
        if (state.talk && state.talk.token === token && state.talk.pending){
          state.talk.script = lines;
          state.talk.pending = false;
          state.talk.nextAt = absMin();
        }
      }).catch(function(){
        if (state.talk && state.talk.token === token && state.talk.pending){
          const fb = pickFixedScript(members);
          state.talk.script = fb ? fb.script : [];
          state.talk.pending = false;
          state.talk.ai = false;
          state.talk.nextAt = absMin();
        }
      });
      return;
    }

    const fixed = pickFixedScript(group);
    if (!fixed) return;
    state.talk = { members: fixed.members, script: fixed.script, idx: 0, nextAt: now, pending: false, ai: false };
    fixed.members.forEach(function(c){ c.st = "talk"; });
  }
  function bumpRelations(members){
    combosOf(members, 2).forEach(function(p){
      const key = pk2(p[0].id, p[1].id);
      const before = relStage(state.rels[key] || 0);
      state.rels[key] = (state.rels[key] || 0) + 1;
      state.dayPairCounts[key] = (state.dayPairCounts[key] || 0) + 1;
      const after = relStage(state.rels[key]);
      if (after > before){
        const names = key.split("|").map(function(id){ return byId(id).name; }).join("と");
        if (after === 2) addNote("💛 " + names + "、前よりも気心が知れてきたみたい");
        if (after === 3) addNote("💛 " + names + "は、もうすっかり相棒だ");
      }
    });
    hooks.relChange(state.rels);
  }
  function stepConversation(){
    const t = state.talk;
    if (!t) return;
    if (t.pending){
      // 待ち時間は「実時間」で判定(再生速度や回線の速さに左右されないように)
      if (Date.now() - (t.startedReal || 0) > 12000){
        const fb = pickFixedScript(t.members);
        t.script = fb ? fb.script : [];
        t.pending = false;
        t.ai = false;
        t.nextAt = absMin();
      }
      return;
    }
    if (absMin() < t.nextAt) return;
    if (t.idx >= t.script.length){
      t.members.forEach(function(c){ c.st = "idle"; c.talkCd = absMin() + 90; });
      if (t.script.length) bumpRelations(t.members);
      if (t.spoken && t.spoken.length && hooks.talkLog){
        const h = Math.floor(state.min/60)%24, m = Math.floor(state.min%60);
        hooks.talkLog({
          id: "t" + state.day + "-" + Date.now() + "-" + Math.floor(Math.random()*1000),
          day: state.day,
          time: String(h).padStart(2,"0") + ":" + String(m).padStart(2,"0"),
          place: LOCS[t.members[0].locKey] ? LOCS[t.members[0].locKey].name : "島のどこか",
          ai: !!t.ai,
          lines: t.spoken.slice(),
        });
      }
      state.talk = null;
      return;
    }
    const line = t.script[t.idx];
    const speaker = byId(line[0]);
    if (speaker && t.members.indexOf(speaker) >= 0){
      say(speaker, line[1], 7);
      (t.spoken = t.spoken || []).push([speaker.id, speaker.name, line[1]]);
    }
    t.idx++;
    t.nextAt = absMin() + 7;
  }

  /* ---- 夜のイベント ---- */
  function checkEvents(){
    const h = hourNow();
    const nsp = state.specialToday;
    const spot = dinnerSpot();

    if (!state.kanpaiDone && h >= 19 && h < 21){
      const gathered = chars.filter(function(c){ return !c.away && c.locKey === spot && c.st !== "move"; });
      const expected = chars.filter(function(c){
        if (c.away) return false;
        if (nsp && c.id === nsp.absentee){
          const a = byId(nsp.absentee);
          if (a && a.locKey !== spot) return false;
        }
        return true;
      }).length;
      if (expected >= 2 && gathered.length >= expected){
        state.kanpaiDone = true;
        gathered.forEach(function(c){ say(c, SCENARIO.special.kanpai.say, 8); });
        const L = LOCS[spot];
        spawnBurst(L.x + L.w/2, L.y + L.h/2, "#E4B54C");
        if (hooks.sfx) hooks.sfx("kanpai");
        if (state.kanpaiLogOverride){
          state.dayKanpai = state.kanpaiLogOverride;
          addLog(state.kanpaiLogOverride);
        } else if (state.festival){
          state.dayKanpai = "🎆 祭りの夜、広場でにぎやかに乾杯した";
          addNote("🎆 祭りの夜、広場で乾杯!");
        } else if (gathered.length === 4){
          state.dayKanpai = "夜はみんなで乾杯🍻";
          addLog(SCENARIO.special.kanpai.logAll);
        } else {
          state.dayKanpai = "今日は" + gathered.length + "人で乾杯。全員そろう日が待ち遠しい";
          addLog((nsp && nsp.kanpaiLog) || SCENARIO.special.kanpai.logSome);
        }
      }
    }

    runScenarioEvents(h);
    updateScenes();

    if (nsp && LOCS[nsp.stayAt]){
      nsp.visits.forEach(function(visit, i){
        if (state.visitsDone[i]) return;
        if (h < (visit.time == null ? 20.5 : visit.time)) return;
        state.visitsDone[i] = true;
        const v = byId(visit.visitor);
        if (!v || v.id === nsp.absentee || v.away) return;
        v.forced = nsp.stayAt;
        v.deliver = true;
        v.deliverAt = nsp.stayAt;
        v.deliverLines = visit.lines || [];
        if (visit.log) addNote(visit.log);
      });
    }

    if (state.festival && h >= 19.5 && h < 21.5 && absMin() >= state.fireworkAt){
      state.fireworkAt = absMin() + 18 + Math.random()*14;
      const fx = 200 + Math.random()*560;
      const fy = 60 + Math.random()*150;
      spawnBurst(fx, fy, pickOf(["#FF8A7A","#7AD1FF","#FFE07A","#B9FF9E","#E9A6FF"]));
      if (hooks.sfx) hooks.sfx("firework");
    }

    if (!state.digestDone && h >= 21.8){
      state.digestDone = true;
      hooks.digest(buildDigest());
    }
  }
  function runScenarioEvents(h){
    SCENARIO.events.forEach(function(ev){
      if (!ev || !ev.id || !ev.where || !LOCS[ev.where]) return;
      if (ev.festivalOnly && !state.festival) return;
      if (state.eventDone[ev.id]) return;
      if (!state.eventToday[ev.id]) return;
      const t = Array.isArray(ev.time) ? ev.time : [0, 24];
      if (h < t[0] || h >= t[1]) return;
      if (ev.requireKanpai && !state.kanpaiDone) return;
      const here = chars.filter(function(c){ return !c.away && c.locKey === ev.where && c.st !== "move"; });
      if (Array.isArray(ev.need)){
        if (!ev.need.every(function(id){ return here.some(function(c){ return c.id === id; }); })) return;
      } else if (ev.needAny){
        if (here.length < ev.needAny) return;
      } else {
        if (here.length === 0) return;
      }
      state.eventDone[ev.id] = true;
      (ev.lines || []).forEach(function(ln){
        const c = byId(ln[0]);
        if (!c || c.locKey !== ev.where) return;
        queueLine(c, ln[1], ln[2] || 0);
      });
      if (ev.log) addNote(ev.log);
    });
  }
  function buildDigest(){
    const lines = [];
    if (state.festival) lines.push("🎆 " + state.season + "の祭りの夜!広場は屋台と人でいっぱいだった。");
    if (state.weather === "晴れ") lines.push("今日は雲ひとつない晴れ。" + state.season + "の風が気持ちいい一日。");
    if (state.weather === "くもり") lines.push("今日はくもり空。おだやかな一日だった。");
    if (state.weather === "雨") lines.push("今日は雨。みんなどこか屋内でのんびり過ごした。");
    if (state.weather === "雪") lines.push("今日は雪!島がうっすら白くなった。");
    if (state.specialToday) lines.push("「" + (state.specialToday.label || "特別な日") + "」だった。");
    if (state.calEvent) lines.push(state.calEvent.label + "だった。");
    state.birthdayToday.forEach(function(bid){
      lines.push("🎂 " + byId(bid).name + "の誕生日をみんなで祝った。");
    });
    if (state.exp && state.exp.phase === "returned"){
      const names = state.exp.members.map(function(id){ return byId(id).name; }).join("と");
      lines.push("⛵ " + names + "は遺跡島へ。お土産は「" + state.exp.found + "」だった。");
    }
    state.dayNotes.forEach(function(n){ if (lines.indexOf(n) < 0) lines.push(n); });
    let topKey = null, topN = 0;
    for (const k in state.dayPairCounts){
      if (state.dayPairCounts[k] > topN){ topN = state.dayPairCounts[k]; topKey = k; }
    }
    if (topKey){
      const names = topKey.split("|").map(function(id){ return byId(id).name; }).join("と");
      lines.push("今日いちばんおしゃべりしていたのは、" + names + "。");
    }
    if (state.dayVisitors > 0) lines.push("島に立ち寄った冒険者: " + state.dayVisitors + "組。");
    if (state.dayKanpai) lines.push(state.dayKanpai);
    const arc = arcById(state.story.activeId);
    return {
      id: "d" + state.day + "-" + Date.now() + "-" + Math.floor(Math.random()*1000),
      day: state.day, season: state.season,
      weather: state.weather, festival: state.festival,
      story: arc ? (arc.title + " 第" + (state.story.chapter+1) + "章") : "",
      lines: lines.slice(0, 8),
    };
  }

  /* ---- 来客(モブ冒険者) ---- */
  function spawnMob(dest, stayMin, def){
    def = def || pickOf(MOB_DEFS);
    const start = { x: LOCS.port.x + 40 + Math.random()*150, y: 620 + Math.random()*30 };
    const p = pointIn(LOCS[dest]);
    state.mobs.push({
      def: def, x: start.x, y: start.y, tx: p.x, ty: p.y,
      st: "move", dest: dest, until: 0, stay: stayMin,
      bubble: null, bubbleCd: 0, greeted: false,
    });
    state.dayVisitors++;
  }
  function pickVisitor(){
    // 25%で島の顔なじみ(同名がいなければ)
    if (Math.random() < 0.25){
      const cands = NAMED_MOBS.filter(function(n){
        return !state.mobs.some(function(m){ return m.def.name === n.name; });
      });
      if (cands.length) return pickOf(cands);
    }
    return pickOf(MOB_DEFS);
  }
  function updateMobs(dtMin){
    const h = hourNow();
    const boost = state.calEvent && state.calEvent.mobBoost;
    const mobCap = boost ? 5 : 3;
    if (h >= 9 && h < 18 && state.mobs.length < mobCap){
      const chance = (rainy() ? 0.002 : 0.006) * (boost ? 3 : 1) * dtMin;
      if (Math.random() < chance){
        const def = pickVisitor();
        let dest;
        if (def.prefer) dest = pickOf(def.prefer);
        else if (boost) dest = pickOf(["shop","plaza","shop","plaza","diner"]);
        else dest = rainy() ? "diner" : pickOf(["diner","diner","shop","guild","bureau","plaza"]);
        spawnMob(dest, 60 + Math.random()*60, def);
        if (Math.random() < 0.5) addLog("⚓ " + def.name + "が島に立ち寄った");
      }
    }
    if (state.festival && h >= 18.4 && h < 19 && state.mobs.length < 6){
      if (Math.random() < 0.05 * dtMin) spawnMob("plaza", 180);
    }
    for (let i = state.mobs.length-1; i >= 0; i--){
      const m = state.mobs[i];
      const sp = 24 * dtMin;
      const dx = m.tx - m.x, dy = m.ty - m.y;
      const d = Math.hypot(dx, dy);
      if (m.st === "move"){
        if (d <= sp || d < 2){
          m.x = m.tx; m.y = m.ty;
          m.st = "stay";
          m.until = absMin() + m.stay;
          // 顔なじみは、その場にいるキャラへ挨拶
          if (m.def.greet && !m.greeted){
            for (const cid in m.def.greet){
              const c = byId(cid);
              const g = m.def.greet[cid];
              if (c && !c.away && c.locKey === m.dest){
                m.greeted = true;
                m.bubble = { text: g.mob, until: absMin() + 7 };
                m.bubbleCd = absMin() + 50;
                queueLine(c, g.reply, 7);
                if (g.log && Math.random() < 0.7) addLog("🤝 " + g.log);
                break;
              }
            }
          }
        } else { m.x += dx/d*sp; m.y += dy/d*sp; }
      } else if (m.st === "stay"){
        if (m.bubbleCd < absMin() && Math.random() < 0.02*dtMin + 0.004){
          m.bubble = { text: pickOf(m.def.lines), until: absMin() + 6 };
          m.bubbleCd = absMin() + 60;
        }
        if (absMin() >= m.until || (!state.festival && hourNow() >= 21)){
          m.st = "leave";
          m.tx = LOCS.port.x + 60 + Math.random()*120; m.ty = 630;
        }
      } else if (m.st === "leave"){
        if (d <= sp || d < 2){ state.mobs.splice(i, 1); continue; }
        m.x += dx/d*sp; m.y += dy/d*sp;
      }
      if (m.bubble && absMin() > m.bubble.until) m.bubble = null;
    }
  }

  /* ---- キャラの更新 ---- */
  function moveToward(c, tx, ty, dtMin){
    const sp = 26 * dtMin;
    const dx = tx - c.x, dy = ty - c.y;
    const d = Math.hypot(dx, dy);
    if (d <= sp || d < 2){ c.x = tx; c.y = ty; return true; }
    c.x += dx/d*sp; c.y += dy/d*sp;
    return false;
  }
  function updateChar(c, dtMin){
    if (c.away) return;
    const h = hourNow();
    const sleepTime = (h < 6 || h >= 23);
    if (sleepTime && c.st !== "talk"){
      const homeL = LOCS[c.home];
      const bed = homeL.bed || { x: homeL.x + homeL.w/2, y: homeL.y + homeL.h/2 };
      if (Math.hypot(c.x-bed.x, c.y-bed.y) > 8){
        moveToward(c, bed.x, bed.y, dtMin);
        c.st = "move"; c.locKeyTarget = c.home;
        c.locKey = whereIsXY(c.x, c.y);
        return;
      }
      c.st = "sleep"; c.locKey = c.home; c.bubble = null;
      return;
    }
    if (c.st === "sleep") c.st = "idle";
    if (c.st === "talk") return;

    if (c.st === "idle"){
      c.idleTimer -= dtMin;
      if (c.idleTimer <= 0){
        const want = desiredLoc(c, h);
        if (want !== c.locKey){
          const p = pointIn(LOCS[want]);
          c.tx = p.x; c.ty = p.y; c.st = "move"; c.locKeyTarget = want;
        } else {
          if (Math.random() < 0.5){
            const p = pointIn(LOCS[c.locKey]);
            c.tx = p.x; c.ty = p.y; c.st = "move"; c.locKeyTarget = c.locKey;
          }
          c.idleTimer = 14 + Math.random()*20;
        }
        if (c.soloCd < absMin() && Math.random() < 0.5){
          const nsp = state.specialToday;
          const pool = (nsp && c.id === nsp.absentee && c.locKey === nsp.stayAt && h >= 19 && nsp.soloLines.length) ? nsp.soloLines
                     : (c.locKey === c.work && h >= 8 && h < 17) ? SCENARIO.charLines[c.id].work
                     : (c.locKey === dinnerSpot() && h >= 19) ? SCENARIO.charLines[c.id].dinner
                     : SCENARIO.charLines[c.id].idle;
          if (pool.length){
            say(c, pickOf(pool), 6);
            c.soloCd = absMin() + 35 + Math.random()*40;
          }
        }
      }
    }
    if (c.st === "move"){
      const arrived = moveToward(c, c.tx, c.ty, dtMin);
      c.locKey = whereIsXY(c.x, c.y);
      if (arrived){
        c.st = "idle";
        c.locKey = c.locKeyTarget || whereIsXY(c.x, c.y);
        c.idleTimer = 10 + Math.random()*18;
        if (c.deliver && c.deliverAt && c.locKey === c.deliverAt){
          c.deliver = false;
          const dl = c.deliverLines || [];
          c.deliverLines = null; c.deliverAt = null;
          dl.forEach(function(ln, i){
            const sp = byId(ln[0]);
            if (!sp || sp.away) return;
            if (i === 0) say(sp, ln[1], 8);
            else queueLine(sp, ln[1], 9*i);
          });
          c.idleTimer = 30;
          c.forcedUntil = absMin() + 35;
        }
      }
    }
    if (c.forced && c.forcedUntil && absMin() > c.forcedUntil){
      c.forced = null; c.forcedUntil = null;
    }
  }

  /* ---- パーティクル ---- */
  function spawnBurst(x, y, col){
    if (reduceMotion) return;
    for (let i = 0; i < 26; i++){
      state.particles.push({
        x:x, y:y,
        vx:(Math.random()-0.5)*3.4, vy:-Math.random()*3.4-0.4,
        life:1, col: Math.random() < 0.4 ? "#FFF3D0" : col,
      });
    }
  }

  /* ---- 描画(共通) ---- */
  function rr(x, y, w, h, r){
    ctx.beginPath();
    ctx.moveTo(x+r, y);
    ctx.arcTo(x+w, y, x+w, y+h, r);
    ctx.arcTo(x+w, y+h, x, y+h, r);
    ctx.arcTo(x, y+h, x, y, r);
    ctx.arcTo(x, y, x+w, y, r);
    ctx.closePath();
  }
  function label(text, x, y, dark){
    ctx.font = "700 15px 'Zen Maru Gothic', sans-serif";
    ctx.textAlign = "center";
    ctx.lineWidth = 4;
    ctx.strokeStyle = dark ? "rgba(30,38,32,.8)" : "rgba(253,246,230,.9)";
    ctx.strokeText(text, x, y);
    ctx.fillStyle = dark ? "#D8E2C8" : "#6B5333";
    ctx.fillText(text, x, y);
  }
  function palm(x, y){
    ctx.strokeStyle = "#96703F"; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(x, y+22); ctx.quadraticCurveTo(x+4, y, x+8, y-14); ctx.stroke();
    ctx.fillStyle = state.season === "冬" ? "#5F7A45" : "#6F8A45";
    for (let a = 0; a < 5; a++){
      ctx.beginPath();
      ctx.ellipse(x+8+Math.cos(a*1.25)*15, y-14+Math.sin(a*1.25)*9, 15, 6, a*1.25, 0, 7);
      ctx.fill();
    }
  }
  let waveT = 0;
  function drawBody(x, y, def, small, sleeping, outdoor){
    const s = small ? 0.82 : 1;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.fillStyle = "rgba(90,60,20,.18)";
    ctx.beginPath(); ctx.ellipse(0, 3, 13, 5, 0, 0, 7); ctx.fill();
    ctx.fillStyle = def.outfit;
    rr(-9, -22, 18, 22, 7); ctx.fill();
    ctx.fillStyle = def.skin;
    ctx.beginPath(); ctx.arc(0, -32, 11.5, 0, 7); ctx.fill();
    if (def.id === "romdo" && outdoor){
      ctx.fillStyle = def.wrap;
      ctx.beginPath(); ctx.arc(0, -34, 11.8, Math.PI*0.95, Math.PI*2.05); ctx.fill();
      ctx.fillRect(-11.8, -36, 23.6, 6);
      ctx.fillStyle = "#5C6B49";
      rr(6, -32, 5, 14, 2); ctx.fill();
    } else {
      ctx.fillStyle = def.hair;
      ctx.beginPath(); ctx.arc(0, -34, 11.8, Math.PI*0.92, Math.PI*2.08); ctx.fill();
      if (def.id === "leo"){
        ctx.beginPath();
        ctx.moveTo(-11,-38); ctx.lineTo(-6,-47); ctx.lineTo(-2,-39);
        ctx.lineTo(2,-48); ctx.lineTo(6,-39); ctx.lineTo(11,-45); ctx.lineTo(11,-36);
        ctx.closePath(); ctx.fill();
      }
      if (def.id === "tierra"){
        ctx.beginPath(); ctx.arc(-11, -26, 5.6, 0, 7); ctx.fill();
        ctx.beginPath(); ctx.arc(11, -26, 5.6, 0, 7); ctx.fill();
        ctx.fillStyle = "#8A5A2B";
        ctx.fillRect(-12, -28, 3, 3); ctx.fillRect(9, -28, 3, 3);
      }
      if (def.id === "wayne"){
        ctx.fillStyle = "#A9724A";
        ctx.beginPath(); ctx.arc(0, -40, 6.5, Math.PI, Math.PI*2); ctx.fill();
        ctx.strokeStyle = "#2A2A2A"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(5,-40); ctx.lineTo(10,-38); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(5,-37); ctx.lineTo(10,-35); ctx.stroke();
      }
    }
    if (sleeping){
      ctx.strokeStyle = "#5A4632"; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(-6,-31); ctx.lineTo(-2,-31); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(2,-31); ctx.lineTo(6,-31); ctx.stroke();
    } else {
      ctx.fillStyle = def.eye || "#5A4632";
      ctx.beginPath(); ctx.arc(-4.4, -31, 2, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(4.4, -31, 2, 0, 7); ctx.fill();
    }
    ctx.restore();
  }
  function nameTag(text, x, y, dark){
    ctx.font = "700 11px 'Zen Maru Gothic', sans-serif";
    ctx.textAlign = "center";
    ctx.lineWidth = 3;
    ctx.strokeStyle = dark ? "rgba(30,38,32,.75)" : "rgba(253,246,230,.85)";
    ctx.strokeText(text, x, y);
    ctx.fillStyle = dark ? "#E4ECD4" : "#4A3A28";
    ctx.fillText(text, x, y);
  }
  function drawBubbleFor(o){
    if (!o.bubble) return;
    if (absMin() > o.bubble.until){ o.bubble = null; return; }
    const text = o.bubble.text;
    ctx.font = "700 13px 'Zen Maru Gothic', sans-serif";
    const maxW = 176;
    const lines = [];
    let cur = "";
    for (const ch of text){
      if (ctx.measureText(cur + ch).width > maxW){ lines.push(cur); cur = ch; }
      else cur += ch;
    }
    if (cur) lines.push(cur);
    const bw = Math.min(maxW, Math.max.apply(null, lines.map(function(s){ return ctx.measureText(s).width; }))) + 20;
    const bh = lines.length*18 + 12;
    let bx = o.x - bw/2, by = o.y - 52 - bh;
    bx = Math.max(4, Math.min(W-bw-4, bx));
    by = Math.max(4, by);
    ctx.fillStyle = "rgba(255,255,255,.96)";
    ctx.strokeStyle = "#D8C49A"; ctx.lineWidth = 2;
    rr(bx, by, bw, bh, 10); ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(o.x-5, by+bh); ctx.lineTo(o.x+5, by+bh); ctx.lineTo(o.x, by+bh+7);
    ctx.closePath(); ctx.fillStyle = "rgba(255,255,255,.96)"; ctx.fill();
    ctx.fillStyle = "#3A2E25"; ctx.textAlign = "left";
    lines.forEach(function(s, i){ ctx.fillText(s, bx+10, by+20+i*18); });
  }

  /* ---- 描画(ファルダゴ島) ---- */
  function drawIsland(){
    ctx.fillStyle = state.weather === "雪" ? "#EFE7D8" : "#EAD8AC";
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "rgba(201,151,90,.10)";
    for (let gy = 0; gy < H-90; gy += 34){
      for (let gx = (gy/34)%2 ? 17 : 0; gx < W; gx += 34){
        rr(gx+2, gy+2, 30, 30, 8); ctx.fill();
      }
    }
    ctx.fillStyle = "#F0DFAF"; ctx.fillRect(0, 556, W, 40);
    ctx.fillStyle = state.weather === "雨" ? "#39899C" : "#3E9DB0";
    ctx.fillRect(0, 590, W, H-590);
    ctx.fillStyle = "#5FB6C6";
    const wOff = reduceMotion ? 0 : Math.sin(waveT/900)*8;
    for (let i = 0; i < 6; i++){
      rr(40 + i*170 + wOff, 606 + (i%2)*22, 90, 6, 3); ctx.fill();
    }
    ctx.fillStyle = "#B98D5A";
    ctx.fillRect(LOCS.port.x+70, 566, 90, 90);
    ctx.strokeStyle = "#96703F"; ctx.lineWidth = 2;
    for (let i = 1; i < 5; i++){
      ctx.beginPath(); ctx.moveTo(LOCS.port.x+70, 566+i*18); ctx.lineTo(LOCS.port.x+160, 566+i*18); ctx.stroke();
    }
    label("港", LOCS.port.x+115, 552);
    const P = LOCS.plaza;
    ctx.fillStyle = "#F1E1B8"; rr(P.x, P.y, P.w, P.h, 26); ctx.fill();
    ctx.strokeStyle = "#D9C08C"; ctx.lineWidth = 3; ctx.stroke();
    const fx = P.x+P.w/2, fy = P.y+P.h/2;
    ctx.fillStyle = "#CFC2A2"; ctx.beginPath(); ctx.arc(fx, fy, 34, 0, 7); ctx.fill();
    ctx.fillStyle = "#6FBECD"; ctx.beginPath(); ctx.arc(fx, fy, 26, 0, 7); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,.8)"; ctx.lineWidth = 2;
    const rp = reduceMotion ? 14 : 10 + (waveT/220)%14;
    ctx.beginPath(); ctx.arc(fx, fy, rp, 0, 7); ctx.stroke();
    label("広場", fx, P.y+18);
    if (state.festival){
      const stalls = [[P.x+30, P.y+30], [P.x+P.w-70, P.y+30], [P.x+30, P.y+P.h-52], [P.x+P.w-70, P.y+P.h-52]];
      stalls.forEach(function(s, i){
        ctx.fillStyle = "#B98D5A"; rr(s[0], s[1]+10, 40, 22, 4); ctx.fill();
        for (let j = 0; j < 4; j++){
          ctx.fillStyle = (i+j)%2 ? "#C96F4A" : "#FDF6E6";
          ctx.fillRect(s[0]-2+j*11, s[1], 11, 9);
        }
      });
    }
    for (const k in LOCS){
      const L = LOCS[k];
      if (!L.indoor) continue;
      ctx.fillStyle = L.floor; rr(L.x, L.y, L.w, L.h, 12); ctx.fill();
      ctx.strokeStyle = L.wall; ctx.lineWidth = 5; ctx.stroke();
      ctx.strokeStyle = L.floor; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(L.x+L.w/2-16, L.y+L.h); ctx.lineTo(L.x+L.w/2+16, L.y+L.h); ctx.stroke();
      for (let i = 0; i < 4; i++){
        ctx.fillStyle = i%2 ? "#C96F4A" : "#F6E7C8";
        ctx.fillRect(L.x+L.w/2-24+i*12, L.y+L.h-3, 12, 8);
      }
      if (L.bed){
        ctx.fillStyle = "#FFF7E6"; rr(L.bed.x-14, L.bed.y-10, 28, 22, 5); ctx.fill();
        ctx.fillStyle = "#D98A6A"; rr(L.bed.x-14, L.bed.y-10, 28, 8, 4); ctx.fill();
      }
      label(L.name, L.x + L.w/2, L.y - 8);
    }
    const C = LOCS.common;
    ctx.fillStyle = "#C89B62"; rr(C.x+50, C.y+56, C.w-100, 34, 8); ctx.fill();
    ctx.strokeStyle = "#A87C45"; ctx.lineWidth = 2; ctx.stroke();
    palm(292, 214); palm(672, 214); palm(80, 540); palm(880, 540);

    const drawables = [];
    state.mobs.forEach(function(m){ drawables.push({ y:m.y, kind:"mob", o:m }); });
    chars.forEach(function(c){ if (!c.away) drawables.push({ y:c.y, kind:"char", o:c }); });
    drawables.sort(function(a, b){ return a.y - b.y; });
    const selId = hooks.getSelected();
    drawables.forEach(function(d){
      if (d.kind === "mob"){
        drawBody(d.o.x, d.o.y, { id:"mob", hair:d.o.def.hair, skin:"#F5DCC0", outfit:"#8F8577" }, true, false, true);
        nameTag(d.o.def.name, d.o.x, d.o.y+14, false);
      } else {
        const c = d.o;
        if (selId === c.id){
          ctx.strokeStyle = "#C96F4A"; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.ellipse(c.x, c.y+3, 18, 8, 0, 0, 7); ctx.stroke();
        }
        drawBody(c.x, c.y, c, false, c.st === "sleep", !insideIndoor(c.x, c.y));
        if (c.st === "sleep"){
          ctx.font = "700 12px 'Zen Maru Gothic', sans-serif";
          ctx.fillStyle = "#7A6A58"; ctx.textAlign = "left";
          ctx.fillText("z z", c.x+12, c.y-42);
        }
        nameTag(c.name, c.x, c.y+16, false);
      }
    });

    for (let i = state.particles.length-1; i >= 0; i--){
      const p = state.particles[i];
      p.x += p.vx; p.y += p.vy; p.vy += 0.06; p.life -= 0.016;
      if (p.life <= 0){ state.particles.splice(i, 1); continue; }
      ctx.globalAlpha = Math.max(p.life, 0);
      ctx.fillStyle = p.col;
      ctx.beginPath(); ctx.arc(p.x, p.y, 3.4, 0, 7); ctx.fill();
      ctx.globalAlpha = 1;
    }

    ctx.fillStyle = SEASON_TINT[state.season];
    ctx.fillRect(0, 0, W, H);
    if (state.weather === "くもり"){
      ctx.fillStyle = "rgba(110,120,130,.10)"; ctx.fillRect(0, 0, W, H);
    }
    if (state.weather === "雨"){
      ctx.fillStyle = "rgba(90,110,140,.14)"; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = "rgba(140,175,210,.4)"; ctx.lineWidth = 1.4;
      const off = reduceMotion ? 0 : (waveT/2) % 40;
      for (let i = 0; i < 50; i++){
        const rx = (i*97 + off*3) % W;
        const ry = ((i*211 + off*14) % (H+40)) - 20;
        ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx-4, ry+14); ctx.stroke();
      }
    }
    if (state.weather === "雪"){
      ctx.fillStyle = "rgba(220,230,245,.14)"; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = "rgba(255,255,255,.85)";
      const off = reduceMotion ? 0 : (waveT/18) % 200;
      for (let i = 0; i < 44; i++){
        const sx = (i*131 + Math.sin((i+waveT/900))*20) % W;
        const sy = ((i*173 + off*4) % (H+30)) - 15;
        ctx.beginPath(); ctx.arc((sx+W)%W, sy, 2.2, 0, 7); ctx.fill();
      }
    }
    const h = hourNow();
    let tint = null;
    if (h < 5) tint = "rgba(30,42,80,.44)";
    else if (h < 7) tint = "rgba(255,160,90,.14)";
    else if (h >= 21) tint = "rgba(30,42,80,.42)";
    else if (h >= 18) tint = "rgba(255,140,70,.18)";
    if (tint){
      ctx.fillStyle = tint; ctx.fillRect(0, 0, W, H);
      if (h >= 20 || h < 5){
        ctx.fillStyle = "rgba(255,214,130,.5)";
        for (const k in LOCS){
          const L = LOCS[k];
          if (!L.indoor) continue;
          ctx.beginPath(); ctx.arc(L.x+L.w/2, L.y+L.h/2, 46, 0, 7); ctx.fill();
        }
      }
      if (state.festival && h >= 18){
        ctx.fillStyle = "rgba(255,190,110,.35)";
        for (let i = 0; i < 6; i++){
          ctx.beginPath();
          ctx.arc(P.x + 40 + i*(P.w-80)/5, P.y + 8, 20, 0, 7);
          ctx.fill();
        }
      }
    }
    state.mobs.forEach(function(m){ drawBubbleFor(m); });
    chars.slice().sort(function(a, b){ return a.y-b.y; }).forEach(function(c){ if (!c.away) drawBubbleFor(c); });
  }

  /* ---- 描画(遺跡島) ---- */
  function drawRuins(){
    ctx.fillStyle = "#5E6B55";
    ctx.fillRect(0, 0, W, H);
    // 苔むした地面のむら
    ctx.fillStyle = "rgba(70,86,62,.5)";
    for (let i = 0; i < 30; i++){
      const gx = (i*167) % W, gy = (i*211) % H;
      ctx.beginPath(); ctx.ellipse(gx, gy, 40, 18, 0, 0, 7); ctx.fill();
    }
    // 石畳の道
    ctx.fillStyle = "rgba(150,150,140,.35)";
    for (let i = 0; i < RUIN_WAYPOINTS.length; i++){
      const a = RUIN_WAYPOINTS[i], b = RUIN_WAYPOINTS[(i+1)%RUIN_WAYPOINTS.length];
      const steps = 8;
      for (let s = 0; s < steps; s++){
        const sx = a.x + (b.x-a.x)*s/steps, sy = a.y + (b.y-a.y)*s/steps;
        rr(sx-10, sy-6, 20, 12, 4); ctx.fill();
      }
    }
    // 崩れた柱と祭壇
    const pillars = [[220,300],[420,180],[640,250],[760,440],[300,480]];
    pillars.forEach(function(p, i){
      ctx.fillStyle = "#8B9186";
      rr(p[0]-12, p[1]-60+(i%2)*18, 24, 60-(i%2)*18, 5); ctx.fill();
      ctx.fillStyle = "#767C72";
      rr(p[0]-16, p[1]-4, 32, 10, 4); ctx.fill();
    });
    // 祭壇(中央上)
    ctx.fillStyle = "#7D8577";
    ctx.beginPath(); ctx.arc(520, 200, 42, 0, 7); ctx.fill();
    const glow = reduceMotion ? 0.35 : 0.25 + 0.15*Math.sin(waveT/500);
    ctx.fillStyle = "rgba(120,220,210," + glow + ")";
    ctx.beginPath(); ctx.arc(520, 200, 26, 0, 7); ctx.fill();
    // 光るルーン
    ctx.fillStyle = "rgba(140,230,220,.7)";
    for (let i = 0; i < 12; i++){
      const rx = (i*263) % W, ry = (i*331) % (H-120) + 60;
      const rGlow = reduceMotion ? 2 : 1.6 + Math.sin(waveT/400 + i)*0.8;
      ctx.beginPath(); ctx.arc(rx, ry, Math.max(1, rGlow), 0, 7); ctx.fill();
    }
    label("遺跡島・調査ルート", W/2, 30, true);
    // 遠征隊
    if (state.exp && state.exp.phase === "away"){
      const party = state.exp.party.slice().sort(function(a, b){ return a.y - b.y; });
      party.forEach(function(u){
        drawBody(u.x, u.y, Object.assign({}, u.def), u.def.id !== "wayne", false, true);
        nameTag(u.def.name, u.x, u.y+14, true);
      });
      party.forEach(function(u){ drawBubbleFor(u); });
    }
    // 霧
    ctx.fillStyle = "rgba(220,230,225,.10)";
    const drift = reduceMotion ? 0 : (waveT/40) % (W+300);
    for (let i = 0; i < 5; i++){
      ctx.beginPath();
      ctx.ellipse(((i*260 + drift) % (W+300)) - 150, 120 + i*110, 190, 46, 0, 0, 7);
      ctx.fill();
    }
    ctx.fillStyle = "rgba(24,34,30,.25)";
    ctx.fillRect(0, 0, W, H);
  }

  function draw(){
    if (state.view === "ruins" && state.exp && state.exp.phase === "away") drawRuins();
    else drawIsland();
  }

  /* ---- メインループ ---- */
  let last = 0;
  let uiTimer = 1;
  function frame(now){
    if (!last) last = now;
    const dtSec = Math.min((now - last)/1000, 0.1);
    last = now;
    waveT = now;
    if (!state.paused){
      const dtMin = dtSec * MIN_PER_SEC * state.speed;
      const before = Math.floor(state.min);
      state.min += dtMin;
      if (state.min >= 1440){ state.min -= 1440; newDay(); }
      chars.forEach(function(c){ updateChar(c, dtMin); });
      updateMobs(dtMin);
      updateExpedition(dtMin);
      if (Math.floor(state.min) !== before){
        tryConversation();
        checkEvents();
      }
      stepConversation();
      stepQueue();
    }
    draw();
    uiTimer += dtSec;
    if (uiTimer > 0.5){
      uiTimer = 0;
      const h = Math.floor(state.min/60), m = Math.floor(state.min%60);
      const arc = arcById(state.story.activeId);
      hooks.tick({
        day: state.day,
        clock: String(h).padStart(2,"0") + ":" + String(m).padStart(2,"0"),
        phase: phaseName(hourNow()),
        season: state.season,
        seasonDay: seasonDayOf(state.day),
        weather: state.weather,
        festival: state.festival,
        expAway: !!(state.exp && state.exp.phase === "away"),
        view: state.view,
        calLabel: state.calEvent ? state.calEvent.label
          : (state.birthdayToday.length
              ? "🎂 " + state.birthdayToday.map(function(id){ return byId(id).name; }).join("・") + "の誕生日"
              : ""),
        storyChip: arc ? (arc.title + " 第" + (state.story.chapter+1) + "章") : "",
        chips: chars.map(function(c){
          return { id: c.id, name: c.name, hair: c.hair, st: c.st === "sleep" ? "😴 おやすみ中" : actionText(c) };
        }),
      });
    }
  }

  /* ---- 外部インターフェース ---- */
  function describe(id){
    const c = byId(id);
    if (!c) return null;
    const others = chars.filter(function(o){ return o.id !== id; }).map(function(o){
      const pts = state.rels[pk2(id, o.id)] || 0;
      return { id: o.id, name: o.name, hair: o.hair, pts: pts, stage: relStageLabel(pts), pct: Math.min(100, Math.round(pts/7*100)) };
    });
    return {
      id: c.id, name: c.name, meta: c.meta, persona: c.persona,
      now: actionText(c), mood: moodText(c), last: c.lastWords,
      rels: others,
    };
  }
  function pick(x, y){
    if (state.view === "ruins") return null;
    let hit = null, best = 34;
    chars.forEach(function(c){
      if (c.away) return;
      const d = Math.hypot(c.x-x, c.y-(y+24));
      if (d < best){ best = d; hit = c.id; }
    });
    return hit;
  }

  rollDay();
  setupCalendarDay();
  addLog("☀️ 1日目のファルダゴ(" + state.season + ")。潮の香りと、にぎやかな朝");
  if (state.festival) addNote("🎆 今日は" + state.season + "の祭りの日!");

  return {
    frame: frame,
    pick: pick,
    describe: describe,
    setPaused: function(v){ state.paused = v; },
    setSpeed: function(v){ state.speed = v; },
    setView: function(v){ state.view = v; },
    setRels: function(r){ if (r && typeof r === "object") state.rels = r; },
    setBirthdays: function(b){
      if (!b || typeof b !== "object") return;
      for (const id in state.birthdays){
        if (b[id] && SEASONS.indexOf(b[id].s) >= 0 && b[id].d >= 1 && b[id].d <= SEASON_LEN){
          state.birthdays[id] = { s: b[id].s, d: b[id].d };
        }
      }
    },
    getBirthdays: function(){ return JSON.parse(JSON.stringify(state.birthdays)); },
    getDay: function(){ return state.day; },
    startFromDay: function(day){
      const d = Math.max(1, Math.floor(day) || 1);
      state.day = d;
      state.min = 6*60;
      state.talk = null;
      lineQueue.length = 0;
      state.particles = [];
      state.mobs = [];
      chars.forEach(function(c){
        const p = pointIn(LOCS[c.home]);
        c.x = p.x; c.y = p.y; c.tx = p.x; c.ty = p.y;
        c.st = "idle"; c.locKey = c.home; c.locKeyTarget = null;
        c.away = false; c.bubble = null; c.lastWords = "…";
        c.soloCd = 0; c.talkCd = 0; c.idleTimer = 0;
        c.forced = null; c.forcedUntil = null;
        c.deliver = false; c.deliverAt = null; c.deliverLines = null;
      });
      rollDay();
      if (state.story.activeId) applyChapterMorning();
      setupCalendarDay();
      addLog("☀️ " + state.day + "日目のファルダゴ(" + state.season + ")。今日も島は元気です");
    },
    resetAll: function(){
      state.rels = {};
      state.story = { activeId:null, chapter:0, done:[], moods:{} };
      state.birthdays = JSON.parse(JSON.stringify(DEFAULT_BIRTHDAYS));
      state.exp = null;
      state.view = "island";
      emitStory();
      hooks.relChange(state.rels);
      this.startFromDay(1);
    },
    setStory: function(s){
      if (!s || typeof s !== "object") return;
      if (Array.isArray(s.done)) state.story.done = s.done.filter(function(id){ return arcById(id); });
      if (s.activeId && arcById(s.activeId)){
        state.story.activeId = s.activeId;
        state.story.chapter = Math.min(Math.max(0, s.chapter || 0), arcById(s.activeId).chapters.length - 1);
        applyChapterMorning();
      }
      emitStory();
    },
    _debug: {
      startArc: function(id){
        if (!arcById(id)) return;
        state.story.activeId = id;
        state.story.chapter = 0;
        applyChapterMorning();
      },
      startExpedition: function(kind, members){
        state.specialToday = null;
        const k = kind || "quest";
        startExpedition(k, 9, k === "outing" ? 18 : 19, members || ["wayne"]);
      },
    },
    _state: state,
    _chars: chars,
  };
}

/* =========================================================
   保存とAI呼び出し(React層のユーティリティ)
   ========================================================= */
async function storageGet(key){
  try{
    if (!window.storage) return null;
    const r = await window.storage.get(key);
    return r ? JSON.parse(r.value) : null;
  } catch(e){ return null; }
}
async function storageSet(key, value){
  try{
    if (!window.storage) return;
    await window.storage.set(key, JSON.stringify(value));
  } catch(e){ /* 保存できなくてもゲームは続行 */ }
}

async function callClaude(prompt, timeoutMs){
  let lastErr = null;
  for (let attempt = 0; attempt < 2; attempt++){
    const controller = new AbortController();
    const timer = setTimeout(function(){ controller.abort(); }, timeoutMs || 10000);
    try{
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          model: "claude-sonnet-4-6",
          max_tokens: 1000,
          messages: [{ role:"user", content: prompt }],
        }),
      });
      const data = await res.json();
      if (!res.ok){
        throw new Error("HTTP " + res.status + (data && data.error && data.error.message ? ": " + String(data.error.message).slice(0, 60) : ""));
      }
      return (data.content || [])
        .filter(function(b){ return b.type === "text"; })
        .map(function(b){ return b.text; })
        .join("\n");
    } catch(e){
      lastErr = e;
    } finally {
      clearTimeout(timer);
    }
    await new Promise(function(r){ setTimeout(r, 700); });
  }
  throw lastErr || new Error("接続エラー");
}

function buildTalkPrompt(ctx){
  const sheets = ctx.members.map(function(m){
    return "- " + m.name + "(id: " + m.id + "): " + m.persona + " 口調: " + m.style;
  }).join("\n");
  const situation = [
    "場所: " + ctx.place,
    "時間帯: " + ctx.phase + " / 季節: " + ctx.season + " / 天気: " + ctx.weather + (ctx.festival ? " / 今日は島の祭り!" : ""),
    ctx.special ? "今日は「" + ctx.special + "」" : "",
    ctx.story ? "進行中の物語: " + ctx.story : "",
    ctx.recent.length ? "最近のできごと: " + ctx.recent.join(" / ") : "",
    ctx.rels.length ? "関係性: " + ctx.rels.join(" / ") : "",
  ].filter(Boolean).join("\n");
  const n = ctx.members.length;
  const names = ctx.members.map(function(m){ return m.name; }).join("、");
  return [
    "漫画『ファルダゴ乾杯日和』のキャラクターたちの、短い日常会話を1つ書いてください。",
    "", "【この場にいる" + n + "人】", sheets,
    "", "【いまの状況】", situation,
    "", "【ルール】",
    "・" + (n + 1) + "〜" + (n + 3) + "行。1行は40字以内。",
    "・" + names + "の" + n + "人全員が、必ず1回以上話すこと。",
    "・話者は必ず上記のidを使う。",
    "・各キャラの口調を厳守。ティエラは敬語を使わない。ウェインは「〜だぜ」を使わない。",
    "・日常の何気ない、少し微笑ましい会話にする。深刻にしない。",
    "・次のJSONだけを出力: {\"lines\":[[\"id\",\"セリフ\"],[\"id\",\"セリフ\"]]}",
  ].join("\n");
}

/* =========================================================
   サウンド(Web Audio: 波・雨・のんびりBGM・効果音)
   ========================================================= */
function createSound(){
  let ctx = null, master = null, waveGain = null, rainGain = null, bgmTimer = null;
  let mode = { phase:"昼", weather:"晴れ", festival:false, view:"island" };
  function note(freq, dur, vol, type){
    if (!ctx || ctx.state !== "running") return;
    const o = ctx.createOscillator();
    o.type = type || "sine";
    o.frequency.value = freq;
    const g = ctx.createGain();
    const t = ctx.currentTime;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + dur + 0.05);
  }
  function ensure(){
    if (ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = 0.55; master.connect(ctx.destination);
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random()*2 - 1;
    // 波の音
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 420;
    waveGain = ctx.createGain(); waveGain.gain.value = 0.05;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.14;
    const lfoG = ctx.createGain(); lfoG.gain.value = 0.03;
    lfo.connect(lfoG); lfoG.connect(waveGain.gain);
    src.connect(lp); lp.connect(waveGain); waveGain.connect(master);
    src.start(); lfo.start();
    // 雨の音
    const rs = ctx.createBufferSource(); rs.buffer = buf; rs.loop = true; rs.playbackRate.value = 1.7;
    const hp = ctx.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 1400;
    rainGain = ctx.createGain(); rainGain.gain.value = 0;
    rs.connect(hp); hp.connect(rainGain); rainGain.connect(master);
    rs.start();
    // のんびりBGM(ペンタトニックの爪弾き)
    const scaleDay = [262, 294, 330, 392, 440, 523];
    const scaleNight = [220, 262, 294, 330, 392];
    bgmTimer = setInterval(function(){
      if (!ctx || ctx.state !== "running") return;
      const fes = mode.festival && (mode.phase === "夜" || mode.phase === "夕方");
      if (Math.random() < (fes ? 0.9 : 0.5)){
        const sc = (mode.phase === "夜" || mode.phase === "深夜") ? scaleNight : scaleDay;
        const f = sc[Math.floor(Math.random()*sc.length)];
        note(f * (fes && Math.random() < 0.3 ? 2 : 1), fes ? 0.2 : 0.32, 0.06, "sine");
      }
    }, 700);
  }
  function applyMode(){
    if (rainGain) rainGain.gain.value = mode.weather === "雨" ? 0.06 : mode.weather === "雪" ? 0.02 : 0;
    if (waveGain) waveGain.gain.value = mode.view === "ruins" ? 0.015 : 0.05;
  }
  return {
    enable: async function(){
      ensure();
      if (ctx && ctx.state === "suspended") await ctx.resume();
      applyMode();
    },
    disable: function(){ if (ctx && ctx.state === "running") ctx.suspend(); },
    setMode: function(m){ mode = m; applyMode(); },
    sfx: function(name){
      if (!ctx || ctx.state !== "running") return;
      if (name === "kanpai"){
        note(880, 0.5, 0.12, "triangle");
        setTimeout(function(){ note(1175, 0.6, 0.12, "triangle"); }, 120);
      }
      if (name === "firework"){
        note(1568, 0.8, 0.1, "sine");
        setTimeout(function(){ note(1047, 0.5, 0.07, "sine"); }, 150);
      }
      if (name === "birthday"){
        [523, 659, 784, 1047].forEach(function(f, i){
          setTimeout(function(){ note(f, 0.35, 0.12, "triangle"); }, i*140);
        });
      }
    },
  };
}

/* =========================================================
   React コンポーネント
   ========================================================= */
const STAGE_HEART = { "なじみ":"🤍", "気心知れた":"💛", "相棒":"🧡" };

export default function FaldagoKanpaiBiyori(){
  const canvasRef = useRef(null);
  const engineRef = useRef(null);
  const selectedRef = useRef(null);
  const aiModeRef = useRef(true);
  const aiFailsRef = useRef(0);

  const [ui, setUi] = useState({ day:1, clock:"06:00", phase:"朝", season:"春", seasonDay:1, weather:"晴れ", festival:false, expAway:false, view:"island", storyChip:"", chips:[] });
  const [logs, setLogs] = useState([]);
  const [talkLogs, setTalkLogs] = useState([]);
  const [favorites, setFavorites] = useState([]);
  const [quotes, setQuotes] = useState([]);
  const [talkFilter, setTalkFilter] = useState("all");
  const talkLogsRef = useRef([]);
  useEffect(function(){ talkLogsRef.current = talkLogs; }, [talkLogs]);
  const [digests, setDigests] = useState([]);
  const [story, setStory] = useState({ activeId:null, chapter:0, done:[] });
  const [selected, setSelected] = useState(null);
  const [selInfo, setSelInfo] = useState(null);
  const [paused, setPaused] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [tab, setTab] = useState("log");
  const [aiMode, setAiMode] = useState(true);
  const [aiTest, setAiTest] = useState("");
  const [soundOn, setSoundOn] = useState(false);
  const soundRef = useRef(null);
  const soundOnRef = useRef(false);
  const [birthdays, setBirthdays] = useState(DEFAULT_BIRTHDAYS);
  const [portraits, setPortraits] = useState(DEFAULT_PORTRAITS);

  useEffect(function(){ soundOnRef.current = soundOn; }, [soundOn]);

  async function toggleSound(){
    if (!soundRef.current) soundRef.current = createSound();
    if (!soundOn){
      await soundRef.current.enable();
      setSoundOn(true);
    } else {
      soundRef.current.disable();
      setSoundOn(false);
    }
  }
  function onBirthdayChange(id, field, value){
    setBirthdays(function(prev){
      const nb = JSON.parse(JSON.stringify(prev));
      if (field === "s") nb[id].s = value;
      else nb[id].d = Math.min(SEASON_LEN, Math.max(1, parseInt(value, 10) || 1));
      if (engineRef.current) engineRef.current.setBirthdays(nb);
      storageSet("faldago-birthdays", nb);
      return nb;
    });
  }
  function isFav(tk){
    return favorites.some(function(f){ return f.id === tk.id; });
  }
  function toggleFav(tk){
    setFavorites(function(prev){
      const exists = prev.some(function(f){ return f.id === tk.id; });
      const nf = exists ? prev.filter(function(f){ return f.id !== tk.id; }) : [Object.assign({}, tk)].concat(prev);
      storageSet("faldago-favorites", nf);
      return nf;
    });
  }
  function quoteToDiary(tk){
    setQuotes(function(prev){
      if (prev.some(function(q){ return q.id === tk.id; })) return prev;
      const nq = [Object.assign({}, tk)].concat(prev).slice(0, 60);
      storageSet("faldago-quotes", nq);
      return nq;
    });
    setTab("diary");
  }
  function unquote(id){
    setQuotes(function(prev){
      const nq = prev.filter(function(q){ return q.id !== id; });
      storageSet("faldago-quotes", nq);
      return nq;
    });
  }
  async function clearAll(){
    if (!window.confirm("島の記録をぜんぶ消して、1日目からやり直しますか?\n(会話ログ・⭐お気に入り・絵日記・関係性・ものがたりの記録がすべて消えます)")) return;
    setTalkLogs([]); setFavorites([]); setQuotes([]); setDigests([]);
    setStory({ activeId:null, chapter:0, done:[] });
    setBirthdays(DEFAULT_BIRTHDAYS);
    setLogs([]);
    setSelected(null); setSelInfo(null);
    await Promise.all([
      storageSet("faldago-talks", []),
      storageSet("faldago-favorites", []),
      storageSet("faldago-quotes", []),
      storageSet("faldago-digests", []),
      storageSet("faldago-relationships", {}),
      storageSet("faldago-story", { done: [] }),
      storageSet("faldago-birthdays", DEFAULT_BIRTHDAYS),
      storageSet("faldago-day", 1),
    ]);
    if (engineRef.current) engineRef.current.resetAll();
  }

  async function runAiTest(){
    setAiTest("testing");
    try{
      const text = await callClaude("テストです。「OK」とだけ返してください。", 8000);
      if (text && text.trim()) setAiTest("ok");
      else setAiTest("ng: 応答が空でした");
    } catch(e){
      setAiTest("ng: " + (e && e.message ? e.message : "接続エラー"));
    }
  }

  useEffect(function(){ selectedRef.current = selected; }, [selected]);
  useEffect(function(){ aiModeRef.current = aiMode; }, [aiMode]);

  function pushSysLog(text){
    setLogs(function(l){ return [{ t:"—", text:text }].concat(l).slice(0, 60); });
  }

  async function aiGenerateTalk(ctx){
    const prompt = "あなたは漫画『ファルダゴ乾杯日和』の脚本家です。指定されたJSON形式のみで出力し、前置き・解説・コードブロック記号は一切書かないこと。\n\n" + buildTalkPrompt(ctx);
    try{
      const text = await callClaude(prompt, 9000);
      const clean = text.replace(/```json|```/g, "").trim();
      const obj = JSON.parse(clean);
      const ids = ctx.members.map(function(m){ return m.id; });
      const lines = (obj.lines || [])
        .filter(function(l){ return Array.isArray(l) && ids.indexOf(l[0]) >= 0 && typeof l[1] === "string" && l[1].trim(); })
        .slice(0, ctx.members.length + 3)
        .map(function(l){ return [l[0], l[1].trim().slice(0, 60)]; });
      if (!lines.length) throw new Error("empty");
      aiFailsRef.current = 0;
      return lines;
    } catch(err){
      aiFailsRef.current++;
      if (aiFailsRef.current >= 2 && aiModeRef.current){
        setAiMode(false);
        pushSysLog("✨ AI会話をいったんオフにしました(接続できないため)。設定からいつでも再オンできます");
      }
      throw err;
    }
  }

  async function aiGenerateDiary(entry){
    try{
      const narrator = CHARS_DEF[(entry.day - 1) % 4];
      const prompt = [
        "あなたは漫画『ファルダゴ乾杯日和』のキャラクターとして短い日記を書きます。日記の本文のみを出力し、前置きや記号は書かないこと。",
        narrator.name + "(" + narrator.persona + ")として、今日の日記を一人称で2文・合計80字以内で書いてください。",
        "口調: " + (AI_STYLE[narrator.id] || ""),
        "今日のできごと: " + entry.lines.join(" / "),
      ].join("\n");
      const text = (await callClaude(prompt, 9000)).trim().slice(0, 120);
      if (!text) return;
      setDigests(function(ds){
        const nd = ds.map(function(d){
          return d.id === entry.id ? Object.assign({}, d, { aiNote:{ name:narrator.name, text:text } }) : d;
        });
        storageSet("faldago-digests", nd);
        return nd;
      });
    } catch(err){ /* 日記のAI追記は失敗しても無視 */ }
  }

  useEffect(function(){
    const canvas = canvasRef.current;
    if (!canvas) return;
    const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const eng = createEngine(canvas, {
      reduceMotion: reduceMotion,
      getSelected: function(){ return selectedRef.current; },
      canAI: function(){ return aiModeRef.current; },
      generateTalk: aiGenerateTalk,
      log: function(entry){ setLogs(function(l){ return [entry].concat(l).slice(0, 60); }); },
      talkLog: function(entry){
        setTalkLogs(function(prev){
          const nd = [entry].concat(prev);
          // 上限120件。あふれたら、AIじゃない会話を古い方から削る(✨AI会話は優先キープ)
          while (nd.length > 120){
            let idx = -1;
            for (let i = nd.length-1; i >= 0; i--){
              if (!nd[i].ai){ idx = i; break; }
            }
            nd.splice(idx >= 0 ? idx : nd.length-1, 1);
          }
          storageSet("faldago-talks", nd);
          return nd;
        });
      },
      digest: function(d){
        // その日のAI会話から、いちばん長いものを絵日記に引用
        const todaysAi = talkLogsRef.current.filter(function(t){ return t.ai && t.day === d.day; });
        let best = null;
        todaysAi.forEach(function(t){ if (!best || t.lines.length > best.lines.length) best = t; });
        const entry = best ? Object.assign({}, d, { aiQuote: best }) : d;
        setDigests(function(ds){
          const nd = [entry].concat(ds).slice(0, 30);
          storageSet("faldago-digests", nd);
          return nd;
        });
        if (aiModeRef.current) aiGenerateDiary(entry);
      },
      dayChange: function(day){ storageSet("faldago-day", day); },
      relChange: function(rels){ storageSet("faldago-relationships", rels); },
      sfx: function(name){
        if (soundOnRef.current && soundRef.current) soundRef.current.sfx(name);
      },
      storyChange: function(s){
        setStory(s);
        storageSet("faldago-story", { done: s.done });
      },
      tick: function(snap){
        setUi(snap);
        if (soundOnRef.current && soundRef.current){
          soundRef.current.setMode({ phase:snap.phase, weather:snap.weather, festival:snap.festival, view:snap.view });
        }
        const sel = selectedRef.current;
        setSelInfo(sel ? engineRef.current.describe(sel) : null);
      },
    });
    engineRef.current = eng;

    (async function(){
      const rels = await storageGet("faldago-relationships");
      if (rels) eng.setRels(rels);
      const st = await storageGet("faldago-story");
      if (st) eng.setStory({ done: st.done });
      const bd = await storageGet("faldago-birthdays");
      if (bd){
        eng.setBirthdays(bd);
        setBirthdays(eng.getBirthdays());
      }
      const ds = await storageGet("faldago-digests");
      if (Array.isArray(ds)) setDigests(ds);
      const tl = await storageGet("faldago-talks");
      if (Array.isArray(tl)) setTalkLogs(tl);
      const fv = await storageGet("faldago-favorites");
      if (Array.isArray(fv)) setFavorites(fv);
      const qt = await storageGet("faldago-quotes");
      if (Array.isArray(qt)) setQuotes(qt);
      const savedDay = await storageGet("faldago-day");
      if (typeof savedDay === "number" && savedDay > 1) eng.startFromDay(savedDay);
      const loaded = {};
      for (const id of ["leo","tierra","wayne","romdo"]){
        const p = await storageGet("portrait-" + id);
        if (typeof p === "string" && p) loaded[id] = p;
      }
      if (Object.keys(loaded).length){
        setPortraits(function(prev){ return Object.assign({}, prev, loaded); });
      }
    })();

    let raf = 0;
    const loop = function(now){
      eng.frame(now);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return function(){ cancelAnimationFrame(raf); };
  }, []);

  useEffect(function(){ if (engineRef.current) engineRef.current.setPaused(paused); }, [paused]);
  useEffect(function(){ if (engineRef.current) engineRef.current.setSpeed(speed); }, [speed]);

  function onCanvasDown(e){
    const canvas = canvasRef.current;
    const r = canvas.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width * W;
    const y = (e.clientY - r.top) / r.height * H;
    const hit = engineRef.current ? engineRef.current.pick(x, y) : null;
    const next = hit === selected ? null : hit;
    setSelected(next);
    setSelInfo(next && engineRef.current ? engineRef.current.describe(next) : null);
  }
  function selectChip(id){
    const next = id === selected ? null : id;
    setSelected(next);
    setSelInfo(next && engineRef.current ? engineRef.current.describe(next) : null);
  }
  function toggleView(){
    if (!engineRef.current) return;
    engineRef.current.setView(ui.view === "ruins" ? "island" : "ruins");
  }
  function onUpload(id, file){
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function(){
      const url = String(reader.result);
      setPortraits(function(prev){
        const np = Object.assign({}, prev);
        np[id] = url;
        return np;
      });
      if (url.length < 4500000) storageSet("portrait-" + id, url);
    };
    reader.readAsDataURL(file);
  }
  function clearPortrait(id){
    setPortraits(function(prev){
      const np = Object.assign({}, prev);
      np[id] = "";
      return np;
    });
    storageSet("portrait-" + id, "");
  }
  function storyStatus(arc){
    if (story.done.indexOf(arc.id) >= 0) return "done";
    if (story.activeId === arc.id) return "active";
    return "hidden";
  }

  const charDefs = CHARS_DEF;

  return (
    <div className="min-h-screen bg-amber-100 text-stone-800 pb-8" style={{ fontFamily:"'Zen Maru Gothic','Hiragino Maru Gothic ProN','Yu Gothic',sans-serif" }}>
      <style>{"@import url('https://fonts.googleapis.com/css2?family=Zen+Maru+Gothic:wght@500;700;900&display=swap');"}</style>
      <div className="max-w-3xl mx-auto px-3">

        <div className="flex justify-center gap-1 pt-3" aria-hidden="true">
          {[0,1,2,3,4,5,6,7,8,9,10,11].map(function(i){
            const cols = ["#C96F4A","#3E9DB0","#E4B54C","#7C8A4F"];
            return (
              <span key={i} style={{
                width:0, height:0,
                borderLeft:"8px solid transparent", borderRight:"8px solid transparent",
                borderTop:"13px solid " + cols[i % 4], opacity:0.9,
              }} />
            );
          })}
        </div>

        <header className="text-center pt-1 pb-2">
          <h1 className="text-2xl font-black tracking-wide" style={{ color:"#A8532F" }}>ファルダゴ乾杯日和</h1>
          <p className="text-xs text-stone-500 tracking-widest">HAKONIWA ・ 島のみんなの毎日を眺める</p>
        </header>

        <div className="flex flex-wrap items-center justify-between gap-2 bg-orange-50 border-2 border-amber-200 rounded-2xl px-3 py-2 mb-2">
          <div className="flex flex-wrap items-center gap-2 text-sm font-bold">
            <span>{ui.day}日目</span>
            <span className="bg-amber-200 text-amber-900 rounded-full px-2 py-0 text-xs">{ui.season} {ui.seasonDay}/{SEASON_LEN}日</span>
            <span className="bg-sky-100 text-sky-800 rounded-full px-2 py-0 text-xs">{WEATHER_EMOJI[ui.weather]} {ui.weather}</span>
            {ui.festival ? <span className="bg-rose-100 text-rose-700 rounded-full px-2 py-0 text-xs">🎆 祭りの日</span> : null}
            {ui.calLabel ? <span className="bg-lime-100 text-lime-800 rounded-full px-2 py-0 text-xs">{ui.calLabel}</span> : null}
            {ui.storyChip ? <span className="bg-purple-100 text-purple-700 rounded-full px-2 py-0 text-xs">📜 {ui.storyChip}</span> : null}
            <span className="text-stone-600">{ui.clock}</span>
            <span className="bg-yellow-200 text-yellow-900 rounded-full px-2 py-0 text-xs">{ui.phase}</span>
          </div>
          <div className="flex items-center gap-1 flex-wrap">
            <button onClick={toggleSound}
              className={"rounded-xl px-2 py-1 text-xs font-bold " + (soundOn ? "bg-indigo-600 text-white" : "bg-amber-200 text-stone-600")}>
              {soundOn ? "🔊 音ON" : "🔇 音OFF"}
            </button>
            <button onClick={function(){ setAiMode(!aiMode); if (!aiMode) aiFailsRef.current = 0; }}
              className={"rounded-xl px-2 py-1 text-xs font-bold " + (aiMode ? "bg-teal-600 text-white" : "bg-amber-200 text-stone-600")}>
              ✨AI会話{aiMode ? "ON" : "OFF"}
            </button>
            {ui.expAway ? (
              <button onClick={toggleView}
                className={"rounded-xl px-2 py-1 text-xs font-bold " + (ui.view === "ruins" ? "bg-emerald-700 text-white" : "bg-emerald-100 text-emerald-800")}>
                {ui.view === "ruins" ? "🏝️ ファルダゴへ" : "⛵ 遺跡島を見る"}
              </button>
            ) : null}
            <button onClick={function(){ setPaused(!paused); }}
              className="rounded-xl px-3 py-1 text-sm font-bold bg-amber-200 text-stone-800">
              {paused ? "▶" : "⏸"}
            </button>
            {[1,2,4].map(function(s){
              return (
                <button key={s} onClick={function(){ setSpeed(s); }}
                  className={"rounded-xl px-2 py-1 text-sm font-bold " + (speed === s ? "bg-orange-600 text-white" : "bg-amber-200 text-stone-700")}>
                  {s}x
                </button>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl overflow-hidden border-4 border-amber-300 shadow-lg bg-amber-200">
          <canvas ref={canvasRef} width={W} height={H} onPointerDown={onCanvasDown}
            className="block w-full h-auto" style={{ touchAction:"manipulation" }} />
        </div>

        <div className="grid grid-cols-4 gap-2 my-2">
          {ui.chips.map(function(ch){
            const isSel = selected === ch.id;
            const pt = portraits[ch.id];
            return (
              <button key={ch.id} onClick={function(){ selectChip(ch.id); }}
                className={"flex flex-col items-center gap-1 rounded-2xl border-2 px-1 py-2 " +
                  (isSel ? "border-orange-500 bg-orange-100" : "border-amber-200 bg-orange-50")}>
                {pt
                  ? <img src={pt} alt={ch.name} className="w-10 h-10 rounded-full object-cover border-2 border-amber-300" />
                  : <span className="w-5 h-5 rounded-full border-2 border-stone-300" style={{ background: ch.hair }} />}
                <span className="text-xs font-bold">{ch.name}</span>
                <span className="text-xs text-stone-500 truncate w-full text-center">{ch.st}</span>
              </button>
            );
          })}
        </div>

        {selInfo ? (
          <div className="bg-orange-50 border-2 border-amber-200 rounded-2xl p-3 mb-2 flex gap-3">
            {portraits[selInfo.id]
              ? <img src={portraits[selInfo.id]} alt={selInfo.name} className="w-24 h-32 object-contain rounded-xl bg-amber-100 border border-amber-200" />
              : null}
            <div className="flex-1 min-w-0">
              <h2 className="text-lg font-black">{selInfo.name}</h2>
              <p className="text-xs text-stone-500 mb-1">{selInfo.meta}</p>
              <p className="text-sm leading-relaxed mb-1">{selInfo.persona}</p>
              <p className="text-sm"><span className="bg-amber-200 rounded-full px-2 text-xs mr-1">いま</span>{selInfo.now}</p>
              <p className="text-sm"><span className="bg-amber-200 rounded-full px-2 text-xs mr-1">きぶん</span>{selInfo.mood}</p>
              <p className="text-sm"><span className="bg-amber-200 rounded-full px-2 text-xs mr-1">ひとこと</span>「{selInfo.last}」</p>
              <div className="mt-2">
                <p className="text-xs font-bold text-stone-500 mb-1">みんなとの関係</p>
                {selInfo.rels.map(function(r){
                  return (
                    <div key={r.id} className="flex items-center gap-2 text-xs mb-1">
                      <span className="w-12 font-bold">{r.name}</span>
                      <div className="flex-1 h-2 bg-amber-200 rounded-full overflow-hidden">
                        <div className="h-2 bg-orange-500 rounded-full" style={{ width: r.pct + "%" }} />
                      </div>
                      <span className="w-24 text-right">{STAGE_HEART[r.stage]} {r.stage}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ) : null}

        <div className="flex gap-2 mb-2">
          {[["log","🌊 できごと"],["talks","💬 かいわ"],["diary","📖 絵日記"],["story","📜 ものがたり"],["settings","⚙️ 設定"]].map(function(t){
            return (
              <button key={t[0]} onClick={function(){ setTab(t[0]); }}
                className={"flex-1 rounded-xl px-1 py-2 text-xs font-bold border-2 " +
                  (tab === t[0] ? "bg-orange-600 border-orange-600 text-white" : "bg-orange-50 border-amber-200 text-stone-700")}>
                {t[1]}
              </button>
            );
          })}
        </div>

        {tab === "log" ? (
          <div className="bg-orange-50 border-2 border-amber-200 rounded-2xl p-3">
            {logs.length === 0 ? <p className="text-sm text-stone-500">島の一日が始まると、ここにできごとが流れます。</p> : null}
            <ul>
              {logs.slice(0, 12).map(function(l, i){
                return (
                  <li key={i} className="text-sm py-1 border-b border-amber-200 leading-relaxed">
                    <span className="text-xs text-stone-400 mr-2">{l.t}</span>{l.text}
                  </li>
                );
              })}
            </ul>
          </div>
        ) : null}

        {tab === "talks" ? (
          <div>
            <div className="flex items-center gap-2 mb-2 flex-wrap">
              <button onClick={function(){ setTalkFilter("all"); }}
                className={"rounded-xl px-3 py-1 text-xs font-bold border-2 " + (talkFilter === "all" ? "bg-orange-600 border-orange-600 text-white" : "bg-orange-50 border-amber-200 text-stone-700")}>
                すべて ({talkLogs.length})
              </button>
              <button onClick={function(){ setTalkFilter("ai"); }}
                className={"rounded-xl px-3 py-1 text-xs font-bold border-2 " + (talkFilter === "ai" ? "bg-teal-600 border-teal-600 text-white" : "bg-orange-50 border-amber-200 text-stone-700")}>
                ✨AIのみ ({talkLogs.filter(function(t){ return t.ai; }).length})
              </button>
              <button onClick={function(){ setTalkFilter("fav"); }}
                className={"rounded-xl px-3 py-1 text-xs font-bold border-2 " + (talkFilter === "fav" ? "bg-amber-500 border-amber-500 text-white" : "bg-orange-50 border-amber-200 text-stone-700")}>
                ⭐お気に入り ({favorites.length})
              </button>
              <span className="flex-1" />
              {talkLogs.length && talkFilter !== "fav" ? (
                <button onClick={function(){
                    if (window.confirm("会話ログを消しますか?(⭐お気に入りは残ります)")){
                      setTalkLogs([]);
                      storageSet("faldago-talks", []);
                    }
                  }}
                  className="rounded-xl px-3 py-1 text-xs font-bold bg-rose-100 text-rose-700">
                  ログを消す
                </button>
              ) : null}
            </div>
            {talkFilter === "fav" ? (
              <p className="text-xs text-stone-500 mb-2">⭐をつけた会話は、ログがいっぱいになっても消えずにずっと残ります。</p>
            ) : null}
            {(function(){
              const shown = talkFilter === "fav" ? favorites
                : talkLogs.filter(function(t){ return talkFilter === "all" || t.ai; });
              if (!shown.length){
                return (
                  <div className="bg-orange-50 border-2 border-amber-200 rounded-2xl p-4 text-sm text-stone-500">
                    {talkFilter === "fav"
                      ? "まだお気に入りがありません。心に残った会話の⭐を押すと、ここに永久保存されます。"
                      : "まだ会話の記録がありません。キャラ同士がおしゃべりすると、ここに自動でたまっていきます(✨AI会話は優先的に残ります)。"}
                  </div>
                );
              }
              return shown.map(function(tk, i){
                const fav = isFav(tk);
                return (
                  <div key={tk.id || i} className={"rounded-2xl border-2 p-3 mb-2 " + (fav ? "bg-amber-50 border-amber-400" : tk.ai ? "bg-teal-50 border-teal-200" : "bg-orange-50 border-amber-200")}>
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <p className="text-xs text-stone-500">
                        {tk.day}日目 {tk.time} ・ {tk.place} {tk.ai ? <span className="ml-1 font-bold text-teal-700">✨AI</span> : null}
                      </p>
                      <div className="flex items-center gap-1 shrink-0">
                        <button onClick={function(){ toggleFav(tk); }} title="お気に入り"
                          className={"rounded-lg px-2 py-0 text-sm " + (fav ? "bg-amber-400 text-white" : "bg-white border border-amber-300")}>
                          {fav ? "⭐" : "☆"}
                        </button>
                        <button onClick={function(){ quoteToDiary(tk); }} title="絵日記に引用"
                          className="rounded-lg px-2 py-0 text-xs font-bold bg-white border border-amber-300 text-stone-600">
                          📖引用
                        </button>
                      </div>
                    </div>
                    {tk.lines.map(function(ln, j){
                      const cd = CHARS_DEF.find(function(c){ return c.id === ln[0]; });
                      return (
                        <div key={j} className="flex items-start gap-2 py-0">
                          <span className="w-3 h-3 rounded-full mt-1 border border-stone-300" style={{ background: cd ? cd.hair : "#999" }} />
                          <p className="text-sm leading-relaxed flex-1">
                            <span className="font-bold mr-1">{ln[1]}</span>「{ln[2]}」
                          </p>
                        </div>
                      );
                    })}
                  </div>
                );
              });
            })()}
          </div>
        ) : null}

        {tab === "diary" ? (
          <div>
            {digests.length === 0 ? (
              <div className="bg-orange-50 border-2 border-amber-200 rounded-2xl p-4 text-sm text-stone-500">
                まだ日記がありません。夜(22時ごろ)になると、その日のできごとが絵日記としてまとまります。
              </div>
            ) : null}
            {digests.map(function(d, i){
              return (
                <div key={d.id || i} className={"bg-yellow-50 border-2 border-amber-300 border-dashed rounded-2xl p-4 mb-3 shadow " + (i % 2 ? "rotate-1" : "-rotate-1")}>
                  <div className="flex items-center justify-between mb-1">
                    <h3 className="font-black text-base" style={{ color:"#A8532F" }}>
                      {d.day}日目・{d.season}{d.festival ? "・🎆祭り" : ""}{d.story ? " ・📜" + d.story : ""}
                    </h3>
                    <span className="text-2xl">{WEATHER_EMOJI[d.weather]}</span>
                  </div>
                  <div className="flex gap-1 mb-2">
                    {charDefs.map(function(c){
                      return portraits[c.id]
                        ? <img key={c.id} src={portraits[c.id]} alt={c.name} className="w-8 h-8 rounded-full object-cover border border-amber-300" />
                        : <span key={c.id} className="w-4 h-4 rounded-full border border-stone-300" style={{ background: c.hair }} />;
                    })}
                  </div>
                  {d.lines.map(function(ln, j){
                    return <p key={j} className="text-sm leading-relaxed">・{ln}</p>;
                  })}
                  {(function(){
                    const manual = quotes.filter(function(q){ return q.day === d.day; });
                    const auto = d.aiQuote && !manual.some(function(q){ return q.id === d.aiQuote.id; }) ? [d.aiQuote] : [];
                    return manual.concat(auto).map(function(q){
                      return (
                        <div key={q.id} className="mt-2 bg-white border-l-4 border-teal-300 border border-amber-200 rounded-xl p-2">
                          <div className="flex items-center justify-between mb-1">
                            <p className="text-xs font-bold text-stone-500">💬 {q.time} {q.place}でのひとコマ</p>
                            {quotes.some(function(x){ return x.id === q.id; }) ? (
                              <button onClick={function(){ unquote(q.id); }}
                                className="text-xs text-rose-600 font-bold">はずす</button>
                            ) : null}
                          </div>
                          {q.lines.map(function(ln, k){
                            return (
                              <p key={k} className="text-sm leading-relaxed">
                                <span className="font-bold mr-1">{ln[1]}</span>「{ln[2]}」
                              </p>
                            );
                          })}
                        </div>
                      );
                    });
                  })()}
                  {d.aiNote ? (
                    <div className="mt-2 bg-white border border-amber-200 rounded-xl p-2">
                      <p className="text-xs font-bold text-stone-500 mb-1">✍️ {d.aiNote.name}のひとこと日記</p>
                      <p className="text-sm leading-relaxed">{d.aiNote.text}</p>
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        ) : null}

        {tab === "story" ? (
          <div className="bg-orange-50 border-2 border-amber-200 rounded-2xl p-3">
            <p className="text-xs text-stone-500 mb-2 leading-relaxed">
              島では、ときどき数日にわたる「ものがたり」が始まります。始まりの合図は、朝のできごとログに。
            </p>
            {STORY_ARCS.map(function(arc){
              const st = storyStatus(arc);
              return (
                <div key={arc.id} className="border-2 border-amber-200 rounded-xl p-3 mb-2 bg-white">
                  <div className="flex items-center justify-between">
                    <h3 className="font-black text-sm">
                      {st === "hidden" ? "???" : "📜 " + arc.title}
                    </h3>
                    <span className={"text-xs font-bold rounded-full px-2 py-0 " +
                      (st === "done" ? "bg-emerald-100 text-emerald-700" : st === "active" ? "bg-purple-100 text-purple-700" : "bg-stone-100 text-stone-500")}>
                      {st === "done" ? "完結" : st === "active" ? "第" + (story.chapter+1) + "章 進行中" : "まだ始まっていない"}
                    </span>
                  </div>
                  {st !== "hidden" ? (
                    <ul className="mt-2">
                      {arc.chapters.map(function(ch, i){
                        if (st === "active" && i > story.chapter) return null;
                        const mark = st === "done" || i < story.chapter ? "✓" : "▶";
                        return (
                          <li key={i} className="text-xs text-stone-600 py-0">
                            {mark} 第{i+1}章 「{ch.title}」
                          </li>
                        );
                      })}
                    </ul>
                  ) : null}
                </div>
              );
            })}
            <p className="text-xs text-stone-400">完結したものがたりは記録され、次の新しいものがたりが始まるようになります。</p>
          </div>
        ) : null}

        {tab === "settings" ? (
          <div className="bg-orange-50 border-2 border-amber-200 rounded-2xl p-3">
            <h3 className="font-black mb-1">✨ AI会話生成</h3>
            <p className="text-xs text-stone-500 mb-2 leading-relaxed">
              ONにすると、キャラたちがその場の状況(天気・関係性・物語の進行)を踏まえて、AIで即興の会話をします。
              生成に失敗したときは、自動でいつものセリフ集に切り替わるので安心です。
            </p>
            <p className="text-xs text-stone-500 mb-2 leading-relaxed">
              ※ AI会話は、Claude.aiの中でアーティファクトとして動いているときだけ使える接続を利用します。
              環境によっては接続できないことがあるので、下のボタンで確認できます(NGでもゲーム本体は全部遊べます)。
            </p>
            <div className="flex items-center gap-2 mb-3 flex-wrap">
              <button onClick={function(){ setAiMode(!aiMode); if (!aiMode) aiFailsRef.current = 0; }}
                className={"rounded-xl px-4 py-2 text-sm font-bold " + (aiMode ? "bg-teal-600 text-white" : "bg-amber-200 text-stone-700")}>
                AI会話: {aiMode ? "ON" : "OFF"}
              </button>
              <button onClick={runAiTest} disabled={aiTest === "testing"}
                className="rounded-xl px-4 py-2 text-sm font-bold bg-sky-100 text-sky-800">
                🔌 AI接続テスト
              </button>
              {aiTest === "testing" ? <span className="text-xs text-stone-500">確認中…</span> : null}
              {aiTest === "ok" ? <span className="text-xs font-bold text-emerald-700">✅ 接続OK!この環境ではAI会話が使えます</span> : null}
              {aiTest && aiTest.indexOf("ng") === 0 ? (
                <span className="text-xs font-bold text-rose-700">
                  ❌ 接続できませんでした({aiTest.slice(4) || "不明"})。パソコンのブラウザでclaude.aiを開いて試すのがおすすめです
                </span>
              ) : null}
            </div>

            <h3 className="font-black mb-1">🎂 誕生日の設定</h3>
            <p className="text-xs text-stone-500 mb-2 leading-relaxed">
              誕生日の朝はログでお知らせ、夜はみんなでお祝い&特別な乾杯になります(自動保存)。
              1季節は{SEASON_LEN}日、{SEASON_LEN}日目は祭りの日です。
            </p>
            {charDefs.map(function(c){
              const b = birthdays[c.id] || { s:"春", d:1 };
              return (
                <div key={"bd-" + c.id} className="flex items-center gap-2 py-1 border-b border-amber-200">
                  <span className="font-bold text-sm w-16">{c.name}</span>
                  <select value={b.s} onChange={function(e){ onBirthdayChange(c.id, "s", e.target.value); }}
                    className="rounded-lg border border-amber-300 bg-white text-sm px-2 py-1">
                    {SEASONS.map(function(s){ return <option key={s} value={s}>{s}</option>; })}
                  </select>
                  <select value={b.d} onChange={function(e){ onBirthdayChange(c.id, "d", e.target.value); }}
                    className="rounded-lg border border-amber-300 bg-white text-sm px-2 py-1">
                    {[1,2,3,4,5,6].map(function(dd){ return <option key={dd} value={dd}>{dd}日目</option>; })}
                  </select>
                </div>
              );
            })}
            <p className="text-xs text-stone-500 mt-2 mb-3">
              🔊 サウンドは画面上部のボタンでON/OFFできます(波の音・雨の音・のんびりBGM・乾杯や花火の効果音)。
            </p>

            <h3 className="font-black mb-1">立ち絵の設定</h3>
            <p className="text-xs text-stone-500 mb-3 leading-relaxed">
              各キャラの立ち絵をアップロードすると、プロフィールと絵日記に表示されます(この環境に自動保存されます)。
              コードの先頭にある DEFAULT_PORTRAITS に画像URLを貼っても設定できます。
            </p>
            {charDefs.map(function(c){
              return (
                <div key={c.id} className="flex items-center gap-3 py-2 border-b border-amber-200">
                  {portraits[c.id]
                    ? <img src={portraits[c.id]} alt={c.name} className="w-12 h-16 object-contain rounded-lg bg-amber-100 border border-amber-200" />
                    : <span className="w-12 h-16 rounded-lg bg-amber-100 border border-amber-200 flex items-center justify-center">
                        <span className="w-5 h-5 rounded-full" style={{ background: c.hair }} />
                      </span>}
                  <span className="font-bold text-sm w-16">{c.name}</span>
                  <label className="rounded-xl px-3 py-1 text-xs font-bold bg-amber-200 cursor-pointer">
                    画像を選ぶ
                    <input type="file" accept="image/*" className="hidden"
                      onChange={function(e){ onUpload(c.id, e.target.files && e.target.files[0]); e.target.value = ""; }} />
                  </label>
                  {portraits[c.id]
                    ? <button onClick={function(){ clearPortrait(c.id); }}
                        className="rounded-xl px-3 py-1 text-xs font-bold bg-rose-100 text-rose-700">外す</button>
                    : null}
                </div>
              );
            })}
            <p className="text-xs text-stone-500 mt-3">
              関係性・絵日記・会話ログ・⭐お気に入り・完結したものがたり・そして<b>何日目まで進んだか</b>も自動保存されます。
              固定セリフを増やしたいときは、コード内の SCENARIO / REL_TALKS / STORY_ARCS を編集してください。
            </p>
            <div className="mt-3 pt-3 border-t-2 border-amber-200">
              <h3 className="font-black mb-1">🔄 はじめからやり直す</h3>
              <p className="text-xs text-stone-500 mb-2 leading-relaxed">
                島の記録をぜんぶ消して、1日目の朝からやり直します。会話ログ・⭐お気に入り・絵日記・関係性・ものがたりの記録もすべて消えるのでご注意ください。
              </p>
              <button onClick={clearAll}
                className="rounded-xl px-4 py-2 text-sm font-bold bg-rose-600 text-white">
                クリアして1日目から始める
              </button>
            </div>
          </div>
        ) : null}

        <p className="text-center text-xs text-stone-500 mt-3">キャラをタップすると様子が見られます 🍊 夜19時、みんなが集まったら乾杯!</p>
      </div>
    </div>
  );
}
