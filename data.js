// 家電の事故よぼうの問題を作る（ブラウザと node の両方で使う）。
// 中身（どの使い方がなぜ危ないか・どうするか）は、下の SRC の公的な資料（消費者庁・消防庁・NITE・国民生活センター）で確かめたものだけ。家・人はすべて架空。
// 火事から守る（kaji-mamoru）と重ねない：たばこ・ストーブ・こんろ・ほこり（トラッキング）・火災警報器・消火は入れない。
// 問題は2つの形：
//   ad  … 家の見回りの4行のうち、事故につながる使い方（1行）を選ぶ
//   act … 場面を読んで、することを4つから選ぶ
// 乱数 R は呼ぶ回数が毎回同じになるように使う（sort の比較の中では引かない）。同じ tag なら、どの端末でも同じ問題になる。
// KINDS・PRODS・NEUTRAL は最後に足すだけにする（並べ替え・削除をすると過去の日の問題が変わる）。
(function (root) {
  "use strict";
  const LV = ["やさしい", "ふつう", "むずかしい"];

  // 出典（画面の「なぜ」に出す）。2026-11-17 に読んで確かめた（要点は共有フォルダ games/kaden-research.md）
  const SRC = {
    mb: ["消費者庁「あなたのモバイルバッテリーは大丈夫?」", "https://www.caa.go.jp/policies/policy/consumer_safety/child/project_001/mail/20251219/"],
    lib: ["消費者庁「リチウムイオン電池使用製品による発火事故に注意」", "https://www.caa.go.jp/policies/policy/consumer_safety/caution/caution_083/"],
    hj: ["消費者庁「『低価格・高リスク』の非純正バッテリーに注意」", "https://www.caa.go.jp/policies/policy/consumer_safety/caution/caution_077/"],
    btn: ["消費者庁「ボタン電池誤飲を防ぐために!」", "https://www.caa.go.jp/policies/policy/consumer_safety/child/project_001/mail/20210318/"],
    kok: ["国民生活センター「子どものボタン電池の誤飲事故に気をつけましょう！」", "https://www.kokusen.go.jp/news/data/n-20240731_4.html"],
    buy: ["消防庁「リチウムイオン電池 買うとき」", "https://www.fdma.go.jp/relocation/lithium-ion/buying/"],
    use: ["消防庁「リチウムイオン電池 使うとき」", "https://www.fdma.go.jp/relocation/lithium-ion/using/"],
    dis: ["消防庁「リチウムイオン電池 捨てるとき」", "https://www.fdma.go.jp/relocation/lithium-ion/disposing/"],
    nlib: ["NITE「急増！非純正リチウムイオンバッテリーの事故」", "https://www.nite.go.jp/data/000106070.pdf"],
    nw: ["NITE「配線器具の火災に注意！！」", "https://www.nite.go.jp/data/000133752.pdf"],
    np: ["NITE「プラグ・コードの取り扱いに注意」", "https://www.nite.go.jp/data/000117533.pdf"],
    nc: ["NITE「電源コード及び配線器具による事故の防止」", "https://www.nite.go.jp/data/000064155.pdf"],
    rcl: ["消費者庁「リコール情報サイト」", "https://www.recall.caa.go.jp/"],
  };

  // 架空の家の部屋（見回りの場所）
  const PRODS = [
    { n: "リビング" }, { n: "寝室" }, { n: "子ども部屋" }, { n: "台所" }, { n: "仕事部屋" }, { n: "洗面所" }, { n: "玄関" },
  ];
  const MEDIA = ["家の見回り", "へやの点検", "家族のメモ", "おそうじの日"];
  // 問題の無い行（安全な使い方）。x は一緒に出さない種類（正しいやり方が答えの手がかりにならないように）
  const NEUTRAL = [
    { t: () => "充電は、起きている間に、目の届く机の上でしている", x: ["bed", "hot"] },
    { t: () => "小さな電池は、ふたの閉まる箱で、高い棚にしまっている", x: ["button"] },
    { t: () => "コードは、まっすぐのばして、ふまれない所で使っている", x: ["bundle"] },
    { t: () => "電子レンジは、壁のコンセントに1台だけさして使っている", x: ["watt", "tako", "aircon"] },
    { t: () => "モバイルバッテリーには、PSEマークがついているか見た", x: ["hijunsei"] },
    { t: () => "使い終わった電池は、自治体のきまりで回収箱へ出している", x: ["trash"] },
    { t: () => "取扱説明書を、家電ごとに引き出しにまとめてある" },
    { t: () => "家電の型番を、リコールに備えてメモにひかえてある" },
    { t: () => "リコールの情報を、消費者庁のサイトで確かめている" },
    { t: () => "長く使っていない家電は、プラグをぬいて片付けている" },
  ];

  // part:ri:begin（shared-workflows の template/parts/data/ri.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  const ri = (R, a, b) => a + Math.floor(R() * (b - a + 1));
  // part:ri:end
  const pick = (R, arr) => arr[Math.floor(R() * arr.length)];
  const pickN = (R, arr, n) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a.slice(0, n); };
  const shuffle = (R, arr) => pickN(R, arr, arr.length);

  // 広告の問題：言い回しの候補 say から1つ（あやしい行）＋ふつうの行3つ
  function ad(id, say) {
    return (R) => {
      const p = pick(R, PRODS), media = pick(R, MEDIA), si = ri(R, 0, say.length - 1), flag = say[si](p);
      const ok = NEUTRAL.filter((x) => !(x.x || []).includes(id)), lines = pickN(R, ok, 3).map((x) => x.t(p));
      return { type: "ad", media, prod: p.n, q: SAY, opts: shuffle(R, [flag, ...lines]), ans: flag, v: `${PRODS.indexOf(p)}:${si}` };
    };
  }
  // 場面の問題：場面 sit から1つ、正しい行動 good から1つ、まちがい bad から3つ
  function act(sit, good, bad) {
    return (R) => {
      const p = pick(R, PRODS), si = ri(R, 0, sit.length - 1), gi = ri(R, 0, good.length - 1);
      return { type: "act", media: "こんなとき", prod: p.n, q: sit[si](p), opts: shuffle(R, [good[gi](p), ...pickN(R, bad, 3).map((f) => f(p))]), ans: good[gi](p), v: `${PRODS.indexOf(p)}:${si}:${gi}` };
    };
  }

  // 種類：id・難しさ・帳に出す名前・見るところ（ヒント1）・なぜ（正解のあと）・出典・作り方
  const SAY = "事故につながる使い方は、どれ？";
  const KINDS = [
    // ---- やさしい ----
    { id: "bed", lv: 0, name: "寝ている間の充電", src: ["mb", "use"],
      look: "充電している「時間」と「場所」を見てみましょう。",
      why: "充電は、なるべく起きている時に、燃える物のない所でします。寝ている間だと、熱くなっても気づくのがおくれます。",
      make: ad("bed", [() => "モバイルバッテリーを、まくらもとで充電しながら寝る", () => "ふとんの中でスマホを充電したまま、朝まで寝る", () => "ワイヤレスイヤホンを、寝ている間ずっと充電する"]) },
    { id: "hot", lv: 0, name: "暑い所に置く", src: ["mb", "use"],
      look: "電池が、熱くなる所に置かれていませんか。",
      why: "電池は熱に弱く、夏の車の中・直射日光の下・こたつの近くなどは危ない場所です。高温になる所で使わず、置かないようにします。",
      make: ad("hot", [() => "夏の車のダッシュボードに、モバイルバッテリーを置いたまま", () => "直射日光の当たる窓辺で、携帯用扇風機を充電する", () => "こたつの中に、モバイルバッテリーを入れたまま"]) },
    { id: "button", lv: 0, name: "ボタン電池の置き場所", src: ["btn", "kok"],
      look: "小さな子どもの手が届く所を見てみましょう。",
      why: "子どもがボタン電池を飲むと、体の中が短い時間で傷つくことがあります。テーブルに置かず、手の届かない所にしまいます。",
      make: ad("button", [() => "取りかえたボタン電池を、テーブルの上に置いたまま", () => "電池のふたが外れかけたリモコンを、子どもが持っている", () => "使い終わったボタン電池を、床のかごに入れている"]) },
    { id: "tako", lv: 0, name: "たこ足配線", src: ["nw"],
      look: "タップやコードを、どうつないでいるか見ましょう。",
      why: "延長コードやテーブルタップを何本もつなぐ「たこ足配線」はしません。電気が流れすぎて、熱くなり火が出ることがあります。",
      make: ad("tako", [() => "テーブルタップに、別のテーブルタップをつないで使う", () => "延長コードを3本つなげて、部屋の奥まで電気を引く", () => "マルチタップを重ねて、コンセントを6口にふやす"]) },
    // ---- ふつう ----
    { id: "bundle", lv: 1, name: "コードを束ねる・ふむ", src: ["nw", "np"],
      look: "コードの形と、上に何があるかを見ましょう。",
      why: "コードを束ねたり、家具の脚でふんだり、引っぱったりしません。熱がこもったり、中の線が切れたりして、火が出ることがあります。",
      make: ad("bundle", [() => "延長コードを束ねたまま、電気ケトルを使い続ける", () => "テーブルタップのコードを、いすの脚でふんでいる", () => "コードを引っぱって、勢いよくプラグをぬいている"]) },
    { id: "watt", lv: 1, name: "電気の使いすぎ", src: ["nw", "np"],
      look: "いっしょに使う家電の電気の量を足してみましょう。",
      why: "壁の二口コンセントは、2つ合わせて1500Wまで。電子レンジは約1500W、電気ケトルは約1200〜1400Wです。同時に使うと超えます。",
      make: ad("watt", [() => "1つのテーブルタップに、電子レンジと電気ケトルをさす", () => "壁の二口コンセントで、ドライヤーとホットプレートを同時に", () => "電子レンジとホットプレートを、1つのタップで同時に使う"]) },
    { id: "swell", lv: 1, name: "ふくらむ・熱い・におう", src: ["use", "mb"],
      look: "電池がいつもとちがう様子になっていませんか。",
      why: "熱い・ふくらむ・におう・音がするのは異常のサインです。「まだ動くから」と使い続けず、すぐに使うのも充電もやめます。",
      make: ad("swell", [() => "ふくらんだモバイルバッテリーを、まだ動くので使う", () => "充電中に変なにおいがしたが、そのまま充電を続ける", () => "持てないほど熱くなったバッテリーで、充電を続ける"]) },
    { id: "drop", lv: 1, name: "落とした・おされた電池", src: ["nlib", "use"],
      look: "電池に強い力がかかっていませんか。",
      why: "電池に強い衝撃や力をかけないようにします。落として形が変わった電池は、使うのをやめます。中がこわれて火が出ることがあります。",
      make: ad("drop", [() => "落として形が変わったバッテリーを、そのまま使う", () => "へこんだスマホのバッテリーを、気にせず充電する", () => "かばんの底で重い物にはさまれたまま、充電している"]) },
    { id: "trash", lv: 1, name: "電池の捨て方", src: ["dis", "mb"],
      look: "使い終わった電池を、どこに出していますか。",
      why: "電池をほかのごみに混ぜると、ごみ収集車や処理場の火事のもとになります。使い切ってから、自治体のきまりや回収箱で出します。",
      make: ad("trash", [() => "使い終わったモバイルバッテリーを、燃えるごみに入れた", () => "古いワイヤレスイヤホンを、ほかのごみとまとめて出す", () => "充電式の電池を、空き缶といっしょにごみ袋に入れる"]) },
    { id: "sos", lv: 1, name: "電池の異常のとき", src: ["use", "nlib"],
      look: "まず、電池を使い続けるかどうかを考えましょう。",
      why: "異常に気づいたら、すぐに使うのも充電もやめます。こまったら、買った店や作った会社に相談します。形を無理に戻しません。",
      make: act([() => "充電中のモバイルバッテリーが、持てないほど熱い。どうする？", () => "スマホのバッテリーが、ふくらんできた。どうする？", () => "充電中のバッテリーから、パチパチと音がする。どうする？"],
        [() => "すぐに使うのと充電をやめる", () => "使うのも充電もやめ、店や会社に相談する"],
        [() => "まだ動くので、そのまま使い続けて、様子を見る", () => "ふとんでくるんで、そのまま様子を見る", () => "かばんに入れて、外へ持ち歩く", () => "手でおして、ふくらみを元に戻す"]) },
    { id: "gooin", lv: 1, name: "ボタン電池を飲んだかも", src: ["kok", "btn"],
      look: "体の中で傷が広がる前に、何をするとよいでしょう。",
      why: "ボタン電池を飲んだかもしれないときは、無理に吐かせず、大きな声も出さず、すぐに医療機関で診てもらいます。",
      make: act([() => "子どもがボタン電池を飲みこんだかもしれない。どうする？", () => "床にあったボタン電池が、子どもの近くで消えた。どうする？"],
        [() => "すぐに医療機関で診てもらう", () => "無理に吐かせず、すぐに病院へ行く"],
        [() => "さかさまにして、無理に吐かせる", () => "大きな声で、子どもをしかる", () => "明日まで、家で様子を見て待つ", () => "うんちで出てくるのを家で待つ"]) },
    // ---- むずかしい ----
    { id: "hijunsei", lv: 2, name: "あやしい安い電池", src: ["hj", "nlib", "buy"],
      look: "その電池は、だれが作ったか分かりますか。",
      why: "安い非純正の電池には、安全の仕組みが足りないものがあります。事故はネットで買った物・充電中が多く、建物が全焼した例もあります。",
      make: ad("hijunsei", [() => "連絡先のわからない、安い非純正バッテリーを掃除機に", () => "ネットで買った非純正の交換電池を、電動工具に使う", () => "PSEマークの無いモバイルバッテリーを、毎日使う"]) },
    { id: "nejiri", lv: 2, name: "コードの手作り修理", src: ["nc"],
      look: "コードを、自分で直したりつないだりしていませんか。",
      why: "コードをねじってつないだり、テープで直したりしません。そこが熱くなり、火事で人が亡くなった例もあります。",
      make: ad("nejiri", [() => "切れたコードをねじってつなぎ、そのまま使い続ける", () => "破れたコードを、ビニールテープでまいて使い続ける", () => "短いコードを切って、別のコードとつなぎ直した"]) },
    { id: "aircon", lv: 2, name: "タップで使えない家電", src: ["nw", "nc"],
      look: "たくさん電気を使う家電を、どこにさしていますか。",
      why: "エアコンやオイルヒーターなど、タップや延長コードで使えない家電があります。コードリールは巻いたままだと使える電気が減ります。",
      make: ad("aircon", [() => "エアコンの電源を、テーブルタップからとっている", () => "オイルヒーターを、延長コードにさして使っている", () => "コードリールを巻いたまま、電気をたくさん使う家電に"]) },
    { id: "where", lv: 2, name: "リコールを調べる", src: ["rcl", "buy"],
      look: "売る人ではなく、国や公の機関の情報を探しましょう。",
      why: "リコール（回収・修理など）は、消費者庁のリコール情報サイトやNITEの「SAFE-Lite」で調べられます。買ったあとも時々確かめます。",
      make: act([() => "家の家電がリコールの対象か調べたい。どこで確かめる？", () => "古いモバイルバッテリーが回収されていないか、どこで調べる？"],
        [() => "消費者庁のリコール情報サイト", () => "NITEの「SAFE-Lite」"],
        [() => "知り合いから聞いた、近所のうわさ", () => "SNSでいちばん広まった投稿", () => "フリマアプリの商品の説明ページ", () => "通販サイトの口コミのランキング"]) },
    { id: "buy", lv: 2, name: "買う前に見る所", src: ["buy", "nlib", "mb"],
      look: "事故が起きたとき、だれに連絡できるかも大事です。",
      why: "モバイルバッテリーは PSE マークを確かめます。作った会社や国内の問い合わせ先がはっきりした物を選びます。",
      make: act([() => "モバイルバッテリーを買う前に、まず確かめるのは？", () => "充電式の家電をネットで選ぶとき、確かめたいのは？"],
        [() => "PSEマークと、作った会社の連絡先", () => "国内の問い合わせ先が書いてあるか"],
        [() => "いちばん値段が安くて、お得かどうか", () => "色や形がかわいくて、好みかどうか", () => "口コミの星の数が多いかどうかだけ", () => "「大人気」と書いてあるかどうか"]) },
    { id: "recall", lv: 2, name: "リコールの対象だったら", src: ["nlib", "rcl"],
      look: "リコールが始まったあとにも、事故は起きています。",
      why: "リコールの対象と分かったら使うのをやめ、会社の回収・交換・修理の案内に従います。リコール後に起きた事故も多くあります。",
      make: act([() => "使っているバッテリーが、リコールの対象だった。どうする？", () => "家の加湿器が、リコールの対象だと分かった。どうする？"],
        [() => "使うのをやめ、会社の回収や修理の案内に従う", () => "使うのをやめて、作った会社に連絡する"],
        [() => "まだ動くので、気にせずそのまま使い続ける", () => "だれにも言わず、そのまま燃えるごみに出す", () => "知り合いに、ただでゆずってあげる", () => "自分で分解して、こわれた所を直して使う"]) },
  ];
  const BY = Object.fromEntries(KINDS.map((k) => [k.id, k]));
  // 2段目「なぜ危ない？」の3つの分け方（見回りの問題だけ）。中身は各種類の why と同じ資料による（game-dev.md「1問を深くする」）
  // 種類を足したら GRP にも足す（QA が見回りの種類全部にあるかを見る）
  const GROUPS = {
    place: { name: "置き場所・使う時", sub: "寝ている間・暑い所・子どもの近く・ごみ" },
    wire: { name: "電気のつなぎ方", sub: "つなぎすぎ・束ねる・流しすぎ・手作り" },
    cond: { name: "電池・製品の状態", sub: "ふくらむ・こわれた・あやしい電池" },
  };
  const GRP = { bed: "place", hot: "place", button: "place", trash: "place", tako: "wire", bundle: "wire", watt: "wire", nejiri: "wire", aircon: "wire", swell: "cond", drop: "cond", hijunsei: "cond" };
  const kindsOf = (lv) => KINDS.filter((k) => k.lv === lv).map((k) => k.id);

  // part:seedOf:begin（shared-workflows の template/parts/data/seedOf.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function seedOf(str) { let h = 2166136261; for (const ch of String(str)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
  // part:seedOf:end
  // part:rng:begin（shared-workflows の template/parts/data/rng.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  // part:rng:end

  // 1問を作る。tag は「種類|種」（例 "cure|2026-11-07:d0"）。同じ tag ならいつも同じ問題
  function make(tag) {
    const [kind] = String(tag).split("|"), k = BY[kind];
    if (!k) return null;
    const p = k.make(rng(seedOf(tag)));
    return { tag, kind, lv: k.lv, name: k.name, look: k.look, why: k.why, src: k.src.map((s) => SRC[s]), grp: GRP[kind] || null, ...p };
  }
  // 同じ問題かを見分ける鍵（種類・商品・言い回し・選び肢の組）
  const keyOf = (P) => `${P.kind}:${P.v}:${P.opts.slice().sort().join("/")}`;

  // part:hardPick:begin（shared-workflows の template/parts/data/hardPick.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function hardPick(date, pool, extra, n) { const ord = (a) => a.slice().sort((x, y) => seedOf("hard-order:" + x) - seedOf("hard-order:" + y)), p = ord(pool), e = ord(extra || []); while (p.length < 2 * n && e.length) p.push(e.shift()); const s = (Math.floor(Date.parse(date) / 864e5) * n) % p.length; return Array.from({ length: Math.min(n, p.length) }, (_, i) => p[(s + i) % p.length]); }
  // part:hardPick:end
  // 2026-12-28 から上級の種類は前の日と重ならないよう回して選ぶ（上級が前の日と同じ種類 63%。5種類から3つをでたらめに選ぶと6割重なる）。
  // 足りない種類は「ふつう」から足す。今日のむずかしい1問は上級の3種類のほかから選ぶ。過去の日の問題は変えない
  const HARD_ROT_FROM = "2026-12-28";
  const hardWin = (date) => hardPick(date, kindsOf(2), kindsOf(1), 3);
  // 今日の5問（やさしい2・ふつう2・むずかしい1）。種類は重ねない
  function dailyTags(date) {
    const R = rng(seedOf("day:" + date)), e = pickN(R, kindsOf(0), 2), n = pickN(R, kindsOf(1), 2), h = pickN(R, date >= HARD_ROT_FROM ? kindsOf(2).filter((x) => !hardWin(date).includes(x)) : kindsOf(2), 1);
    return [...e, ...n, ...h].map((id, i) => `${id}|${date}:d${i}`);
  }
  // 上級の3問（むずかしいだけ・今日の5問のむずかしいとは別の種類）
  function hardTags(date) {
    if (date >= HARD_ROT_FROM) return hardWin(date).map((id, i) => `${id}|${date}:h${i}`);
    const dh = dailyTags(date)[4].split("|")[0], R = rng(seedOf("hard:" + date)), h = pickN(R, kindsOf(2).filter((x) => x !== dh), 3);
    return h.map((id, i) => `${id}|${date}:h${i}`);
  }

  const KADEN = { KINDS, BY, GROUPS, GRP, LV, SRC, PRODS, MEDIA, NEUTRAL, kindsOf, seedOf, rng, make, keyOf, dailyTags, hardTags, pickN };
  if (typeof module !== "undefined" && module.exports) module.exports = KADEN; else root.KADEN = KADEN;
})(typeof self !== "undefined" ? self : this);
