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
Pineapple|鳳梨|パイナップル|Tropical|熱帶|南国
Sandwich|三明治|サンドイッチ|Layers|夾層|重ねる
Hot dog|熱狗|ホットドッグ|Mustard|芥末醬|マスタード
Fried chicken|炸雞|フライドチキン|Crispy|酥脆|サクサク
Spaghetti|義大利麵|スパゲッティ|Fork|叉子|フォーク
Doughnut|甜甜圈|ドーナツ|Hole|洞|穴
Cookie|餅乾|クッキー|Crumbs|碎屑|かけら
Pudding|布丁|プリン|Wobble|晃動|ぷるぷる
Waffle|格子鬆餅|ワッフル|Squares|方格|四角
Strawberry|草莓|イチゴ|Jam|果醬|ジャム
Mango|芒果|マンゴー|Juicy|多汁|ジューシー
Lemon|檸檬|レモン|Sour|酸|すっぱい
Grapes|葡萄|ぶどう|Bunch|一串|房
Apple|蘋果|りんご|Doctor|醫生|医者
Coconut|椰子|ココナッツ|Hard|堅硬|硬い
Avocado|酪梨|アボカド|Toast|吐司|トースト
Potato|馬鈴薯|じゃがいも|Underground|地下|土の中
Tomato|番茄|トマト|Sauce|醬汁|ソース
Onion|洋蔥|玉ねぎ|Tears|眼淚|涙
Garlic|大蒜|にんにく|Vampire|吸血鬼|吸血鬼
Mushroom|蘑菇|きのこ|Forest|森林|森
Corn|玉米|とうもろこし|Rows|一排排|列
Oyster|牡蠣|牡蠣|Pearl|珍珠|真珠
Crab|螃蟹|カニ|Sideways|橫著走|横歩き
Shrimp|蝦子|エビ|Curl|彎曲|丸まる
Milk|牛奶|牛乳|Bones|骨頭|骨
Yogurt|優格|ヨーグルト|Spoon|湯匙|スプーン
Butter|奶油|バター|Melt|融化|溶ける
Red wine|紅酒|赤ワイン|Cork|軟木塞|コルク
Cola|可樂|コーラ|Fizzy|氣泡|炭酸
Champagne|香檳|シャンパン|Celebrate|慶祝|お祝い
Kimchi|韓式泡菜|キムチ|Jar|罐子|つぼ
Spring roll|春捲|春巻き|Wrap|捲起|巻く
Cotton candy|棉花糖|わたあめ|Cloud|雲|雲
Congee|粥|おかゆ|Sick|生病|病気`,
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
Nail clippers|指甲剪|爪切り|Click|喀嚓|パチン
Television|電視|テレビ|Channel|頻道|チャンネル
Microwave|微波爐|電子レンジ|Beep|嗶嗶聲|チン
Kettle|熱水壺|やかん|Boil|沸騰|沸く
Frying pan|平底鍋|フライパン|Oil|油|油
Stapler|釘書機|ホッチキス|Office|辦公室|オフィス
Eraser|橡皮擦|消しゴム|Mistake|錯誤|間違い
Ruler|尺|定規|Straight|筆直|まっすぐ
Notebook|筆記本|ノート|Lines|線條|罫線
Envelope|信封|封筒|Stamp|郵票|切手
Magnifying glass|放大鏡|虫眼鏡|Bigger|變大|大きく
Thermometer|溫度計|体温計|Fever|發燒|熱
Bandage|OK繃|ばんそうこう|Knee|膝蓋|ひざ
Mattress|床墊|マットレス|Springs|彈簧|ばね
Curtains|窗簾|カーテン|Window|窗戶|窓
Doorbell|門鈴|インターホン|Visitor|訪客|お客さん
Broom|掃帚|ほうき|Witch|女巫|魔女
Bucket|水桶|バケツ|Handle|提把|取っ手
Hairdryer|吹風機|ドライヤー|Hot air|熱風|熱風
Comb|梳子|くし|Teeth|齒|歯
Lipstick|口紅|口紅|Kiss|親吻|キス
Perfume|香水|香水|Spray|噴灑|吹きかける
Necklace|項鍊|ネックレス|Neck|脖子|首
Ring|戒指|指輪|Promise|承諾|約束
Sock|襪子|靴下|Missing one|少一隻|片方ない
High heels|高跟鞋|ハイヒール|Painful|疼痛|痛い
Baseball cap|棒球帽|野球帽|Shade|遮陽|日よけ
Raincoat|雨衣|レインコート|Puddle|水坑|水たまり
Camera|相機|カメラ|Flash|閃光|フラッシュ
Laptop|筆記型電腦|ノートパソコン|Fold|摺疊|折りたたむ
Passport|護照|パスポート|Border|邊境|国境
Credit card|信用卡|クレジットカード|Debt|債務|借金
Balloon|氣球|風船|Pop|爆破|割れる
Matches|火柴|マッチ|Strike|劃|こする
Rubber duck|黃色小鴨|アヒルのおもちゃ|Bath|洗澡|お風呂`,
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
Haunted house|鬼屋|お化け屋敷|Scream|尖叫|悲鳴
Restaurant|餐廳|レストラン|Menu|菜單|メニュー
Coffee shop|咖啡廳|カフェ|Laptop|筆電|パソコン
Nightclub|夜店|ナイトクラブ|Loud|吵鬧|騒がしい
Bookshop|書店|書店|Shelves|書架|棚
Pharmacy|藥局|薬局|Counter|櫃檯|カウンター
Post office|郵局|郵便局|Parcel|包裹|小包
Fire station|消防局|消防署|Siren|警笛|サイレン
Court|法院|裁判所|Wooden hammer|木槌|木づち
University|大學|大学|Lecture|講課|講義
Kindergarten|幼稚園|幼稚園|Nap|午睡|昼寝
Playground|兒童遊樂場|公園の遊び場|Slide|溜滑梯|すべり台
Car park|停車場|駐車場|Ticket|票券|チケット
Petrol station|加油站|ガソリンスタンド|Pump|油槍|ポンプ
Lighthouse|燈塔|灯台|Rocks|岩石|岩
Castle|城堡|城|King|國王|王様
Palace|宮殿|宮殿|Gold|黃金|黄金
Pyramid|金字塔|ピラミッド|Triangle|三角形|三角形
Cave|洞穴|洞窟|Bats|蝙蝠|コウモリ
Waterfall|瀑布|滝|Mist|水霧|しぶき
Jungle|叢林|ジャングル|Vines|藤蔓|つる
Lake|湖|湖|Swan|天鵝|白鳥
Bridge|橋|橋|Cross|跨越|渡る
Elevator|電梯|エレベーター|Buttons|按鈕|ボタン
Rooftop|屋頂|屋上|View|風景|眺め
Basement|地下室|地下室|Stairs|樓梯|階段
Cemetery|墓園|墓地|Flowers|花|花
Harbour|港口|港|Anchor|錨|いかり
Art gallery|美術館|美術館|Frame|畫框|額縁
Theatre|劇院|劇場|Curtain|布幕|幕
Ice rink|溜冰場|スケートリンク|Slip|滑倒|滑る
Ski resort|滑雪場|スキー場|Lift|纜車|リフト
Laundromat|自助洗衣店|コインランドリー|Coins|硬幣|小銭
North Pole|北極|北極|Bear|熊|クマ
The Moon|月球|月|Footprint|腳印|足跡`,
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
Shopping|逛街購物|買い物|Bag|袋子|袋
Volleyball|排球|バレーボール|Jump|跳躍|ジャンプ
Baseball|棒球|野球|Bat|球棒|バット
Rugby|橄欖球|ラグビー|Tackle|擒抱|タックル
Ice skating|溜冰|アイススケート|Blade|冰刀|刃
Snowboarding|單板滑雪|スノーボード|Slope|斜坡|斜面
Scuba diving|水肺潛水|スキューバダイビング|Tank|氣瓶|タンク
Sailing|帆船|ヨット|Wind|風|風
Rowing|划船|ボート漕ぎ|Together|一起|一緒に
Rock climbing|攀岩|ロッククライミング|Rope|繩索|ロープ
Skydiving|跳傘|スカイダイビング|Falling|墜落|落ちる
Bungee jumping|高空彈跳|バンジージャンプ|Elastic|彈性|ゴム
Horse riding|騎馬|乗馬|Saddle|馬鞍|鞍
Archery|射箭|アーチェリー|Target|靶心|的
Fencing|擊劍|フェンシング|Mask|面罩|マスク
Judo|柔道|柔道|Belt|腰帶|帯
Weightlifting|舉重|重量挙げ|Heavy|沉重|重い
Gymnastics|體操|体操|Flexible|柔軟|柔らかい
Skipping rope|跳繩|縄跳び|Count|計數|数える
Darts|飛鏢|ダーツ|Pub|酒吧|パブ
Billiards|撞球|ビリヤード|Chalk|巧克粉|チョーク
Jigsaw puzzles|拼圖|ジグソーパズル|Pieces|碎片|ピース
Crosswords|填字遊戲|クロスワード|Clue|線索|ヒント
Playing the piano|彈鋼琴|ピアノを弾くこと|Black and white|黑白|白黒
Playing the guitar|彈吉他|ギターを弾くこと|Strings|弦|弦
Playing the drums|打鼓|ドラムを叩くこと|Neighbours|鄰居|近所迷惑
Pottery|陶藝|陶芸|Clay|黏土|粘土
Calligraphy|書法|書道|Brush|毛筆|筆
Baking|烘焙|お菓子作り|Oven|烤箱|オーブン
Stargazing|觀星|天体観測|Night|夜晚|夜
Collecting stamps|集郵|切手収集|Album|集冊|アルバム
Kite flying|放風箏|凧揚げ|String|線|糸
Meditation|冥想|瞑想|Breathe|呼吸|呼吸
Watching films|看電影|映画鑑賞|Popcorn|爆米花|ポップコーン
Karaoke night|唱KTV|カラオケ大会|Duet|對唱|デュエット`,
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
Butcher|肉販|肉屋|Cut|切|切る
Surgeon|外科醫生|外科医|Steady hands|手很穩|手先が器用
Pharmacist|藥劑師|薬剤師|Pills|藥丸|錠剤
Psychologist|心理學家|心理学者|Listen|傾聽|聞く
Plumber|水管工|配管工|Leak|漏水|水漏れ
Electrician|電工|電気工事士|Shock|觸電|感電
Carpenter|木匠|大工|Saw|鋸子|のこぎり
Painter|畫家|画家|Easel|畫架|イーゼル
Tailor|裁縫師|仕立て屋|Needle|針|針
Barista|咖啡師|バリスタ|Milk foam|奶泡|ミルクの泡
Bartender|調酒師|バーテンダー|Shake|搖晃|シェイク
Baker|麵包師傅|パン職人|Early|清晨|早朝
Butler|管家|執事|Silver|銀器|銀食器
Cleaner|清潔工|清掃員|Mop|拖把|モップ
Bus driver|公車司機|バスの運転手|Stops|站牌|停留所
Train conductor|列車長|車掌|Announcement|廣播|アナウンス
Ship captain|船長|船長|Wheel|舵輪|舵
Fisherman|漁夫|漁師|Net|漁網|網
Miner|礦工|鉱山労働者|Helmet lamp|頭燈|ヘッドライト
Banker|銀行家|銀行員|Suit|西裝|スーツ
Accountant|會計師|会計士|Tax|稅金|税金
Secretary|秘書|秘書|Schedule|行程|スケジュール
CEO|執行長|社長|Boss|老闆|偉い人
Real estate agent|房屋仲介|不動産屋|House keys|房屋鑰匙|家の鍵
Fashion model|時裝模特兒|ファッションモデル|Pose|姿勢|ポーズ
Fashion designer|時裝設計師|ファッションデザイナー|Sketch|草圖|スケッチ
Film director|電影導演|映画監督|Shout|大喊|叫ぶ
Comedian|喜劇演員|お笑い芸人|Laugh|笑聲|笑い
Dancer|舞者|ダンサー|Rhythm|節奏|リズム
Clown|馬戲團小丑|ピエロ|Nose|鼻子|鼻
DJ|DJ|DJ|Party|派對|パーティー
Author|作家|作家|Blank page|空白頁|白紙
Translator|翻譯員|翻訳者|Two|兩個|二つ
Spy|間諜|スパイ|Secret|秘密|秘密
YouTuber|YouTuber|ユーチューバー|Subscribe|訂閱|チャンネル登録`
  };
  const out = [];
  for (const [theme, t] of Object.entries(L)) for (const line of t.trim().split('\n')) { const [en, zh, ja, a, b, c] = line.split('|'); out.push({ id: theme + ':' + en, theme, word: { en, zh, ja }, hint: { en: a, zh: b, ja: c } }); }
  return out;
})();
if (typeof module !== 'undefined') module.exports = WORDS;
