// Words for Word Impostor. Each line: word in English | Traditional Chinese | Japanese, then a loose hint for the impostor in the same order.
const WORDS = (() => {
  const L = {
    food: `
Sushi|壽司|寿司|Rice|米飯|ご飯
Pizza|披薩|ピザ|Slice|切片|ひと切れ
Hamburger|漢堡|ハンバーガー|Fast|快速|早い
Ice cream|冰淇淋|アイスクリーム|Cone|甜筒|コーン
Chocolate|巧克力|チョコレート|Gift|禮物|贈り物
Bubble tea|珍珠奶茶|タピオカミルクティー|Straw|吸管|ストロー
Coffee|咖啡|コーヒー|Morning|早晨|朝
Ramen|拉麵|ラーメン|Soup|湯|スープ
Fried rice|炒飯|チャーハン|Leftovers|剩菜|残り物
Dumplings|餃子|餃子|Fold|包|包む
Curry|咖哩|カレー|Spice|香料|スパイス
Hot pot|火鍋|火鍋|Share|分享|分け合う
Popcorn|爆米花|ポップコーン|Film|電影|映画
Watermelon|西瓜|スイカ|Summer|夏天|夏
Banana|香蕉|バナナ|Peel|皮|皮
Durian|榴槤|ドリアン|Smell|氣味|におい
Egg|蛋|卵|Shell|殼|殻
Cheese|起司|チーズ|Yellow|黃色|黄色
Bread|麵包|パン|Bakery|烘焙|焼きたて
Pancake|鬆餅|パンケーキ|Flip|翻面|ひっくり返す
Steak|牛排|ステーキ|Knife|刀|ナイフ
Salad|沙拉|サラダ|Healthy|健康|ヘルシー
French fries|薯條|フライドポテト|Salt|鹽|塩
Birthday cake|生日蛋糕|誕生日ケーキ|Candle|蠟燭|ろうそく
Beer|啤酒|ビール|Foam|泡沫|泡
Orange juice|柳橙汁|オレンジジュース|Vitamin|維他命|ビタミン
Green tea|綠茶|緑茶|Leaf|葉子|葉っぱ
Tofu|豆腐|豆腐|Soft|柔軟|柔らかい
Chilli|辣椒|唐辛子|Red|紅色|赤
Honey|蜂蜜|はちみつ|Sticky|黏|べたべた
Lobster|龍蝦|ロブスター|Expensive|昂貴|高級
Instant noodles|泡麵|カップ麺|Three minutes|三分鐘|三分
Mooncake|月餅|月餅|Autumn|秋天|秋
Pineapple|鳳梨|パイナップル|Tropical|熱帶|南国`,
    object: `
Umbrella|雨傘|傘|Rain|雨|雨
Toothbrush|牙刷|歯ブラシ|Twice a day|一天兩次|一日二回
Mirror|鏡子|鏡|Face|臉|顔
Pillow|枕頭|枕|Night|晚上|夜
Scissors|剪刀|はさみ|Paper|紙|紙
Backpack|背包|リュックサック|School|學校|学校
Key|鑰匙|鍵|Lost|遺失|なくす
Wallet|錢包|財布|Pocket|口袋|ポケット
Remote control|遙控器|リモコン|Sofa|沙發|ソファ
Alarm clock|鬧鐘|目覚まし時計|Annoying|煩人|うるさい
Refrigerator|冰箱|冷蔵庫|Kitchen|廚房|台所
Washing machine|洗衣機|洗濯機|Spin|旋轉|回る
Glasses|眼鏡|眼鏡|Eyes|眼睛|目
Candle|蠟燭|ろうそく|Light|光|光
Toilet paper|衛生紙|トイレットペーパー|Roll|捲|巻く
Phone charger|手機充電器|スマホの充電器|Cable|線|ケーブル
Headphones|耳機|ヘッドホン|Music|音樂|音楽
Chopsticks|筷子|箸|Pair|一雙|ペア
Fan|電風扇|扇風機|Wind|風|風
Soap|肥皂|石けん|Bubbles|泡泡|泡
Towel|毛巾|タオル|Dry|擦乾|乾かす
Pen|筆|ペン|Ink|墨水|インク
Ladder|梯子|はしご|Climb|爬|登る
Hammer|槌子|ハンマー|Nail|釘子|釘
Suitcase|行李箱|スーツケース|Wheels|輪子|車輪
Calendar|日曆|カレンダー|Date|日期|日付
Battery|電池|電池|Power|電力|電気
Vacuum cleaner|吸塵器|掃除機|Dust|灰塵|ほこり
Lamp|檯燈|電気スタンド|Desk|書桌|机
Teddy bear|泰迪熊|テディベア|Childhood|童年|子どもの頃
Wristwatch|手錶|腕時計|Hands|指針|針
Trash can|垃圾桶|ゴミ箱|Throw|丟|投げる
Nail clippers|指甲剪|爪切り|Click|喀嚓|パチン`,
    place: `
Airport|機場|空港|Waiting|等待|待つ
Beach|海灘|ビーチ|Sand|沙子|砂
Hospital|醫院|病院|White|白色|白
Library|圖書館|図書館|Quiet|安靜|静か
Supermarket|超級市場|スーパー|Trolley|推車|カート
Cinema|電影院|映画館|Dark|黑暗|暗い
Zoo|動物園|動物園|Cage|籠子|おり
School|學校|学校|Bell|鐘聲|チャイム
Museum|博物館|博物館|Old|古老|古い
Swimming pool|游泳池|プール|Blue|藍色|青
Hotel|飯店|ホテル|Key card|房卡|カードキー
Gym|健身房|ジム|Sweat|汗水|汗
Prison|監獄|刑務所|Wall|牆|壁
Temple|寺廟|お寺|Incense|香|線香
Church|教堂|教会|Wedding|婚禮|結婚式
Farm|農場|農場|Early|清早|早起き
Desert|沙漠|砂漠|Thirsty|口渴|のどが渇く
Amusement park|遊樂園|遊園地|Queue|排隊|行列
Train station|火車站|駅|Platform|月台|ホーム
Karaoke|卡拉OK|カラオケ|Microphone|麥克風|マイク
Night market|夜市|夜市|Crowd|人潮|人混み
Convenience store|便利商店|コンビニ|24 hours|二十四小時|二十四時間
Hot spring|溫泉|温泉|Steam|蒸氣|湯気
Aquarium|水族館|水族館|Glass|玻璃|ガラス
Volcano|火山|火山|Danger|危險|危険
Island|島嶼|島|Boat|船|船
Bank|銀行|銀行|Money|錢|お金
Police station|警察局|警察署|Report|報案|届け出
Hair salon|理髮店|美容院|Chair|椅子|椅子
Space station|太空站|宇宙ステーション|Float|漂浮|浮く
Casino|賭場|カジノ|Chips|籌碼|チップ
Stadium|體育場|スタジアム|Cheer|歡呼|歓声
Haunted house|鬼屋|お化け屋敷|Scream|尖叫|悲鳴`,
    hobby: `
Football|足球|サッカー|Goal|球門|ゴール
Basketball|籃球|バスケットボール|Tall|高|背が高い
Swimming|游泳|水泳|Goggles|蛙鏡|ゴーグル
Badminton|羽毛球|バドミントン|Net|網子|ネット
Table tennis|桌球|卓球|Small|小|小さい
Yoga|瑜伽|ヨガ|Mat|墊子|マット
Hiking|登山健行|ハイキング|Boots|靴子|靴
Fishing|釣魚|釣り|Patience|耐心|忍耐
Camping|露營|キャンプ|Fire|火|火
Photography|攝影|写真撮影|Angle|角度|角度
Painting|畫畫|絵を描くこと|Colour|顏色|色
Dancing|跳舞|ダンス|Mirror|鏡子|鏡
Singing|唱歌|歌うこと|Voice|聲音|声
Chess|西洋棋|チェス|Think|思考|考える
Poker|撲克牌|ポーカー|Bluff|虛張聲勢|はったり
Mahjong|麻將|麻雀|Four people|四個人|四人
Video games|電玩遊戲|テレビゲーム|Level|關卡|ステージ
Reading|閱讀|読書|Page|頁|ページ
Cooking|烹飪|料理|Apron|圍裙|エプロン
Gardening|園藝|ガーデニング|Water|水|水
Knitting|編織|編み物|Grandma|奶奶|おばあちゃん
Skiing|滑雪|スキー|Cold|寒冷|寒い
Surfing|衝浪|サーフィン|Balance|平衡|バランス
Skateboarding|滑板|スケートボード|Trick|花式|技
Boxing|拳擊|ボクシング|Gloves|手套|グローブ
Golf|高爾夫球|ゴルフ|Quiet|安靜|静か
Bowling|保齡球|ボウリング|Shoes|鞋子|靴
Tennis|網球|テニス|Racket|球拍|ラケット
Running a marathon|跑馬拉松|マラソン|Long|長|長い
Cycling|騎腳踏車|サイクリング|Helmet|安全帽|ヘルメット
Magic tricks|魔術|手品|Sleeve|袖子|袖
Origami|摺紙|折り紙|Crane|鶴|鶴
Bird watching|賞鳥|バードウォッチング|Binoculars|望遠鏡|双眼鏡
Shopping|逛街購物|買い物|Bag|袋子|袋`,
    job: `
Doctor|醫生|医者|White coat|白袍|白衣
Teacher|老師|先生|Board|黑板|黒板
Police officer|警察|警察官|Uniform|制服|制服
Firefighter|消防員|消防士|Ladder|梯子|はしご
Chef|廚師|シェフ|Hat|帽子|帽子
Pilot|飛行員|パイロット|Sky|天空|空
Astronaut|太空人|宇宙飛行士|Suit|太空衣|スーツ
Dentist|牙醫|歯医者|Fear|恐懼|怖い
Lawyer|律師|弁護士|Argue|辯論|論じる
Farmer|農夫|農家|Weather|天氣|天気
Singer|歌手|歌手|Stage|舞台|舞台
Actor|演員|俳優|Pretend|假裝|演じる
Taxi driver|計程車司機|タクシー運転手|Meter|跳表|メーター
Hairdresser|美髮師|美容師|Chat|聊天|おしゃべり
Programmer|程式設計師|プログラマー|Keyboard|鍵盤|キーボード
Journalist|記者|記者|Question|問題|質問
Detective|偵探|探偵|Clue|線索|手がかり
Magician|魔術師|マジシャン|Rabbit|兔子|うさぎ
Judge|法官|裁判官|Robe|長袍|法服
Nurse|護理師|看護師|Night shift|夜班|夜勤
Vet|獸醫|獣医|Paw|爪子|肉球
Soldier|軍人|兵士|March|行軍|行進
Photographer|攝影師|カメラマン|Smile|微笑|笑顔
Architect|建築師|建築家|Plan|藍圖|設計図
Mechanic|汽車技師|自動車整備士|Oil|機油|オイル
Waiter|服務生|ウェイター|Tray|托盤|お盆
Flight attendant|空服員|客室乗務員|Trolley|推車|カート
Scientist|科學家|科学者|Experiment|實驗|実験
Postal worker|郵差|郵便配達員|Dog|狗|犬
Lifeguard|救生員|ライフセーバー|Whistle|哨子|笛
Politician|政治家|政治家|Promise|承諾|約束
Tour guide|導遊|ツアーガイド|Flag|旗子|旗
Security guard|保全|警備員|Door|門|ドア
Butcher|肉販|肉屋|Cut|切|切る`
  };
  const out = [];
  for (const [theme, t] of Object.entries(L)) for (const line of t.trim().split('\n')) { const [en, zh, ja, a, b, c] = line.split('|'); out.push({ id: theme + ':' + en, theme, word: { en, zh, ja }, hint: { en: a, zh: b, ja: c } }); }
  return out;
})();
if (typeof module !== 'undefined') module.exports = WORDS;
