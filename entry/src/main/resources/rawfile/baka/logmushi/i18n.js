// バカゲー共通の言語えらび（全ゲームで使う）
// 決め方：①本人が🌐で選んだ言語（localStorage）→ ②IP から国（/baka/geo.json、nginx の GeoIP2・DB-IP Lite）→ ③ブラウザの言語 → 英語
// 使い方（各ゲーム）：
//   <script src="../logmushi/i18n.js"></script>   ※お辞儀ハンコは /baka/logmushi/i18n.js
//   BakaI18n.ready((lang) => { ... ここで画面を作る ... });
//   const t = BakaI18n.t(TEXT);   // TEXT = { ja: {...}, en: {...}, zh: {...}, tw: {...}, ko: {...}, es: {...}, pt: {...} }
//   t('title')  → いまの言語の文字（なければ英語 → 日本語）
//   t('score', { n: 120 }) → 「{n}」を差しこむ
//   BakaI18n.button()   → 右上に🌐ボタンを出す（選ぶとページを読みなおす）
// テスト：URL に ?lang=en などで言語を固定できる。
// keigamesstudio.com への引っ越し：dezapatto.com の記録を1回だけ受けとる（ほかより先に動かす）
/* kg-migrate v1（2026-10-12）dezapatto.com から keigamesstudio.com へ、遊んだ記録（localStorage）を1回だけ引っ越す。
   dezapatto.com の古い URL は 301 で「…#kgfrom=dz」つきでここへ来る → 記録がまだなら dezapatto.com/kg-bridge.html へ一瞬だけ行き、
   記録を URL の # に入れて戻ってくる → こちらにまだないキーだけ書く → 印 kg-migrated-v1 を残して、もうやらない。
   よそから作った #kgmig は受け取らない（行く前に作った合い言葉 kg-mig-nonce と同じときだけ）。失敗してもゲームは止めない。 */
(function () {
  try {
    var TEST = /[?&]kgmigtest=1/.test(location.search);
    if (location.hostname !== 'keigamesstudio.com' && !TEST) return;
    var ls = window.localStorage, ss = window.sessionStorage;
    var MARK = 'kg-migrated-v1', TRY = 'kg-mig-try', NONCE = 'kg-mig-nonce', BUF = 'kg-mig-buf-';
    var BRIDGE = (TEST && window.KG_BRIDGE) || 'https://dezapatto.com/kg-bridge.html';
    var hash = location.hash || '';
    var q = function (k) { var m = hash.match(new RegExp('[#&]' + k + '=([^&]*)')); return m ? decodeURIComponent(m[1]) : null; };
    var rest = hash.replace(/^#/, '').split('&').filter(function (p) { return p && !/^(kgfrom|kgmig|kgpart|kgn|kgnonce)=/.test(p); }).join('&');
    var clean = function () {
      var h = rest || ss.getItem('kg-mig-hash') || '';
      try { ss.removeItem('kg-mig-hash'); } catch (e) { }
      try { history.replaceState(history.state, '', location.pathname + location.search + (h ? '#' + h : '')); } catch (e) { }
    };
    var go = function (part) {
      var back = location.href.replace(/#.*$/, '');
      try { window.stop(); } catch (e) { }
      location.replace(BRIDGE + '#back=' + encodeURIComponent(back) + '&part=' + part + '&nonce=' + ss.getItem(NONCE));
    };
    var data = q('kgmig');
    if (data !== null) {
      var nonce = ss.getItem(NONCE), part = +q('kgpart') || 0, n = +q('kgn') || 0;
      if (!nonce || q('kgnonce') !== nonce || ls.getItem(MARK)) { clean(); return; }
      if (data === 'ERR' || n < 1) { ls.setItem(MARK, JSON.stringify({ t: Date.now(), n: 0, err: 1 })); ss.removeItem(NONCE); clean(); return; }
      ss.setItem(BUF + part, data);
      if (part + 1 < n) { go(part + 1); return; }
      var s = '';
      for (var i = 0; i < n; i++) { s += ss.getItem(BUF + i) || ''; ss.removeItem(BUF + i); }
      ss.removeItem(NONCE);
      var b = atob(s.replace(/-/g, '+').replace(/_/g, '/')), u = new Uint8Array(b.length);
      for (var j = 0; j < b.length; j++) u[j] = b.charCodeAt(j);
      var obj = JSON.parse(new TextDecoder('utf-8').decode(u)), got = 0, skip = 0;
      for (var k in obj) {
        if (!Object.prototype.hasOwnProperty.call(obj, k) || typeof obj[k] !== 'string' || /^kg-/.test(k)) continue;
        try { if (ls.getItem(k) === null) { ls.setItem(k, obj[k]); got++; } else skip++; } catch (e) { skip++; }
      }
      ls.setItem(MARK, JSON.stringify({ t: Date.now(), n: got, skip: skip }));
      clean();
      return;
    }
    if (!/[#&]kgfrom=dz/.test(hash)) return;
    if (ls.getItem(MARK)) { clean(); return; }
    if (Date.now() - (+ls.getItem(TRY) || 0) < 60000) { clean(); return; }
    ls.setItem(TRY, String(Date.now()));
    var r = new Uint8Array(12); crypto.getRandomValues(r);
    ss.setItem(NONCE, Array.prototype.map.call(r, function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''));
    if (rest) ss.setItem('kg-mig-hash', rest);
    go(0);
  } catch (e) { try { console.warn('kg-migrate', e); } catch (e2) { } }
})();
/* kg-xsrc v1（2026-10-19）ゲームの「X でポスト」を、そのゲームを出した @keigameslog の投稿（配信元ポスト）に向ける。
   ユーザーの決まり：シェアはゲームの URL ではなく配信元ポストを引用させて、本編の投稿とアカウントに人を集める。
   ・新作を X に出したら、下の XSRC に「'フォルダ名': '投稿の番号',」を1行足すだけ（/baka/<名前>/ と /<名前>/ のどちらでも効く）
   ・X の投稿画面（x.com/intent/post・intent/tweet・twitter.com/share）を window.open か <a> で開くとき、url を配信元ポストにし、
     文の中のゲームの URL（keigamesstudio.com・dezapatto.com）は消す。スマホの共有シート（navigator.share）は文の中の URL を配信元ポストに。
   ・表にないゲームは何もしない。url がすでに x.com の投稿なら（陣とりなど自前で入れているもの）そのまま。 */
(function () {
  var XSRC = {
    totonoi: '2134955826532233271',      // 整いおじさん（12/21）
    saibankan: '2134572131409408102',      // 好きに裁ける裁判官（12/20）
    yukimaki: '2133471506558849243',      // 転がるおじさん（12/17）
    nabefuri: '2132959600869888451',      // せまい町中華の鍋振り（12/16）
    milkmaid: '2133123645103050866',      // 名画で牛乳チキンレース（12/16）
    enpitsu: '2132766167072952456',      // 鉛筆削り（12/15）
    madofuki: '2132426621932253517',      // 窓ふき（12/14）
    monburan: '2129143346094592273',      // モンブランしぼり（12/5）
    nazodance3d: '2129032026099777903',      // 謎ダンス食堂 3D（12/5）
    tsue: '2126474162210496589',      // 杖えらび（11/28）
    pizza: '2125795976715944365',      // くるくるピザ生地（11/26）
    sign: '2122242876596003283',      // 転売阻止サイン会（11/16）
    oogoe: '2120122617042755725',      // 大声で、カラスを飛ばせ（11/10）
    tape: '2119727556681474534',      // テープ一枚で何億円（11/9）
    taishin: '2118643389935858003',      // 耐震コンテスト（11/6）
    shirasu: '2118322786100015280',      // 最強のしらす丼（11/5）
    mato: '2117960418358624448',      // ダーツの的、自分から当たりにいく（11/4）
    sweater: '2117040388964036709',      // セーター屋さん（11/2）
    gyoretsu: '2116332040840953872',      // 店ごと走るラーメン屋（10/31）
    sedai: '2115361711771504667',      // やると世代がバレるゲーム（10/28）
    nekokabuse: '2131945238872932712', // 猫、何匹かぶれる？（12/13）
    hoken: '2131730731642823106',      // 体温計こすって保健室（12/12）
    shanai: '2131311721105232081',      // 事故ドライブ（12/11）
    demoncore: '2131250991714763210',      // デーモンコア実験（12/11）
    nekohae: '2130873259491307627',      // ねこバシ（12/10）
    mochitsuki: '2130570575684960761',      // ベランダ餅つき（12/9）
    ojipack: '2128382156389130519',      // 近所のおじさんパック（12/3）
    riyuu: '2128355982346752307',      // 言い訳ルーレット（12/3）
    inuki: '2127609717744976069',      // 落とすな！ふた射抜き（12/1）
    bakugai: '2126995716023439564',    // 30秒 無限カード爆買い
    aori: '2108496639099056149',        // あおり運転、ぶっ飛べ！
    medamayaki: '2108494629838692861',  // かたむけ目玉焼き
    kaisatsu: '2108401697882329421',    // 改札タッチ・極
    ojigi: '2108346402095112522',       // お辞儀ハンコ（/ojigi/）
    kakizome: '2108686443065299257',    // 書き初めファイター
    pinpon: '2108739297952358520',      // ピンポン、出る？
    waribashi: '2108858347181216069',   // 割り箸、きれいに割れない
    match: '2109041289585189350',       // ときめきスワイプ
    tissue: '2109116788076421442',      // ティッシュを1枚だけ引き抜け
    tehai: '2109209200866000911',       // その写真、指名手配。
    denwa: '2109252674273063233',       // その着信、出る？
    latte: '2109492399080985023',       // ラテアート・シミュレーター
    tensei: '2110171868129063317',      // 転生シミュレーター
    nigeru: '2110576693786362068',      // 回転寿司のネタ、逃げる。
    slider: '2110716176171184232',      // ウォータースライダー、飛びすぎ
    ningen: '2110866222321639753',      // 人間だと証明しろ！
    jintori: 'https://x.com/keigames_jpn/status/2114920490905301118',     // 日本地図の陣とりバトル（10/28〜 陣とり専用 @keigames_jpn の固定ポスト。ページでも自前で入れている）
    shiki: '2111328352179265819',       // 指揮者、暴れすぎ
    kiriban: '2111628067299115013',     // キリ番ゲッター
    sumu: '2112006803835986132',        // 描いた家に、本当に人が住む
    buzz: '2112091400892498236',        // なにを投稿してもバズるシミュレーター
    sanma: '2112388514688192561',       // 七輪でさんまを焼く
    hanabi: '2112516420466790549',
    lantern: '2113552695332413879',      // 天燈を上げる
    paki: '2113591611087372409',      // パキッとさせるな
    gomi: '2113781831854370981',      // ゴミ箱に連続何回？
    orgel: '2114594256258322711',      // オルゴールをつくる
    shiokuri: '2115010827745193990',      // 仕送りをぶっ飛ばして届ける
    haizen: '2120811964209483839',        // ネコ型配膳ロボ（11/12 投稿）
    kabekeri: '2123351489741807994',      // 巨人、壁を蹴るのがへた（11/19 投稿）
    shigosen: '2123786892185604506',      // 歳が変わる子午線（11/20 投稿）
    hakanai: '2123989863838212235',      // 儚い女になりたい（11/21 投稿）
    sakin: '2124142636101771624',      // 世界の金を、ぜんぶ集めたい（11/21 投稿）
    hatofun: '2124446373953368327',      // 駅のハト、ねらって落とす（11/22 投稿）
    nigezushi: '2124748685670338851',      // 逃げ寿司（11/23 投稿）
    inu: '2125100449460318617',      // 犬に全力で歓迎される（11/24 投稿）
    shashin1000: '2114224226718929201',      // 1000人の集合写真      // 打ち上げ花火の玉をつくる
    namae: '2112842711447519472',       // ランダムな文字で名前をつける
    sticker: '2109915088316707111',     // ぷくっとシール帳（/sticker/、i18n.js を読んでいる）
    kaisendon: '2109946796474831105',   // こぼすな！海鮮丼（/kaisendon/、i18n.js を読んでいないので今は効かない）
    rakugaki: '2107414651080499356'     // らくがき劇場（/rakugaki/、i18n.js を読んでいないので今は効かない）
  };
  try {
    var parts = location.pathname.split('/').filter(Boolean);
    var key = parts[0] === 'baka' ? parts[1] : parts[0];
    var id = key && XSRC[key];
    if (!id) return;
    var SRC = /^https?:/.test(id) ? id : 'https://x.com/keigameslog/status/' + id; // ほかのアカウントの投稿は URL ごと書く
    var GAME = /https?:\/\/(?:www\.)?(?:keigamesstudio|dezapatto)\.com\/[^\s"'<>）)]*/g;
    var isPost = function (u) { return /^https?:\/\/(?:www\.)?(?:x|twitter)\.com\/(?:intent\/(?:post|tweet)|share)(?:[?#]|$)/.test(u); };
    var fix = function (u) {
      try {
        if (typeof u !== 'string' && !(u instanceof URL)) return u;
        var str = String(u);
        if (!isPost(str)) return u;
        var url = new URL(str);
        var cur = url.searchParams.get('url') || '';
        if (/^https?:\/\/(?:www\.)?(?:x|twitter)\.com\/[^/]+\/status\//.test(cur)) return u; // もう配信元ポスト
        var text = url.searchParams.get('text');
        if (text != null) url.searchParams.set('text', text.replace(GAME, '').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').replace(/\s+$/, ''));
        url.searchParams.set('url', SRC);
        return url.toString();
      } catch (e) { return u; }
    };
    window.KgXsrc = { url: SRC, fix: fix };
    var open0 = window.open;
    window.open = function (u) { var a = Array.prototype.slice.call(arguments); a[0] = fix(u); return open0.apply(window, a); };
    document.addEventListener('click', function (e) {
      var a = e.target && e.target.closest && e.target.closest('a[href]');
      if (a && isPost(a.href)) { var f = fix(a.href); if (f !== a.href) a.href = f; }
    }, true);
    if (navigator.share) {
      var share0 = navigator.share.bind(navigator);
      var shareW = function (d) {
        try {
          if (d && typeof d === 'object') {
            d = Object.assign({}, d);
            var hadGame = (d.url && GAME.test(d.url)) || (d.text && (GAME.lastIndex = 0, GAME.test(d.text)));
            GAME.lastIndex = 0;
            if (d.url && /keigamesstudio|dezapatto/.test(d.url)) d.url = SRC;
            if (d.text) { d.text = d.text.replace(GAME, SRC); GAME.lastIndex = 0; }
            if (hadGame && d.url === SRC && d.text && d.text.indexOf(SRC) >= 0) delete d.url; // 文にもあるなら二重にしない
          }
        } catch (e) { }
        return share0(d);
      };
      try { Object.defineProperty(navigator, 'share', { configurable: true, writable: true, value: shareW }); } catch (e) { navigator.share = shareW; }
    }
  } catch (e) { try { console.warn('kg-xsrc', e); } catch (e2) { } }
})();
(function () {
  'use strict';
  const LANGS = [
    ['ja', '日本語'], ['en', 'English'], ['zh', '简体中文'], ['tw', '繁體中文'], ['ko', '한국어'], ['es', 'Español'], ['pt', 'Português'],
  ];
  const HTML_LANG = { ja: 'ja', en: 'en', zh: 'zh-Hans', tw: 'zh-Hant', ko: 'ko', es: 'es', pt: 'pt' };
  const KEY = 'baka-lang';
  const ES = 'ES MX AR CO CL PE VE EC GT CU BO DO HN PY SV NI CR PA UY PR GQ'.split(' ');
  const PT = 'BR PT AO MZ CV GW ST TL'.split(' ');
  function fromCountry(c) {
    if (!c || c === 'XX') return null;
    if (c === 'JP') return 'ja';
    if (c === 'CN' || c === 'SG') return 'zh';
    if (c === 'TW' || c === 'HK' || c === 'MO') return 'tw';
    if (c === 'KR') return 'ko';
    if (ES.includes(c)) return 'es';
    if (PT.includes(c)) return 'pt';
    return 'en';
  }
  function fromBrowser() {
    const l = (navigator.languages && navigator.languages[0]) || navigator.language || 'en';
    const s = l.toLowerCase();
    if (s.startsWith('ja')) return 'ja';
    if (s.startsWith('zh')) return /tw|hk|mo|hant/.test(s) ? 'tw' : 'zh';
    if (s.startsWith('ko')) return 'ko';
    if (s.startsWith('es')) return 'es';
    if (s.startsWith('pt')) return 'pt';
    return 'en';
  }
  const ok = (l) => LANGS.some((x) => x[0] === l);
  const get = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const set = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { } };
  const sget = (k) => { try { return sessionStorage.getItem(k); } catch (e) { return null; } };
  const sset = (k, v) => { try { sessionStorage.setItem(k, v); } catch (e) { } };

  let lang = null, waiting = [], decided = false;
  function decide(l) {
    if (decided) return; decided = true;
    lang = ok(l) ? l : 'en';
    try { document.documentElement.lang = HTML_LANG[lang]; } catch (e) { }
    onReadyDom(() => { fixPage(lang); markReady(); setTimeout(() => fixPage(lang), 1500); });
    const w = waiting; waiting = [];
    for (const f of w) { try { f(lang); } catch (e) { console.error(e); } }
    if (w.length) markReady();
  }
  (function start() {
    let q = null; try { q = new URLSearchParams(location.search).get('lang'); } catch (e) { }
    if (ok(q)) return decide(q);
    const chosen = get(KEY); if (ok(chosen)) return decide(chosen);
    const cached = sget(KEY + '-geo'); if (ok(cached)) return decide(cached);
    // 国の記録（7日）：別のタブ・別のゲームを開いたときも、geo.json を待たずにすぐ画面を出す
    try { const g = JSON.parse(get(KEY + '-geo7') || 'null'); if (g && ok(g.l) && Date.now() - g.t < 7 * 864e5) return decide(g.l); } catch (e) { }
    // ブラウザが日本語なら日本語に決めて待たない（最初に開いたとき、ボタンが空のまま待たされないように。2026-10-15）
    if (fromBrowser() === 'ja') return decide('ja');
    if (!/^https?:$/.test(location.protocol)) return decide(fromBrowser());
    const timer = setTimeout(() => decide(fromBrowser()), 600);
    fetch('/baka/geo.json', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => { const l = fromCountry(j && j.country) || fromBrowser(); sset(KEY + '-geo', l); set(KEY + '-geo7', JSON.stringify({ l, t: Date.now() })); clearTimeout(timer); decide(l); })
      .catch(() => { clearTimeout(timer); decide(fromBrowser()); });
  })();

  // どのゲームにもある「← バカゲー一覧」のリンクと、日本語のまま残ったタブの題名を、言語が決まったら置きかえる
  const BACK = { ja: '← バカゲー一覧', en: '← All Baka Games', zh: '← 沙雕小游戏一览', tw: '← 沙雕小遊戲一覽', ko: '← 바보 게임 목록', es: '← Todos los juegos', pt: '← Todos os jogos' };
  const TITLES = {
    '/baka/': { en: 'Kei Games: Baka Games', zh: 'Kei Games 的沙雕小游戏', tw: 'Kei Games 的沙雕小遊戲', ko: 'Kei Games 바보 게임', es: 'Kei Games: Juegos absurdos', pt: 'Kei Games: Jogos absurdos' },
    '/baka/shiokuri/': { en: "Blast the Care Package Home", zh: "把爱心包裹轰到家", tw: "把愛心包裹轟到家", ko: "엄마 택배, 날려서 배달", es: "Envía el paquete de mamá a cañonazos", pt: "Mande o pacote da mamãe no canhão" },
    '/baka/orgel/': { en: "Make a Music Box", zh: "做一个八音盒", tw: "做一個音樂盒", ko: "오르골 만들기", es: "Haz una caja de música", pt: "Faça uma caixinha de música" },
    '/baka/shashin1000/': { en: 'Group Photo of 1,000', zh: '1000人的集体照', tw: '1000人的團體照', ko: '1000명의 단체 사진', es: 'Foto grupal de 1000', pt: 'Foto em grupo de 1000' },
    '/baka/gomi/': { en: 'How Many In A Row?', zh: '连续扔进垃圾桶几次？', tw: '連續丟進垃圾桶幾次？', ko: '쓰레기통에 연속 몇 번?', es: '¿Cuántas seguidas?', pt: 'Quantas seguidas?' },
    '/baka/paki/': { en: 'Don’t Let It Snap', zh: '别让它“咔”', tw: '別讓它「喀」', ko: '딸깍 금지', es: '¡Que no cruja!', pt: 'Não Deixe Estalar' },
    '/baka/lantern/': { en: 'Release a Sky Lantern', zh: '放天灯', tw: '放天燈', ko: '천등 날리기', es: 'Suelta un farol de los deseos', pt: 'Solte uma lanterna dos desejos' },
    '/baka/sanma/': { en: "Grilling Saury on a Shichirin", zh: "用七轮烤秋刀鱼", tw: "用七輪烤秋刀魚", ko: "시치린에 꽁치 굽기", es: "Sanma al shichirin", pt: "Sanma na shichirin" },
    '/baka/tako/': { en: 'Octopus Stamp Book', zh: '章鱼集章册', tw: '章魚集章冊', ko: '문어 스탬프북', es: 'Libro de sellos del pulpo', pt: 'Livro de carimbos do polvo' },
    '/baka/densha/': { en: 'This Train: Ride or Wait?', zh: '这趟电车，上还是等？', tw: '這班電車，上還是等？', ko: '이 전철, 탈까? 기다릴까?', es: 'Este tren: ¿subes o esperas?', pt: 'Esse trem: entra ou espera?' },
    '/baka/awa/': { en: 'The Perfect Beer Foam', zh: '啤酒泡沫，刚刚好', tw: '啤酒泡沫，剛剛好', ko: '맥주 거품, 딱 좋게', es: 'La espuma perfecta', pt: 'A espuma perfeita' },
    '/baka/takoyaki/': { en: 'Takoyaki: Flip It Right', zh: '章鱼烧，咕噜翻个面', tw: '章魚燒，咕嚕翻個面', ko: '타코야키, 휙 뒤집어', es: 'Takoyaki: ¡dale la vuelta!', pt: 'Takoyaki: vira na hora!' },
  };
  function fixPage(L) {
    if (L === 'ja') return;
    try {
      for (const a of document.querySelectorAll('a')) { if (a.children.length === 0 && /バカゲー一覧/.test(a.textContent)) a.textContent = BACK[L] || BACK.en; }
      const tt = TITLES[location.pathname.replace(/index.html$/, '')];
      if (tt && /[぀-ヿ]/.test(document.title)) document.title = tt[L] || tt.en;
    } catch (e) { }
  }
  // 画面の文字が入ったら <html class="kg-ready">。各ゲームの head の <style id="kg-boot"> が、それまで中身を見せない
  // （最初に開いたとき、文字のない空のボタンの形が見えないように。2026-10-15）
  function markReady() { try { document.documentElement.classList.add('kg-ready'); } catch (e) { } }
  function onReadyDom(f) { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', f); else f(); }

  function fill(str, vars) { return vars ? String(str).replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m)) : String(str); }

  window.BakaI18n = {
    LANGS,
    get lang() { return lang || 'ja'; },
    ready(f) { if (decided) { try { f(lang); } finally { markReady(); } } else waiting.push(f); },
    // TEXT から文字をひく関数を作る。配列や関数の値もそのまま返す
    t(TEXT) {
      return (key, vars) => {
        const L = lang || 'ja';
        let v = TEXT[L] && TEXT[L][key];
        if (v === undefined && TEXT.en) v = TEXT.en[key];
        if (v === undefined && TEXT.ja) v = TEXT.ja[key];
        if (v === undefined) return key;
        if (typeof v === 'function') return v(vars || {});
        if (Array.isArray(v)) return v;
        return fill(v, vars);
      };
    },
    // 日本語だけで書いた所を、言語ごとの値でえらぶ小さな道具：BakaI18n.pick({ ja: 'あ', en: 'a' })
    pick(o) { const L = lang || 'ja'; return o[L] ?? o.en ?? o.ja; },
    setLang(l) { if (!ok(l)) return; set(KEY, l); location.reload(); },
    // 右上の🌐ボタン（ゲームのじゃまにならない小ささ）。opts.corner = 'tr' | 'tl' | 'br' | 'bl'
    button(opts = {}) {
      if (document.getElementById('baka-lang-btn')) return;
      const corner = opts.corner || 'tr';
      const pos = { tr: 'top:8px;right:8px', tl: 'top:8px;left:8px', br: 'bottom:8px;right:8px', bl: 'bottom:8px;left:8px' }[corner];
      const st = document.createElement('style');
      st.textContent = `#baka-lang-btn{position:fixed;${pos};z-index:2147482000;font:600 13px/1 system-ui,sans-serif;background:rgba(0,0,0,.45);color:#fff;border:1px solid rgba(255,255,255,.5);border-radius:999px;padding:6px 10px;cursor:pointer;box-shadow:none;margin:0;transform:none;letter-spacing:0;width:auto;height:auto}
#baka-lang-menu{position:fixed;${pos.replace('8px', '42px')};z-index:2147482001;background:#fff;color:#222;border-radius:12px;box-shadow:0 6px 24px rgba(0,0,0,.3);padding:6px;font:15px/1.2 system-ui,sans-serif;min-width:150px}
#baka-lang-menu button{box-shadow:none;margin:0;transform:none;letter-spacing:0;height:auto;display:block;width:100%;text-align:left;border:0;background:none;padding:9px 12px;border-radius:8px;font:inherit;cursor:pointer;color:inherit}
#baka-lang-menu button:hover,#baka-lang-menu button.on{background:#eef3ff}
#baka-lang-menu small{display:block;color:#888;font-size:10px;padding:6px 12px 2px}`;
      document.head.appendChild(st);
      const b = document.createElement('button'); b.id = 'baka-lang-btn'; b.type = 'button';
      b.textContent = '🌐 ' + (LANGS.find((x) => x[0] === (lang || 'ja')) || LANGS[0])[1];
      b.addEventListener('pointerdown', (e) => e.stopPropagation());
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        const old = document.getElementById('baka-lang-menu'); if (old) { old.remove(); return; }
        const m = document.createElement('div'); m.id = 'baka-lang-menu';
        for (const [k, name] of LANGS) { const x = document.createElement('button'); x.type = 'button'; x.textContent = name; if (k === lang) x.className = 'on'; x.onclick = () => BakaI18n.setLang(k); m.appendChild(x); }
        const s = document.createElement('small'); s.textContent = 'IP Geolocation by DB-IP'; m.appendChild(s);
        m.addEventListener('pointerdown', (ev) => ev.stopPropagation());
        document.body.appendChild(m);
      });
      document.body.appendChild(b);
    },
  };
})();

// 「← バカゲー一覧」がタイトルの重なりの下になって押せない（11/4 約30本）→ 見た目は変えずに、いちばん前に出すだけ
(function () {
  try {
    if (!/\/baka(-games)?\//.test(location.pathname)) return;
    var isBack = function (a) {
      var h = a.getAttribute('href');
      if (h !== '../' && h !== './../' && h !== '../index.html' && h !== '/baka/') return false;
      return /(^|\s)back(link)?(\s|$)/.test(a.className || '') || /^(back|backLink|backlink|backA|sBack|homeLink)$/.test(a.id) || /バカゲー一覧/.test(a.textContent);
    };
    var lift = function () {
      var as = document.querySelectorAll('a[href]');
      for (var i = 0; i < as.length; i++) {
        var a = as[i]; if (a.__kgLift || !isBack(a)) continue; a.__kgLift = 1;
        if (getComputedStyle(a).position === 'static') a.style.position = 'relative';
        a.style.setProperty('z-index', '2147481000', 'important');
        // 押してもゲームの「画面を押した」にならないように
        ['pointerdown', 'mousedown', 'touchstart'].forEach(function (ev) { a.addEventListener(ev, function (e) { e.stopPropagation(); }, { passive: true }); });
      }
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', lift); else lift();
    setTimeout(lift, 1500);
  } catch (e) { }
})();
