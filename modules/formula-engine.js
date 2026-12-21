const FQ_SOURCE=(()=>{
let state={};
    const calc = (n1, op, n2) => {
      n1 = Number(n1); n2 = Number(n2);
      switch(op) {
        case '+': return n1 + n2;
        case '-': return n1 - n2;
        case '*': return n1 * n2;
        case '/': return n2 === 0 ? NaN : n1 / n2;
        default: return NaN;
      }
    };

    const evaluateExpression4 = (a, op1, b, op2, c, op3, d) => {
      let tokens = [a, op1, b, op2, c, op3, d];
      for (let i = 1; i < tokens.length; i += 2) {
        if (tokens[i] === '*' || tokens[i] === '/') {
          let result = calc(tokens[i-1], tokens[i], tokens[i+1]);
          tokens.splice(i-1, 3, result); i -= 2;
        }
      }
      for (let i = 1; i < tokens.length; i += 2) {
        if (tokens[i] === '+' || tokens[i] === '-') {
          let result = calc(tokens[i-1], tokens[i], tokens[i+1]);
          tokens.splice(i-1, 3, result); i -= 2;
        }
      }
      return tokens[0];
    };

    const BASIC_OPS = ['+', '-', '*', '/'];
    const DISPLAY_OPS = { '+': '+', '-': '−', '*': '×', '/': '÷' };
    const EMOJI_SYMBOLS = ['🐘', '🦊', '🐼', '🐰', '🐣'];
    const EMOJI_VALUES = { '🐘': 5, '🦊': 4, '🐼': 3, '🐰': 2, '🐣': 1 };

    const shuffle = (arr) => {
      const a = [...arr];
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    };

    const makeOperatorPatterns = () => {
      const out = [];
      BASIC_OPS.forEach(a => BASIC_OPS.forEach(b => BASIC_OPS.forEach(c => out.push([a,b,c]))));
      return out;
    };
    const OPERATOR_PATTERNS = makeOperatorPatterns();
    const operatorPatternBags = {};
    const nextOperatorPattern = (key) => {
      if (!operatorPatternBags[key] || operatorPatternBags[key].length === 0) {
        operatorPatternBags[key] = shuffle(OPERATOR_PATTERNS);
      }
      return operatorPatternBags[key].pop();
    };

    const randomInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
    const nearlyInteger = (n) => Number.isFinite(n) && Math.abs(n - Math.round(n)) < 1e-9;
    const cleanInteger = (n) => nearlyInteger(n) ? Math.round(n) : n;

    // กระจายคำตอบให้ได้เห็นทั้งค่าบวก/ลบ/ศูนย์จริง ไม่ใช่แค่ "อนุญาต" ให้เกิด
    const chooseResultBucket = (allowNegative) => {
      const r = Math.random();
      if (allowNegative) {
        if (r < 0.12) return 'zero';
        return r < 0.56 ? 'negative' : 'positive';
      }
      return r < 0.15 ? 'zero' : 'positive';
    };

    const resultMatches = (value, bucket, allowNegative) => {
      if (!nearlyInteger(value)) return false;
      const n = Math.round(value);
      if (n < -99 || n > 99) return false;
      if (!allowNegative && n < 0) return false;
      if (bucket === 'zero') return n === 0;
      if (bucket === 'positive') return n > 0;
      if (bucket === 'negative') return n < 0;
      return true;
    };

    const makeBasicDisplay = (nums, ops) => `${nums[0]} ${DISPLAY_OPS[ops[0]]} ${nums[1]} ${DISPLAY_OPS[ops[1]]} ${nums[2]} ${DISPLAY_OPS[ops[2]]} ${nums[3]}`;

    const generateBasicNumberEquation = (allowNegative) => {
      const bucket = chooseResultBucket(allowNegative);
      const bagKey = allowNegative ? 'numberSigned' : 'numberNonNegative';

      for (let patternTry = 0; patternTry < 64; patternTry++) {
        const ops = nextOperatorPattern(bagKey);
        for (let digitTry = 0; digitTry < 90; digitTry++) {
          const nums = [randomInt(1,9), randomInt(1,9), randomInt(1,9), randomInt(1,9)];
          const value = evaluateExpression4(nums[0], ops[0], nums[1], ops[1], nums[2], ops[2], nums[3]);
          if (!resultMatches(value, bucket, allowNegative)) continue;
          return {
            display: makeBasicDisplay(nums, ops),
            answer: String(Math.round(value)),
            type: 'math',
            hint: '',
            equationKind: allowNegative ? 'numberSignedBasic' : 'numberNonNegativeBasic'
          };
        }
      }

      // fallback เพื่อไม่ให้ generator ค้างแม้สุ่มเจอรูปแบบหายาก
      const fallback = bucket === 'zero'
        ? { display: '1 + 2 − 1 − 2', answer: 0 }
        : bucket === 'negative'
          ? { display: '1 + 2 − 9 + 1', answer: -5 }
          : { display: '9 ÷ 3 + 4 × 2', answer: 11 };
      return { ...fallback, answer: String(fallback.answer), type: 'math', hint: '', equationKind: 'numberBasicFallback' };
    };

    // รูปแบบพิเศษ: แสดง √ และเลขยกกำลังด้วยสัญลักษณ์จริง (² / ³) ไม่ใช้ sqrt หรือ ^
    // ตัวเลขที่มองเห็นในโจทย์มี 4–5 ตัวตามโจทย์ที่กำหนด
    const SPECIAL_NUMBER_TEMPLATES = [
      {
        id: 'square-plus-minus', count: 4,
        make: ([a,b,c]) => ({ display: `${a}² + ${b} − ${c}`, value: a*a + b - c })
      },
      {
        id: 'cube-plus-minus', count: 4,
        make: ([a,b,c]) => ({ display: `${a}³ + ${b} − ${c}`, value: a*a*a + b - c })
      },
      {
        id: 'paren-square-minus', count: 4,
        make: ([a,b,c]) => ({ display: `(${a} + ${b})² − ${c}`, value: (a+b)*(a+b) - c })
      },
      {
        id: 'paren-square-product', count: 5,
        make: ([a,b,c,d]) => ({ display: `(${a} + ${b})² − ${c} × ${d}`, value: (a+b)*(a+b) - c*d })
      },
      {
        id: 'square-div-mix', count: 5,
        make: ([a,b,c,d]) => ({ display: `${a}² ÷ ${b} + ${c} − ${d}`, value: (a*a)/b + c - d })
      },
      {
        id: 'cube-div-mix', count: 5,
        make: ([a,b,c,d]) => ({ display: `${a}³ ÷ ${b} − ${c} + ${d}`, value: (a*a*a)/b - c + d })
      },
      {
        id: 'root-sum-mix', count: 5,
        make: ([a,b,c,d,e]) => ({ display: `√(${a} + ${b}) + ${c} × ${d} − ${e}`, value: Math.sqrt(a+b) + c*d - e })
      },
      {
        id: 'root-product-square', count: 5,
        make: ([a,b,c,d]) => ({ display: `√(${a} × ${b}) + ${c}² − ${d}`, value: Math.sqrt(a*b) + c*c - d })
      },
      {
        id: 'root-three-sum', count: 4,
        make: ([a,b,c,d]) => ({ display: `√(${a} + ${b} + ${c}) × ${d}`, value: Math.sqrt(a+b+c) * d })
      },
      {
        id: 'root-product-plus', count: 4,
        make: ([a,b,c,d]) => ({ display: `√(${a} × ${b} + ${c}) − ${d}`, value: Math.sqrt(a*b+c) - d })
      },
      {
        id: 'root-then-square', count: 5,
        make: ([a,b,c,d]) => ({ display: `(√(${a} + ${b}))² + ${c} − ${d}`, value: Math.pow(Math.sqrt(a+b),2) + c - d })
      },
      {
        id: 'square-minus-root-square', count: 5,
        make: ([a,b,c]) => ({ display: `${a}² − (√(${b} + ${c}))²`, value: a*a - Math.pow(Math.sqrt(b+c),2) })
      }
    ];
    let specialTemplateBag = [];
    const nextSpecialTemplate = () => {
      if (specialTemplateBag.length === 0) specialTemplateBag = shuffle(SPECIAL_NUMBER_TEMPLATES);
      return specialTemplateBag.pop();
    };

    const generateSpecialNumberEquation = () => {
      const bucket = chooseResultBucket(true);
      for (let templateTry = 0; templateTry < SPECIAL_NUMBER_TEMPLATES.length * 5; templateTry++) {
        const template = nextSpecialTemplate();
        for (let digitTry = 0; digitTry < 160; digitTry++) {
          // จำนวนฐานทุกตัวเป็นเลขโดด 1–9; เลขชี้กำลัง ²/³ นับเป็นอีก 1 ตัวตามรูปแบบโจทย์
          const raw = [randomInt(1,9), randomInt(1,9), randomInt(1,9), randomInt(1,9), randomInt(1,9)];
          const made = template.make(raw);
          const value = cleanInteger(made.value);
          if (!resultMatches(value, bucket, true)) continue;
          return {
            display: made.display,
            answer: String(Math.round(value)),
            type: 'math',
            hint: '',
            equationKind: `numberSpecial:${template.id}`
          };
        }
      }

      const fallback = bucket === 'zero'
        ? { display: '(3 + 6)² − 9 × 9', answer: 0 }
        : bucket === 'negative'
          ? { display: '(2 + 3)² − 6 × 5', answer: -5 }
          : { display: '(3 + 6)² − 8 × 9', answer: 9 };
      return { ...fallback, answer: String(fallback.answer), type: 'math', hint: '', equationKind: 'numberSpecial:fallback' };
    };

    const generateNumberEquationQuestion = () => {
      if (state.numberEquationMode === 'nonNegativeBasic') return generateBasicNumberEquation(false);
      if (state.numberEquationMode === 'special') return generateSpecialNumberEquation();
      return generateBasicNumberEquation(true);
    };

    const makeEmojiKeyText = (map) => EMOJI_SYMBOLS.map(e => `${e}=${map[e]}`).join('   ');

    const createWideEmojiMap = (requiredDigits = []) => {
      const required = [...new Set(requiredDigits)].filter(d => Number.isInteger(d) && d >= 0 && d <= 9);
      const remaining = shuffle([0,1,2,3,4,5,6,7,8,9].filter(d => !required.includes(d)));
      const digits = shuffle([...required, ...remaining.slice(0, Math.max(0, EMOJI_SYMBOLS.length - required.length))]);
      const map = {};
      EMOJI_SYMBOLS.forEach((e,i) => map[e] = digits[i]);
      return map;
    };

    const emojiForValue = (values, target) => EMOJI_SYMBOLS.find(e => values[e] === target) || '';

    const emojiPowerHtml = (baseEmoji, exponentEmoji) =>
      `${baseEmoji}<sup class="emoji-exponent">${exponentEmoji}</sup>`;

    const plainEmojiEquation = (html) => html.replace(/<[^>]*>/g, '');

    const evaluateExpressionParts = (nums, ops) => {
      let tokens = [];
      nums.forEach((n, i) => {
        tokens.push(Number(n));
        if (i < ops.length) tokens.push(ops[i]);
      });
      for (let i = 1; i < tokens.length; i += 2) {
        if (tokens[i] === '*' || tokens[i] === '/') {
          const result = calc(tokens[i-1], tokens[i], tokens[i+1]);
          tokens.splice(i-1, 3, result);
          i -= 2;
        }
      }
      for (let i = 1; i < tokens.length; i += 2) {
        if (tokens[i] === '+' || tokens[i] === '-') {
          const result = calc(tokens[i-1], tokens[i], tokens[i+1]);
          tokens.splice(i-1, 3, result);
          i -= 2;
        }
      }
      return tokens[0];
    };

    const evaluateEmojiParts = (symbols, ops, values) => evaluateExpressionParts(
      symbols.map(symbol => values[symbol]), ops
    );

    const makeOperatorPatternsN = (opCount) => {
      const out = [];
      const build = (current) => {
        if (current.length === opCount) {
          out.push(current.slice());
          return;
        }
        BASIC_OPS.forEach(op => {
          current.push(op);
          build(current);
          current.pop();
        });
      };
      build([]);
      return out;
    };
    const OPERATOR_PATTERNS_BY_COUNT = {
      3: OPERATOR_PATTERNS,
      4: makeOperatorPatternsN(4)
    };
    const operatorPatternBagsN = {};
    const nextOperatorPatternN = (key, opCount) => {
      const bagKey = `${key}-${opCount}`;
      if (!operatorPatternBagsN[bagKey] || operatorPatternBagsN[bagKey].length === 0) {
        operatorPatternBagsN[bagKey] = shuffle(OPERATOR_PATTERNS_BY_COUNT[opCount] || makeOperatorPatternsN(opCount));
      }
      return operatorPatternBagsN[bagKey].pop();
    };

    const randomEmojiSymbols = (count) => {
      const symbols = Array.from({ length: count }, () => EMOJI_SYMBOLS[randomInt(0, EMOJI_SYMBOLS.length - 1)]);
      return new Set(symbols).size >= 2 ? symbols : null;
    };

    // แบบอิโมจิปกติ ค่า 1–5: ใช้ + − × ÷ และอิโมจิ 4 ตัวเหมือนเดิม
    const generateFixedEmojiEquation = (allowNegative) => {
      const bucket = chooseResultBucket(allowNegative);
      const bagKey = `emoji-fixed-${allowNegative ? 'signed' : 'nonnegative'}`;

      for (let patternTry = 0; patternTry < 64; patternTry++) {
        const ops = nextOperatorPattern(bagKey);
        for (let valueTry = 0; valueTry < 140; valueTry++) {
          const symbols = randomEmojiSymbols(4);
          if (!symbols) continue;
          const value = evaluateEmojiParts(symbols, ops, EMOJI_VALUES);
          if (!resultMatches(value, bucket, allowNegative)) continue;
          return {
            display: `${symbols[0]} ${DISPLAY_OPS[ops[0]]} ${symbols[1]} ${DISPLAY_OPS[ops[1]]} ${symbols[2]} ${DISPLAY_OPS[ops[2]]} ${symbols[3]}`,
            answer: String(Math.round(value)),
            type: 'emoji',
            hint: makeEmojiKeyText(EMOJI_VALUES),
            emojiValues: { ...EMOJI_VALUES },
            equationKind: `emoji:fixed1to5:${allowNegative ? 'signed' : 'nonnegative'}:4`
          };
        }
      }

      const fallback = bucket === 'zero'
        ? { display: '🐘 + 🐣 − 🐘 − 🐣', answer: 0 }
        : bucket === 'negative'
          ? { display: '🐣 + 🐰 − 🐘 − 🦊', answer: -6 }
          : { display: '🐘 × 🐼 − 🦊 + 🐣', answer: 12 };
      return { ...fallback, answer: String(fallback.answer), type: 'emoji', hint: makeEmojiKeyText(EMOJI_VALUES), emojiValues: { ...EMOJI_VALUES }, equationKind: 'emoji:fixedFallback' };
    };

    // พิเศษ 0–9 • บวก/ศูนย์: ยังคงใช้ + − × ÷ แต่เพิ่มเป็นอิโมจิ 4–5 ตัว
    const generateWideNonNegativeEmojiEquation = () => {
      const bucket = chooseResultBucket(false);
      const symbolCount = Math.random() < 0.5 ? 4 : 5;
      const bagKey = `emoji-wide-nonnegative-${symbolCount}`;

      for (let patternTry = 0; patternTry < (symbolCount === 5 ? 256 : 64); patternTry++) {
        const ops = nextOperatorPatternN(bagKey, symbolCount - 1);
        for (let valueTry = 0; valueTry < 180; valueTry++) {
          const values = createWideEmojiMap();
          const symbols = randomEmojiSymbols(symbolCount);
          if (!symbols) continue;
          const value = evaluateEmojiParts(symbols, ops, values);
          if (!resultMatches(value, bucket, false)) continue;
          const display = symbols.map((symbol, i) => i < ops.length ? `${symbol} ${DISPLAY_OPS[ops[i]]}` : symbol).join(' ');
          return {
            display,
            answer: String(Math.round(value)),
            type: 'emoji',
            hint: makeEmojiKeyText(values),
            emojiValues: { ...values },
            equationKind: `emoji:wide0to9:nonnegative:${symbolCount}`
          };
        }
      }

      const values = { '🐘': 0, '🦊': 1, '🐼': 2, '🐰': 3, '🐣': 4 };
      const fallback = bucket === 'zero'
        ? { display: '🐣 + 🐼 − 🐰 − 🐰 + 🐘', answer: 0 }
        : { display: '🐣 × 🐼 + 🦊 − 🐘 + 🐘', answer: 9 };
      return { ...fallback, answer: String(fallback.answer), type: 'emoji', hint: makeEmojiKeyText(values), emojiValues: values, equationKind: 'emoji:wideNonNegativeFallback:5' };
    };

    // พิเศษ 0–9 • บวก/ลบ/ศูนย์: ใช้แนวรูปแบบเดียวกับ "สมการตัวเลขพิเศษ"
    // จุดสำคัญ: ในตัวโจทย์ "เลขชี้กำลัง" ก็ต้องเป็นอิโมจิที่มีค่านั้นตามกุญแจของข้อนั้น
    // เช่น ถ้า 🐘=2 จะเขียน 🐣 ยกกำลัง 🐘 โดยแสดง 🐘 เป็นตัวยกจริง ไม่แสดง ², ³ หรือ ^
    // จำนวนอิโมจิที่มองเห็นทั้งหมด (รวมอิโมจิเลขชี้กำลัง) ต้องอยู่ที่ 4–5 ตัว
    const EMOJI_SPECIAL_TEMPLATES = [
      {
        id: 'square-plus-minus', emojiCount: 4, exponent: 2,
        make: (s,v,p) => ({
          html: `${p(s[0],2)} + ${s[1]} − ${s[2]} + ${s[3]}`,
          value: v[s[0]]**2 + v[s[1]] - v[s[2]] + v[s[3]]
        })
      },
      {
        id: 'cube-plus-minus', emojiCount: 4, exponent: 3,
        make: (s,v,p) => ({
          html: `${p(s[0],3)} + ${s[1]} − ${s[2]} + ${s[3]}`,
          value: v[s[0]]**3 + v[s[1]] - v[s[2]] + v[s[3]]
        })
      },
      {
        id: 'paren-square-minus', emojiCount: 4, exponent: 2,
        make: (s,v,p) => ({
          html: `(${s[0]} + ${s[1]})${p('',2)} − ${s[2]} + ${s[3]}`,
          value: (v[s[0]]+v[s[1]])**2 - v[s[2]] + v[s[3]]
        })
      },
      {
        id: 'paren-square-product', emojiCount: 4, exponent: 2,
        make: (s,v,p) => ({
          html: `(${s[0]} + ${s[1]})${p('',2)} − ${s[2]} × ${s[3]}`,
          value: (v[s[0]]+v[s[1]])**2 - v[s[2]]*v[s[3]]
        })
      },
      {
        id: 'square-div-mix', emojiCount: 4, exponent: 2,
        make: (s,v,p) => ({
          html: `${p(s[0],2)} ÷ ${s[1]} + ${s[2]} − ${s[3]}`,
          value: v[s[0]]**2 / v[s[1]] + v[s[2]] - v[s[3]]
        })
      },
      {
        id: 'cube-div-mix', emojiCount: 4, exponent: 3,
        make: (s,v,p) => ({
          html: `${p(s[0],3)} ÷ ${s[1]} − ${s[2]} + ${s[3]}`,
          value: v[s[0]]**3 / v[s[1]] - v[s[2]] + v[s[3]]
        })
      },
      {
        id: 'root-sum-mix', emojiCount: 5,
        make: (s,v,p) => ({
          html: `√(${s[0]} + ${s[1]}) + ${s[2]} × ${s[3]} − ${s[4]}`,
          value: Math.sqrt(v[s[0]]+v[s[1]]) + v[s[2]]*v[s[3]] - v[s[4]]
        })
      },
      {
        id: 'root-product-square', emojiCount: 4, exponent: 2,
        make: (s,v,p) => ({
          html: `√(${s[0]} × ${s[1]}) + ${p(s[2],2)} − ${s[3]}`,
          value: Math.sqrt(v[s[0]]*v[s[1]]) + v[s[2]]**2 - v[s[3]]
        })
      },
      {
        id: 'root-three-sum', emojiCount: 4,
        make: (s,v,p) => ({
          html: `√(${s[0]} + ${s[1]} + ${s[2]}) × ${s[3]}`,
          value: Math.sqrt(v[s[0]]+v[s[1]]+v[s[2]]) * v[s[3]]
        })
      },
      {
        id: 'root-product-plus', emojiCount: 4,
        make: (s,v,p) => ({
          html: `√(${s[0]} × ${s[1]} + ${s[2]}) − ${s[3]}`,
          value: Math.sqrt(v[s[0]]*v[s[1]]+v[s[2]]) - v[s[3]]
        })
      },
      {
        id: 'root-then-square', emojiCount: 4, exponent: 2,
        make: (s,v,p) => ({
          html: `(√(${s[0]} + ${s[1]}))${p('',2)} + ${s[2]} − ${s[3]}`,
          value: Math.pow(Math.sqrt(v[s[0]]+v[s[1]]),2) + v[s[2]] - v[s[3]]
        })
      },
      {
        id: 'square-minus-root-square', emojiCount: 3, exponent: 2,
        make: (s,v,p) => ({
          html: `${p(s[0],2)} − (√(${s[1]} + ${s[2]}))${p('',2)}`,
          value: v[s[0]]**2 - Math.pow(Math.sqrt(v[s[1]]+v[s[2]]),2)
        })
      }
    ];

    let emojiSpecialTemplateBag = [];
    const nextEmojiSpecialTemplate = () => {
      if (emojiSpecialTemplateBag.length === 0) emojiSpecialTemplateBag = shuffle(EMOJI_SPECIAL_TEMPLATES);
      return emojiSpecialTemplateBag.pop();
    };

    const generateSpecialEmojiEquation = () => {
      const bucket = chooseResultBucket(true);

      for (let templateTry = 0; templateTry < EMOJI_SPECIAL_TEMPLATES.length * 10; templateTry++) {
        const template = nextEmojiSpecialTemplate();

        for (let valueTry = 0; valueTry < 320; valueTry++) {
          // ถ้าเทมเพลตมียกกำลัง 2/3 ต้องรับประกันว่ากุญแจของข้อนั้นมีอิโมจิแทน 2/3
          const values = createWideEmojiMap(template.exponent ? [template.exponent] : []);
          const symbols = randomEmojiSymbols(template.emojiCount);
          if (!symbols) continue;

          const power = (baseEmoji, exponentValue) => {
            const exponentEmoji = emojiForValue(values, exponentValue);
            if (!exponentEmoji) return '';
            return emojiPowerHtml(baseEmoji, exponentEmoji);
          };

          const made = template.make(symbols, values, power);
          if (!made.html) continue;

          const value = cleanInteger(made.value);
          if (!resultMatches(value, bucket, true)) continue;

          const visibleEmojiCount = (made.html.match(/🐘|🦊|🐼|🐰|🐣/gu) || []).length;
          if (visibleEmojiCount < 4 || visibleEmojiCount > 5) continue;

          return {
            display: plainEmojiEquation(made.html),
            displayHtml: made.html,
            answer: String(Math.round(value)),
            type: 'emoji',
            hint: makeEmojiKeyText(values),
            emojiValues: { ...values },
            equationKind: `emoji:wide0to9:specialSigned:${template.id}:${visibleEmojiCount}`
          };
        }
      }

      // fallback: เลขชี้กำลัง 2 เป็น "ช้าง" จริง เพราะกุญแจกำหนด 🐘=2
      const values = { '🐘': 2, '🦊': 3, '🐼': 5, '🐰': 4, '🐣': 8 };
      let fallback;
      if (bucket === 'zero') {
        const html = `(🐘 + 🦊)${emojiPowerHtml('', '🐘')} − 🐼 × 🐼`;
        fallback = { display: plainEmojiEquation(html), displayHtml: html, answer: 0 };
      } else if (bucket === 'negative') {
        const html = `${emojiPowerHtml('🐘', '🐘')} + 🦊 − 🐣 × 🐰`;
        fallback = { display: plainEmojiEquation(html), displayHtml: html, answer: -25 };
      } else {
        const html = `√(🐰) + 🦊 × 🐘 − 🐼`;
        fallback = { display: plainEmojiEquation(html), displayHtml: html, answer: 3 };
      }
      return {
        ...fallback,
        answer: String(fallback.answer),
        type: 'emoji',
        hint: makeEmojiKeyText(values),
        emojiValues: values,
        equationKind: 'emoji:wideSpecialFallback'
      };
    };

    const generateEmojiQuestion = () => {
      switch (state.emojiEquationMode) {
        case 'fixedNonNegative': return generateFixedEmojiEquation(false);
        case 'wideSigned': return generateSpecialEmojiEquation();
        case 'wideNonNegative': return generateWideNonNegativeEmojiEquation();
        case 'fixedSigned':
        default: return generateFixedEmojiEquation(true);
      }
    };

    const generateMathQuestion = () => state.mathMode === 'emoji' ? generateEmojiQuestion() : generateNumberEquationQuestion();

    // ---------- ตัวแก้โจทย์คิดเลขเร็ว (+ − × ÷ / √ / ยกกำลัง และวงเล็บ) ----------
    const normalizeNumber = (n) => Math.abs(n) < 1e-10 ? 0 : Number(n.toFixed(10));

    // ตัวแก้แบบเดิม: + − × ÷
    const solveTarget = (digits, target) => {
      const memo = new Set();
      const search = (items) => {
        if (items.length === 1) {
          return Math.abs(items[0].value - target) < 1e-9 ? items[0].expr : null;
        }
        const key = items.map(x => normalizeNumber(x.value)).sort((a,b) => a-b).join(',');
        if (memo.has(key)) return null;
        memo.add(key);

        for (let i = 0; i < items.length; i++) {
          for (let j = i + 1; j < items.length; j++) {
            const a = items[i], b = items[j];
            const rest = items.filter((_, idx) => idx !== i && idx !== j);
            const candidates = [
              { value: a.value + b.value, expr: `(${a.expr}+${b.expr})` },
              { value: a.value - b.value, expr: `(${a.expr}-${b.expr})` },
              { value: b.value - a.value, expr: `(${b.expr}-${a.expr})` },
              { value: a.value * b.value, expr: `(${a.expr}*${b.expr})` }
            ];
            if (Math.abs(b.value) > 1e-12) candidates.push({ value: a.value / b.value, expr: `(${a.expr}/${b.expr})` });
            if (Math.abs(a.value) > 1e-12) candidates.push({ value: b.value / a.value, expr: `(${b.expr}/${a.expr})` });

            const seenLocal = new Set();
            for (const c of candidates) {
              if (!Number.isFinite(c.value) || Math.abs(c.value) > 10000) continue;
              c.value = normalizeNumber(c.value);
              const k = c.value.toString();
              if (seenLocal.has(k)) continue;
              seenLocal.add(k);
              const found = search([...rest, c]);
              if (found) return found;
            }
          }
        }
        return null;
      };
      return search(digits.map(d => ({ value: d, expr: String(d) })));
    };

    const FAST_SUPERSCRIPT = {
      '0':'⁰','1':'¹','2':'²','3':'³','4':'⁴','5':'⁵','6':'⁶','7':'⁷','8':'⁸','9':'⁹'
    };

    const prettyExpression = (expr) => {
      let s = String(expr || '')
        .replaceAll('*', '×')
        .replaceAll('/', '÷')
        .replaceAll('-', '−');
      // แสดงเลขชี้กำลังหลักเดียวเป็นตัวยกจริง เช่น 2^3 → 2³
      s = s.replace(/\^([0-9])/g, (_, d) => FAST_SUPERSCRIPT[d] || d);
      return s;
    };

    const generateGame24Question = () => {
      for (let tries = 0; tries < 200; tries++) {
        const digits = Array.from({length: 4}, () => Math.floor(Math.random() * 9) + 1);
        const solution = solveTarget(digits, 24);
        if (solution) {
          return {
            display: `${digits.join('   ')}   ➜   24`,
            answer: `${prettyExpression(solution)} = 24`,
            type: 'fast', digits, target: 24,
            fastVariant: 'basic',
            hint: 'ใช้ตัวเลขทั้ง 4 ตัว ตัวละ 1 ครั้ง และใช้ + − × ÷ (ใส่วงเล็บได้)'
          };
        }
      }
      const digits = [1, 3, 4, 6];
      const solution = solveTarget(digits, 24);
      return { display: `${digits.join('   ')}   ➜   24`, answer: `${prettyExpression(solution)} = 24`, type: 'fast', digits, target: 24, fastVariant:'basic', hint: 'ใช้ตัวเลขทั้ง 4 ตัว ตัวละ 1 ครั้ง และใช้ + − × ÷ (ใส่วงเล็บได้)' };
    };

    const generateTwoDigitTargetQuestion = () => {
      for (let tries = 0; tries < 250; tries++) {
        const digits = Array.from({length: 4}, () => Math.floor(Math.random() * 9) + 1);
        const target = Math.floor(Math.random() * 90) + 10;
        const solution = solveTarget(digits, target);
        if (solution) {
          return {
            display: `${digits.join('   ')}   ➜   ${target}`,
            answer: `${prettyExpression(solution)} = ${target}`,
            type: 'fast', digits, target,
            fastVariant: 'basic',
            hint: 'แบบ + − × ÷ • ใช้ตัวเลขทั้ง 4 ตัว ตัวละ 1 ครั้ง'
          };
        }
      }
      const digits = [2, 3, 7, 8], target = 50;
      const solution = solveTarget(digits, target) || '((7*8)-(2*3))';
      return { display: `${digits.join('   ')}   ➜   ${target}`, answer: `${prettyExpression(solution)} = ${target}`, type: 'fast', digits, target, fastVariant:'basic', hint: 'แบบ + − × ÷ • ใช้ตัวเลขทั้ง 4 ตัว ตัวละ 1 ครั้ง' };
    };

    const fastPow = (base, exp) => {
      if (!Number.isInteger(exp) || exp < 2 || exp > 5) return null;
      const value = Math.pow(base, exp);
      return Number.isFinite(value) && Math.abs(value) <= 10000 ? value : null;
    };

    // สร้างโจทย์พิเศษจากแม่แบบที่รับประกันว่ามีคำตอบด้วย √/ยกกำลัง
    const buildSpecialFastCandidate = () => {
      const pick = arr => arr[Math.floor(Math.random() * arr.length)];
      const r = (min,max) => Math.floor(Math.random()*(max-min+1))+min;
      const exp = pick([2,3]);
      const rootDigit = pick([4,9]);
      const root = Math.sqrt(rootDigit);
      const template = r(0, 13);

      let digits, value, expr, specialKinds=[];

      if (template === 0) {
        const a=r(2,5), c=r(1,9), d=r(1,9);
        digits=[a,exp,c,d]; value=Math.pow(a,exp)+c*d; expr=`(${a}^${exp})+(${c}*${d})`; specialKinds=['power'];
      } else if (template === 1) {
        const a=r(2,6), c=r(1,9), d=r(1,9);
        digits=[a,exp,c,d]; value=Math.pow(a,exp)+c-d; expr=`(${a}^${exp})+${c}-${d}`; specialKinds=['power'];
      } else if (template === 2) {
        const a=r(2,6), c=r(1,9), d=r(1,9);
        digits=[a,exp,c,d]; value=Math.pow(a,exp)-c*d; expr=`(${a}^${exp})-(${c}*${d})`; specialKinds=['power'];
      } else if (template === 3) {
        const a=r(1,5), b=r(1,5), d=r(1,9);
        digits=[a,b,exp,d]; value=Math.pow(a+b,exp)-d; expr=`(${a}+${b})^${exp}-${d}`; specialKinds=['power'];
      } else if (template === 4) {
        const a=r(2,5), b=r(1,6), d=r(1,9);
        digits=[b,a,exp,d]; value=b*Math.pow(a,exp)+d; expr=`${b}*(${a}^${exp})+${d}`; specialKinds=['power'];
      } else if (template === 5) {
        const b=r(2,9), c=r(1,9), d=r(1,9);
        digits=[rootDigit,b,c,d]; value=root+b*c+d; expr=`√${rootDigit}+(${b}*${c})+${d}`; specialKinds=['sqrt'];
      } else if (template === 6) {
        const b=r(2,9), c=r(1,9), d=r(1,9);
        digits=[rootDigit,b,c,d]; value=root*b+c*d; expr=`(√${rootDigit}*${b})+(${c}*${d})`; specialKinds=['sqrt'];
      } else if (template === 7) {
        const b=r(2,9), c=r(2,9), d=r(1,9);
        digits=[rootDigit,b,c,d]; value=b*c-root+d; expr=`(${b}*${c})-√${rootDigit}+${d}`; specialKinds=['sqrt'];
      } else if (template === 8) {
        const b=r(1,8), c=r(1,8), d=r(1,9);
        digits=[rootDigit,b,c,d]; value=(b+c)*root-d; expr=`(${b}+${c})*√${rootDigit}-${d}`; specialKinds=['sqrt'];
      } else if (template === 9) {
        const b=r(2,5), d=r(1,9);
        digits=[rootDigit,b,exp,d]; value=root+Math.pow(b,exp)+d; expr=`√${rootDigit}+(${b}^${exp})+${d}`; specialKinds=['sqrt','power'];
      } else if (template === 10) {
        const b=r(2,4), d=r(1,9);
        digits=[rootDigit,b,exp,d]; value=root*Math.pow(b,exp)-d; expr=`√${rootDigit}*(${b}^${exp})-${d}`; specialKinds=['sqrt','power'];
      } else if (template === 11) {
        const b=r(2,5), d=r(1,9);
        digits=[rootDigit,b,exp,d]; value=Math.pow(b,exp)-root*d; expr=`(${b}^${exp})-(√${rootDigit}*${d})`; specialKinds=['sqrt','power'];
      } else if (template === 12) {
        const pairs = [[1,3],[3,6],[5,4],[7,2],[8,1]];
        const [a,b]=pick(pairs);
        const c=r(2,9), d=r(1,9);
        digits=[a,b,c,d]; value=Math.sqrt(a+b)+c*d; expr=`√(${a}+${b})+(${c}*${d})`; specialKinds=['sqrt'];
      } else {
        const a=r(2,5), b=r(1,4), d=r(1,9);
        digits=[a,b,exp,d];
        const base=Math.abs(a-b);
        value=base>=2 ? Math.pow(base,exp)+d : null;
        expr=`(${a}-${b})^${exp}+${d}`;
        specialKinds=['power'];
      }

      if (!Number.isFinite(value)) return null;
      value=normalizeNumber(value);
      if (!Number.isInteger(value) || value < 10 || value > 99) return null;
      return {digits, target:value, solution:expr, specialKinds};
    };

    const generateTwoDigitTargetSpecialQuestion = () => {
      let best = null;

      for (let tries=0; tries<700; tries++) {
        const c = buildSpecialFastCandidate();
        if (!c) continue;

        // ตรวจด้วย parser จริงอีกชั้นก่อนปล่อยโจทย์
        const checked = validateFastExpression(c.solution, c.digits, c.target, 'special');
        if (!checked.ok) continue;

        const basicSolution = solveTarget(c.digits, c.target);
        const requiresSpecial = !basicSolution;

        // ให้โจทย์ส่วนใหญ่ "ต้อง" ใช้ √ หรือยกกำลังจริง
        if (requiresSpecial) {
          return {
            display: `${c.digits.join('   ')}   ➜   ${c.target}`,
            answer: `${prettyExpression(c.solution)} = ${c.target}`,
            type:'fast', digits:c.digits, target:c.target,
            fastVariant:'special',
            requiresSpecial:true,
            specialKinds:c.specialKinds,
            hint:'แบบพิเศษ • ใช้เลขทั้ง 4 ตัว ตัวละ 1 ครั้ง • ใช้ + − × ÷ • √ • ยกกำลัง'
          };
        }
        if (!best) best = c;
      }

      // หากสุ่มรอบนั้นไม่เจอโจทย์ที่บังคับ special ใช้โจทย์ที่มีวิธี special แน่นอน
      if (best) {
        return {
          display:`${best.digits.join('   ')}   ➜   ${best.target}`,
          answer:`${prettyExpression(best.solution)} = ${best.target}`,
          type:'fast', digits:best.digits, target:best.target,
          fastVariant:'special',
          requiresSpecial:false,
          specialKinds:best.specialKinds,
          hint:'แบบพิเศษ • ใช้เลขทั้ง 4 ตัว ตัวละ 1 ครั้ง • ใช้ + − × ÷ • √ • ยกกำลัง'
        };
      }

      const digits=[9,2,3,4], target=15, solution='√9+(2^3)+4';
      return {
        display:`${digits.join('   ')}   ➜   ${target}`,
        answer:`${prettyExpression(solution)} = ${target}`,
        type:'fast', digits, target,
        fastVariant:'special',
        requiresSpecial:true,
        specialKinds:['sqrt','power'],
        hint:'แบบพิเศษ • ใช้เลขทั้ง 4 ตัว ตัวละ 1 ครั้ง • ใช้ + − × ÷ • √ • ยกกำลัง'
      };
    };

    const generateFastQuestion = () => {
      if (state.fastMode === 'game24') return generateGame24Question();
      return state.fastTargetMode === 'special'
        ? generateTwoDigitTargetSpecialQuestion()
        : generateTwoDigitTargetQuestion();
    };

    // ---------- Parser คำตอบคิดเลขเร็ว ----------
    const normalizeFastInput = raw => {
      const superToNormal = {'⁰':'0','¹':'1','²':'2','³':'3','⁴':'4','⁵':'5','⁶':'6','⁷':'7','⁸':'8','⁹':'9'};
      let s=String(raw||'')
        .replaceAll('×','*')
        .replaceAll('÷','/')
        .replaceAll('−','-')
        .replace(/\s+/g,'');
      // รองรับผู้ใช้พิมพ์ตัวยกจริง เช่น 2³
      s=s.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g, ch => `^${superToNormal[ch]}`);
      return s;
    };

    const parseFastExpression = (raw, allowSpecial=false) => {
      const expr = normalizeFastInput(raw);
      const allowedRegex = allowSpecial ? /[^0-9+\-*/()^√]/ : /[^0-9+\-*/()]/;
      if (!expr || allowedRegex.test(expr)) {
        throw new Error(allowSpecial ? 'ใช้ได้เฉพาะตัวเลข + − × ÷ วงเล็บ √ และยกกำลัง' : 'ใช้ได้เฉพาะตัวเลข + − × ÷ และวงเล็บ');
      }

      const tokenRegex = allowSpecial ? /\d|[()+\-*/^√]/g : /\d|[()+\-*/]/g;
      const tokens = expr.match(tokenRegex) || [];
      if (tokens.join('') !== expr) throw new Error('ใช้ตัวเลขทีละ 1 หลักเท่านั้น');

      let pos = 0;

      const parseFactor = () => {
        const t = tokens[pos];
        if (t === '(') {
          pos++;
          const v = parseExpr();
          if (tokens[pos] !== ')') throw new Error('วงเล็บไม่ครบ');
          pos++;
          return v;
        }
        if (/^\d$/.test(t || '')) {
          pos++;
          return Number(t);
        }
        throw new Error('รูปแบบสมการไม่ถูกต้อง');
      };

      const parseUnary = () => {
        if (allowSpecial && tokens[pos] === '√') {
          pos++;
          const inside = parseUnary();
          if (inside < -1e-12) throw new Error('ถอดรากจำนวนติดลบไม่ได้');
          const value = Math.sqrt(Math.max(0, inside));
          if (!Number.isFinite(value)) throw new Error('สแควรูทไม่ถูกต้อง');
          return value;
        }
        return parseFactor();
      };

      // ยกกำลังมีลำดับสูงกว่า × ÷ และเป็น right-associative
      const parsePower = () => {
        let base = parseUnary();
        if (allowSpecial && tokens[pos] === '^') {
          pos++;
          const exponent = parsePower();
          if (!Number.isInteger(exponent) || exponent < 2 || exponent > 5) {
            throw new Error('เลขชี้กำลังต้องเป็นจำนวนเต็ม 2–5');
          }
          if (base < 0 && !Number.isInteger(exponent)) throw new Error('ยกกำลังไม่ถูกต้อง');
          base = Math.pow(base, exponent);
          if (!Number.isFinite(base) || Math.abs(base) > 1e9) throw new Error('ค่าระหว่างคำนวณสูงเกินไป');
        }
        return base;
      };

      const parseTerm = () => {
        let v = parsePower();
        while (tokens[pos] === '*' || tokens[pos] === '/') {
          const op = tokens[pos++];
          const rhs = parsePower();
          if (op === '/' && Math.abs(rhs) < 1e-12) throw new Error('หารด้วยศูนย์ไม่ได้');
          v = op === '*' ? v * rhs : v / rhs;
          if (!Number.isFinite(v)) throw new Error('ผลคำนวณไม่ถูกต้อง');
        }
        return v;
      };

      const parseExpr = () => {
        let v = parseTerm();
        while (tokens[pos] === '+' || tokens[pos] === '-') {
          const op = tokens[pos++];
          const rhs = parseTerm();
          v = op === '+' ? v + rhs : v - rhs;
          if (!Number.isFinite(v)) throw new Error('ผลคำนวณไม่ถูกต้อง');
        }
        return v;
      };

      const value = parseExpr();
      if (pos !== tokens.length) throw new Error('รูปแบบสมการไม่ถูกต้อง');

      return {
        value,
        digitTokens: tokens.filter(t => /^\d$/.test(t)),
        usedSqrt: tokens.includes('√'),
        usedPower: tokens.includes('^')
      };
    };

    const validateFastExpression = (expr, digits, target, variant='basic') => {
      try {
        const allowSpecial = variant === 'special';
        const { value, digitTokens } = parseFastExpression(expr, allowSpecial);
        const used = digitTokens.map(Number).sort((a,b) => a-b);
        const required = [...digits].sort((a,b) => a-b);

        if (used.length !== 4 || used.some((v,i) => v !== required[i])) {
          return { ok:false, message:`ต้องใช้เลข ${digits.join(', ')} ให้ครบและใช้ตัวละ 1 ครั้ง` };
        }
        if (Math.abs(value-target) > 1e-9) {
          return { ok:false, message:`ผลลัพธ์ยังไม่เท่ากับ ${target}` };
        }
        return { ok:true };
      } catch (e) {
        return { ok:false, message:e.message || 'สมการไม่ถูกต้อง' };
      }
    };


    const BASE_SUBSCRIPT = { 2: '₂', 5: '₅', 10: '₁₀', 12: '₁₂' };

    const toBaseString = (num, base) => Number(num).toString(base).toUpperCase();

    const pickRandomInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

    const pickBase12PracticeValue = (min = 50, max = 20448) => {
      let n = pickRandomInt(min, max);
      // ให้มี A/B ปรากฏบ่อยพอสำหรับฝึกฐานสิบสอง แต่ไม่บังคับทุกข้อ
      if (Math.random() < 0.7) {
        for (let i = 0; i < 24; i++) {
          const candidate = pickRandomInt(min, max);
          const encoded = toBaseString(candidate, 12);
          if (/[AB]/.test(encoded)) { n = candidate; break; }
        }
      }
      return n;
    };

    const makeBaseQuestion = (decimalValue, fromBase, toBase, hint) => {
      const source = toBaseString(decimalValue, fromBase);
      const answer = toBaseString(decimalValue, toBase);
      return {
        display: `${source}${BASE_SUBSCRIPT[fromBase]}  →  ?${BASE_SUBSCRIPT[toBase]}`,
        answer,
        revealAnswer: `${answer}${BASE_SUBSCRIPT[toBase]}`,
        type: 'base',
        fromBase,
        answerBase: toBase,
        hint
      };
    };

    const generateBaseQuestion = () => {
      switch (state.baseMode) {
        case '5to10': {
          const n = pickRandomInt(20, 4999);
          return makeBaseQuestion(n, 5, 10, 'เปลี่ยนเลขฐานห้าเป็นฐานสิบ');
        }
        case '10to2': {
          const n = pickRandomInt(10, 500);
          return makeBaseQuestion(n, 10, 2, 'เปลี่ยนเลขฐานสิบเป็นฐานสอง');
        }
        case '2to10': {
          const n = pickRandomInt(10, 500);
          return makeBaseQuestion(n, 2, 10, 'เปลี่ยนเลขฐานสองเป็นฐานสิบ');
        }
        case '10to12': {
          const n = pickBase12PracticeValue();
          return makeBaseQuestion(n, 10, 12, 'เปลี่ยนเลขฐานสิบเป็นฐานสิบสอง');
        }
        case '12to10': {
          const n = pickBase12PracticeValue();
          return makeBaseQuestion(n, 12, 10, 'เปลี่ยนเลขฐานสิบสองเป็นฐานสิบ');
        }
        case '10to5':
        default: {
          const n = pickRandomInt(20, 4999);
          return makeBaseQuestion(n, 10, 5, 'เปลี่ยนเลขฐานสิบเป็นฐานห้า');
        }
      }
    };

    const convertToRoman = (num) => {
      const val = [1000, 900, 500, 400, 100, 90, 50, 40, 10, 9, 5, 4, 1];
      const syb = ["M", "CM", "D", "CD", "C", "XC", "L", "XL", "X", "IX", "V", "IV", "I"];
      let roman = "";
      for (let i = 0; i < val.length; i++) {
        while (num >= val[i]) { roman += syb[i]; num -= val[i]; }
      }
      return roman;
    };

    const generateRomanQuestion = () => {
      const num = Math.floor(Math.random() * 1000) + 1;
      const romanStr = convertToRoman(num);
      let isToRoman;
      if (state.romanMode === 'toRoman') isToRoman = true;
      else if (state.romanMode === 'toArabic') isToRoman = false;
      else isToRoman = Math.random() > 0.5;
      if (isToRoman) return { display: num.toString(), answer: romanStr, type: 'toRoman', hint: 'แปลงเลขอารบิคเป็นเลขโรมัน' };
      return { display: romanStr, answer: num.toString(), type: 'toArabic', hint: 'แปลงเลขโรมันเป็นเลขอารบิค' };
    };



    // ----------------------------------------------------
    // เกมงบประมาณ 🛒💰 — อิโมจิเท่านั้น ไม่มีการใช้รูปภาพ
    // 18 รูปแบบโจทย์ แบ่งเป็น คิดเงิน / ตะกร้า / วางแผนงบ
    // ----------------------------------------------------
    const BUDGET_ITEMS = [
      { emoji:'🍎', name:'แอปเปิล' }, { emoji:'🍌', name:'กล้วย' }, { emoji:'🍊', name:'ส้ม' },
      { emoji:'🍇', name:'องุ่น' }, { emoji:'🍓', name:'สตรอว์เบอร์รี' }, { emoji:'🥭', name:'มะม่วง' },
      { emoji:'🍍', name:'สับปะรด' }, { emoji:'🥥', name:'มะพร้าว' }, { emoji:'🍉', name:'แตงโม' },
      { emoji:'🥛', name:'นม' }, { emoji:'🧃', name:'น้ำผลไม้' }, { emoji:'💧', name:'น้ำดื่ม' },
      { emoji:'🍞', name:'ขนมปัง' }, { emoji:'🥐', name:'ครัวซองต์' }, { emoji:'🥨', name:'เพรทเซล' },
      { emoji:'🍩', name:'โดนัท' }, { emoji:'🍪', name:'คุกกี้' }, { emoji:'🍫', name:'ช็อกโกแลต' },
      { emoji:'🍿', name:'ป๊อปคอร์น' }, { emoji:'🍜', name:'บะหมี่' }, { emoji:'🍚', name:'ข้าว' },
      { emoji:'🍙', name:'ข้าวปั้น' }, { emoji:'🍔', name:'เบอร์เกอร์' }, { emoji:'🍕', name:'พิซซ่า' },
      { emoji:'🌭', name:'ฮอตด็อก' }, { emoji:'🥪', name:'แซนด์วิช' }, { emoji:'🍟', name:'เฟรนช์ฟรายส์' },
      { emoji:'🍦', name:'ไอศกรีม' }, { emoji:'🧁', name:'คัพเค้ก' }, { emoji:'🍰', name:'เค้ก' },
      { emoji:'🥚', name:'ไข่' }, { emoji:'🧀', name:'ชีส' }, { emoji:'🥕', name:'แครอท' },
      { emoji:'🌽', name:'ข้าวโพด' }, { emoji:'🥦', name:'บรอกโคลี' }, { emoji:'🧸', name:'ตุ๊กตา' },
      { emoji:'✏️', name:'ดินสอ' }, { emoji:'📒', name:'สมุด' }, { emoji:'📚', name:'หนังสือ' },
      { emoji:'🖍️', name:'สีเทียน' }, { emoji:'✂️', name:'กรรไกร' }, { emoji:'🧼', name:'สบู่' },
      { emoji:'🪥', name:'แปรงสีฟัน' }, { emoji:'⚽', name:'ลูกฟุตบอล' }, { emoji:'🏀', name:'ลูกบาส' },
      { emoji:'🏸', name:'ลูกแบด' }, { emoji:'🪀', name:'โยโย่' }, { emoji:'🎈', name:'ลูกโป่ง' },
      { emoji:'🧩', name:'จิ๊กซอว์' }, { emoji:'🎨', name:'ชุดวาดรูป' }, { emoji:'🎒', name:'กระเป๋า' },
      { emoji:'🧢', name:'หมวก' }, { emoji:'🧦', name:'ถุงเท้า' }, { emoji:'☂️', name:'ร่ม' }
    ];

    const BUDGET_CHALLENGE_LABELS = {
      totalSimple:'🧾 รวมราคา', quantityTotal:'🛍️ หลายชิ้น', change:'💵 เงินทอน', needMore:'😅 เงินขาด',
      maxSame:'📦 ซื้อได้กี่ชิ้น', buyMore:'➕ ซื้อเพิ่ม', missingPrice:'❓ ราคาหาย', discount:'🏷️ ลดราคา',
      splitBill:'👥 หารกันจ่าย', priceDifference:'⚖️ ส่วนต่างราคา', saveGoal:'🐷 เงินออม', unitPrice:'🔍 ราคาต่อชิ้น',
      exactCart:'🎯 พอดีงบ', closestCart:'🔥 ใกล้งบที่สุด', changeCart:'💰 เหลือตามกำหนด',
      overBudgetCart:'🚫 เกินงบ', pairTarget:'🤝 จับคู่พอดี', cheapestCart:'💚 ถูกที่สุด'
    };

    const BUDGET_GROUPS = {
      mixed: Object.keys(BUDGET_CHALLENGE_LABELS),
      cashier: ['totalSimple','quantityTotal','change','needMore','missingPrice','discount','splitBill','priceDifference','unitPrice'],
      cart: ['exactCart','closestCart','changeCart','overBudgetCart','pairTarget','cheapestCart'],
      strategy: ['maxSame','buyMore','saveGoal','exactCart','closestCart','changeCart','overBudgetCart','pairTarget']
    };

    let lastBudgetChallenge = '';
    const budgetRecentSignatures = [];
    const CIRCLED_CHOICES = ['①','②','③','④'];

    const budgetRandInt = (min,max) => Math.floor(Math.random()*(max-min+1))+min;
    const budgetPrice = (min=10,max=70,step=5) => {
      const lo = Math.ceil(min/step), hi = Math.floor(max/step);
      return budgetRandInt(lo,hi)*step;
    };
    const pickBudgetItems = (count) => shuffle(BUDGET_ITEMS).slice(0,count).map(x => ({...x}));
    const sumBy = (arr, fn) => arr.reduce((s,x)=>s+fn(x),0);

    const budgetItemHtml = (item, opts={}) => {
      const qty = opts.qty || 1;
      const priceText = opts.hiddenPrice ? '? บาท' : `${item.price} บาท`;
      return `<div class="budget-item-card">
        <div class="budget-item-emoji">${item.emoji}</div>
        <div class="budget-item-name">${item.name}</div>
        <div class="budget-item-price">${priceText}</div>
        ${qty > 1 ? `<div class="budget-qty">×${qty}</div>` : ''}
      </div>`;
    };

    const budgetBasketText = (items) => items.map(x => x.emoji).join(' + ');
    const budgetBasketLongText = (items) => items.map(x => `${x.emoji}${x.name}`).join(' + ');

    const buildBudgetHtml = ({mission, wallet='', items=[], prompt, choices=[], note=''}) => `
      <div class="budget-game-wrap">
        <div class="budget-topline">
          <span class="budget-mission">${mission}</span>
          ${wallet ? `<span class="budget-wallet">💰 ${wallet}</span>` : ''}
        </div>
        ${items.length ? `<div class="budget-items-grid">${items.join('')}</div>` : ''}
        <div class="budget-prompt">${prompt}</div>
        ${choices.length ? `<div class="budget-options-grid">${choices.map((c,i)=>`
          <div class="budget-option-card"><span class="budget-option-num">${CIRCLED_CHOICES[i]}</span><span class="budget-option-text">${c}</span></div>
        `).join('')}</div>` : ''}
        ${note ? `<div class="budget-note">${note}</div>` : ''}
      </div>`;

    const makeBudgetQuestion = ({challenge, wallet='', itemHtml=[], prompt, answer, inputKind='number', choices=[], revealAnswer='', note=''}) => {
      const mission = BUDGET_CHALLENGE_LABELS[challenge] || '🛒 เกมงบประมาณ';
      return {
        type:'budget', challenge, inputKind,
        display:'เกมงบประมาณ',
        displayHtml: buildBudgetHtml({mission,wallet,items:itemHtml,prompt,choices,note}),
        answer:String(answer),
        revealAnswer: revealAnswer || String(answer),
        hint: `${mission} • คิดให้ทันก่อนหมดเวลา!`
      };
    };

    const assignPrices = (items, {min=10,max=70,step=5,unique=false}={}) => {
      const used = new Set();
      return items.map(item => {
        let p;
        for (let a=0;a<50;a++) {
          p = budgetPrice(min,max,step);
          if (!unique || !used.has(p)) break;
        }
        used.add(p);
        return {...item, price:p};
      });
    };

    const enumerateCombos = (items, minSize=2, maxSize=3) => {
      const out=[];
      const rec=(start, chosen)=>{
        if (chosen.length>=minSize && chosen.length<=maxSize) {
          out.push({items:[...chosen], total:sumBy(chosen,x=>x.price)});
        }
        if (chosen.length===maxSize) return;
        for(let i=start;i<items.length;i++) rec(i+1,[...chosen,items[i]]);
      };
      rec(0,[]);
      return out;
    };

    const pickDistinctTotalCombos = (items, count=4, minSize=2, maxSize=3) => {
      const combos=shuffle(enumerateCombos(items,minSize,maxSize));
      const out=[], totals=new Set(), signatures=new Set();
      for(const c of combos){
        const sig=c.items.map(x=>x.name).sort().join('|');
        if(totals.has(c.total)||signatures.has(sig)) continue;
        totals.add(c.total); signatures.add(sig); out.push(c);
        if(out.length===count) break;
      }
      return out;
    };

    const qTotalSimple = () => {
      const items=assignPrices(pickBudgetItems(budgetRandInt(2,4)),{min:8,max:68,step:1});
      const total=sumBy(items,x=>x.price);
      return makeBudgetQuestion({challenge:'totalSimple',itemHtml:items.map(x=>budgetItemHtml(x)),
        prompt:'🧾 ถ้าซื้ออย่างละ 1 ชิ้น ต้องจ่ายทั้งหมดกี่บาท?',answer:total,revealAnswer:`${total} บาท`});
    };

    const qQuantityTotal = () => {
      const items=assignPrices(pickBudgetItems(budgetRandInt(2,3)),{min:5,max:40,step:5});
      const rows=items.map(x=>({item:x,qty:budgetRandInt(2,4)}));
      const total=sumBy(rows,r=>r.item.price*r.qty);
      return makeBudgetQuestion({challenge:'quantityTotal',itemHtml:rows.map(r=>budgetItemHtml(r.item,{qty:r.qty})),
        prompt:'🛍️ ซื้อสินค้าตามจำนวนที่กำหนด ต้องจ่ายทั้งหมดกี่บาท?',answer:total,revealAnswer:`${total} บาท`});
    };

    const qChange = () => {
      const items=assignPrices(pickBudgetItems(budgetRandInt(2,4)),{min:10,max:55,step:5});
      const total=sumBy(items,x=>x.price);
      const change=budgetPrice(10,80,5);
      const wallet=total+change;
      return makeBudgetQuestion({challenge:'change',wallet:`มีเงิน ${wallet} บาท`,itemHtml:items.map(x=>budgetItemHtml(x)),
        prompt:'💵 ซื้อของทั้งหมดแล้ว จะเหลือเงินกี่บาท?',answer:change,revealAnswer:`เหลือ ${change} บาท`});
    };

    const qNeedMore = () => {
      const items=assignPrices(pickBudgetItems(budgetRandInt(2,4)),{min:15,max:65,step:5});
      const total=sumBy(items,x=>x.price);
      const shortage=Math.min(budgetPrice(5,40,5), Math.max(5,total-10));
      const wallet=total-shortage;
      return makeBudgetQuestion({challenge:'needMore',wallet:`มีเงิน ${wallet} บาท`,itemHtml:items.map(x=>budgetItemHtml(x)),
        prompt:'😅 ถ้าจะซื้อของทั้งหมด ยังขาดเงินอีกกี่บาท?',answer:shortage,revealAnswer:`ขาด ${shortage} บาท`});
    };

    const qMaxSame = () => {
      const item=assignPrices(pickBudgetItems(1),{min:8,max:45,step:1})[0];
      let budget, answer;
      do { budget=budgetPrice(60,300,5); answer=Math.floor(budget/item.price); } while(answer<2 || answer>15);
      return makeBudgetQuestion({challenge:'maxSame',wallet:`งบ ${budget} บาท`,itemHtml:[budgetItemHtml(item)],
        prompt:`📦 ถ้าซื้อ ${item.emoji}${item.name} อย่างเดียว ซื้อได้มากที่สุดกี่ชิ้นโดยไม่เกินงบ?`,answer,revealAnswer:`${answer} ชิ้น`});
    };

    const qBuyMore = () => {
      const [a,b,c]=assignPrices(pickBudgetItems(3),{min:10,max:45,step:5});
      const spent=a.price+b.price;
      let answer=budgetRandInt(1,6);
      const extra=budgetRandInt(0,c.price-1);
      const wallet=spent + answer*c.price + extra;
      return makeBudgetQuestion({challenge:'buyMore',wallet:`มีเงิน ${wallet} บาท`,itemHtml:[budgetItemHtml(a),budgetItemHtml(b),budgetItemHtml(c)],
        prompt:`➕ หลังซื้อ ${a.emoji} และ ${b.emoji} อย่างละ 1 ชิ้น เงินที่เหลือซื้อ ${c.emoji}${c.name} ได้มากที่สุดอีกกี่ชิ้น?`,answer,revealAnswer:`ซื้อเพิ่มได้ ${answer} ชิ้น`,note:`คิดจากเงินที่เหลือหลังซื้อ ${a.emoji}+${b.emoji}`});
    };

    const qMissingPrice = () => {
      const items=assignPrices(pickBudgetItems(3),{min:10,max:60,step:5});
      const hiddenIndex=budgetRandInt(0,2), total=sumBy(items,x=>x.price);
      return makeBudgetQuestion({challenge:'missingPrice',itemHtml:items.map((x,i)=>budgetItemHtml(x,{hiddenPrice:i===hiddenIndex})),
        prompt:`❓ ซื้ออย่างละ 1 ชิ้น รวม ${total} บาท — ${items[hiddenIndex].emoji}${items[hiddenIndex].name} ราคาเท่าไร?`,
        answer:items[hiddenIndex].price,revealAnswer:`${items[hiddenIndex].price} บาท`});
    };

    const qDiscount = () => {
      const item=pickBudgetItems(1)[0];
      const discount=shuffle([10,20,25,50])[0];
      const price = discount===25 ? budgetPrice(40,240,20) : discount===10 ? budgetPrice(30,250,10) : budgetPrice(20,250,5);
      item.price=price;
      const sale=Math.round(price*(100-discount)/100);
      return makeBudgetQuestion({challenge:'discount',itemHtml:[budgetItemHtml(item)],
        prompt:`🏷️ ลดราคา ${discount}% ต้องจ่ายจริงกี่บาท?`,answer:sale,revealAnswer:`${sale} บาท`,note:`🎟️ ป้ายลด ${discount}%`});
    };

    const qSplitBill = () => {
      const people=shuffle([2,3,4,5])[0];
      const each=budgetPrice(15,75,5);
      const total=people*each;
      const items=pickBudgetItems(2);
      let p1=budgetPrice(10,total-10,5);
      if(p1>=total) p1=10;
      const p2=total-p1;
      items[0].price=p1; items[1].price=p2;
      return makeBudgetQuestion({challenge:'splitBill',itemHtml:items.map(x=>budgetItemHtml(x)),
        prompt:`👥 บิลรวม ${total} บาท แบ่งจ่ายเท่ากัน ${people} คน คนละกี่บาท?`,answer:each,revealAnswer:`คนละ ${each} บาท`});
    };

    const qPriceDifference = () => {
      const items=assignPrices(pickBudgetItems(2),{min:10,max:90,step:5,unique:true});
      const diff=Math.abs(items[0].price-items[1].price);
      return makeBudgetQuestion({challenge:'priceDifference',itemHtml:items.map(x=>budgetItemHtml(x)),
        prompt:`⚖️ สินค้าสองชิ้นนี้ราคาต่างกันกี่บาท?`,answer:diff,revealAnswer:`ต่างกัน ${diff} บาท`});
    };

    const qSaveGoal = () => {
      const wallet=budgetPrice(100,400,10);
      const save=budgetPrice(20,Math.min(150,wallet-20),10);
      const spend=wallet-save;
      return makeBudgetQuestion({challenge:'saveGoal',wallet:`มีเงิน ${wallet} บาท`,
        prompt:`🐷 ต้องการเก็บออมไว้ ${save} บาท วันนี้ใช้เงินได้มากที่สุดกี่บาท?`,answer:spend,revealAnswer:`ใช้ได้ไม่เกิน ${spend} บาท`,note:'💡 ต้องกันเงินออมไว้ก่อนใช้'});
    };

    const qUnitPrice = () => {
      const item=pickBudgetItems(1)[0];
      const qty=budgetRandInt(2,8), unit=budgetPrice(5,45,5), total=qty*unit;
      item.price=unit;
      return makeBudgetQuestion({challenge:'unitPrice',itemHtml:[`<div class="budget-big-emoji">${item.emoji}</div>`],
        prompt:`🔍 ${item.emoji}${item.name} ${qty} ชิ้น ราคา ${total} บาท ถ้าราคาเท่ากันทุกชิ้น ชิ้นละกี่บาท?`,answer:unit,revealAnswer:`ชิ้นละ ${unit} บาท`});
    };

    const buildChoiceQuestion = (challenge, items, combos, answerIndex, wallet, prompt, revealExtra='') => {
      const choices=combos.map(c=>budgetBasketText(c.items));
      const ans=answerIndex+1;
      const selected=combos[answerIndex];
      return makeBudgetQuestion({challenge,wallet,itemHtml:items.map(x=>budgetItemHtml(x)),prompt,choices,
        answer:ans,inputKind:'choice',revealAnswer:`${CIRCLED_CHOICES[answerIndex]} ${revealExtra || `รวม ${selected.total} บาท`}`});
    };

    const qExactCart = () => {
      for(let a=0;a<80;a++){
        const items=assignPrices(pickBudgetItems(5),{min:10,max:55,step:5});
        const combos=pickDistinctTotalCombos(items,4,2,3); if(combos.length<4) continue;
        const answerIndex=budgetRandInt(0,3), budget=combos[answerIndex].total;
        if(combos.filter(c=>c.total===budget).length!==1) continue;
        return buildChoiceQuestion('exactCart',items,shuffle(combos),0,'','');
      }
      throw new Error('exactCart generation failed');
    };

    // exactCart needs answer recalculated after shuffle
    const qExactCartSafe = () => {
      for(let a=0;a<80;a++){
        const items=assignPrices(pickBudgetItems(5),{min:10,max:55,step:5});
        const combos=pickDistinctTotalCombos(items,4,2,3); if(combos.length<4) continue;
        const target=combos[budgetRandInt(0,3)];
        const budget=target.total;
        const options=shuffle(combos);
        const answerIndex=options.indexOf(target);
        return buildChoiceQuestion('exactCart',items,options,answerIndex,`งบ ${budget} บาท`,'🎯 ตะกร้าใดซื้อได้พอดีงบ ไม่เหลือเงิน?', 'พอดีงบ');
      }
      throw new Error('exactCart generation failed');
    };

    const qClosestCart = () => {
      for(let a=0;a<100;a++){
        const items=assignPrices(pickBudgetItems(5),{min:10,max:60,step:5});
        let combos=pickDistinctTotalCombos(items,4,2,3); if(combos.length<4) continue;
        combos=shuffle(combos);
        const totals=combos.map(c=>c.total).sort((x,y)=>x-y);
        const pick=budgetRandInt(1,2);
        const chosenTotal=totals[pick];
        const next=totals[pick+1];
        const budget=next-chosenTotal>5 ? chosenTotal+5 : chosenTotal;
        const eligible=combos.filter(c=>c.total<=budget);
        if(!eligible.length) continue;
        const best=Math.max(...eligible.map(c=>c.total));
        if(eligible.filter(c=>c.total===best).length!==1) continue;
        const answerIndex=combos.findIndex(c=>c.total===best);
        return buildChoiceQuestion('closestCart',items,combos,answerIndex,`งบ ${budget} บาท`,'🔥 ตะกร้าใดใช้เงินมากที่สุด แต่ห้ามเกินงบ?',`รวม ${best} บาท`);
      }
      throw new Error('closestCart generation failed');
    };

    const qChangeCart = () => {
      for(let a=0;a<100;a++){
        const items=assignPrices(pickBudgetItems(5),{min:10,max:55,step:5});
        const combos=pickDistinctTotalCombos(items,4,2,3); if(combos.length<4) continue;
        const maxTotal=Math.max(...combos.map(c=>c.total));
        const budget=maxTotal+budgetPrice(10,40,5);
        const answerIndex=budgetRandInt(0,3);
        const remain=budget-combos[answerIndex].total;
        if(combos.filter(c=>budget-c.total===remain).length!==1) continue;
        return buildChoiceQuestion('changeCart',items,combos,answerIndex,`มีเงิน ${budget} บาท`,`💰 ตะกร้าใดซื้อแล้วเหลือเงิน ${remain} บาท?`,`เหลือ ${remain} บาท`);
      }
      throw new Error('changeCart generation failed');
    };

    const qOverBudgetCart = () => {
      for(let a=0;a<100;a++){
        const items=assignPrices(pickBudgetItems(5),{min:10,max:60,step:5});
        let combos=pickDistinctTotalCombos(items,4,2,3); if(combos.length<4) continue;
        const sorted=[...combos].sort((a,b)=>a.total-b.total);
        const top=sorted[3], second=sorted[2];
        if(top.total<=second.total) continue;
        const budget=top.total-1;
        if(second.total>budget) continue;
        combos=shuffle(combos);
        const answerIndex=combos.indexOf(top);
        return buildChoiceQuestion('overBudgetCart',items,combos,answerIndex,`งบ ${budget} บาท`,'🚫 ตะกร้าใดซื้อไม่ได้ เพราะเกินงบ?',`รวม ${top.total} บาท • เกิน ${top.total-budget} บาท`);
      }
      throw new Error('overBudgetCart generation failed');
    };

    const qPairTarget = () => {
      for(let a=0;a<100;a++){
        const items=assignPrices(pickBudgetItems(6),{min:10,max:65,step:5});
        let pairs=pickDistinctTotalCombos(items,4,2,2); if(pairs.length<4) continue;
        pairs=shuffle(pairs);
        const answerIndex=budgetRandInt(0,3), target=pairs[answerIndex].total;
        return buildChoiceQuestion('pairTarget',items,pairs,answerIndex,`เป้าหมาย ${target} บาท`,'🤝 คู่สินค้าใดมีราคารวมตรงกับเป้าหมาย?',`รวม ${target} บาท`);
      }
      throw new Error('pairTarget generation failed');
    };

    const qCheapestCart = () => {
      for(let a=0;a<100;a++){
        const items=assignPrices(pickBudgetItems(5),{min:10,max:60,step:5});
        let combos=pickDistinctTotalCombos(items,4,2,3); if(combos.length<4) continue;
        combos=shuffle(combos);
        const min=Math.min(...combos.map(c=>c.total));
        const answerIndex=combos.findIndex(c=>c.total===min);
        return buildChoiceQuestion('cheapestCart',items,combos,answerIndex,'','💚 ตะกร้าใดมีราคารวมถูกที่สุด?',`รวม ${min} บาท`);
      }
      throw new Error('cheapestCart generation failed');
    };

    const BUDGET_GENERATORS = {
      totalSimple:qTotalSimple, quantityTotal:qQuantityTotal, change:qChange, needMore:qNeedMore,
      maxSame:qMaxSame, buyMore:qBuyMore, missingPrice:qMissingPrice, discount:qDiscount,
      splitBill:qSplitBill, priceDifference:qPriceDifference, saveGoal:qSaveGoal, unitPrice:qUnitPrice,
      exactCart:qExactCartSafe, closestCart:qClosestCart, changeCart:qChangeCart,
      overBudgetCart:qOverBudgetCart, pairTarget:qPairTarget, cheapestCart:qCheapestCart
    };

    const generateBudgetQuestion = () => {
      const group=BUDGET_GROUPS[state.budgetMode] || BUDGET_GROUPS.mixed;
      for(let attempt=0;attempt<120;attempt++){
        let candidates=group.filter(x=>x!==lastBudgetChallenge);
        if(!candidates.length) candidates=[...group];
        const challenge=shuffle(candidates)[0];
        try{
          const q=BUDGET_GENERATORS[challenge]();
          if(!q || q.type!=='budget' || !q.answer || !q.displayHtml) continue;
          const sig=`${challenge}|${q.answer}|${q.displayHtml.replace(/\s+/g,' ')}`;
          if(budgetRecentSignatures.includes(sig)) continue;
          budgetRecentSignatures.push(sig);
          while(budgetRecentSignatures.length>30) budgetRecentSignatures.shift();
          lastBudgetChallenge=challenge;
          return q;
        }catch(err){ console.warn('budget generator retry',challenge,err); }
      }
      return makeBudgetQuestion({challenge:'change',wallet:'มีเงิน 100 บาท',
        itemHtml:[budgetItemHtml({emoji:'🍎',name:'แอปเปิล',price:25}),budgetItemHtml({emoji:'🥛',name:'นม',price:20})],
        prompt:'💵 ซื้อของทั้งหมดแล้ว จะเหลือเงินกี่บาท?',answer:55,revealAnswer:'เหลือ 55 บาท'});
    };

    // ----------------------------------------------------
    // เกม "เลขอะไรเอ่ย?" — รับประกันคำตอบเดียว
    // ----------------------------------------------------
    const RIDDLE_DOMAIN = Array.from({ length: 90 }, (_, i) => i + 10);

    const riddleDigits = (n) => ({
      tens: Math.floor(n / 10),
      ones: n % 10
    });

    // เก็บประวัติชุดคำใบ้ล่าสุดของแต่ละคำตอบ เพื่อไม่ให้สุ่มได้ชุดเดิมติด ๆ กัน
    const riddleSignatureHistory = new Map();

    const randomIntInclusive = (min, max) =>
      Math.floor(Math.random() * (max - min + 1)) + min;

    const makeRiddleVarietyClues = (target) => {
      const { tens, ones } = riddleDigits(target);
      const clues = [];
      const add = (text, family, test) => clues.push({ text, family, test });

      // ----- ช่วงของจำนวน: สุ่มขอบเขตใหม่ทุกครั้ง -----
      for (let i = 0; i < 10; i++) {
        const left = randomIntInclusive(4, 24);
        const right = randomIntInclusive(4, 24);
        const lower = Math.max(9, target - left);
        const upper = Math.min(100, target + right);
        if (lower < target && upper > target) {
          add(`มากกว่า ${lower} แต่น้อยกว่า ${upper}`, 'range',
            n => n > lower && n < upper);
        }
      }

      const decadeStart = tens * 10;
      add(`อยู่ในช่วง ${decadeStart}–${decadeStart + 9}`, 'decade',
        n => Math.floor(n / 10) === tens);

      // ----- คุณสมบัติของจำนวน -----
      add(target % 2 === 0 ? 'เป็นจำนวนคู่' : 'เป็นจำนวนคี่', 'number-parity',
        n => n % 2 === target % 2);

      const isPrime = n => {
        if (n < 2) return false;
        for (let d = 2; d * d <= n; d++) if (n % d === 0) return false;
        return true;
      };
      add(isPrime(target) ? 'เป็นจำนวนเฉพาะ' : 'ไม่เป็นจำนวนเฉพาะ', 'prime',
        n => isPrime(n) === isPrime(target));

      // เศษจากการหาร: มีหลายฐาน จึงเปลี่ยนรูปแบบได้มาก
      shuffle([3,4,5,6,7,8,9,11,12,13]).forEach(base => {
        const remainder = target % base;
        add(
          remainder === 0
            ? `หารด้วย ${base} ลงตัว`
            : `เมื่อหารด้วย ${base} จะเหลือเศษ ${remainder}`,
          `mod-${base}`,
          n => n % base === remainder
        );
      });

      // ----- คุณสมบัติของเลขโดด -----
      add(tens % 2 === 0 ? 'เลขโดดหลักสิบเป็นจำนวนคู่' : 'เลขโดดหลักสิบเป็นจำนวนคี่',
        'tens-parity', n => riddleDigits(n).tens % 2 === tens % 2);

      add(ones % 2 === 0 ? 'เลขโดดหลักหน่วยเป็นจำนวนคู่' : 'เลขโดดหลักหน่วยเป็นจำนวนคี่',
        'ones-parity', n => riddleDigits(n).ones % 2 === ones % 2);

      const sum = tens + ones;
      const product = tens * ones;
      const absDiff = Math.abs(tens - ones);
      const signedDiff = tens - ones;
      const sumSquares = tens * tens + ones * ones;
      const maxDigit = Math.max(tens, ones);
      const minDigit = Math.min(tens, ones);
      const digitalRoot = 1 + ((target - 1) % 9);

      add(`ผลรวมของเลขโดดทั้งสองหลักเท่ากับ ${sum}`, 'digit-sum',
        n => { const d = riddleDigits(n); return d.tens + d.ones === sum; });

      add(`ผลคูณของเลขโดดทั้งสองหลักเท่ากับ ${product}`, 'digit-product',
        n => { const d = riddleDigits(n); return d.tens * d.ones === product; });

      add(`ผลต่างของเลขโดดทั้งสองหลักเท่ากับ ${absDiff}`, 'digit-abs-diff',
        n => { const d = riddleDigits(n); return Math.abs(d.tens - d.ones) === absDiff; });

      add(
        signedDiff > 0
          ? `เลขโดดหลักสิบมากกว่าเลขโดดหลักหน่วยอยู่ ${signedDiff}`
          : signedDiff < 0
            ? `เลขโดดหลักหน่วยมากกว่าเลขโดดหลักสิบอยู่ ${-signedDiff}`
            : 'เลขโดดหลักสิบเท่ากับเลขโดดหลักหน่วย',
        'digit-signed-diff',
        n => {
          const d = riddleDigits(n);
          return d.tens - d.ones === signedDiff;
        }
      );

      add(
        tens > ones
          ? 'เลขโดดหลักสิบมากกว่าเลขโดดหลักหน่วย'
          : tens < ones
            ? 'เลขโดดหลักสิบน้อยกว่าเลขโดดหลักหน่วย'
            : 'เลขโดดหลักสิบเท่ากับเลขโดดหลักหน่วย',
        'digit-relation',
        n => {
          const d = riddleDigits(n);
          return tens > ones ? d.tens > d.ones : tens < ones ? d.tens < d.ones : d.tens === d.ones;
        }
      );

      add(tens === ones ? 'เลขโดดทั้งสองหลักเหมือนกัน' : 'เลขโดดทั้งสองหลักไม่เหมือนกัน',
        'same-digit', n => {
          const d = riddleDigits(n);
          return (d.tens === d.ones) === (tens === ones);
        });

      add(`ผลบวกกำลังสองของเลขโดดทั้งสองหลักเท่ากับ ${sumSquares}`, 'digit-square-sum',
        n => {
          const d = riddleDigits(n);
          return d.tens*d.tens + d.ones*d.ones === sumSquares;
        });

      add(`เลขโดดที่มากกว่ามีค่า ${maxDigit}`, 'max-digit',
        n => {
          const d = riddleDigits(n);
          return Math.max(d.tens, d.ones) === maxDigit;
        });

      add(`เลขโดดที่น้อยกว่ามีค่า ${minDigit}`, 'min-digit',
        n => {
          const d = riddleDigits(n);
          return Math.min(d.tens, d.ones) === minDigit;
        });

      add(`ผลรวมเลขโดดเป็น${sum % 2 === 0 ? 'จำนวนคู่' : 'จำนวนคี่'}`, 'digit-sum-parity',
        n => {
          const d = riddleDigits(n);
          return (d.tens + d.ones) % 2 === sum % 2;
        });

      add(`เมื่อนำเลขโดดมาบวกกันซ้ำจนเหลือหลักเดียว จะได้ ${digitalRoot}`, 'digital-root',
        n => 1 + ((n - 1) % 9) === digitalRoot);

      // ----- กรองคำใบ้ที่ซ้ำ/ตรงเกินไป -----
      const seen = new Set();
      return clues.filter(clue => {
        if (seen.has(clue.text)) return false;
        seen.add(clue.text);
        if (!clue.test(target)) return false;

        // ไม่ใช้คำใบ้ที่ตัวมันเองเฉลยได้ทันที และไม่ใช้คำใบ้ที่ไม่ช่วยตัดตัวเลือกเลย
        const matchCount = RIDDLE_DOMAIN.filter(clue.test).length;
        return matchCount > 1 && matchCount < RIDDLE_DOMAIN.length;
      });
    };

    const riddleMatches = (clues) =>
      RIDDLE_DOMAIN.filter(n => clues.every(clue => clue.test(n)));

    const buildUniqueRiddleClues = (target) => {
      // สร้าง pool ใหม่หลายครั้งเพราะคำใบ้ช่วง (range) ถูกสุ่มใหม่ทุกครั้ง
      for (let poolAttempt = 0; poolAttempt < 24; poolAttempt++) {
        const pool = makeRiddleVarietyClues(target);
        const desiredSizes = [32, 14, 6, 2, 1];

        // DFS แบบสุ่ม + heuristic:
        // คำใบ้ 1–4 ยังไม่ให้เหลือคำตอบเดียว และคำใบ้ที่ 5 จึงล็อกเหลือคำตอบเดียว
        const search = (selected, candidates, remaining, depth) => {
          if (depth === 5) {
            return candidates.length === 1 && candidates[0] === target ? selected : null;
          }

          const mustBeUniqueNow = depth === 4;
          const options = [];

          for (const clue of remaining) {
            const next = candidates.filter(clue.test);
            if (!next.includes(target)) continue;
            if (next.length >= candidates.length) continue;

            if (mustBeUniqueNow) {
              if (next.length !== 1) continue;
            } else {
              if (next.length <= 1) continue;
            }

            // หลีกเลี่ยงคำใบ้ family เดียวกันซ้ำมากเกินไปในชุดเดียว
            const familyCount = selected.filter(c => c.family === clue.family).length;
            if (familyCount >= 1 && clue.family !== 'range') continue;
            if (familyCount >= 2) continue;

            const score =
              Math.abs(next.length - desiredSizes[depth]) +
              Math.random() * 4 +
              (clue.family === 'range' && selected.some(c => c.family === 'range') ? 5 : 0);

            options.push({ clue, next, score });
          }

          options.sort((a,b) => a.score - b.score);

          // จำกัดสาขาเพื่อให้เร็ว แต่สุ่มพอที่จะได้ชุดต่างกันในแต่ละรอบ
          for (const option of options.slice(0, 18)) {
            const nextRemaining = remaining.filter(c => c !== option.clue);
            const result = search([...selected, option.clue], option.next, nextRemaining, depth + 1);
            if (result) return result;
          }
          return null;
        };

        const shuffledPool = shuffle(pool);
        const found = search([], [...RIDDLE_DOMAIN], shuffledPool, 0);

        if (found) {
          const matches = riddleMatches(found);
          if (matches.length !== 1 || matches[0] !== target) continue;

          const signature = found.map(c => c.text).join(' || ');
          const recent = riddleSignatureHistory.get(target) || [];

          // ไม่ให้ชุดคำใบ้เดิมซ้ำกับ 8 ชุดล่าสุดของคำตอบเดียวกัน
          if (recent.includes(signature)) continue;

          recent.push(signature);
          while (recent.length > 8) recent.shift();
          riddleSignatureHistory.set(target, recent);

          return found.map(c => c.text);
        }
      }

      // fallback: ยังตรวจว่าคำตอบเดียวก่อนปล่อยทุกครั้ง
      // ใช้ชุดแกนที่ปลอดภัย แต่สลับคำใบ้ต้นและลำดับเพื่อไม่ให้ตายตัว
      const { tens, ones } = riddleDigits(target);
      const sum = tens + ones;
      const product = tens * ones;
      const relation = tens > ones
        ? 'เลขโดดหลักสิบมากกว่าเลขโดดหลักหน่วย'
        : tens < ones
          ? 'เลขโดดหลักสิบน้อยกว่าเลขโดดหลักหน่วย'
          : 'เลขโดดหลักสิบเท่ากับเลขโดดหลักหน่วย';

      const safePool = makeRiddleVarietyClues(target);
      const extras = shuffle(safePool).filter(c =>
        !['digit-sum','digit-product','digit-relation'].includes(c.family)
      ).slice(0, 2);

      const core = [
        {
          text: `ผลรวมของเลขโดดทั้งสองหลักเท่ากับ ${sum}`,
          test: n => { const d = riddleDigits(n); return d.tens + d.ones === sum; }
        },
        {
          text: `ผลคูณของเลขโดดทั้งสองหลักเท่ากับ ${product}`,
          test: n => { const d = riddleDigits(n); return d.tens * d.ones === product; }
        },
        {
          text: relation,
          test: n => {
            const d = riddleDigits(n);
            return tens > ones ? d.tens > d.ones : tens < ones ? d.tens < d.ones : d.tens === d.ones;
          }
        }
      ];

      const finalSet = shuffle([...extras, ...core]).slice(0, 5);
      const matches = riddleMatches(finalSet);
      if (matches.length !== 1 || matches[0] !== target) {
        throw new Error(`Riddle fallback uniqueness failed for ${target}: ${matches.join(',')}`);
      }
      return finalSet.map(c => c.text);
    };

    const generateRiddleQuestion = () => {
      // สุ่มใหม่หากเกิดข้อผิดพลาดใด ๆ — ปกติไม่ควรเกิดเพราะมี uniqueness check
      for (let attempt = 0; attempt < 100; attempt++) {
        const target = 10 + Math.floor(Math.random() * 90);
        try {
          const clues = buildUniqueRiddleClues(target);
          return {
            display: 'เลขอะไรเอ่ย?',
            answer: String(target),
            type: 'riddle',
            hint: 'คำตอบมีเพียง 1 จำนวน',
            clues,
            visibleClues: 1,
            equationKind: 'unique-number-riddle'
          };
        } catch (err) {
          console.warn(err);
        }
      }

      // fallback ที่ตรวจได้แน่นอน
      return {
        display: 'เลขอะไรเอ่ย?',
        answer: '42',
        type: 'riddle',
        hint: 'คำตอบมีเพียง 1 จำนวน',
        clues: [
          'มากกว่า 35 แต่น้อยกว่า 50',
          'เป็นจำนวนคู่',
          'ผลรวมของเลขโดดทั้งสองหลักเท่ากับ 6',
          'ผลคูณของเลขโดดทั้งสองหลักเท่ากับ 8',
          'เลขโดดหลักสิบน้อยกว่าเลขโดดหลักหน่วย'
        ],
        visibleClues: 1,
        equationKind: 'unique-number-riddle-fallback'
      };
    };

    const buildRiddleHtml = (question, revealCount = 1) => {
      const clues = Array.isArray(question?.clues) ? question.clues : [];
      const count = Math.max(1, Math.min(revealCount, clues.length || 1));
      const rows = clues.slice(0, count).map((clue, index) => `
        <div class="riddle-clue-row">
          <span class="riddle-clue-number">${index + 1}</span>
          <span>${clue}</span>
        </div>
      `).join('');

      return `
        <div class="riddle-question-wrap">
          <div class="riddle-title"><span aria-hidden="true">🔎</span> เลขอะไรเอ่ย?</div>
          <div class="riddle-clue-list">${rows}</div>
        </div>
      `;
    };

    const renderMainRiddle = () => {
      if (state.question.type !== 'riddle') {
        els.riddleClueControls.classList.add('hidden');
        return;
      }
      const total = state.question.clues.length;
      const visible = Math.max(1, Math.min(state.question.visibleClues || 1, total));
      state.question.visibleClues = visible;
      els.questionDisplay.innerHTML = buildRiddleHtml(state.question, visible);
      els.questionHint.textContent = `คำตอบมีเพียง 1 จำนวน • คำใบ้ ${visible}/${total}`;
      els.questionHint.classList.remove('hidden');
      els.riddleClueControls.classList.remove('hidden');
      els.riddleClueCounter.innerHTML = `<i data-lucide="lightbulb" class="w-4 h-4"></i> คำใบ้ ${visible}/${total}`;

      const done = visible >= total;
      els.btnNextRiddleClue.disabled = done;
      els.btnNextRiddleClue.className = done
        ? 'inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-slate-200 text-slate-400 font-bold text-sm cursor-not-allowed'
        : 'inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-sm shadow-sm active:scale-95 transition-all';
      els.btnNextRiddleClue.innerHTML = done
        ? '<i data-lucide="check" class="w-4 h-4"></i> เปิดครบแล้ว'
        : '<i data-lucide="eye" class="w-4 h-4"></i> เปิดคำใบ้ต่อไป';
      lucide.createIcons();
    };

    const revealNextRiddleClue = () => {
      if (state.gameState !== 'playing' || state.question.type !== 'riddle') return;
      const total = state.question.clues.length;
      if ((state.question.visibleClues || 1) < total) {
        state.question.visibleClues = (state.question.visibleClues || 1) + 1;
        renderMainRiddle();
      }
    };

    const revealRandomRiddleClue = () => {
      const rs = state.randomizerState;
      if (!rs.question || rs.question.type !== 'riddle' || rs.step !== 'question') return;
      const total = rs.question.clues.length;
      if ((rs.question.visibleClues || 1) < total) {
        rs.question.visibleClues = (rs.question.visibleClues || 1) + 1;
        renderRandomizerContent();
      }
    };


    // ----------------------------------------------------
    // เกมถอดรหัสอิโมจิ • รูปแบบเดียวกับสมการผลไม้ แต่ธีม/สมการหลากหลายกว่า
    // ----------------------------------------------------
    const EMOJI_PUZZLE_THEMES = [
      {name:'สัตว์ป่า', icon:'🐾', items:['🦁','🐯','🐼','🦊','🐨','🐻','🐵','🦓']},
      {name:'สัตว์น่ารัก', icon:'🐶', items:['🐶','🐱','🐰','🐹','🐭','🐷','🐸','🐥']},
      {name:'ทะเล', icon:'🌊', items:['🐬','🐳','🦈','🐙','🦀','🐠','🐡','🦑']},
      {name:'อวกาศ', icon:'🚀', items:['🚀','🛸','🌍','🌙','⭐','🪐','☄️','👽']},
      {name:'กีฬา', icon:'🏆', items:['⚽','🏀','🏐','🏈','⚾','🎾','🏸','🥊']},
      {name:'ยานพาหนะ', icon:'🚦', items:['🚗','🚕','🚌','🚓','🚑','🚒','🚲','🛵']},
      {name:'โรงเรียน', icon:'🎒', items:['✏️','📚','📐','📏','🖍️','🎒','🔬','🧮']},
      {name:'ดนตรี', icon:'🎵', items:['🎸','🎹','🎺','🎻','🥁','🎷','🎤','🎧']},
      {name:'แฟนตาซี', icon:'✨', items:['🦄','🐉','🧙','🧚','👑','💎','🔮','⚔️']},
      {name:'อากาศ', icon:'🌈', items:['☀️','🌤️','⛅','🌧️','⛈️','❄️','🌈','⚡']},
      {name:'ธรรมชาติ', icon:'🌿', items:['🌵','🌲','🌳','🌴','🌻','🌹','🍀','🍄']},
      {name:'งานเลี้ยง', icon:'🎉', items:['🎈','🎁','🎂','🎉','🎊','🪅','🎀','🧸']},
      {name:'อารมณ์', icon:'😎', items:['😀','😂','😍','😎','🤓','🥳','😴','🤯']},
      {name:'ของวิเศษ', icon:'💫', items:['💎','🔑','🪙','🏆','🎯','🧩','🎲','🕹️']},
      {name:'ท่องเที่ยว', icon:'🧳', items:['🏕️','🏖️','🏰','🗼','🎡','🚂','✈️','🧳']}
    ];

    const epShuffle = arr => shuffle(arr);
    const epRand = (min,max) => Math.floor(Math.random()*(max-min+1))+min;
    const epOp = op => ({'+':'+','-':'−','*':'×','/':'÷'}[op] || op);
    const epEval = (a,op,b) => op==='+'?a+b:op==='-'?a-b:op==='*'?a*b:(b!==0?a/b:null);
    const epVal = (values, key) => values[key];
    const epHtmlAtom = (map,key) => `<span>${map[key]}</span>`;
    const epHtmlExpr = (map, parts) => parts.map(part => {
      if (['A','B','C','D'].includes(part)) return epHtmlAtom(map,part);
      if (['+','-','*','/'].includes(part)) return `<span class="emoji-puzzle-op">${epOp(part)}</span>`;
      if (part==='(' || part===')') return `<span class="emoji-puzzle-op">${part}</span>`;
      return `<span>${part}</span>`;
    }).join(' ');

    const epEquationTemplatesFor = (knownKey, newKey) => [
      {id:'plus', parts:[knownKey,'+',newKey], calc:v=>epVal(v,knownKey)+epVal(v,newKey)},
      {id:'plus2', parts:[knownKey,'+',newKey,'+',newKey], calc:v=>epVal(v,knownKey)+2*epVal(v,newKey)},
      {id:'doubleKnownPlus', parts:[knownKey,'+',knownKey,'+',newKey], calc:v=>2*epVal(v,knownKey)+epVal(v,newKey)},
      {id:'times', parts:[knownKey,'*',newKey], calc:v=>epVal(v,knownKey)*epVal(v,newKey)},
      {id:'newMinusKnown', parts:[newKey,'-',knownKey], calc:v=>epVal(v,newKey)-epVal(v,knownKey), valid:v=>epVal(v,newKey)>=epVal(v,knownKey)},
      {id:'doubleNewMinusKnown', parts:[newKey,'+',newKey,'-',knownKey], calc:v=>2*epVal(v,newKey)-epVal(v,knownKey), valid:v=>2*epVal(v,newKey)>=epVal(v,knownKey)},
    ];

    const epFirstTemplates = key => [
      {id:'double', parts:[key,'+',key], calc:v=>2*epVal(v,key)},
      {id:'triple', parts:[key,'+',key,'+',key], calc:v=>3*epVal(v,key)},
      {id:'square', parts:[key,'*',key], calc:v=>epVal(v,key)*epVal(v,key)}
    ];

    const epFinalTemplates = keys => {
      const [A,B,C,D] = keys;
      const out = [
        {id:'single-last', parts:[keys[keys.length-1]], calc:v=>epVal(v,keys[keys.length-1])},
        {id:'a-plus-last', parts:[A,'+',keys[keys.length-1]], calc:v=>epVal(v,A)+epVal(v,keys[keys.length-1])},
        {id:'b-plus-last', parts:[B,'+',keys[keys.length-1]], calc:v=>epVal(v,B)+epVal(v,keys[keys.length-1])},
        {id:'a-times-last', parts:[A,'*',keys[keys.length-1]], calc:v=>epVal(v,A)*epVal(v,keys[keys.length-1])},
        {id:'a-plus-b-times-last', parts:[A,'+',B,'*',keys[keys.length-1]], calc:v=>epVal(v,A)+epVal(v,B)*epVal(v,keys[keys.length-1])},
        {id:'paren-a-b-times-last', parts:['(',A,'+',B,')','*',keys[keys.length-1]], calc:v=>(epVal(v,A)+epVal(v,B))*epVal(v,keys[keys.length-1])},
        {id:'double-last-plus-a', parts:[keys[keys.length-1],'+',keys[keys.length-1],'+',A], calc:v=>2*epVal(v,keys[keys.length-1])+epVal(v,A)},
        {id:'a-times-b-plus-last', parts:[A,'*',B,'+',keys[keys.length-1]], calc:v=>epVal(v,A)*epVal(v,B)+epVal(v,keys[keys.length-1])},
        {id:'sum-three', parts:[A,'+',B,'+',keys[keys.length-1]], calc:v=>epVal(v,A)+epVal(v,B)+epVal(v,keys[keys.length-1])}
      ];
      if (keys.length===4) {
        out.push(
          {id:'c-plus-d', parts:[C,'+',D], calc:v=>epVal(v,C)+epVal(v,D)},
          {id:'b-times-d-minus-a', parts:[B,'*',D,'-',A], calc:v=>epVal(v,B)*epVal(v,D)-epVal(v,A), valid:v=>epVal(v,B)*epVal(v,D)>=epVal(v,A)},
          {id:'paren-a-d-plus-c', parts:['(',A,'+',D,')','+',C], calc:v=>epVal(v,A)+epVal(v,D)+epVal(v,C)}
        );
      }
      return out;
    };

    const epRowHtml = (map, eq, final=false) => `<div class="emoji-puzzle-row${final?' final':''}">${epHtmlExpr(map,eq.parts)} <span class="emoji-puzzle-eq">=</span> <span class="${final?'emoji-puzzle-question':'emoji-puzzle-result'}">${final?'?':eq.result}</span></div>`;

    const buildEmojiPuzzleHtml = q => `
      <div class="emoji-puzzle-wrap">
        <div class="emoji-puzzle-head">
          <span class="emoji-puzzle-badge">${q.theme.icon} ธีม${q.theme.name}</span>
          <span class="emoji-puzzle-badge">🧠 ${q.variableCount} ตัวแปร</span>
          <span class="emoji-puzzle-badge">🎲 ${q.styleLabel}</span>
        </div>
        <div class="emoji-puzzle-rows">
          ${q.equations.map(eq=>epRowHtml(q.map,eq,false)).join('')}
          ${epRowHtml(q.map,q.finalEquation,true)}
        </div>
        <div class="emoji-puzzle-tip">คิดค่าของอิโมจิจากบรรทัดบน แล้วหาคำตอบบรรทัดสุดท้าย • ระวังลำดับการคำนวณ</div>
      </div>`;

    const generateEmojiPuzzleQuestion = () => {
      for (let tries=0; tries<500; tries++) {
        const theme = EMOJI_PUZZLE_THEMES[epRand(0,EMOJI_PUZZLE_THEMES.length-1)];
        const variableCount = Math.random()<0.62 ? 3 : 4;
        const keys = variableCount===3 ? ['A','B','C'] : ['A','B','C','D'];
        const icons = epShuffle(theme.items).slice(0,variableCount);
        const map = Object.fromEntries(keys.map((k,i)=>[k,icons[i]]));
        const values = Object.fromEntries(keys.map(k=>[k,epRand(2,9)]));

        const equations=[];
        const firstPool=epShuffle(epFirstTemplates('A'));
        const first=firstPool[0];
        equations.push({...first,result:first.calc(values)});

        let bad=false;
        for (let i=1;i<keys.length;i++) {
          const known=keys[i-1], fresh=keys[i];
          const pool=epShuffle(epEquationTemplatesFor(known,fresh)).filter(t=>(!t.valid||t.valid(values)) && Number.isInteger(t.calc(values)) && t.calc(values)>=0 && t.calc(values)<=999);
          if (!pool.length) {bad=true; break;}
          const pick=pool[0];
          equations.push({...pick,result:pick.calc(values)});
        }
        if (bad || equations.some(e=>e.result<0 || e.result>999 || !Number.isInteger(e.result))) continue;

        const finals=epShuffle(epFinalTemplates(keys)).filter(f=>(!f.valid||f.valid(values)) && Number.isInteger(f.calc(values)) && f.calc(values)>=0 && f.calc(values)<=999);
        if (!finals.length) continue;
        const finalEquation=finals[0];
        const answer=finalEquation.calc(values);
        const styleLabel = variableCount===4 ? 'ด่านท้าทาย' : (finalEquation.parts.length>=5 ? 'หลายขั้น' : 'คลาสสิก');
        const q={type:'emojiPuzzle',answer:String(answer),values,map,theme,variableCount,equations,finalEquation,styleLabel,hint:'แก้สมการอิโมจิทีละบรรทัด'};
        q.displayHtml=buildEmojiPuzzleHtml(q);
        q.display='เกมถอดรหัสอิโมจิ';
        q.revealAnswer=String(answer);
        q.equationKind=`emojiPuzzle:${theme.name}:${variableCount}:${first.id}:${equations.slice(1).map(e=>e.id).join('-')}:${finalEquation.id}`;
        return q;
      }
      const q={type:'emojiPuzzle',answer:'11',values:{A:3,B:5,C:8},map:{A:'🐶',B:'🚀',C:'💎'},theme:{name:'พิเศษ',icon:'🧩'},variableCount:3,
        equations:[{parts:['A','+','A'],result:6},{parts:['A','+','B'],result:8},{parts:['B','+','C'],result:13}], finalEquation:{parts:['A','+','C']},styleLabel:'คลาสสิก',hint:'แก้สมการอิโมจิทีละบรรทัด'};
      q.displayHtml=buildEmojiPuzzleHtml(q); q.display='เกมถอดรหัสอิโมจิ'; q.revealAnswer='11'; return q;
    };


    // ----------------------------------------------------
    // เกมนาฬิกาปริศนา • 20+ รูปแบบ • เลือกตอบ ①–④
    // ----------------------------------------------------
    const CLOCK_DAY = 24 * 60;
    const clockMod = n => ((n % CLOCK_DAY) + CLOCK_DAY) % CLOCK_DAY;
    const clockPad2 = n => String(n).padStart(2,'0');
    const clockFmt = minutes => {
      const m = clockMod(minutes);
      return `${clockPad2(Math.floor(m/60))}:${clockPad2(m%60)} น.`;
    };
    const clockDurationText = minutes => {
      const h = Math.floor(minutes / 60);
      const m = minutes % 60;
      if (h && m) return `${h} ชั่วโมง ${m} นาที`;
      if (h) return `${h} ชั่วโมง`;
      return `${m} นาที`;
    };
    const clockRand = (min,max) => Math.floor(Math.random()*(max-min+1))+min;
    const clockPick = arr => arr[Math.floor(Math.random()*arr.length)];
    const clockShuffle = arr => {
      const a=[...arr];
      for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; }
      return a;
    };
    const clockTimeAtFive = (minH=5,maxH=22) => clockRand(minH,maxH)*60 + clockPick([0,5,10,15,20,25,30,35,40,45,50,55]);
    const clockDuration = (min=15,max=180) => {
      const values=[];
      for(let n=min;n<=max;n+=5) values.push(n);
      return clockPick(values);
    };

    const clockTimeOptions = (correct, customOffsets=[]) => {
      const offsets = clockShuffle([
        ...customOffsets, -120,-90,-60,-45,-30,-20,-15,-10,-5,5,10,15,20,30,45,60,90,120
      ]);
      const vals=[clockMod(correct)];
      for(const off of offsets){
        const v=clockMod(correct+off);
        if(!vals.includes(v)) vals.push(v);
        if(vals.length===4) break;
      }
      const shuffled=clockShuffle(vals);
      return {
        options: shuffled.map(clockFmt),
        answer: String(shuffled.indexOf(clockMod(correct))+1),
        correctText: clockFmt(correct)
      };
    };

    const clockDurationOptions = (correct, customOffsets=[]) => {
      const offsets = clockShuffle([
        ...customOffsets, -60,-45,-30,-20,-15,-10,-5,5,10,15,20,30,45,60
      ]);
      const vals=[correct];
      for(const off of offsets){
        const v=correct+off;
        if(v>0 && !vals.includes(v)) vals.push(v);
        if(vals.length===4) break;
      }
      while(vals.length<4){
        const v=Math.max(5, correct + clockPick([-25,25,-35,35]));
        if(!vals.includes(v)) vals.push(v);
      }
      const shuffled=clockShuffle(vals);
      return {
        options: shuffled.map(clockDurationText),
        answer: String(shuffled.indexOf(correct)+1),
        correctText: clockDurationText(correct)
      };
    };

    const buildClockHtml = (q) => `
      <div class="clock-game-wrap">
        <div class="clock-badge-row">
          <span class="clock-badge">${q.badgeEmoji || '⏰'} ${q.badge || 'นาฬิกาปริศนา'}</span>
          ${q.level ? `<span class="clock-badge">🎯 ${q.level}</span>` : ''}
        </div>
        <div class="clock-scene">
          <div class="clock-scene-emoji">${q.sceneEmoji || '🕒'}</div>
          ${q.mainTime ? `<div class="clock-main-time">${q.mainTime}</div>` : ''}
          ${q.sceneLabel ? `<div class="clock-scene-label">${q.sceneLabel}</div>` : ''}
        </div>
        ${q.details?.length ? `<div class="clock-detail">${q.details.map(d=>`<span class="clock-detail-chip">${d}</span>`).join('')}</div>` : ''}
        <div class="clock-prompt">${q.prompt}</div>
        <div class="clock-options-grid">
          ${q.options.map((o,i)=>`<div class="clock-option"><span class="clock-option-num">${CIRCLED_CHOICES[i]}</span><span>${o}</span></div>`).join('')}
        </div>
        <div class="clock-note">เลือกคำตอบ ①–④ • ใช้ระบบเวลา 24 ชั่วโมง</div>
      </div>
    `;

    const makeClockQuestion = ({challenge, category, sceneEmoji, badge, mainTime='', sceneLabel='', details=[], prompt, kind='time', correct, level='ปานกลาง', customOffsets=[]}) => {
      const opt = kind === 'duration'
        ? clockDurationOptions(correct, customOffsets)
        : clockTimeOptions(correct, customOffsets);
      const q = {
        type:'clock',
        inputKind:'choice',
        challenge,
        category,
        sceneEmoji,
        badge,
        mainTime,
        sceneLabel,
        details,
        prompt,
        options:opt.options,
        answer:opt.answer,
        correctText:opt.correctText,
        level,
        hint:'คิดเวลาให้แม่น แล้วเลือก ①–④',
        revealAnswer:`${CIRCLED_CHOICES[Number(opt.answer)-1]} ${opt.correctText}`
      };
      q.displayHtml=buildClockHtml(q);
      q.display='นาฬิกาปริศนา';
      q.equationKind=`clock:${challenge}:${correct}:${q.options.join('|')}`;
      return q;
    };

    const CLOCK_GENERATORS = {
      // ---------- บวก–ลบเวลา ----------
      addMinutes: () => {
        const start=clockTimeAtFive(), d=clockDuration(15,115), correct=start+d;
        return makeClockQuestion({challenge:'addMinutes',category:'calc',sceneEmoji:'⏩',badge:'บวกเวลา',mainTime:clockFmt(start),
          sceneLabel:'เวลาตอนนี้',details:[`➕ อีก ${clockDurationText(d)}`],prompt:'อีกกี่โมง?',correct,customOffsets:[d,-d],level:'พื้นฐาน'});
      },
      subtractMinutes: () => {
        const now=clockTimeAtFive(), d=clockDuration(15,115), correct=now-d;
        return makeClockQuestion({challenge:'subtractMinutes',category:'calc',sceneEmoji:'⏪',badge:'ย้อนเวลา',mainTime:clockFmt(now),
          sceneLabel:'เวลาตอนนี้',details:[`➖ ย้อนกลับ ${clockDurationText(d)}`],prompt:'ก่อนหน้านี้เป็นกี่โมง?',correct,customOffsets:[d,-d],level:'พื้นฐาน'});
      },
      addHoursMinutes: () => {
        const start=clockTimeAtFive(), h=clockRand(1,3), m=clockPick([10,15,20,25,30,35,40,45,50]), d=h*60+m, correct=start+d;
        return makeClockQuestion({challenge:'addHoursMinutes',category:'calc',sceneEmoji:'🕰️',badge:'บวกชั่วโมง+นาที',mainTime:clockFmt(start),
          sceneLabel:'เริ่มต้น',details:[`➕ ${h} ชั่วโมง ${m} นาที`],prompt:'เวลาปลายทางคือข้อใด?',correct,customOffsets:[h*60,m],level:'ปานกลาง'});
      },
      subtractHoursMinutes: () => {
        const now=clockTimeAtFive(8,23), h=clockRand(1,3), m=clockPick([10,15,20,25,30,35,40,45,50]), d=h*60+m, correct=now-d;
        return makeClockQuestion({challenge:'subtractHoursMinutes',category:'calc',sceneEmoji:'🔙',badge:'ลบชั่วโมง+นาที',mainTime:clockFmt(now),
          sceneLabel:'เวลาสิ้นสุด',details:[`➖ ${h} ชั่วโมง ${m} นาที`],prompt:'เวลาเริ่มต้นคือข้อใด?',correct,customOffsets:[h*60,m],level:'ปานกลาง'});
      },
      crossMidnight: () => {
        const start=clockRand(21,23)*60 + clockPick([20,30,35,40,45,50,55]), d=clockDuration(40,150), correct=start+d;
        return makeClockQuestion({challenge:'crossMidnight',category:'calc',sceneEmoji:'🌙',badge:'ข้ามวัน',mainTime:clockFmt(start),
          sceneLabel:'ช่วงกลางคืน',details:[`⏩ อีก ${clockDurationText(d)}`],prompt:'จะเป็นเวลาใดของวันถัดไป?',correct,customOffsets:[-60,60],level:'ท้าทาย'});
      },
      beforeTime: () => {
        const target=clockTimeAtFive(7,22), d=clockDuration(20,150), correct=target-d;
        return makeClockQuestion({challenge:'beforeTime',category:'calc',sceneEmoji:'🧠',badge:'ก่อนเวลา',mainTime:clockFmt(target),
          sceneLabel:'เวลาที่กำหนด',details:[`⏪ ก่อนหน้านี้ ${clockDurationText(d)}`],prompt:'ตรงกับเวลาใด?',correct,level:'ปานกลาง'});
      },

      // ---------- ระยะเวลา ----------
      durationSameDay: () => {
        const start=clockTimeAtFive(6,18), d=clockDuration(25,240), end=start+d;
        return makeClockQuestion({challenge:'durationSameDay',category:'duration',sceneEmoji:'⏱️',badge:'หาระยะเวลา',mainTime:`${clockFmt(start)} → ${clockFmt(end)}`,
          sceneLabel:'เริ่ม → สิ้นสุด',prompt:'ผ่านไปทั้งหมดนานเท่าไร?',kind:'duration',correct:d,customOffsets:[60,-60],level:'พื้นฐาน'});
      },
      durationAcrossMidnight: () => {
        const start=clockRand(20,23)*60+clockPick([0,10,20,30,40,50]), d=clockDuration(70,300), end=clockMod(start+d);
        return makeClockQuestion({challenge:'durationAcrossMidnight',category:'duration',sceneEmoji:'🌃',badge:'ระยะเวลาข้ามวัน',mainTime:`${clockFmt(start)} → ${clockFmt(end)}`,
          sceneLabel:'สิ้นสุดในวันถัดไป',prompt:'กิจกรรมนี้ใช้เวลากี่ชั่วโมง/นาที?',kind:'duration',correct:d,level:'ท้าทาย'});
      },
      findStart: () => {
        const d=clockDuration(30,210), start=clockTimeAtFive(6,18), end=start+d;
        return makeClockQuestion({challenge:'findStart',category:'duration',sceneEmoji:'🏁',badge:'หาเวลาเริ่ม',mainTime:clockFmt(end),
          sceneLabel:'เวลาสิ้นสุด',details:[`⏱️ ใช้เวลา ${clockDurationText(d)}`],prompt:'เริ่มกิจกรรมเมื่อเวลาใด?',correct:start,level:'ปานกลาง'});
      },
      findEnd: () => {
        const d=clockDuration(30,210), start=clockTimeAtFive(6,19), end=start+d;
        return makeClockQuestion({challenge:'findEnd',category:'duration',sceneEmoji:'🎯',badge:'หาเวลาสิ้นสุด',mainTime:clockFmt(start),
          sceneLabel:'เวลาเริ่มต้น',details:[`⏱️ ใช้เวลา ${clockDurationText(d)}`],prompt:'กิจกรรมสิ้นสุดเมื่อเวลาใด?',correct:end,level:'ปานกลาง'});
      },
      activeTime: () => {
        const total=clockDuration(90,240), breakMin=clockDuration(10,45), active=total-breakMin;
        return makeClockQuestion({challenge:'activeTime',category:'duration',sceneEmoji:'📚',badge:'เวลาจริง',mainTime:clockDurationText(total),
          sceneLabel:'เวลาตั้งแต่เริ่มจนจบ',details:[`☕ พัก ${clockDurationText(breakMin)}`],prompt:'ใช้เวลาทำกิจกรรมจริงกี่นาที?',kind:'duration',correct:active,level:'ปานกลาง'});
      },

      // ---------- สถานการณ์ ----------
      movie: () => {
        const start=clockTimeAtFive(10,20), ads=clockPick([10,15,20,25]), movie=clockDuration(80,160), correct=start+ads+movie;
        return makeClockQuestion({challenge:'movie',category:'story',sceneEmoji:'🎬',badge:'โรงภาพยนตร์',mainTime:clockFmt(start),
          sceneLabel:'เวลาที่โฆษณาเริ่ม',details:[`📺 ตัวอย่าง ${ads} นาที`,`🎞️ หนัง ${clockDurationText(movie)}`],prompt:'หนังจบประมาณกี่โมง?',correct,level:'สถานการณ์'});
      },
      bus: () => {
        const depart=clockTimeAtFive(5,18), travel=clockDuration(35,180), delay=clockPick([5,10,15,20,25,30]), correct=depart+delay+travel;
        return makeClockQuestion({challenge:'bus',category:'story',sceneEmoji:'🚌',badge:'เดินทาง',mainTime:clockFmt(depart),
          sceneLabel:'กำหนดออก',details:[`🚧 รถออกช้า ${delay} นาที`,`🛣️ เดินทาง ${clockDurationText(travel)}`],prompt:'จะถึงปลายทางประมาณกี่โมง?',correct,level:'สถานการณ์'});
      },
      trainEarly: () => {
        const depart=clockTimeAtFive(7,21), early=clockDuration(20,90), correct=depart-early;
        return makeClockQuestion({challenge:'trainEarly',category:'story',sceneEmoji:'🚆',badge:'ไปให้ทันรถไฟ',mainTime:clockFmt(depart),
          sceneLabel:'รถไฟออก',details:[`🎫 ต้องถึงก่อน ${clockDurationText(early)}`],prompt:'ควรถึงสถานีอย่างช้าที่สุดกี่โมง?',correct,level:'สถานการณ์'});
      },
      school: () => {
        const start=clockTimeAtFive(7,9), periods=clockRand(2,4), each=clockPick([40,45,50,55,60]), breakMin=clockPick([10,15,20]), correct=start+periods*each+breakMin;
        return makeClockQuestion({challenge:'school',category:'story',sceneEmoji:'🏫',badge:'ตารางเรียน',mainTime:clockFmt(start),
          sceneLabel:'เริ่มเรียน',details:[`📘 ${periods} คาบ × ${each} นาที`,`🍪 พัก ${breakMin} นาที`],prompt:'เรียนครบแล้วจะเป็นกี่โมง?',correct,level:'สถานการณ์'});
      },
      cooking: () => {
        const start=clockTimeAtFive(6,19), prep=clockPick([10,15,20,25,30]), cook=clockDuration(20,90), rest=clockPick([5,10,15,20]), correct=start+prep+cook+rest;
        return makeClockQuestion({challenge:'cooking',category:'story',sceneEmoji:'🍳',badge:'ทำอาหาร',mainTime:clockFmt(start),
          sceneLabel:'เริ่มเตรียมอาหาร',details:[`🔪 เตรียม ${prep} นาที`,`🔥 ปรุง ${cook} นาที`,`🥣 พัก ${rest} นาที`],prompt:'พร้อมเสิร์ฟกี่โมง?',correct,level:'สถานการณ์'});
      },
      alarm: () => {
        const first=clockTimeAtFive(5,8), snooze=clockPick([5,10,15]), times=clockRand(2,5), correct=first+snooze*times;
        return makeClockQuestion({challenge:'alarm',category:'story',sceneEmoji:'⏰',badge:'นาฬิกาปลุก',mainTime:clockFmt(first),
          sceneLabel:'ปลุกครั้งแรก',details:[`😴 กดเลื่อน ${times} ครั้ง`,`🔁 ครั้งละ ${snooze} นาที`],prompt:'ลุกจริงตอนกี่โมง?',correct,level:'สนุก'});
      },
      football: () => {
        const start=clockTimeAtFive(14,20), half=45, rest=clockPick([10,15,20]), extra=clockPick([0,0,5,10]), correct=start+half+rest+half+extra;
        return makeClockQuestion({challenge:'football',category:'story',sceneEmoji:'⚽',badge:'การแข่งขัน',mainTime:clockFmt(start),
          sceneLabel:'เริ่มแข่งขัน',details:[`⏱️ ครึ่งละ 45 นาที`,`🥤 พัก ${rest} นาที`,extra?`➕ ทดเวลา ${extra} นาที`:'✅ ไม่มีทดเวลา'],prompt:'การแข่งขันจบประมาณกี่โมง?',correct,level:'สถานการณ์'});
      },
      homework: () => {
        const start=clockTimeAtFive(15,20), math=clockDuration(25,70), thai=clockDuration(20,60), rest=clockPick([10,15,20]), correct=start+math+rest+thai;
        return makeClockQuestion({challenge:'homework',category:'story',sceneEmoji:'📝',badge:'การบ้าน',mainTime:clockFmt(start),
          sceneLabel:'เริ่มทำการบ้าน',details:[`➗ คณิต ${math} นาที`,`☕ พัก ${rest} นาที`,`📖 ภาษาไทย ${thai} นาที`],prompt:'ทำเสร็จกี่โมง?',correct,level:'สถานการณ์'});
      },
      workout: () => {
        const start=clockTimeAtFive(5,20), warm=clockPick([5,10,15]), work=clockDuration(25,75), cool=clockPick([5,10,15]), correct=start+warm+work+cool;
        return makeClockQuestion({challenge:'workout',category:'story',sceneEmoji:'🏃',badge:'ออกกำลังกาย',mainTime:clockFmt(start),
          sceneLabel:'เริ่มออกกำลังกาย',details:[`🔥 วอร์ม ${warm} นาที`,`💪 ฝึก ${work} นาที`,`🧘 คูลดาวน์ ${cool} นาที`],prompt:'เสร็จทั้งหมดกี่โมง?',correct,level:'สถานการณ์'});
      },
      appointment: () => {
        const appointment=clockTimeAtFive(8,20), travel=clockDuration(20,90), buffer=clockPick([10,15,20,30]), correct=appointment-travel-buffer;
        return makeClockQuestion({challenge:'appointment',category:'story',sceneEmoji:'🩺',badge:'นัดหมาย',mainTime:clockFmt(appointment),
          sceneLabel:'เวลานัด',details:[`🚗 เดินทาง ${clockDurationText(travel)}`,`⏳ ควรถึงก่อน ${buffer} นาที`],prompt:'ควรออกจากบ้านอย่างช้าที่สุดกี่โมง?',correct,level:'สถานการณ์'});
      },
      flight: () => {
        const flight=clockTimeAtFive(7,22), early=clockPick([90,120,150]), travel=clockDuration(30,90), correct=flight-early-travel;
        return makeClockQuestion({challenge:'flight',category:'story',sceneEmoji:'✈️',badge:'ไปสนามบิน',mainTime:clockFmt(flight),
          sceneLabel:'เครื่องออก',details:[`🛄 ต้องถึงก่อน ${clockDurationText(early)}`,`🚕 เดินทาง ${clockDurationText(travel)}`],prompt:'ควรออกจากบ้านไม่เกินกี่โมง?',correct,level:'ท้าทาย'});
      },
      medicine: () => {
        const first=clockTimeAtFive(6,14), gap=clockPick([4,6,8])*60, dose=clockRand(2,4), correct=first+gap*(dose-1);
        return makeClockQuestion({challenge:'medicine',category:'story',sceneEmoji:'💊',badge:'ตารางเวลา',mainTime:clockFmt(first),
          sceneLabel:'ครั้งที่ 1',details:[`🔁 ทุก ${gap/60} ชั่วโมง`,`💊 ถามครั้งที่ ${dose}`],prompt:`ครั้งที่ ${dose} ควรเป็นกี่โมง?`,correct,level:'สถานการณ์'});
      },
      gameSession: () => {
        const start=clockTimeAtFive(10,21), rounds=clockRand(3,5), each=clockPick([15,20,25,30]), breaks=rounds-1, breakMin=clockPick([5,10]), correct=start+rounds*each+breaks*breakMin;
        return makeClockQuestion({challenge:'gameSession',category:'story',sceneEmoji:'🎮',badge:'เล่นเกมเป็นรอบ',mainTime:clockFmt(start),
          sceneLabel:'เริ่มเล่น',details:[`🎯 ${rounds} รอบ × ${each} นาที`,`🥤 พักระหว่างรอบ ${breakMin} นาที`],prompt:'เล่นครบทุก รอบแล้วเป็นกี่โมง?',correct,level:'สนุก'});
      }
    };

    const CLOCK_GROUPS = {
      calc:['addMinutes','subtractMinutes','addHoursMinutes','subtractHoursMinutes','crossMidnight','beforeTime'],
      duration:['durationSameDay','durationAcrossMidnight','findStart','findEnd','activeTime'],
      story:['movie','bus','trainEarly','school','cooking','alarm','football','homework','workout','appointment','flight','medicine','gameSession']
    };

    const clockRecentChallenges=[];
    const generateClockQuestion = () => {
      const mode=state.clockMode || 'mixed';
      const keys = mode==='mixed'
        ? [...CLOCK_GROUPS.calc,...CLOCK_GROUPS.duration,...CLOCK_GROUPS.story]
        : CLOCK_GROUPS[mode];
      let candidates=keys.filter(k=>!clockRecentChallenges.slice(-5).includes(k));
      if(!candidates.length) candidates=[...keys];
      const key=clockPick(candidates);
      clockRecentChallenges.push(key);
      if(clockRecentChallenges.length>12) clockRecentChallenges.shift();
      return CLOCK_GENERATORS[key]();
    };


    // ----------------------------------------------------
    // Flash Math • โจทย์โผล่ทีละขั้นแล้วหายไป
    // ----------------------------------------------------
    const FLASH_CONFIG={
      normal:{label:'⚡ Flash ปกติ',minSteps:3,maxSteps:4,stepMs:1350,startMs:1450,maxValue:120,requireMulDiv:false},
      continuous:{label:'🔥 Flash ต่อเนื่อง',minSteps:5,maxSteps:7,stepMs:900,startMs:1150,maxValue:180,requireMulDiv:true},
      memory:{label:'🧠 Memory Flash',minSteps:4,maxSteps:5,stepMs:1200,startMs:1800,maxValue:140,requireMulDiv:true}
    };
    const flashRand=(a,b)=>Math.floor(Math.random()*(b-a+1))+a;
    const flashPick=a=>a[Math.floor(Math.random()*a.length)];
    const flashShuffle=a=>{const x=[...a];for(let i=x.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[x[i],x[j]]=[x[j],x[i]]}return x};
    const flashOpText=o=>`${o.operator==='*'?'×':o.operator==='/'?'÷':o.operator==='-'?'−':'+'} ${o.operand}`;
    const flashApply=(v,o,n)=>o==='+'?v+n:o==='-'?v-n:o==='*'?v*n:o==='/'?v/n:v;
    const makeFlashOperation=(cur,cfg,recent=[])=>{
      const c=[];
      for(const n of flashShuffle([2,3,4,5,6,7,8,9,10,11,12,15,20]).slice(0,6)){if(cur+n<=cfg.maxValue)c.push({operator:'+',operand:n,next:cur+n,w:3});if(cur-n>=0)c.push({operator:'-',operand:n,next:cur-n,w:3})}
      for(const n of flashShuffle([2,3,4,5]).slice(0,3))if(cur>0&&cur*n<=cfg.maxValue)c.push({operator:'*',operand:n,next:cur*n,w:2});
      if(cur>0)for(const n of flashShuffle([2,3,4,5,6,7,8,9]))if(cur%n===0&&cur/n>=1)c.push({operator:'/',operand:n,next:cur/n,w:2});
      let f=c,last=recent.slice(-2);if(last.length===2&&last[0]===last[1]){const a=c.filter(z=>z.operator!==last[0]);if(a.length)f=a}
      const w=[];f.forEach(z=>{const times=Math.max(1,z.w-(recent.slice(-1)[0]===z.operator?1:0));for(let i=0;i<times;i++)w.push(z)});return flashPick(w.length?w:c)
    };
    const buildFlashQuestionData=style=>{const cfg=FLASH_CONFIG[style];for(let a=0;a<150;a++){const start=flashRand(style==='continuous'?3:5,style==='continuous'?24:30),count=flashRand(cfg.minSteps,cfg.maxSteps),ops=[];let cur=start,ok=true;for(let i=0;i<count;i++){const o=makeFlashOperation(cur,cfg,ops.map(x=>x.operator));if(!o||!Number.isInteger(o.next)||o.next<0||o.next>cfg.maxValue){ok=false;break}ops.push({operator:o.operator,operand:o.operand,before:cur,after:o.next});cur=o.next}if(!ok||ops.length!==count)continue;const kinds=new Set(ops.map(o=>o.operator));if(kinds.size<2)continue;if(cfg.requireMulDiv&&!ops.some(o=>o.operator==='*'||o.operator==='/'))continue;if(cur===start)continue;return{start,operations:ops,final:cur,cfg}}return{start:10,operations:[{operator:'+',operand:5,before:10,after:15},{operator:'*',operand:2,before:15,after:30},{operator:'-',operand:6,before:30,after:24},{operator:'/',operand:3,before:24,after:8}],final:8,cfg:FLASH_CONFIG.normal}};
    const buildFlashProgress=(n,active=-1)=>`<div class="flash-progress">${Array.from({length:n},(_,i)=>`<span class="flash-dot ${i<active?'done':i===active?'active':''}"></span>`).join('')}</div>`;
    const buildFlashStageHtml=(q,phase='ready',i=-1)=>{let big='⚡',icon=q.style==='memory'?'🧠':q.style==='continuous'?'🔥':'⚡',label='เตรียมคิดในใจ',extra='',pi=-1;if(phase==='start'){big=String(q.start);icon='🎯';label=q.style==='memory'?'เลขเริ่มต้น — เริ่มคำนวณจากเลขนี้!':'เริ่มจากเลขนี้';pi=q.style==='memory'?q.operations.length:-1}else if(phase==='operation'){big=flashOpText(q.operations[i]);icon=i%2?'✨':'⚡';label=q.style==='memory'?`จำคำสั่งที่ ${i+1}/${q.operations.length}`:`คำนวณต่อทันที • ขั้นที่ ${i+1}/${q.operations.length}`;pi=i;if(q.style==='memory')extra='<div class="flash-memory-note">🧠 ยังไม่บอกเลขเริ่มต้น • จำลำดับคำสั่งไว้ก่อน</div>'}else if(phase==='answer'){big='?';icon='🏁';label='คำตอบสุดท้ายคือเท่าไร?';pi=q.operations.length;extra='<div class="flash-memory-note">⌨️ พิมพ์เฉพาะคำตอบสุดท้าย</div>'}return`<div class="flash-game-wrap"><div class="flash-badge-row"><span class="flash-badge">${q.cfg.label}</span><span class="flash-badge">🧮 ${q.operations.length} ขั้น</span><span class="flash-badge">⏱️ ${Math.round(q.cfg.stepMs/100)/10} วิ/คำสั่ง</span></div><div class="flash-stage-card"><div class="flash-stage-icon">${icon}</div><div class="flash-big-value ${phase==='operation'?'flash-operation':''}">${big}</div><div class="flash-stage-label">${label}</div></div>${buildFlashProgress(q.operations.length,pi)}${extra}</div>`};
    const buildFlashRevealHtml=q=>{const a=[`<span class="flash-reveal-chip">เริ่ม ${q.start}</span>`];q.operations.forEach(o=>{a.push('<span class="flash-reveal-arrow">→</span>',`<span class="flash-reveal-chip">${flashOpText(o)}</span>`)});a.push('<span class="flash-reveal-arrow">→</span>',`<span class="flash-reveal-chip">= ${q.answer}</span>`);return`<div class="flash-game-wrap"><div class="flash-badge-row"><span class="flash-badge">${q.cfg.label}</span><span class="flash-badge">✅ เฉลยลำดับทั้งหมด</span></div><div class="flash-reveal-chain">${a.join('')}</div></div>`};
    const generateFlashQuestion=()=>{const req=state.flashMode||'mixed',style=req==='mixed'?flashPick(['normal','continuous','memory']):req,d=buildFlashQuestionData(style),q={type:'flash',style,cfg:d.cfg,start:d.start,operations:d.operations,answer:String(d.final),final:d.final,flashReady:false,hint:style==='memory'?'🧠 จำคำสั่งก่อน แล้วระบบจะแสดงเลขเริ่มต้นภายหลัง':'⚡ คำนวณตามคำสั่งทีละขั้น — ไม่ใช่สมการเดียว',revealAnswer:String(d.final)};q.display='Flash Math';q.displayHtml=buildFlashStageHtml(q,'ready');q.equationKind=`flash:${style}:${q.start}:${q.operations.map(flashOpText).join('|')}`;return q};

    let mainFlashTimeouts=[];
    const clearMainFlashTimeouts=()=>{mainFlashTimeouts.forEach(clearTimeout);mainFlashTimeouts=[]};
    const queueMainFlash=(f,d)=>mainFlashTimeouts.push(setTimeout(f,d));
    const finishMainFlashSequence=()=>{if(state.gameState!=='playing'||state.question.type!=='flash')return;state.question.flashReady=true;els.questionDisplay.innerHTML=buildFlashStageHtml(state.question,'answer');els.answerPlaceholder.textContent='พิมพ์คำตอบสุดท้าย...';switchKeypad();applyAnswerBoxTheme();updateAnswerUI();startCountdown()};
    const startMainFlashSequence=()=>{clearMainFlashTimeouts();const q=state.question;if(!q||q.type!=='flash')return;q.flashReady=false;els.answerPlaceholder.textContent='กำลังแสดงโจทย์...';switchKeypad();let t=650;if(q.style==='memory'){q.operations.forEach((o,i)=>{queueMainFlash(()=>{if(state.gameState==='playing'&&state.question===q)els.questionDisplay.innerHTML=buildFlashStageHtml(q,'operation',i)},t);t+=q.cfg.stepMs});queueMainFlash(()=>{if(state.gameState==='playing'&&state.question===q)els.questionDisplay.innerHTML=buildFlashStageHtml(q,'start')},t);t+=q.cfg.startMs}else{queueMainFlash(()=>{if(state.gameState==='playing'&&state.question===q)els.questionDisplay.innerHTML=buildFlashStageHtml(q,'start')},t);t+=q.cfg.startMs;q.operations.forEach((o,i)=>{queueMainFlash(()=>{if(state.gameState==='playing'&&state.question===q)els.questionDisplay.innerHTML=buildFlashStageHtml(q,'operation',i)},t);t+=q.cfg.stepMs})}queueMainFlash(finishMainFlashSequence,t)};
    const clearRandomFlashTimeouts=()=>{const rs=state.randomizerState;(rs.flashTimeouts||[]).forEach(clearTimeout);rs.flashTimeouts=[]};
    const queueRandomFlash=(f,d)=>{const rs=state.randomizerState;if(!Array.isArray(rs.flashTimeouts))rs.flashTimeouts=[];rs.flashTimeouts.push(setTimeout(f,d))};
    const startRandomizerCountdown=()=>{const rs=state.randomizerState;if(rs.randTimerId)clearInterval(rs.randTimerId);rs.randTimerId=setInterval(()=>{rs.timeLeft--;const n=document.getElementById('rand-time-num'),d=document.getElementById('rand-time-display');if(n)n.textContent=rs.timeLeft;if(rs.timeLeft<=3&&d){d.classList.remove('text-slate-600');d.classList.add('text-red-500')}if(rs.timeLeft<=0){clearInterval(rs.randTimerId);if(rs.question?.type==='riddle')rs.question.visibleClues=rs.question.clues.length;if(rs.question?.type==='flash')rs.question.displayHtml=buildFlashRevealHtml(rs.question);if(rs.question?.type==='memoryNumbers')rs.question.displayHtml=buildMemoryNumbersRevealHtml(rs.question);if(rs.question?.type==='operatorGap')rs.question.displayHtml=buildOperatorGapHtml(rs.question,true);if(rs.question?.type==='sequence')rs.question.displayHtml=buildSequenceRevealHtml(rs.question);rs.step='revealed';renderRandomizerContent()}},1000)};
    const startRandomFlashSequence=()=>{const rs=state.randomizerState,q=rs.question;if(!q||q.type!=='flash')return;clearRandomFlashTimeouts();q.flashReady=false;const u=h=>{const e=document.getElementById('rand-question-display');if(e)e.innerHTML=h};let t=650;if(q.style==='memory'){q.operations.forEach((o,i)=>{queueRandomFlash(()=>{if(rs.step==='question'&&rs.question===q)u(buildFlashStageHtml(q,'operation',i))},t);t+=q.cfg.stepMs});queueRandomFlash(()=>{if(rs.step==='question'&&rs.question===q)u(buildFlashStageHtml(q,'start'))},t);t+=q.cfg.startMs}else{queueRandomFlash(()=>{if(rs.step==='question'&&rs.question===q)u(buildFlashStageHtml(q,'start'))},t);t+=q.cfg.startMs;q.operations.forEach((o,i)=>{queueRandomFlash(()=>{if(rs.step==='question'&&rs.question===q)u(buildFlashStageHtml(q,'operation',i))},t);t+=q.cfg.stepMs})}queueRandomFlash(()=>{if(rs.step!=='question'||rs.question!==q)return;q.flashReady=true;u(buildFlashStageHtml(q,'answer'));const b=document.getElementById('rand-answer-correct-button');if(b)b.disabled=false;startRandomizerCountdown()},t)};


    // ----------------------------------------------------
    // เกม 66 • จำตัวเลข
    // ----------------------------------------------------
    const memoryRand = (min,max) => Math.floor(Math.random()*(max-min+1))+min;
    const memoryPick = arr => arr[Math.floor(Math.random()*arr.length)];
    const memoryShuffle = arr => {
      const a=[...arr];
      for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; }
      return a;
    };

    const MEMORY_NUMBER_TYPES = {
      position: ['nth','fromEnd','indexOf','before','after','middle'],
      analyze: ['sum','firstLast','max','min','range','countEven','countOdd','sumEven','sumOdd','secondLargest','secondSmallest','sumPositions'],
      challenge: ['sum','indexOf','before','after','countGreater','countLess','sumPositions','max','min','range','firstLast','sumEven','sumOdd']
    };

    const buildMemoryNumberSet = mode => {
      const isChallenge = mode === 'challenge';
      const count = isChallenge ? memoryRand(7,9) : memoryRand(5,7);
      const maxValue = isChallenge ? 49 : 19;

      // ส่วนใหญ่ใช้เลขไม่ซ้ำเพื่อให้คำถามตำแหน่ง/ก่อน/หลังชัดเจน
      const pool = [];
      for(let n=1;n<=maxValue;n++) pool.push(n);
      const numbers = memoryShuffle(pool).slice(0,count);

      // challenge บางข้อเป็นเลขสองหลักมากขึ้น
      if(isChallenge && Math.random()<0.55){
        const pool2=[];
        for(let n=10;n<=79;n++) pool2.push(n);
        return memoryShuffle(pool2).slice(0,count);
      }
      return numbers;
    };

    const makeMemoryPrompt = (numbers, requestedMode) => {
      const mode = requestedMode === 'mixed'
        ? memoryPick(['position','analyze','challenge'])
        : requestedMode;
      const allowed = MEMORY_NUMBER_TYPES[mode] || MEMORY_NUMBER_TYPES.position;
      const type = memoryPick(allowed);
      const len = numbers.length;
      const sorted = [...numbers].sort((a,b)=>a-b);
      const sum = numbers.reduce((a,b)=>a+b,0);
      const evens = numbers.filter(n=>n%2===0);
      const odds = numbers.filter(n=>n%2!==0);

      if(type==='nth'){
        const idx=memoryRand(0,len-1);
        return { prompt:`เลขลำดับที่ ${idx+1} คือเลขอะไร?`, answer:numbers[idx], kind:type };
      }
      if(type==='fromEnd'){
        const k=memoryRand(1,Math.min(4,len));
        return { prompt:`เลขลำดับที่ ${k} จากด้านขวาคือเลขอะไร?`, answer:numbers[len-k], kind:type };
      }
      if(type==='indexOf'){
        const idx=memoryRand(0,len-1);
        return { prompt:`เลข ${numbers[idx]} อยู่ลำดับที่เท่าไรจากด้านซ้าย?`, answer:idx+1, kind:type };
      }
      if(type==='before'){
        const idx=memoryRand(1,len-1);
        return { prompt:`เลขที่อยู่ก่อน ${numbers[idx]} คือเลขอะไร?`, answer:numbers[idx-1], kind:type };
      }
      if(type==='after'){
        const idx=memoryRand(0,len-2);
        return { prompt:`เลขที่อยู่ถัดจาก ${numbers[idx]} คือเลขอะไร?`, answer:numbers[idx+1], kind:type };
      }
      if(type==='middle'){
        const idx=Math.floor(len/2);
        return { prompt: len%2===1 ? 'เลขที่อยู่ตรงกลางคือเลขอะไร?' : `เลขตำแหน่งที่ ${idx+1} คือเลขอะไร?`, answer:numbers[idx], kind:type };
      }
      if(type==='sum'){
        return { prompt:'ผลรวมของเลขทั้งหมดเท่ากับเท่าไร?', answer:sum, kind:type };
      }
      if(type==='firstLast'){
        return { prompt:'เลขตัวแรก + เลขตัวสุดท้าย ได้เท่าไร?', answer:numbers[0]+numbers[len-1], kind:type };
      }
      if(type==='max'){
        return { prompt:'เลขที่มีค่ามากที่สุดคือเลขอะไร?', answer:Math.max(...numbers), kind:type };
      }
      if(type==='min'){
        return { prompt:'เลขที่มีค่าน้อยที่สุดคือเลขอะไร?', answer:Math.min(...numbers), kind:type };
      }
      if(type==='range'){
        return { prompt:'เลขมากที่สุด − เลขน้อยที่สุด ได้เท่าไร?', answer:Math.max(...numbers)-Math.min(...numbers), kind:type };
      }
      if(type==='countEven'){
        return { prompt:'ในชุดเมื่อกี้มี “จำนวนคู่” กี่จำนวน?', answer:evens.length, kind:type };
      }
      if(type==='countOdd'){
        return { prompt:'ในชุดเมื่อกี้มี “จำนวนคี่” กี่จำนวน?', answer:odds.length, kind:type };
      }
      if(type==='sumEven'){
        return { prompt:'ผลรวมของ “จำนวนคู่” ในชุดเมื่อกี้เท่ากับเท่าไร?', answer:evens.reduce((a,b)=>a+b,0), kind:type };
      }
      if(type==='sumOdd'){
        return { prompt:'ผลรวมของ “จำนวนคี่” ในชุดเมื่อกี้เท่ากับเท่าไร?', answer:odds.reduce((a,b)=>a+b,0), kind:type };
      }
      if(type==='secondLargest'){
        return { prompt:'เลขที่มากเป็นอันดับ 2 คือเลขอะไร?', answer:sorted[sorted.length-2], kind:type };
      }
      if(type==='secondSmallest'){
        return { prompt:'เลขที่น้อยเป็นอันดับ 2 คือเลขอะไร?', answer:sorted[1], kind:type };
      }
      if(type==='sumPositions'){
        let a=memoryRand(0,len-1), b=memoryRand(0,len-1);
        while(b===a) b=memoryRand(0,len-1);
        if(a>b) [a,b]=[b,a];
        return { prompt:`เลขลำดับที่ ${a+1} + เลขลำดับที่ ${b+1} ได้เท่าไร?`, answer:numbers[a]+numbers[b], kind:type };
      }
      if(type==='countGreater'){
        const threshold=memoryPick(numbers);
        return { prompt:`มีตัวเลขกี่จำนวนที่ “มากกว่า ${threshold}”?`, answer:numbers.filter(n=>n>threshold).length, kind:type };
      }
      if(type==='countLess'){
        const threshold=memoryPick(numbers);
        return { prompt:`มีตัวเลขกี่จำนวนที่ “น้อยกว่า ${threshold}”?`, answer:numbers.filter(n=>n<threshold).length, kind:type };
      }
      return { prompt:'เลขตัวแรกคือเลขอะไร?', answer:numbers[0], kind:'fallback' };
    };

    const buildMemoryNumbersHtml = (q, phase='memorize') => {
      const modeLabel = q.mode==='position' ? '👁️ จำตำแหน่ง'
        : q.mode==='analyze' ? '🔎 วิเคราะห์จากความจำ'
        : q.mode==='challenge' ? '🔥 ท้าทาย'
        : '🎲 สุ่มทุกแบบ';

      if(phase==='question'){
        return `
          <div class="memory-numbers-wrap">
            <div class="memory-numbers-badges">
              <span class="memory-numbers-badge">🧠 จำตัวเลข</span>
              <span class="memory-numbers-badge">${modeLabel}</span>
              <span class="memory-numbers-badge">🔢 ${q.numbers.length} จำนวน</span>
            </div>
            <div class="memory-numbers-stage">
              <div class="memory-hidden-icon">🙈</div>
              <div class="memory-numbers-title">ซ่อนตัวเลขแล้ว!</div>
              <div class="memory-question-box">${q.prompt}</div>
            </div>
            <div class="memory-numbers-note">ตอบจากความจำ • ตัวเลขเดิมจะไม่แสดงจนกว่าจะเฉลย</div>
          </div>`;
      }

      return `
        <div class="memory-numbers-wrap">
          <div class="memory-numbers-badges">
            <span class="memory-numbers-badge">👀 จำให้ทัน!</span>
            <span class="memory-numbers-badge">${modeLabel}</span>
            <span class="memory-numbers-badge">⏱️ ${Math.round(q.showMs/100)/10} วินาที</span>
          </div>
          <div class="memory-numbers-stage">
            <div class="memory-numbers-title">จำตัวเลขและตำแหน่งให้ดี</div>
            <div class="memory-number-cards">
              ${q.numbers.map(n=>`<span class="memory-number-card">${n}</span>`).join('')}
            </div>
          </div>
          <div class="memory-numbers-note">ตัวเลขจะหาย แล้วคำถามจึงปรากฏ</div>
        </div>`;
    };

    const buildMemoryNumbersRevealHtml = q => `
      <div class="memory-numbers-wrap">
        <div class="memory-numbers-badges">
          <span class="memory-numbers-badge">✅ เฉลยเกมจำตัวเลข</span>
          <span class="memory-numbers-badge">💡 ${q.prompt}</span>
        </div>
        <div class="memory-numbers-stage">
          <div class="memory-numbers-title">ชุดตัวเลขเดิม</div>
          <div class="memory-reveal-row">
            ${q.numbers.map((n,i)=>`<span class="memory-reveal-card">${i+1}. ${n}</span>`).join('')}
          </div>
        </div>
      </div>`;

    const generateMemoryNumbersQuestion = () => {
      const requested=state.memoryNumbersMode||'mixed';
      const effectiveMode=requested==='mixed'
        ? memoryPick(['position','analyze','challenge'])
        : requested;
      let numbers=buildMemoryNumberSet(effectiveMode);
      let item=makeMemoryPrompt(numbers,effectiveMode);

      // ป้องกันโจทย์ที่คำตอบเป็น 0 จาก count/sum บางแบบมากเกินไป
      for(let attempt=0; attempt<20 && Number(item.answer)===0; attempt++){
        numbers=buildMemoryNumberSet(effectiveMode);
        item=makeMemoryPrompt(numbers,effectiveMode);
      }

      const showMs = effectiveMode==='challenge'
        ? memoryPick([2200,2400,2600])
        : effectiveMode==='position'
          ? memoryPick([2800,3000,3200])
          : memoryPick([3000,3200,3500]);

      const q={
        type:'memoryNumbers',
        mode:effectiveMode,
        numbers,
        prompt:item.prompt,
        questionKind:item.kind,
        answer:String(item.answer),
        revealAnswer:String(item.answer),
        showMs,
        memoryReady:false,
        hint:'🧠 จำชุดตัวเลขให้ดี — คำถามจะปรากฏหลังตัวเลขหาย'
      };
      q.display='จำตัวเลข';
      q.displayHtml=buildMemoryNumbersHtml(q,'memorize');
      q.equationKind=`memory66:${effectiveMode}:${numbers.join(',')}:${item.kind}:${q.answer}`;
      return q;
    };

    let mainMemoryNumbersTimeouts=[];
    const clearMainMemoryNumbersTimeouts=()=>{
      mainMemoryNumbersTimeouts.forEach(id=>clearTimeout(id));
      mainMemoryNumbersTimeouts=[];
    };

    const startMainMemoryNumbersSequence=()=>{
      clearMainMemoryNumbersTimeouts();
      const q=state.question;
      if(!q||q.type!=='memoryNumbers') return;
      q.memoryReady=false;
      els.questionDisplay.innerHTML=buildMemoryNumbersHtml(q,'memorize');
      els.answerPlaceholder.textContent='กำลังจำตัวเลข...';
      switchKeypad();

      mainMemoryNumbersTimeouts.push(setTimeout(()=>{
        if(state.gameState!=='playing'||state.question!==q) return;
        q.memoryReady=true;
        els.questionDisplay.innerHTML=buildMemoryNumbersHtml(q,'question');
        els.answerPlaceholder.textContent='พิมพ์คำตอบ...';
        switchKeypad();
        applyAnswerBoxTheme();
        updateAnswerUI();
        startCountdown();
      }, q.showMs));
    };

    const clearRandomMemoryNumbersTimeouts=()=>{
      const rs=state.randomizerState;
      (rs.memoryNumbersTimeouts||[]).forEach(id=>clearTimeout(id));
      rs.memoryNumbersTimeouts=[];
    };

    const startRandomMemoryNumbersSequence=()=>{
      const rs=state.randomizerState, q=rs.question;
      if(!q||q.type!=='memoryNumbers') return;
      clearRandomMemoryNumbersTimeouts();
      q.memoryReady=false;

      const updateStage=html=>{
        const el=document.getElementById('rand-question-display');
        if(el) el.innerHTML=html;
      };

      rs.memoryNumbersTimeouts.push(setTimeout(()=>{
        if(rs.step!=='question'||rs.question!==q) return;
        q.memoryReady=true;
        updateStage(buildMemoryNumbersHtml(q,'question'));
        const btn=document.getElementById('rand-answer-correct-button');
        if(btn) btn.disabled=false;
        startRandomizerCountdown();
      }, q.showMs));
    };


    // ----------------------------------------------------
    // เกมเศษส่วน • 7 รูปแบบ
    // ----------------------------------------------------
    const fractionRand=(min,max)=>Math.floor(Math.random()*(max-min+1))+min;
    const fractionPick=arr=>arr[Math.floor(Math.random()*arr.length)];
    const fractionShuffle=arr=>{const a=[...arr];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
    const fractionGcd=(a,b)=>{a=Math.abs(a);b=Math.abs(b);while(b){const t=a%b;a=b;b=t}return a||1};
    const reduceFraction=(n,d)=>{if(d===0)throw new Error('ส่วนเป็นศูนย์ไม่ได้');if(d<0){n=-n;d=-d}const g=fractionGcd(n,d);return{n:n/g,d:d/g}};
    const fractionKeyOf=f=>{const r=reduceFraction(f.n,f.d);return`${r.n}/${r.d}`};
    const fractionValue=f=>f.n/f.d;
    const fractionText=f=>{const r=reduceFraction(f.n,f.d);return r.d===1?String(r.n):`${r.n}/${r.d}`};
    const fractionHtml=(f,cls='')=>{const r=reduceFraction(f.n,f.d);if(r.d===1)return`<span class="${cls}">${r.n}</span>`;return`<span class="frac ${cls}"><span class="frac-num">${r.n}</span><span class="frac-den">${r.d}</span></span>`};
    const rawFractionHtml=(n,d,cls='')=>d===1?`<span class="${cls}">${n}</span>`:`<span class="frac ${cls}"><span class="frac-num">${n}</span><span class="frac-den">${d}</span></span>`;
    const randomProperFraction=(maxDen=12)=>{const d=fractionRand(2,maxDen),n=fractionRand(1,d-1);return{n,d}};

    const buildFractionDistractors=(correct,seeds=[])=>{
      const c=reduceFraction(correct.n,correct.d),map=new Map(),ck=fractionKeyOf(c);
      const add=f=>{
        if(!f||!Number.isFinite(f.n)||!Number.isFinite(f.d)||f.d===0||f.n<0)return;
        const r=reduceFraction(Math.round(f.n),Math.round(f.d));
        if(r.n<0||r.d<=0||r.n>120||r.d>120)return;
        const k=fractionKeyOf(r);
        if(k!==ck&&!map.has(k))map.set(k,r);
      };
      seeds.forEach(add);
      add({n:c.n+1,d:c.d});if(c.n>1)add({n:c.n-1,d:c.d});
      add({n:c.n,d:c.d+1});if(c.d>2)add({n:c.n,d:c.d-1});
      add({n:c.n+c.d,d:c.d});add({n:Math.abs(c.n-c.d)||1,d:c.d});
      add({n:c.n+2,d:c.d+1});add({n:Math.max(1,c.n-1),d:c.d+1});
      let guard=0;
      while(map.size<8&&guard++<100){const d=fractionRand(2,18),n=Math.max(1,Math.round((c.n/c.d)*d)+fractionPick([-2,-1,1,2]));add({n,d})}
      return fractionShuffle([...map.values()]).slice(0,3);
    };

    const makeFractionChoices=(correct,seeds=[])=>{
      const c=reduceFraction(correct.n,correct.d),choices=[c,...buildFractionDistractors(c,seeds)];
      while(choices.length<4){const f=randomProperFraction(16);if(!choices.some(x=>fractionKeyOf(x)===fractionKeyOf(f)))choices.push(f)}
      const shuffled=fractionShuffle(choices.slice(0,4)),ck=fractionKeyOf(c);
      return{options:shuffled.map(f=>({html:fractionHtml(f),text:fractionText(f),key:fractionKeyOf(f)})),answer:String(shuffled.findIndex(f=>fractionKeyOf(f)===ck)+1)};
    };

    const buildFractionDisplayHtml=q=>`
      <div class="fraction-game-wrap">
        <div class="fraction-badges">
          <span class="fraction-badge">🍕 เกมเศษส่วน</span>
          <span class="fraction-badge">${q.badge}</span>
          ${q.tip?`<span class="fraction-badge">${q.tip}</span>`:''}
        </div>
        <div class="fraction-stage">
          <div class="fraction-prompt">${q.prompt}</div>
          <div class="fraction-expression">${q.expressionHtml}</div>
        </div>
        <div class="fraction-options-preview ${q.choiceLayout==='list'?'fraction-wide-preview':''}">
          ${q.options.map((o,i)=>`<div class="fraction-preview-option"><span class="fraction-preview-index">${CIRCLED_CHOICES[i]}</span>${o.html}</div>`).join('')}
        </div>
      </div>`;

    const makeFractionQuestion=({mode,badge,prompt,expressionHtml,options,answer,choiceLayout='grid',tip='',revealAnswer})=>{
      const q={type:'fraction',inputKind:'choice',mode,badge,prompt,expressionHtml,options,answer,choiceLayout,tip,hint:'เลือกคำตอบที่ถูกต้องจากตัวเลือก',revealAnswer:revealAnswer||options[Math.max(0,Number(answer)-1)]?.text||answer};
      q.display='เกมเศษส่วน';q.displayHtml=buildFractionDisplayHtml(q);q.equationKind=`fraction:${mode}:${prompt}:${options.map(o=>o.text).join('|')}:${answer}`;return q;
    };

    const generateFractionAdd=()=>{
      let a=randomProperFraction(),b=randomProperFraction();
      if(Math.random()<.75){let g=0;while(b.d===a.d&&g++<20)b=randomProperFraction()}
      const correct=reduceFraction(a.n*b.d+b.n*a.d,a.d*b.d);
      const c=makeFractionChoices(correct,[{n:a.n+b.n,d:a.d+b.d},{n:a.n+b.n,d:a.d}]);
      return makeFractionQuestion({mode:'add',badge:'➕ การบวก',prompt:'หาผลบวก แล้วตอบเป็นเศษส่วนอย่างต่ำ',expressionHtml:`${rawFractionHtml(a.n,a.d)} <span class="fraction-operator">+</span> ${rawFractionHtml(b.n,b.d)} <span class="fraction-operator">= ?</span>`,options:c.options,answer:c.answer,tip:a.d===b.d?'ส่วนเท่ากัน':'ส่วนต่างกัน',revealAnswer:fractionText(correct)});
    };

    const generateFractionSubtract=()=>{
      let a,b;
      for(let t=0;t<100;t++){a=randomProperFraction();b=randomProperFraction();if(Math.abs(fractionValue(a)-fractionValue(b))>1e-9)break}
      if(fractionValue(a)<fractionValue(b))[a,b]=[b,a];
      const correct=reduceFraction(a.n*b.d-b.n*a.d,a.d*b.d);
      const c=makeFractionChoices(correct,[{n:Math.abs(a.n-b.n),d:Math.abs(a.d-b.d)||a.d},{n:Math.abs(a.n-b.n),d:a.d}]);
      return makeFractionQuestion({mode:'subtract',badge:'➖ การลบ',prompt:'หาผลลบ แล้วตอบเป็นเศษส่วนอย่างต่ำ',expressionHtml:`${rawFractionHtml(a.n,a.d)} <span class="fraction-operator">−</span> ${rawFractionHtml(b.n,b.d)} <span class="fraction-operator">= ?</span>`,options:c.options,answer:c.answer,tip:a.d===b.d?'ส่วนเท่ากัน':'ทำส่วนให้เท่ากัน',revealAnswer:fractionText(correct)});
    };

    const generateFractionMultiply=()=>{
      const a=randomProperFraction(),b=randomProperFraction(),correct=reduceFraction(a.n*b.n,a.d*b.d);
      const c=makeFractionChoices(correct,[{n:a.n+b.n,d:a.d+b.d},{n:a.n*b.d,d:a.d*b.n},{n:a.n*b.n,d:a.d+b.d}]);
      return makeFractionQuestion({mode:'multiply',badge:'✖️ การคูณ',prompt:'คูณเศษส่วน แล้วทำคำตอบให้อยู่ในรูปอย่างต่ำ',expressionHtml:`${rawFractionHtml(a.n,a.d)} <span class="fraction-operator">×</span> ${rawFractionHtml(b.n,b.d)} <span class="fraction-operator">= ?</span>`,options:c.options,answer:c.answer,tip:'เศษ×เศษ • ส่วน×ส่วน',revealAnswer:fractionText(correct)});
    };

    const generateFractionDivide=()=>{
      const a=randomProperFraction(),b=randomProperFraction(),correct=reduceFraction(a.n*b.d,a.d*b.n);
      const c=makeFractionChoices(correct,[{n:a.n*b.n,d:a.d*b.d},{n:a.n*b.d,d:a.d+b.n},{n:a.n+b.d,d:a.d*b.n}]);
      return makeFractionQuestion({mode:'divide',badge:'➗ การหาร',prompt:'หารเศษส่วน แล้วทำคำตอบให้อยู่ในรูปอย่างต่ำ',expressionHtml:`${rawFractionHtml(a.n,a.d)} <span class="fraction-operator">÷</span> ${rawFractionHtml(b.n,b.d)} <span class="fraction-operator">= ?</span>`,options:c.options,answer:c.answer,tip:'คูณด้วยส่วนกลับ',revealAnswer:fractionText(correct)});
    };

    const generateFractionCompare=()=>{
      let a,b,relation;
      if(Math.random()<.25){
        const rawBase=randomProperFraction(),base=reduceFraction(rawBase.n,rawBase.d),k1=fractionRand(1,3),k2=fractionRand(2,5);
        a={n:base.n*k1,d:base.d*k1};b={n:base.n*k2,d:base.d*k2};relation='=';
      }else{
        do{a=randomProperFraction();b=randomProperFraction()}while(Math.abs(fractionValue(a)-fractionValue(b))<1e-9);
        relation=fractionValue(a)>fractionValue(b)?'>':'<';
      }
      const symbols=['<','=','>'],options=symbols.map(s=>({html:`<span class="fraction-choice-symbol">${s}</span>`,text:s,key:s})),answer=String(symbols.indexOf(relation)+1);
      return makeFractionQuestion({mode:'compare',badge:'⚡ เปรียบเทียบอย่างเร็ว',prompt:'เลือกเครื่องหมายที่ถูกต้อง',expressionHtml:`${rawFractionHtml(a.n,a.d)} <span class="fraction-operator">?</span> ${rawFractionHtml(b.n,b.d)}`,options,answer,choiceLayout:'three',tip:'คิดให้ไว!',revealAnswer:relation});
    };

    const generateFractionOrder=()=>{
      const fractions=[];let guard=0;
      while(fractions.length<4&&guard++<200){const f=randomProperFraction(14);if(!fractions.some(x=>Math.abs(fractionValue(x)-fractionValue(f))<1e-9))fractions.push(f)}
      const ascending=Math.random()<.5,correct=[...fractions].sort((x,y)=>(fractionValue(x)-fractionValue(y))*(ascending?1:-1)),correctKey=correct.map(f=>fractionKeyOf(f)).join('|');
      const perms=[];
      const addPerm=arr=>{const k=arr.map(f=>fractionKeyOf(f)).join('|');if(k!==correctKey&&!perms.some(x=>x.key===k))perms.push({arr:[...arr],key:k})};
      addPerm([...correct].reverse());
      const p1=[...correct];[p1[0],p1[1]]=[p1[1],p1[0]];addPerm(p1);
      const p2=[...correct];[p2[2],p2[3]]=[p2[3],p2[2]];addPerm(p2);
      addPerm([correct[1],correct[2],correct[3],correct[0]]);
      while(perms.length<3)addPerm(fractionShuffle(correct));
      const all=[{arr:correct,key:correctKey},...perms.slice(0,3)],shuffled=fractionShuffle(all),answer=String(shuffled.findIndex(x=>x.key===correctKey)+1),sign=ascending?' < ':' > ';
      const options=shuffled.map(x=>({html:`<span class="fraction-option-sequence">${x.arr.map((f,i)=>`${i?`<span class="fraction-operator">${ascending?'&lt;':'&gt;'}</span>`:''}${rawFractionHtml(f.n,f.d)}`).join('')}</span>`,text:x.arr.map(f=>`${f.n}/${f.d}`).join(sign),key:x.key}));
      return makeFractionQuestion({mode:'order',badge:'↕️ เรียงลำดับ',prompt:ascending?'เรียงจาก “น้อย → มาก”':'เรียงจาก “มาก → น้อย”',expressionHtml:`<div class="fraction-order-source">${fractions.map((f,i)=>`${i?'<span class="fraction-operator">•</span>':''}${rawFractionHtml(f.n,f.d)}`).join('')}</div>`,options,answer,choiceLayout:'list',tip:'4 เศษส่วน',revealAnswer:options[Number(answer)-1].text});
    };

    const generateFractionEquivalent=()=>{
      let base;
      do{const rb=randomProperFraction(10);base=reduceFraction(rb.n,rb.d)}while(base.n===base.d||base.n<1);
      const k=fractionRand(2,6),missingNumerator=Math.random()<.5,correct=missingNumerator?base.n*k:base.d*k,wrongs=new Set();
      const addWrong=n=>{if(Number.isInteger(n)&&n>0&&n!==correct&&n<=99)wrongs.add(n)};
      [correct+k,correct-k,correct+base.n,correct+base.d,k,base.n+base.d].forEach(addWrong);
      let guard=0;while(wrongs.size<3&&guard++<50)addWrong(correct+fractionPick([-5,-4,-3,-2,-1,1,2,3,4,5]));
      const nums=[correct,...[...wrongs].slice(0,3)],shuffled=fractionShuffle(nums),answer=String(shuffled.indexOf(correct)+1),options=shuffled.map(n=>({html:`<span class="fraction-choice-number">${n}</span>`,text:String(n),key:String(n)}));
      const expressionHtml=missingNumerator?`${rawFractionHtml(base.n,base.d)} <span class="fraction-operator">=</span> ${rawFractionHtml('?',base.d*k)}`:`${rawFractionHtml(base.n,base.d)} <span class="fraction-operator">=</span> ${rawFractionHtml(base.n*k,'?')}`;
      return makeFractionQuestion({mode:'equivalent',badge:'🧩 สร้างเศษส่วนเท่ากัน',prompt:'เติมจำนวนที่หายไปให้เศษส่วนทั้งสองมีค่าเท่ากัน',expressionHtml,options,answer,tip:`× ${k}`,revealAnswer:String(correct)});
    };

    const generateFractionQuestion=()=>{
      switch(state.fractionMode){
        case'subtract':return generateFractionSubtract();
        case'multiply':return generateFractionMultiply();
        case'divide':return generateFractionDivide();
        case'compare':return generateFractionCompare();
        case'order':return generateFractionOrder();
        case'equivalent':return generateFractionEquivalent();
        default:return generateFractionAdd();
      }
    };


    // ----------------------------------------------------
    // เกม 1 • ใส่เครื่องหมายให้ถูก
    // ----------------------------------------------------
    const OPERATOR_GAP_OPS = ['+','-','*','/'];
    const operatorGapSymbol = op => op==='*'?'×':op==='/'?'÷':op==='-'?'−':op||'□';
    const operatorGapRand = (min,max) => Math.floor(Math.random()*(max-min+1))+min;
    const operatorGapPick = arr => arr[Math.floor(Math.random()*arr.length)];

    const operatorGapGcd = (a,b) => {
      a=Math.abs(a); b=Math.abs(b);
      while(b){ const t=a%b; a=b; b=t; }
      return a||1;
    };
    const operatorGapRat = (n,d=1) => {
      if(d===0) return null;
      if(d<0){ n=-n; d=-d; }
      const g=operatorGapGcd(n,d);
      return {n:n/g,d:d/g};
    };
    const operatorGapApply = (a,op,b) => {
      if(!a||!b) return null;
      if(op==='+') return operatorGapRat(a.n*b.d+b.n*a.d,a.d*b.d);
      if(op==='-') return operatorGapRat(a.n*b.d-b.n*a.d,a.d*b.d);
      if(op==='*') return operatorGapRat(a.n*b.n,a.d*b.d);
      if(op==='/') return b.n===0 ? null : operatorGapRat(a.n*b.d,a.d*b.n);
      return null;
    };

    const operatorGapEvalPlain = (numbers,ops) => {
      const terms=[operatorGapRat(numbers[0])], lowOps=[];
      for(let i=0;i<ops.length;i++){
        const rhs=operatorGapRat(numbers[i+1]);
        if(ops[i]==='*'||ops[i]==='/'){
          const v=operatorGapApply(terms[terms.length-1],ops[i],rhs);
          if(!v) return null;
          terms[terms.length-1]=v;
        }else{
          lowOps.push(ops[i]);
          terms.push(rhs);
        }
      }
      let value=terms[0];
      for(let i=0;i<lowOps.length;i++){
        value=operatorGapApply(value,lowOps[i],terms[i+1]);
        if(!value) return null;
      }
      return value;
    };

    const evaluateOperatorGap = (numbers,ops,structure='plain') => {
      const v=numbers.map(n=>operatorGapRat(n));
      if(ops.length===1) return operatorGapApply(v[0],ops[0],v[1]);
      if(structure==='plain') return operatorGapEvalPlain(numbers,ops);

      if(ops.length===2){
        if(structure==='left'){
          const a=operatorGapApply(v[0],ops[0],v[1]);
          return a ? operatorGapApply(a,ops[1],v[2]) : null;
        }
        if(structure==='right'){
          const b=operatorGapApply(v[1],ops[1],v[2]);
          return b ? operatorGapApply(v[0],ops[0],b) : null;
        }
      }

      if(ops.length===3){
        if(structure==='left'){
          let x=operatorGapApply(v[0],ops[0],v[1]);
          if(!x) return null;
          x=operatorGapApply(x,ops[1],v[2]);
          return x ? operatorGapApply(x,ops[2],v[3]) : null;
        }
        if(structure==='right'){
          let x=operatorGapApply(v[2],ops[2],v[3]);
          if(!x) return null;
          x=operatorGapApply(v[1],ops[1],x);
          return x ? operatorGapApply(v[0],ops[0],x) : null;
        }
        if(structure==='pair'){
          const left=operatorGapApply(v[0],ops[0],v[1]);
          const right=operatorGapApply(v[2],ops[2],v[3]);
          return left&&right ? operatorGapApply(left,ops[1],right) : null;
        }
        if(structure==='midLeft'){
          const middle=operatorGapApply(v[1],ops[1],v[2]);
          if(!middle) return null;
          const left=operatorGapApply(v[0],ops[0],middle);
          return left ? operatorGapApply(left,ops[2],v[3]) : null;
        }
        if(structure==='midRight'){
          const middle=operatorGapApply(v[1],ops[1],v[2]);
          if(!middle) return null;
          const right=operatorGapApply(middle,ops[2],v[3]);
          return right ? operatorGapApply(v[0],ops[0],right) : null;
        }
      }
      return null;
    };

    const enumerateOperatorGapSequences = gaps => {
      const result=[];
      const walk=(arr)=>{
        if(arr.length===gaps){ result.push([...arr]); return; }
        OPERATOR_GAP_OPS.forEach(op=>{ arr.push(op); walk(arr); arr.pop(); });
      };
      walk([]);
      return result;
    };

    const operatorGapStructures = gaps => gaps===2
      ? ['left','right']
      : ['left','right','pair','midLeft','midRight'];

    const operatorGapExprParts = (q, ops, reveal=false) => {
      const num=i=>`<span>${q.numbers[i]}</span>`;
      const slot=i=>{
        const op=ops?.[i] || null;
        const symbol=op ? operatorGapSymbol(op) : '□';
        const active=!reveal && q.activeGap===i ? 'active' : '';
        const filled=op ? 'filled' : '';
        const solved=reveal ? 'solved' : '';
        const tag=reveal?'span':'button';
        const attr=reveal?'':`type="button" data-operator-gap-slot="${i}"`;
        return `<${tag} ${attr} class="operator-gap-slot ${active} ${filled} ${solved}">${symbol}</${tag}>`;
      };

      if(q.gaps===1) return `${num(0)} ${slot(0)} ${num(1)}`;
      if(q.structure==='plain'){
        let html=num(0);
        for(let i=0;i<q.gaps;i++) html+=` ${slot(i)} ${num(i+1)}`;
        return html;
      }
      if(q.gaps===2){
        if(q.structure==='left') return `<span>(</span>${num(0)} ${slot(0)} ${num(1)}<span>)</span> ${slot(1)} ${num(2)}`;
        return `${num(0)} ${slot(0)} <span>(</span>${num(1)} ${slot(1)} ${num(2)}<span>)</span>`;
      }
      if(q.structure==='left') return `<span>((</span>${num(0)} ${slot(0)} ${num(1)}<span>)</span> ${slot(1)} ${num(2)}<span>)</span> ${slot(2)} ${num(3)}`;
      if(q.structure==='right') return `${num(0)} ${slot(0)} <span>(</span>${num(1)} ${slot(1)} <span>(</span>${num(2)} ${slot(2)} ${num(3)}<span>))</span>`;
      if(q.structure==='pair') return `<span>(</span>${num(0)} ${slot(0)} ${num(1)}<span>)</span> ${slot(1)} <span>(</span>${num(2)} ${slot(2)} ${num(3)}<span>)</span>`;
      if(q.structure==='midLeft') return `<span>(</span>${num(0)} ${slot(0)} <span>(</span>${num(1)} ${slot(1)} ${num(2)}<span>))</span> ${slot(2)} ${num(3)}`;
      return `${num(0)} ${slot(0)} <span>((</span>${num(1)} ${slot(1)} ${num(2)}<span>)</span> ${slot(2)} ${num(3)}<span>)</span>`;
    };

    const operatorGapExprText = (q,ops) => {
      const s=i=>operatorGapSymbol(ops[i]);
      const n=q.numbers;
      if(q.gaps===1) return `${n[0]} ${s(0)} ${n[1]}`;
      if(q.structure==='plain') return n.map((x,i)=>i?`${s(i-1)} ${x}`:String(x)).join(' ');
      if(q.gaps===2){
        return q.structure==='left'
          ? `(${n[0]} ${s(0)} ${n[1]}) ${s(1)} ${n[2]}`
          : `${n[0]} ${s(0)} (${n[1]} ${s(1)} ${n[2]})`;
      }
      if(q.structure==='left') return `((${n[0]} ${s(0)} ${n[1]}) ${s(1)} ${n[2]}) ${s(2)} ${n[3]}`;
      if(q.structure==='right') return `${n[0]} ${s(0)} (${n[1]} ${s(1)} (${n[2]} ${s(2)} ${n[3]}))`;
      if(q.structure==='pair') return `(${n[0]} ${s(0)} ${n[1]}) ${s(1)} (${n[2]} ${s(2)} ${n[3]})`;
      if(q.structure==='midLeft') return `(${n[0]} ${s(0)} (${n[1]} ${s(1)} ${n[2]})) ${s(2)} ${n[3]}`;
      return `${n[0]} ${s(0)} ((${n[1]} ${s(1)} ${n[2]}) ${s(2)} ${n[3]})`;
    };

    const operatorGapStructureLabel = q => q.structure==='plain'
      ? 'ลำดับการคำนวณ'
      : 'มีวงเล็บ';

    const buildOperatorGapHtml = (q,reveal=false) => {
      const ops=reveal ? q.solutionOps : q.selectedOps;
      const level=q.gaps===1?'🟢 1 ช่อง':q.gaps===2?'🔵 2 ช่อง':q.structure==='plain'?'🟠 3 ช่อง':'🧠 Challenge';
      return `
        <div class="operator-gap-wrap">
          <div class="operator-gap-badges">
            <span class="operator-gap-badge">🎯 ใส่เครื่องหมายให้ถูก</span>
            <span class="operator-gap-badge">${level}</span>
            <span class="operator-gap-badge">${operatorGapStructureLabel(q)}</span>
          </div>
          <div class="operator-gap-stage">
            <div class="operator-gap-prompt">${reveal?'เฉลย':'เติมเครื่องหมายให้สมการมีค่าเท่ากับเป้าหมาย'}</div>
            <div class="operator-gap-expression">
              ${operatorGapExprParts(q,ops,reveal)}
              <span class="operator-gap-equals">=</span>
              <span>${q.target}</span>
            </div>
          </div>
          <div class="operator-gap-note">${reveal?'✅ ชุดเครื่องหมายนี้เป็นคำตอบเดียวของข้อนี้':'แตะช่อง □ เพื่อเลือกช่องที่ต้องการเปลี่ยน แล้วกด + − × ÷'}</div>
        </div>`;
    };

    const generateOperatorGapCandidate = requestedMode => {
      const effective=requestedMode==='mixed'
        ? operatorGapPick(['one','two','three','brackets'])
        : requestedMode;

      let gaps,structure;
      if(effective==='one'){ gaps=1; structure='plain'; }
      else if(effective==='two'){ gaps=2; structure='plain'; }
      else if(effective==='three'){ gaps=3; structure='plain'; }
      else {
        gaps=operatorGapPick([2,3]);
        structure=operatorGapPick(operatorGapStructures(gaps));
      }

      for(let attempt=0;attempt<1200;attempt++){
        const maxNum=gaps===1?20:gaps===2?12:9;
        const numbers=Array.from({length:gaps+1},()=>operatorGapRand(1,maxNum));
        const solutionOps=Array.from({length:gaps},()=>operatorGapPick(OPERATOR_GAP_OPS));

        if(gaps>1 && new Set(solutionOps).size<2 && Math.random()<.8) continue;

        const value=evaluateOperatorGap(numbers,solutionOps,structure);
        if(!value || value.d!==1 || value.n<0 || value.n>99) continue;
        const target=value.n;

        const matches=[];
        for(const seq of enumerateOperatorGapSequences(gaps)){
          const v=evaluateOperatorGap(numbers,seq,structure);
          if(v && v.d===1 && v.n===target) matches.push(seq);
          if(matches.length>1) break;
        }
        if(matches.length!==1) continue;

        return {effective,gaps,structure,numbers,solutionOps:matches[0],target};
      }

      // Fallbacks ที่ตรวจ uniqueness แล้ว
      if(gaps===1) return {effective,gaps:1,structure:'plain',numbers:[8,4],solutionOps:['+'],target:12};
      if(gaps===2 && structure==='plain') return {effective,gaps:2,structure:'plain',numbers:[2,2,3],solutionOps:['+','*'],target:8};
      if(gaps===2 && structure==='left') return {effective,gaps:2,structure:'left',numbers:[2,2,4],solutionOps:['/','+'],target:5};
      if(gaps===2) return {effective,gaps:2,structure:'right',numbers:[2,2,3],solutionOps:['+','*'],target:8};
      if(structure==='pair') return {effective,gaps:3,structure:'pair',numbers:[2,2,3,4],solutionOps:['/','+','+'],target:8};
      if(structure==='right') return {effective,gaps:3,structure:'right',numbers:[2,2,3,4],solutionOps:['+','-','-'],target:5};
      if(structure==='midLeft') return {effective,gaps:3,structure:'midLeft',numbers:[2,2,3,4],solutionOps:['+','+','*'],target:28};
      return {effective,gaps:3,structure:'left',numbers:[2,2,3,5],solutionOps:['/','+','+'],target:9};
    };

    const operatorGapRecent=[];
    const generateOperatorGapQuestion = () => {
      let data;
      for(let attempt=0;attempt<20;attempt++){
        data=generateOperatorGapCandidate(state.operatorGapMode||'mixed');
        const sig=`${data.structure}:${data.numbers.join(',')}:${data.target}:${data.solutionOps.join('')}`;
        if(!operatorGapRecent.includes(sig)){
          operatorGapRecent.push(sig);
          if(operatorGapRecent.length>18) operatorGapRecent.shift();
          break;
        }
      }

      const q={
        type:'operatorGap',
        mode:data.effective,
        gaps:data.gaps,
        structure:data.structure,
        numbers:data.numbers,
        solutionOps:data.solutionOps,
        selectedOps:Array(data.gaps).fill(null),
        activeGap:0,
        target:data.target,
        answer:data.solutionOps.join('|'),
        hint:'เลือก + − × ÷ ให้ครบทุกช่อง • ทุกข้อมีคำตอบเดียว'
      };
      q.solutionText=`${operatorGapExprText(q,q.solutionOps)} = ${q.target}`;
      q.revealAnswer=q.solutionText;
      q.display='ใส่เครื่องหมายให้ถูก';
      q.displayHtml=buildOperatorGapHtml(q,false);
      q.equationKind=`operatorGap:${q.structure}:${q.numbers.join(',')}:${q.target}:${q.solutionOps.join('|')}`;
      return q;
    };


    // ----------------------------------------------------
    // เกมอนุกรม • สร้างจากคลังกฎหลายตระกูล และมีวิธีคิดทุกข้อ
    // ----------------------------------------------------
    const seqRand=(a,b)=>Math.floor(Math.random()*(b-a+1))+a;
    const seqPick=a=>a[Math.floor(Math.random()*a.length)];
    const seqShuffle=a=>{const b=[...a];for(let i=b.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]]}return b};
    const seqFmt=n=>Number.isInteger(n)?String(n):String(Number(n.toFixed(4)));
    const seqNumTerm=n=>({kind:'number',value:n,text:seqFmt(n),key:`n:${seqFmt(n)}`,html:`<span>${seqFmt(n)}</span>`});
    const seqFracTerm=(n,d)=>({kind:'fraction',n,d,text:`${n}/${d}`,key:`f:${n}/${d}`,html:`<span class="frac"><span class="frac-num">${n}</span><span class="frac-den">${d}</span></span>`});
    const seqSameValue=(a,b)=>a.kind==='fraction'&&b.kind==='fraction'?a.n*b.d===b.n*a.d:a.kind===b.kind&&a.key===b.key;
    const seqPrimeList=[2,3,5,7,11,13,17,19,23,29,31,37,41,43,47];
    const seqTri=n=>n*(n+1)/2;
    const seqFib=(a,b,len)=>{const v=[a,b];while(v.length<len)v.push(v[v.length-1]+v[v.length-2]);return v};
    const seqAllFinite=v=>v.every(x=>Number.isFinite(x)&&Number.isInteger(x)&&Math.abs(x)<=99999);
    const seqVisible=v=>v.every(x=>Math.abs(x)<=9999);
    const seqFamily=(category,family,values,next,methodTitle,methodSteps,extra={})=>({category,family,kind:'number',values,next,methodTitle,methodSteps,...extra});
    const seqFractionFamily=(family,terms,next,methodTitle,methodSteps,extra={})=>({category:'fraction',family,kind:'fraction',terms,next,methodTitle,methodSteps,...extra});

    const SEQUENCE_BUILDERS={
      basic:[
        ()=>{const a=seqRand(-15,25),d=seqPick([-9,-7,-5,-4,-3,2,3,4,5,6,7,8,9]),len=seqRand(5,7),v=Array.from({length:len+1},(_,i)=>a+i*d);return seqFamily('basic','ผลต่างคงที่',v.slice(0,len),v[len],'บวก/ลบจำนวนคงที่',[`แต่ละพจน์เปลี่ยนทีละ ${d>0?'+':''}${d}`,`${v[len-1]} ${d>=0?'+':'−'} ${Math.abs(d)} = ${v[len]}`]);},
        ()=>{const a=seqRand(1,7),r=seqPick([2,3,4]),len=seqPick([5,6]),v=[a];while(v.length<=len)v.push(v.at(-1)*r);if(!seqVisible(v))return null;return seqFamily('basic','คูณคงที่',v.slice(0,len),v[len],`คูณ ${r} ทุกครั้ง`,[`พจน์ถัดไป = พจน์ก่อนหน้า × ${r}`,`${v[len-1]} × ${r} = ${v[len]}`]);},
        ()=>{const a=seqRand(1,5),r=seqPick([-2,-3]),len=6,v=[a];while(v.length<=len)v.push(v.at(-1)*r);return seqFamily('basic','คูณจำนวนลบคงที่',v.slice(0,len),v[len],`คูณ ${r} ทุกครั้ง`,[`เครื่องหมายจึงสลับตามการคูณจำนวนลบ`,`${v[len-1]} × (${r}) = ${v[len]}`]);},
        ()=>{const base=seqPick([2,3,4]),k=seqPick([1,2,3]),start=seqRand(1,3),len=5,v=Array.from({length:len+1},(_,i)=>k*(start+i)**2);return seqFamily('basic','กำลังสอง',v.slice(0,len),v[len],'มองเป็นกำลังสอง',[`พจน์มีรูป ${k===1?'':k+'×'}n² โดย n = ${start}, ${start+1}, …`,`พจน์ถัดไป = ${k===1?'':k+'×'}${start+len}² = ${v[len]}`]);},
        ()=>{const k=seqPick([1,2]),start=seqRand(1,2),len=5,v=Array.from({length:len+1},(_,i)=>k*(start+i)**3);if(!seqVisible(v))return null;return seqFamily('basic','กำลังสาม',v.slice(0,len),v[len],'มองเป็นกำลังสาม',[`ใช้ n = ${start}, ${start+1}, ${start+2}, … และแต่ละพจน์ = ${k===1?'':k+'×'}n³`,`พจน์ถัดไปใช้ n = ${start+len} → ${k===1?'':k+'×'}${start+len}³ = ${v[len]}`]);},
        ()=>{const k=seqPick([1,2,3]),start=seqRand(1,3),len=6,v=Array.from({length:len+1},(_,i)=>k*seqTri(start+i));return seqFamily('basic','จำนวนสามเหลี่ยม',v.slice(0,len),v[len],'จำนวนสามเหลี่ยม',[`ใช้ Tₙ = n(n+1)/2 โดย n = ${start}, ${start+1}, ${start+2}, … แล้วคูณ ${k}`,`พจน์ถัดไปใช้ n = ${start+len} → ${k}×T${start+len} = ${v[len]}`]);},
        ()=>{const len=5,last=seqRand(1,3),vals=[last];for(let k=2;k<=len+1;k++)vals.push(vals.at(-1)*k);return seqFamily('basic','คูณตัวนับเพิ่มขึ้น',vals.slice(0,len),vals[len],'ตัวคูณเพิ่มขึ้นทีละ 1',[`คูณด้วย 2, 3, 4, 5, …`,`ตัวคูณถัดไปคือ ${len+1} → ${vals[len-1]} × ${len+1} = ${vals[len]}`]);}
      ],
      difference:[
        ()=>{const a=seqRand(0,15),d0=seqRand(1,5),step=seqRand(1,4),len=6,v=[a],ds=[];for(let i=0;i<len;i++){const d=d0+i*step;ds.push(d);v.push(v.at(-1)+d)}return seqFamily('difference','ผลต่างเพิ่มคงที่',v.slice(0,len),v[len],'ดูผลต่างระหว่างพจน์',[`ผลต่างคือ ${ds.slice(0,-1).map(x=>'+'+x).join(', ')}`,`ผลต่างเพิ่มทีละ ${step} ดังนั้นถัดไป +${ds.at(-1)}`,`${v[len-1]} + ${ds.at(-1)} = ${v[len]}`]);},
        ()=>{const a=seqRand(0,12),start=seqPick([1,3,5]),len=6,v=[a],ds=[];for(let i=0;i<len;i++){const d=start+2*i;ds.push(d);v.push(v.at(-1)+d)}return seqFamily('difference','ผลต่างเลขคี่',v.slice(0,len),v[len],'เพิ่มด้วยเลขคี่เรียงกัน',[`ผลต่าง = ${ds.slice(0,-1).join(', ')} ซึ่งเป็นเลขคี่เรียงกัน`,`ผลต่างถัดไป = ${ds.at(-1)}`,`${v[len-1]} + ${ds.at(-1)} = ${v[len]}`]);},
        ()=>{const a=seqRand(0,12),start=seqPick([2,4,6]),len=6,v=[a],ds=[];for(let i=0;i<len;i++){const d=start+2*i;ds.push(d);v.push(v.at(-1)+d)}return seqFamily('difference','ผลต่างเลขคู่',v.slice(0,len),v[len],'เพิ่มด้วยเลขคู่เรียงกัน',[`ผลต่าง = ${ds.slice(0,-1).join(', ')}`,`ผลต่างถัดไป = ${ds.at(-1)}`,`${v[len-1]} + ${ds.at(-1)} = ${v[len]}`]);},
        ()=>{const a=seqRand(0,10),start=seqRand(1,3),len=6,v=[a],ds=[];for(let i=0;i<len;i++){const d=(start+i)**2;ds.push(d);v.push(v.at(-1)+d)}return seqFamily('difference','ผลต่างกำลังสอง',v.slice(0,len),v[len],'ผลต่างเป็นกำลังสอง',[`ผลต่าง = ${ds.slice(0,-1).join(', ')} = ${Array.from({length:len-1},(_,i)=>`${start+i}²`).join(', ')}`,`ถัดไปเพิ่ม ${start+len-1}² = ${ds.at(-1)}`,`${v[len-1]} + ${ds.at(-1)} = ${v[len]}`]);},
        ()=>{const a=seqRand(0,10),start=seqRand(1,2),len=5,v=[a],ds=[];for(let i=0;i<len;i++){const d=seqTri(start+i);ds.push(d);v.push(v.at(-1)+d)}return seqFamily('difference','ผลต่างจำนวนสามเหลี่ยม',v.slice(0,len),v[len],'ผลต่างเป็นจำนวนสามเหลี่ยม',[`ผลต่าง = ${ds.slice(0,-1).join(', ')}`,`จำนวนสามเหลี่ยมถัดไป = ${ds.at(-1)}`,`${v[len-1]} + ${ds.at(-1)} = ${v[len]}`]);},
        ()=>{const a=seqRand(0,12),d0=seqRand(1,5),second=seqRand(1,4),len=6,v=[a],ds=[d0];for(let i=1;i<len;i++)ds.push(ds.at(-1)+second);for(const d of ds)v.push(v.at(-1)+d);return seqFamily('difference','ผลต่างชั้นสองคงที่',v.slice(0,len),v[len],'ดูผลต่างชั้นที่ 2',[`ผลต่างชั้นแรก = ${ds.slice(0,-1).join(', ')}`,`ผลต่างเหล่านี้เพิ่มทีละ ${second} → ผลต่างถัดไป ${ds.at(-1)}`,`${v[len-1]} + ${ds.at(-1)} = ${v[len]}`]);},
        ()=>{const a=seqRand(0,8),f=seqFib(seqRand(1,3),seqRand(2,5),6),len=6,v=[a];for(let i=0;i<len;i++)v.push(v.at(-1)+f[i]);return seqFamily('difference','ผลต่างฟีโบนัชชี',v.slice(0,len),v[len],'ผลต่างเกิดจากผลบวก 2 ตัวก่อนหน้า',[`ผลต่าง = ${f.slice(0,-1).join(', ')}`,`${f[f.length-3]} + ${f[f.length-2]} = ${f.at(-1)}`,`${v[len-1]} + ${f.at(-1)} = ${v[len]}`]);},
        ()=>{const start=seqRand(80,160),step=seqRand(1,3),len=6,d0=seqRand(step*(len-1)+3,step*(len-1)+10),v=[start],ds=[];for(let i=0;i<len;i++){const d=d0-i*step;ds.push(d);v.push(v.at(-1)-d)}return seqFamily('difference','ลบลดลงเป็นขั้น',v.slice(0,len),v[len],'จำนวนที่ลบลดลงทีละคงที่',[`จำนวนที่ลบคือ ${ds.slice(0,-1).join(', ')}`,`ลดจำนวนที่ลบลงทีละ ${step} → ครั้งถัดไปลบ ${ds.at(-1)}`,`${v[len-1]} − ${ds.at(-1)} = ${v[len]}`]);},
        ()=>{const a=seqRand(0,8),start=seqRand(0,3),len=6,v=[a],ds=seqPrimeList.slice(start,start+len);for(const d of ds)v.push(v.at(-1)+d);return seqFamily('difference','ผลต่างจำนวนเฉพาะ',v.slice(0,len),v[len],'ผลต่างเป็นจำนวนเฉพาะเรียงกัน',[`ผลต่าง = ${ds.slice(0,-1).join(', ')}`,`จำนวนเฉพาะถัดไป = ${ds.at(-1)}`,`${v[len-1]} + ${ds.at(-1)} = ${v[len]}`]);}
      ],
      interleave:[
        ()=>{const a1=seqRand(1,12),a2=seqRand(1,12),d1=seqPick([2,3,4,5,6]),d2=seqPick([-4,-3,2,3,5]),len=7,v=[];for(let i=0;i<=len;i++)v.push(i%2===0?a1+(i/2)*d1:a2+((i-1)/2)*d2);const d2Text=d2>0?`เพิ่มทีละ ${d2}`:`ลดทีละ ${Math.abs(d2)}`;return seqFamily('interleave','สลับ 2 ลำดับบวก',v.slice(0,len),v[len],'แยกพจน์คี่และพจน์คู่',[`ตำแหน่งคี่: ${v.filter((_,i)=>i%2===0).slice(0,3).join(', ')} … เพิ่มทีละ ${d1}`,`ตำแหน่งคู่: ${v.filter((_,i)=>i%2===1).slice(0,3).join(', ')} … ${d2Text}`,`พจน์ถัดไปอยู่ชุด${len%2===0?'คี่':'คู่'} → ${v[len]}`]);},
        ()=>{const a1=seqRand(1,4),a2=seqRand(1,5),r1=seqPick([2,3]),r2=seqPick([2,3]),len=7,v=[];for(let i=0;i<=len;i++)v.push(i%2===0?a1*r1**(i/2):a2*r2**((i-1)/2));if(!seqVisible(v))return null;return seqFamily('interleave','สลับ 2 ลำดับคูณ',v.slice(0,len),v[len],'แยกพจน์คี่–คู่แล้วดูการคูณ',[`ตำแหน่งคี่คูณ ${r1} ต่อเนื่อง`,`ตำแหน่งคู่คูณ ${r2} ต่อเนื่อง`,`พจน์ถัดไป = ${v[len]}`]);},
        ()=>{const a1=seqPick([1,2,3]),a2=seqPick([-1,-2]),r1=seqPick([-2,-3]),r2=seqPick([-2,-3]),len=7,v=[];for(let i=0;i<=len;i++)v.push(i%2===0?a1*r1**(i/2):a2*r2**((i-1)/2));if(!seqVisible(v))return null;return seqFamily('interleave','สลับ 2 ลำดับคูณติดลบ',v.slice(0,len),v[len],'แยกพจน์คี่และคู่',[`ตำแหน่งคี่: คูณ ${r1} ทุกครั้ง`,`ตำแหน่งคู่: คูณ ${r2} ทุกครั้ง`,`พจน์ถัดไป = ${v[len]}`]);},
        ()=>{const starts=[seqRand(1,8),seqRand(1,8),seqRand(1,8)],ds=[seqRand(2,5),seqRand(3,6),seqRand(4,7)],len=8,v=[];for(let i=0;i<=len;i++){const g=i%3,k=Math.floor(i/3);v.push(starts[g]+k*ds[g])}return seqFamily('interleave','สลับ 3 ลำดับ',v.slice(0,len),v[len],'แยกทุก 3 พจน์เป็น 3 ชุด',[`ชุดที่ 1 เพิ่ม ${ds[0]}, ชุดที่ 2 เพิ่ม ${ds[1]}, ชุดที่ 3 เพิ่ม ${ds[2]}`,`พจน์ถัดไปอยู่ชุดที่ ${len%3+1}`,`จึงได้ ${v[len]}`]);},
        ()=>{const start=seqRand(2,5),lenPairs=4,v=[];for(let i=0;i<=lenPairs;i++){const n=start+i;v.push(n,n*n)}const vis=7;return seqFamily('interleave','คู่จำนวนกับกำลังสอง',v.slice(0,vis),v[vis],'จับเป็นคู่ n , n²',[`คู่เป็น ${start},${start}² ; ${start+1},${start+1}² ; …`,`เมื่อพจน์ก่อนหน้าคือ ${start+3} จึงตามด้วย ${start+3}²`,`คำตอบ = ${v[vis]}`]);},
        ()=>{const start=seqRand(2,4),lenPairs=4,v=[];for(let i=0;i<=lenPairs;i++){const n=start+i;v.push(n,n**3)}const vis=7;if(!seqVisible(v))return null;return seqFamily('interleave','คู่จำนวนกับกำลังสาม',v.slice(0,vis),v[vis],'จับเป็นคู่ n , n³',[`แต่ละคู่คือ n แล้วตามด้วย n³`,`พจน์ถัดไป = ${start+3}³ = ${v[vis]}`]);},
        ()=>{const a=seqRand(2,9),b=seqRand(2,9),d1=seqRand(1,4),d2=seqRand(1,4),groups=3,v=[];for(let g=0;g<=groups;g++){const x=a+g*d1,y=b+g*d2;v.push(x,y,x+y)}const vis=8;return seqFamily('interleave','กลุ่ม 3 ตัว ผลบวก',v.slice(0,vis),v[vis],'จับเป็นกลุ่มละ 3 ตัว',[`ตัวที่ 3 ของแต่ละกลุ่ม = ตัวที่ 1 + ตัวที่ 2`,`กลุ่มปัจจุบัน: ${v[6]} + ${v[7]} = ${v[8]}`,`คำตอบ = ${v[8]}`]);},
        ()=>{const a=seqRand(2,5),b=seqRand(2,5),groups=3,v=[];for(let g=0;g<=groups;g++){const x=a+g,y=b+g;v.push(x,y,x*y)}const vis=8;if(!seqVisible(v))return null;return seqFamily('interleave','กลุ่ม 3 ตัว ผลคูณ',v.slice(0,vis),v[vis],'จับเป็นกลุ่มละ 3 ตัว',[`ตัวที่ 3 = ตัวที่ 1 × ตัวที่ 2`,`กลุ่มล่าสุด: ${v[6]} × ${v[7]} = ${v[8]}`,`คำตอบ = ${v[8]}`]);}
      ],
      recurrence:[
        ()=>{const a=seqRand(1,5),b=seqRand(1,7),len=7,v=seqFib(a,b,len+1);return seqFamily('recurrence','ฟีโบนัชชีแบบสุ่มจุดเริ่ม',v.slice(0,len),v[len],'บวก 2 พจน์ก่อนหน้า',[`${v[0]} + ${v[1]} = ${v[2]} และทำแบบเดียวกันต่อเนื่อง`,`${v[len-2]} + ${v[len-1]} = ${v[len]}`]);},
        ()=>{const a=seqRand(1,5),b=seqRand(2,7),c=seqPick([-2,-1,1,2,3]),len=7,v=[a,b];while(v.length<=len)v.push(v.at(-1)+v.at(-2)+c);if(!seqVisible(v))return null;const title=`บวก 2 พจน์ก่อนหน้า แล้ว${c>=0?'บวก':'ลบ'} ${Math.abs(c)}`;return seqFamily('recurrence','สองพจน์ก่อนหน้าแล้วบวกค่าคงที่',v.slice(0,len),v[len],title,[`${v[len-3]} + ${v[len-2]} ${c>=0?'+':'−'} ${Math.abs(c)} = ${v[len-1]}`,`${v[len-2]} + ${v[len-1]} ${c>=0?'+':'−'} ${Math.abs(c)} = ${v[len]}`]);},
        ()=>{const a=seqRand(1,3),b=seqRand(1,4),c=seqRand(1,5),len=7,v=[a,b,c];while(v.length<=len)v.push(v.at(-1)+v.at(-2)+v.at(-3));if(!seqVisible(v))return null;return seqFamily('recurrence','ไตรโบนัชชี',v.slice(0,len),v[len],'บวก 3 พจน์ก่อนหน้า',[`${v[len-4]} + ${v[len-3]} + ${v[len-2]} = ${v[len-1]}`,`${v[len-3]} + ${v[len-2]} + ${v[len-1]} = ${v[len]}`]);},
        ()=>{const starts=[seqRand(1,4),seqRand(1,4),seqRand(1,4)],k=seqPick([2,3]),len=6,v=[...starts];while(v.length<=len)v.push(k*(v.at(-1)+v.at(-2)+v.at(-3)));if(!seqVisible(v))return null;return seqFamily('recurrence','คูณผลบวก 3 พจน์ก่อนหน้า',v.slice(0,len),v[len],`พจน์ถัดไป = ${k} × (ผลบวก 3 พจน์ก่อนหน้า)`,[`${k}×(${v[len-4]}+${v[len-3]}+${v[len-2]}) = ${v[len-1]}`,`${k}×(${v[len-3]}+${v[len-2]}+${v[len-1]}) = ${v[len]}`]);},
        ()=>{const a=seqRand(1,8),m=seqPick([2,3,4]),c=seqPick([-3,-2,-1,1,2,3,4]),len=6,v=[a];while(v.length<=len)v.push(v.at(-1)*m+c);if(!seqVisible(v))return null;return seqFamily('recurrence','คูณแล้วบวกค่าคงที่',v.slice(0,len),v[len],`คูณ ${m} แล้ว ${c>=0?'บวก':'ลบ'} ${Math.abs(c)}`,[`${v[len-2]}×${m} ${c>=0?'+':'−'} ${Math.abs(c)} = ${v[len-1]}`,`${v[len-1]}×${m} ${c>=0?'+':'−'} ${Math.abs(c)} = ${v[len]}`]);},
        ()=>{const a=seqRand(1,4),b=seqRand(1,5),len=6,v=[a,b];while(v.length<=len)v.push(v.at(-1)+2*v.at(-2));if(!seqVisible(v))return null;return seqFamily('recurrence','พจน์ก่อนหน้า + 2 เท่าของพจน์ก่อนสองตำแหน่ง',v.slice(0,len),v[len],'ใช้ 2 พจน์ก่อนหน้าแบบมีน้ำหนัก',[`${v[len-3]} + 2×${v[len-4]} = ${v[len-2]}`,`${v[len-1]} + 2×${v[len-2]} = ${v[len]}`]);},
        ()=>{const a=seqRand(1,5),b=seqRand(2,7),len=7,v=[a,b],cs=[];for(let i=2;i<=len;i++){const c=i;cs.push(c);v.push(v.at(-1)+v.at(-2)+c)}if(!seqVisible(v))return null;return seqFamily('recurrence','สองพจน์ก่อนหน้า + ตัวนับ',v.slice(0,len),v[len],'บวก 2 พจน์ก่อนหน้า แล้วบวกตัวนับที่เพิ่มขึ้น',[`เพิ่มพิเศษทีละ 2, 3, 4, …`,`รอบสุดท้าย: ${v[len-1]} + ${v[len-2]} + ${len} = ${v[len]}`]);}
      ],
      mixedops:[
        ()=>{const a=seqRand(1,8),add=seqRand(2,7),mul=seqPick([2,3]),len=7,v=[a],ops=[];for(let i=0;i<len;i++){if(i%2===0){v.push(v.at(-1)+add);ops.push(`+${add}`)}else{v.push(v.at(-1)*mul);ops.push(`×${mul}`)}}if(!seqVisible(v))return null;return seqFamily('mixedops','สลับบวกและคูณ',v.slice(0,len),v[len],'สลับ 2 กฎไปมา',[`กฎวนซ้ำ: +${add}, ×${mul}, +${add}, ×${mul}, …`,`ขั้นถัดไปใช้ ${ops.at(-1)} → ได้ ${v[len]}`]);},
        ()=>{const a=seqRand(3,9),mul=seqPick([2,3]),sub=seqRand(1,5),len=7,v=[a],ops=[];for(let i=0;i<len;i++){if(i%2===0){v.push(v.at(-1)*mul);ops.push(`×${mul}`)}else{v.push(v.at(-1)-sub);ops.push(`−${sub}`)}}if(!seqVisible(v))return null;return seqFamily('mixedops','สลับคูณและลบ',v.slice(0,len),v[len],'สลับคูณกับลบ',[`กฎวนซ้ำ: ×${mul}, −${sub}`,`${v[len-1]} ${ops.at(-1)} = ${v[len]}`]);},
        ()=>{const a=seqRand(1,6),m=seqPick([2,3,4]),c=seqRand(1,5),len=6,v=[a];while(v.length<=len)v.push(v.at(-1)*m+c);if(!seqVisible(v))return null;return seqFamily('mixedops','คูณแล้วบวก',v.slice(0,len),v[len],`ทำ ×${m} แล้ว +${c}`,[`${v[len-2]}×${m}+${c} = ${v[len-1]}`,`${v[len-1]}×${m}+${c} = ${v[len]}`]);},
        ()=>{const a=seqRand(1,5),m=seqPick([2,3]),start=seqRand(1,3),len=6,v=[a],adds=[];for(let i=0;i<len;i++){const c=start+i;adds.push(c);v.push(v.at(-1)*m+c)}if(!seqVisible(v))return null;return seqFamily('mixedops','คูณคงที่แล้วบวกเพิ่มทีละ 1',v.slice(0,len),v[len],`คูณ ${m} แล้วบวก  ${start}, ${start+1}, ${start+2}, …`,[`จำนวนที่บวกเพิ่มทีละ 1`,`ขั้นถัดไป: ${v[len-1]}×${m}+${adds.at(-1)} = ${v[len]}`]);},
        ()=>{const a=seqRand(1,7),len=6,v=[a],steps=[];for(let i=0;i<len;i++){const add=i+1,mul=i%3===0?2:1;if(mul===2){v.push((v.at(-1)+add)*2);steps.push(`+${add} แล้ว ×2`)}else{v.push(v.at(-1)+add);steps.push(`+${add}`)}}if(!seqVisible(v))return null;return seqFamily('mixedops','บวกเพิ่มและแทรกคูณ',v.slice(0,len),v[len],'บวกตัวนับและมีจังหวะคูณ',[`กฎรายขั้น: ${steps.slice(0,-1).join(' → ')}`,`ขั้นถัดไป ${steps.at(-1)} = ${v[len]}`]);},
        ()=>{const a=seqRand(1,3),start=seqRand(2,3),len=5,v=[a],f=[];for(let i=0;i<len;i++){const m=start+i;f.push(m);v.push(v.at(-1)*m)}return seqFamily('mixedops','คูณด้วยตัวเลขเพิ่มขึ้น',v.slice(0,len),v[len],'ตัวคูณเพิ่มขึ้นทีละ 1',[`คูณด้วย ${f.slice(0,-1).join(', ')}`,`ตัวคูณถัดไป ${f.at(-1)} → ${v[len-1]}×${f.at(-1)} = ${v[len]}`]);},
        ()=>{const end=seqRand(1,4),len=5,divs=[2,4,6,8,10],v=[end];for(let i=divs.length-1;i>=0;i--)v.unshift(v[0]*divs[i]);const visible=v.slice(0,len);return seqFamily('mixedops','หารด้วยเลขคู่เพิ่มขึ้น',visible,v[len],'หารด้วย 2, 4, 6, 8, …',[`ลำดับการหารคือ ÷2, ÷4, ÷6, ÷8, ÷10`,`ดังนั้น ${visible.at(-1)} ÷ 10 = ${v[len]}`]);},
        ()=>{const a=seqRand(5,20),p=seqRand(2,5),q=seqRand(3,7),len=7,v=[a],ds=[];for(let i=0;i<len;i++){const mag=p+Math.floor(i/2)*q,d=i%2===0?mag:-mag;ds.push(d);v.push(v.at(-1)+d)}return seqFamily('mixedops','ผลต่างสลับเครื่องหมายและโตขึ้น',v.slice(0,len),v[len],'ผลต่าง + / − สลับกัน',[`ผลต่าง: ${ds.slice(0,-1).map(x=>x>0?'+'+x:String(x)).join(', ')}`,`ขนาดผลต่างเพิ่มตามกลุ่ม → ขั้นถัดไป ${ds.at(-1)>0?'+':''}${ds.at(-1)}`,`ได้ ${v[len]}`]);}
      ],
      fraction:[
        ()=>{const startD=seqPick([16,25,36]),count=5,terms=[];let den=startD;for(let i=1;i<=count+1;i++){terms.push(seqFracTerm(i*i,den));den+=i*i}const next=terms.pop();const last=terms.at(-1);return seqFractionFamily('เศษกำลังสอง ส่วนสะสมกำลังสอง',terms,next,'แยกดูตัวเศษและตัวส่วน',[`ตัวเศษ: 1², 2², 3², 4², 5² → ถัดไป 6² = ${next.n}`,`ตัวส่วนเริ่ม ${startD} แล้วสะสม +1², +2², +3², +4², …`,`จากส่วนล่าสุด ${last.d} ต้องบวก 5² = 25 → ${next.d} ดังนั้นคำตอบ ${next.text}`]);},
        ()=>{const start=seqRand(1,3),d0=seqRand(8,20),step=seqRand(2,6),terms=[];for(let i=0;i<6;i++)terms.push(seqFracTerm((start+i)**2,d0+i*step));const next=terms.pop();return seqFractionFamily('เศษกำลังสอง ส่วนเลขคณิต',terms,next,'ตัวเศษและตัวส่วนมีกฎคนละชุด',[`ตัวเศษเป็นกำลังสอง: ${start}², ${start+1}², … → ${next.n}`,`ตัวส่วนเพิ่มทีละ ${step} → ${next.d}`,`คำตอบ = ${next.text}`]);},
        ()=>{const n0=seqRand(1,5),step=seqRand(1,4),dstart=seqRand(3,6),terms=[];for(let i=0;i<6;i++)terms.push(seqFracTerm(n0+i*step,(dstart+i)**2));const next=terms.pop();return seqFractionFamily('เศษเลขคณิต ส่วนกำลังสอง',terms,next,'แยกตัวเศษ–ตัวส่วน',[`ตัวเศษเพิ่มทีละ ${step} → ${next.n}`,`ตัวส่วนเป็น ${dstart}², ${dstart+1}², … → ${next.d}`,`คำตอบ = ${next.text}`]);},
        ()=>{const n0=seqRand(1,8),dn=seqRand(1,4),d0=seqRand(10,25),dd=seqRand(2,7),terms=[];for(let i=0;i<6;i++)terms.push(seqFracTerm(n0+i*dn,d0+i*dd));const next=terms.pop();return seqFractionFamily('เศษและส่วนเป็นเลขคณิตต่างกัน',terms,next,'แยกเป็น 2 ลำดับเลขคณิต',[`ตัวเศษเพิ่มทีละ ${dn} → ${next.n}`,`ตัวส่วนเพิ่มทีละ ${dd} → ${next.d}`,`จึงได้ ${next.text}`]);},
        ()=>{const nums=seqFib(seqRand(1,2),seqRand(1,3),6),dens=seqFib(seqRand(3,5),seqRand(5,8),6),terms=nums.map((n,i)=>seqFracTerm(n,dens[i]));const next=terms.pop();return seqFractionFamily('ฟีโบนัชชีทั้งเศษและส่วน',terms,next,'ตัวเศษและส่วนต่างเป็นฟีโบนัชชี',[`เศษ: สองตัวก่อนหน้าบวกกัน → ${next.n}`,`ส่วน: สองตัวก่อนหน้าบวกกัน → ${next.d}`,`คำตอบ = ${next.text}`]);},
        ()=>{const start=seqRand(2,5),terms=[];for(let i=0;i<6;i++){const n=start+i;terms.push(seqFracTerm(n,n*n+1))}const next=terms.pop();return seqFractionFamily('เศษ n ส่วน n²+1',terms,next,'หาความสัมพันธ์ภายในแต่ละเศษส่วน',[`ตัวเศษเพิ่มทีละ 1`,`ตัวส่วน = (ตัวเศษ)² + 1`,`เมื่อเศษเป็น ${next.n} ส่วน = ${next.n}²+1 = ${next.d}`]);}
      ],
      expert:[
        ()=>{const a=seqPick([1,2]),b=seqRand(-3,4),c=seqRand(-5,8),start=seqRand(1,3),len=6,v=Array.from({length:len+1},(_,i)=>a*(start+i)**2+b*(start+i)+c);if(!seqAllFinite(v)||!seqVisible(v))return null;const d1=v.slice(1).map((x,i)=>x-v[i]),d2=d1.slice(1).map((x,i)=>x-d1[i]);return seqFamily('expert','พหุนามกำลังสอง',v.slice(0,len),v[len],'ดูผลต่างชั้นที่ 2',[`ผลต่างชั้นแรก: ${d1.slice(0,-1).join(', ')}`,`ผลต่างชั้นที่ 2 คงที่ = ${d2[0]}`,`จึงต่อผลต่างได้ ${d1.at(-1)} และพจน์ถัดไป ${v[len]}`]);},
        ()=>{const k=seqPick([1,2]),c=seqRand(-5,10),start=seqRand(1,2),len=5,v=Array.from({length:len+1},(_,i)=>k*(start+i)**3+c);if(!seqVisible(v))return null;const nums=Array.from({length:len},(_,i)=>start+i).join(', ');const action=`${k===1?'':'คูณ '+k+' แล้ว'}${c===0?'':c>0?'บวก '+c:'ลบ '+Math.abs(c)}`;const next=start+len;return seqFamily('expert','พหุนามกำลังสามแบบเลื่อนค่า',v.slice(0,len),v[len],'มองเป็นกำลังสามแล้วเลื่อนค่า',[`นำจำนวนเต็มเรียงกัน ${nums}, … ยกกำลังสาม${action?' แล้ว'+action:''}`,`พจน์ถัดไปใช้ ${next}³${k===1?'':' × '+k}${c===0?'':c>0?' + '+c:' − '+Math.abs(c)} = ${v[len]}`]);},
        ()=>{const a=seqRand(1,3),b=seqRand(1,3),start=seqRand(1,2),len=5,v=Array.from({length:len+1},(_,i)=>{const n=start+i;return a*n*n+b*n});return seqFamily('expert','กำลังสองบวกพจน์เชิงเส้น',v.slice(0,len),v[len],'มองสูตรจากค่า n',[`ใช้สูตร ${a}n² + ${b}n โดย n = ${start}, ${start+1}, ${start+2}, …`,`พจน์ถัดไปใช้ n = ${start+len} → ${a}×${start+len}² + ${b}×${start+len} = ${v[len]}`]);},
        ()=>{const base=[seqRand(1,4),seqRand(2,5),seqRand(4,8)],shift0=seqRand(4,8),ratio=seqPick([2,3]),groups=4,v=[];for(let g=0;g<groups;g++){const shift=g===0?0:shift0*ratio**(g-1);for(const x of base)v.push(x+shift)}const vis=9,next=v[9];return seqFamily('expert','กลุ่ม 3 ตัวเลื่อนทั้งกลุ่ม',v.slice(0,vis),next,'แบ่งเป็นกลุ่มละ 3 ตัว',[`รูปในแต่ละกลุ่มเหมือนกัน: ${base.join(', ')}`,`ค่าที่เลื่อนกลุ่มเพิ่มเป็น ${shift0}, ${shift0*ratio}, ${shift0*ratio*ratio}, …`,`กลุ่มถัดไปเริ่มที่ ${next}`]);},
        ()=>{const start=seqRand(2,5),groups=3,v=[];for(let g=0;g<groups;g++){const x=start+2*g,y=x+seqRand(1,3);v.push(x,y,x*y+x+y)}const x=start+2*groups,y=x+2;v.push(x,y,x*y+x+y);const vis=8;return seqFamily('expert','กลุ่มผลคูณบวกผลรวม',v.slice(0,vis),v[vis],'จับเป็นกลุ่มละ 3 ตัว',[`ตัวที่ 3 = (ตัวที่ 1×ตัวที่ 2) + ตัวที่ 1 + ตัวที่ 2`,`กลุ่มล่าสุดใช้ ${v[6]} และ ${v[7]}`,`${v[6]}×${v[7]}+${v[6]}+${v[7]} = ${v[8]}`]);},
        ()=>{const start=seqRand(1,3),len=7,v=[];for(let i=0;i<=len;i++){const n=start+Math.floor(i/2);v.push(i%2===0?n*n:n*n*n)}if(!seqVisible(v))return null;return seqFamily('expert','สลับกำลังสอง–กำลังสาม',v.slice(0,len),v[len],'แยกพจน์สลับ 2 สูตร',[`ตำแหน่งคี่เป็น n² และตำแหน่งคู่เป็น n³`,`พจน์ถัดไปใช้ n = ${start+Math.floor(len/2)} และเป็น ${len%2===0?'กำลังสอง':'กำลังสาม'}`,`ได้ ${v[len]}`]);},
        ()=>{const a=seqRand(1,6),d0=seqRand(1,4),inc0=seqRand(1,3),len=6,v=[a],ds=[d0],incs=[];for(let i=1;i<len;i++){const inc=inc0+i-1;incs.push(inc);ds.push(ds.at(-1)+inc)}for(const d of ds)v.push(v.at(-1)+d);return seqFamily('expert','ผลต่างชั้นสองเพิ่มทีละ 1',v.slice(0,len),v[len],'วิเคราะห์ผลต่าง 2 ชั้น',[`ผลต่างชั้นแรก: ${ds.slice(0,-1).join(', ')}`,`ผลต่างชั้นสองเพิ่มเป็น ${incs.slice(0,-1).join(', ')} แล้วถัดไป ${incs.at(-1)}`,`จึงได้ผลต่าง ${ds.at(-1)} และคำตอบ ${v[len]}`]);},
        ()=>{const a=seqRand(1,4),b=seqRand(2,5),len=7,v=[a,b],adds=[];for(let i=2;i<=len;i++){const extra=(i-1)**2;adds.push(extra);v.push(v.at(-1)+v.at(-2)+extra)}if(!seqVisible(v))return null;return seqFamily('expert','ผลบวก 2 พจน์ + กำลังสอง',v.slice(0,len),v[len],'ใช้ 2 พจน์ก่อนหน้าและเพิ่มกำลังสอง',[`พจน์ใหม่ = 2 พจน์ก่อนหน้า + 1², 2², 3², …`,`ขั้นสุดท้าย: ${v[len-1]} + ${v[len-2]} + ${len-1}² = ${v[len]}`]);},
        ()=>{const a=seqRand(1,5),b=seqRand(1,5),len=7,v=[a,b];for(let i=2;i<=len;i++){const sign=i%2===0?1:-1;v.push(v.at(-1)+sign*v.at(-2))}if(!seqVisible(v))return null;const op=len%2===0?'+':'−',p2=v[len-2],p2Text=p2<0?`(${p2})`:String(p2);return seqFamily('expert','รีเคอร์เรนซ์สลับบวก–ลบ',v.slice(0,len),v[len],'ใช้ 2 พจน์ก่อนหน้า แต่สลับ + และ −',[`กฎสลับ: พจน์ก่อนหน้า + พจน์ก่อนสองตำแหน่ง แล้วรอบถัดไปใช้ −`,`ขั้นถัดไป = ${v[len-1]} ${op} ${p2Text} = ${v[len]}`]);},
        ()=>{const a=seqRand(1,3),b=seqRand(1,4),c=seqRand(1,4),len=7,v=[a,b,c];for(let i=3;i<=len;i++)v.push(v.at(-1)+v.at(-2)-v.at(-3));if(!seqVisible(v))return null;const f=x=>x<0?`(${x})`:String(x);return seqFamily('expert','สามพจน์แบบ + + −',v.slice(0,len),v[len],'ใช้ 3 พจน์ก่อนหน้า',[`พจน์ใหม่ = พจน์ก่อนหน้า + พจน์ก่อนสองตำแหน่ง − พจน์ก่อนสามตำแหน่ง`,`ขั้นถัดไป = ${f(v[len-1])} + ${f(v[len-2])} − ${f(v[len-3])} = ${v[len]}`]);}
      ]
    };

    const SEQ_CATEGORY_LABELS={basic:'พื้นฐาน',difference:'ผลต่าง',interleave:'สลับ / แยกชุด',recurrence:'หลายพจน์ก่อนหน้า',mixedops:'กฎผสม',fraction:'เศษส่วน',expert:'เซียนอนุกรม'};
    const seqAllBuilders=()=>Object.entries(SEQUENCE_BUILDERS).flatMap(([category,builders])=>builders.map(builder=>({category,builder})));
    const seqBuildersForMode=mode=>mode==='mixed'?seqAllBuilders():(SEQUENCE_BUILDERS[mode]||SEQUENCE_BUILDERS.basic).map(builder=>({category:mode,builder}));

    const makeSequenceChoices=(data,terms,nextTerm)=>{
      const candidates=[];
      const add=t=>{if(!t)return;if(seqSameValue(t,nextTerm))return;if(candidates.some(x=>x.key===t.key||seqSameValue(x,t)))return;candidates.push(t)};
      if(data.kind==='fraction'){
        const n=nextTerm.n,d=nextTerm.d,last=terms.at(-1);
        add(seqFracTerm(Math.max(1,n-1),d));add(seqFracTerm(n+1,d));add(seqFracTerm(n,Math.max(1,d-1)));add(seqFracTerm(n,d+1));
        if(last?.kind==='fraction'){add(seqFracTerm(last.n,d));add(seqFracTerm(n,last.d));}
        let g=0;while(candidates.length<7&&g++<60)add(seqFracTerm(Math.max(1,n+seqPick([-4,-3,-2,-1,1,2,3,4])),Math.max(2,d+seqPick([-6,-4,-2,2,4,6]))));
      }else{
        const c=nextTerm.value,last=terms.at(-1)?.value??0,prev=terms.at(-2)?.value??last,ld=last-prev;
        const raw=[c+1,c-1,c+ld,c-ld,last+ld,last-ld,c+2,c-2,c+Math.max(2,Math.abs(ld)),c-Math.max(2,Math.abs(ld)),last,prev];
        raw.forEach(n=>{if(Number.isInteger(n)&&Math.abs(n)<=99999)add(seqNumTerm(n))});
        let g=0;while(candidates.length<8&&g++<80){const delta=seqPick([3,4,5,6,7,8,9,10,12,15]);add(seqNumTerm(c+seqPick([-1,1])*delta))}
      }
      const wrong=seqShuffle(candidates).slice(0,3),all=seqShuffle([nextTerm,...wrong]),answer=String(all.findIndex(x=>x.key===nextTerm.key)+1);
      return{options:all.map(x=>({html:x.html,text:x.text,key:x.key})),answer};
    };

    const buildSequenceDisplayHtml=(q,reveal=false)=>`
      <div class="sequence-wrap">
        <div class="sequence-badges"><span class="sequence-badge">🔢 เกมอนุกรม</span><span class="sequence-badge">${SEQ_CATEGORY_LABELS[q.category]||q.category}</span><span class="sequence-badge">${q.family}</span></div>
        <div class="sequence-stage">
          <div class="sequence-prompt">${reveal?'ลำดับเดิม':'จำนวนถัดไปคืออะไร?'}</div>
          <div class="sequence-terms">${q.terms.map((t,i)=>`<span class="sequence-term">${t.html}</span><span class="sequence-comma">,</span>`).join('')}<span class="sequence-question-mark">?</span></div>
        </div>
        ${q.inputKind==='choice'?`<div class="sequence-options-preview">${q.options.map((o,i)=>`<div class="sequence-preview-option"><span class="font-black text-fuchsia-500">${CIRCLED_CHOICES[i]}</span><span>${o.html}</span></div>`).join('')}</div>`:''}
      </div>`;

    const buildSequenceRevealHtml=q=>`
      <div class="sequence-reveal-wrap">
        ${buildSequenceDisplayHtml(q,true)}
        <div class="sequence-reveal-answer"><span>✅ คำตอบ</span><span>${q.nextTerm.html}</span></div>
        <div class="sequence-method"><div class="sequence-method-title">💡 วิธีคิด • ${q.methodTitle}</div>${q.methodSteps.map(s=>`<div class="sequence-method-step"><span>${s}</span></div>`).join('')}</div>
      </div>`;

    const sequenceRecent=[];
    const generateSequenceQuestion=()=>{
      const pool=seqBuildersForMode(state.sequenceMode||'mixed');
      let data=null;
      for(let attempt=0;attempt<100;attempt++){
        const chosen=seqPick(pool);data=chosen.builder();if(!data)continue;
        const sig=data.kind==='fraction'?`${data.family}:${data.terms.map(t=>t.text).join(',')}:${data.next.text}`:`${data.family}:${data.values.join(',')}:${data.next}`;
        if(sequenceRecent.includes(sig)&&attempt<70)continue;
        sequenceRecent.push(sig);if(sequenceRecent.length>30)sequenceRecent.shift();break;
      }
      if(!data)data=SEQUENCE_BUILDERS.basic[0]();
      const terms=data.kind==='fraction'?data.terms:data.values.map(seqNumTerm),nextTerm=data.kind==='fraction'?data.next:seqNumTerm(data.next),choice=makeSequenceChoices(data,terms,nextTerm);
      const direct=state.sequenceAnswerMode!=='choice';
      const q={type:'sequence',inputKind:direct?'direct':'choice',category:data.category,family:data.family,terms,nextTerm,methodTitle:data.methodTitle,methodSteps:data.methodSteps,options:choice.options,answer:direct?nextTerm.text:choice.answer,hint:direct?'พิมพ์พจน์ถัดไป • ตอบถูกแล้วไปข้อต่อไปอัตโนมัติ • ตอนเฉลยแสดงวิธีคิด':'เลือกพจน์ถัดไป • ตอนเฉลยจะแสดงวิธีคิด'};
      q.directValidator='sequence';q.revealAnswer=nextTerm.text;q.display='เกมอนุกรม';q.displayHtml=buildSequenceDisplayHtml(q,false);q.equationKind=`sequence:${q.category}:${q.family}:${terms.map(t=>t.text).join(',')}:${nextTerm.text}`;return q;
    };


    // ----------------------------------------------------
    // สัญกรณ์วิทยาศาสตร์
    // ----------------------------------------------------
    const SCI_SUPERSCRIPT={'-':'⁻','0':'⁰','1':'¹','2':'²','3':'³','4':'⁴','5':'⁵','6':'⁶','7':'⁷','8':'⁸','9':'⁹'};
    const scientificRand=(min,max)=>Math.floor(Math.random()*(max-min+1))+min;
    const scientificPick=arr=>arr[Math.floor(Math.random()*arr.length)];
    const scientificShuffle=arr=>{const a=[...arr];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
    const scientificExponentText=exp=>String(exp).split('').map(ch=>SCI_SUPERSCRIPT[ch]||ch).join('');
    const scientificNotationText=(coef,exp)=>`${coef} × 10${scientificExponentText(exp)}`;
    const scientificNotationHtml=(coef,exp)=>`<span class="scientific-notation"><span>${coef}</span><span class="scientific-times">×</span><span class="scientific-power">10<sup>${scientificExponentText(exp)}</sup></span></span>`;
    const scientificCoefficient=()=>{
      const digits=scientificPick([1,2,2,3,3]);
      if(digits===1)return String(scientificRand(1,9));
      if(digits===2){let n;do{n=scientificRand(11,99)}while(n%10===0);return `${Math.floor(n/10)}.${n%10}`}
      let n;do{n=scientificRand(101,999)}while(n%10===0);const s=String(n);return `${s[0]}.${s.slice(1)}`;
    };
    const scientificDecimalString=(coef,exp)=>{
      const digits=String(coef).replace('.',''),newPos=1+Number(exp);
      let out;
      if(newPos<=0)out=`0.${'0'.repeat(-newPos)}${digits}`;
      else if(newPos>=digits.length)out=`${digits}${'0'.repeat(newPos-digits.length)}`;
      else out=`${digits.slice(0,newPos)}.${digits.slice(newPos)}`;
      if(out.includes('.'))out=out.replace(/0+$/,'').replace(/\.$/,'');
      return out;
    };
    const scientificNormalDisplay=s=>{
      const str=String(s);
      if(!str.includes('.'))return str.replace(/\B(?=(\d{3})+(?!\d))/g,',');
      const [a,b]=str.split('.');return `${a.replace(/\B(?=(\d{3})+(?!\d))/g,',')}.${b}`;
    };
    const scientificShiftCoefficient=(coef,factor)=>(Math.round(Number(coef)*factor*10000)/10000).toFixed(4).replace(/0+$/,'').replace(/\.$/,'');
    const makeScientificQuestion=direction=>{
      const coef=scientificCoefficient(),exp=scientificRand(-6,8),normal=scientificDecimalString(coef,exp),normalDisplay=scientificNormalDisplay(normal);
      let options=[],correctKey,prompt,expressionHtml,badge,revealAnswer;
      if(direction==='sciToNormal'){
        badge='10ⁿ → เลขปกติ';prompt='แปลงสัญกรณ์วิทยาศาสตร์เป็นเลขปกติ';expressionHtml=scientificNotationHtml(coef,exp);correctKey=normal;revealAnswer=normalDisplay;
        const seen=new Set();
        for(const e of [exp,exp+1,exp-1,exp+(exp>=0?2:-2),exp+(exp>=0?-2:2)]){
          const val=scientificDecimalString(coef,e);
          if(!seen.has(val)){seen.add(val);options.push({key:val,text:scientificNormalDisplay(val),html:`<span class="scientific-normal">${scientificNormalDisplay(val)}</span>`})}
          if(options.length===4)break;
        }
      }else{
        badge='เลขปกติ → 10ⁿ';prompt='แปลงเลขปกติเป็นสัญกรณ์วิทยาศาสตร์';expressionHtml=`<span class="scientific-normal">${normalDisplay}</span>`;correctKey=`${coef}|${exp}`;revealAnswer=scientificNotationText(coef,exp);
        const seen=new Set();
        for(const o of [{coef,exp},{coef,exp:exp+1},{coef,exp:exp-1},{coef:scientificShiftCoefficient(coef,10),exp},{coef:scientificShiftCoefficient(coef,.1),exp}]){
          const key=`${o.coef}|${o.exp}`;
          if(!seen.has(key)){seen.add(key);options.push({key,text:scientificNotationText(o.coef,o.exp),html:scientificNotationHtml(o.coef,o.exp)})}
          if(options.length===4)break;
        }
      }
      let guard=0;
      while(options.length<4&&guard++<30){
        const e=exp+scientificPick([-5,-4,-3,3,4,5]);
        if(direction==='sciToNormal'){
          const val=scientificDecimalString(coef,e);
          if(!options.some(o=>o.key===val))options.push({key:val,text:scientificNormalDisplay(val),html:`<span class="scientific-normal">${scientificNormalDisplay(val)}</span>`});
        }else{
          const key=`${coef}|${e}`;
          if(!options.some(o=>o.key===key))options.push({key,text:scientificNotationText(coef,e),html:scientificNotationHtml(coef,e)});
        }
      }
      const shuffled=scientificShuffle(options.slice(0,4)),choiceAnswer=String(shuffled.findIndex(o=>o.key===correctKey)+1);
      const direct=state.gameMode==='algebraRoots'&&state.algebraAnswerMode!=='choice';
      const q={type:'scientific',inputKind:direct?'direct':'choice',direction,coefficient:coef,exponent:exp,normal,options:shuffled,answer:direct?revealAnswer:choiceAnswer,revealAnswer,badge,prompt,expressionHtml,hint:direct?'พิมพ์คำตอบ • ตอบถูกแล้วไปข้อต่อไปอัตโนมัติ':'เลือกคำตอบที่ถูกต้อง • สังเกตทิศทางและจำนวนตำแหน่งที่เลื่อนจุดทศนิยม'};
      q.directValidator=direction;q.display='สัญกรณ์วิทยาศาสตร์';
      q.displayHtml=`<div class="scientific-wrap"><div class="scientific-badges"><span class="scientific-badge">🔬 สัญกรณ์วิทยาศาสตร์</span><span class="scientific-badge">${badge}</span><span class="scientific-badge">${exp<0?'เลขชี้กำลังลบ':exp>0?'เลขชี้กำลังบวก':'เลขชี้กำลังศูนย์'}</span></div><div class="scientific-stage"><div class="scientific-prompt">${prompt}</div><div class="scientific-expression">${expressionHtml}</div></div>${direct?'':`<div class="scientific-options-preview">${shuffled.map((o,i)=>`<div class="scientific-preview-option"><span>${CIRCLED_CHOICES[i]}</span><span>${o.html}</span></div>`).join('')}</div>`}</div>`;
      q.equationKind=`scientific:${direction}:${coef}:${exp}:${q.answer}`;
      return q;
    };
    const generateScientificQuestion=()=>makeScientificQuestion(state.scientificMode==='mixed'?scientificPick(['sciToNormal','normalToSci']):state.scientificMode);


    // ----------------------------------------------------
    // พีชคณิต • ยกกำลัง • กรณฑ์
    // ----------------------------------------------------
    const arRand=(min,max)=>Math.floor(Math.random()*(max-min+1))+min;
    const arPick=arr=>arr[Math.floor(Math.random()*arr.length)];
    const arShuffle=arr=>{const a=[...arr];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
    const AR_SUP={'-':'⁻','0':'⁰','1':'¹','2':'²','3':'³','4':'⁴','5':'⁵','6':'⁶','7':'⁷','8':'⁸','9':'⁹'};
    const arSuper=n=>String(n).split('').map(ch=>AR_SUP[ch]||ch).join('');
    const arPowHtml=(base,exp)=>`<span class="algebra-roots-power">${base}<sup>${arSuper(exp)}</sup></span>`;
    const arPowText=(base,exp)=>`${base}${arSuper(exp)}`;
    const arSigned=n=>n<0?`− ${Math.abs(n)}`:`+ ${n}`;
    const arFactorText=r=>r===0?'x':r>0?`(x − ${r})`:`(x + ${Math.abs(r)})`;
    const arFactorHtml=r=>`<span class="algebra-roots-factor">${arFactorText(r)}</span>`;
    const arFractionHtml=(n,d)=>d===1?String(n):`<span class="algebra-roots-fraction"><span>${n}</span><span>${d}</span></span>`;

    const arPolyHtml=coeffs=>{
      const degree=coeffs.length-1;
      let out='',first=true;
      for(let i=0;i<coeffs.length;i++){
        const c=coeffs[i],p=degree-i;
        if(c===0)continue;
        const abs=Math.abs(c);
        const sign=first?(c<0?'−':''):(c<0?' − ':' + ');
        let body='';
        if(p===0)body=String(abs);
        else{
          const coef=abs===1?'':String(abs);
          body=coef+(p===1?'x':arPowHtml('x',p));
        }
        out+=sign+body;first=false;
      }
      return out||'0';
    };

    const arPolyText=coeffs=>{
      const degree=coeffs.length-1;
      let out='',first=true;
      for(let i=0;i<coeffs.length;i++){
        const c=coeffs[i],p=degree-i;
        if(c===0)continue;
        const abs=Math.abs(c);
        const sign=first?(c<0?'−':''):(c<0?' − ':' + ');
        let body='';
        if(p===0)body=String(abs);
        else body=(abs===1?'':String(abs))+(p===1?'x':arPowText('x',p));
        out+=sign+body;first=false;
      }
      return out||'0';
    };

    const arChoiceQuestion=({mode,badge,prompt,expressionHtml,options,correctKey,revealAnswer,tip=''})=>{
      const uniq=[];
      const seen=new Set();
      for(const o of options){
        if(!seen.has(o.key)){seen.add(o.key);uniq.push(o)}
      }
      let guard=0;
      while(uniq.length<4&&guard++<30){
        const n=arRand(-12,12);
        const key=`fallback:${n}:${guard}`;
        if(!seen.has(key)){seen.add(key);uniq.push({key,text:String(n),html:String(n)})}
      }
      const shuffled=arShuffle(uniq.slice(0,4));
      const choiceAnswer=String(shuffled.findIndex(o=>o.key===correctKey)+1);
      const direct=state.algebraAnswerMode!=='choice';
      const q={
        type:'algebraRoots',inputKind:direct?'direct':'choice',mode,badge,prompt,expressionHtml,
        options:shuffled,answer:direct?revealAnswer:choiceAnswer,revealAnswer,tip,
        hint:direct?'พิมพ์คำตอบ • ระบบตรวจอัตโนมัติเมื่อคำตอบถูก':'เลือกคำตอบที่ถูกต้องจากตัวเลือก'
      };
      q.display='พีชคณิต • ยกกำลัง • กรณฑ์';
      q.displayHtml=`<div class="algebra-roots-wrap">
        <div class="algebra-roots-badges">
          <span class="algebra-roots-badge">🧮 พีชคณิต • ยกกำลัง • กรณฑ์</span>
          <span class="algebra-roots-badge">${badge}</span>
          ${tip?`<span class="algebra-roots-badge">${tip}</span>`:''}
        </div>
        <div class="algebra-roots-stage">
          <div class="algebra-roots-prompt">${prompt}</div>
          <div class="algebra-roots-expression">${expressionHtml}</div>
        </div>
        ${direct?'':`<div class="algebra-roots-options-preview">
          ${shuffled.map((o,i)=>`<div class="algebra-roots-preview-option"><span>${CIRCLED_CHOICES[i]}</span><span>${o.html}</span></div>`).join('')}
        </div>`}
      </div>`;
      q.equationKind=`algebraRoots:${mode}:${prompt}:${correctKey}:${shuffled.map(o=>o.key).join('|')}`;
      return q;
    };

    const arRootListText=roots=>{
      const a=[...roots].sort((x,y)=>x-y);
      if(a.length===2&&a[0]===a[1])return `x = ${a[0]}`;
      return `x = ${a.join(' หรือ ')}`;
    };

    const arMakeQuadraticFactorOption=(r1,r2)=>{
      const rr=[r1,r2].sort((a,b)=>a-b);
      return {key:rr.join(','),text:`${arFactorText(rr[0])}${arFactorText(rr[1])}`,html:`${arFactorHtml(rr[0])}${arFactorHtml(rr[1])}`};
    };

    const arLinearFactorHtml=(a,b)=>{
      const first=a===1?'x':a===-1?'−x':`${a}x`;
      if(b===0)return `<span class="algebra-roots-factor">(${first})</span>`;
      return `<span class="algebra-roots-factor">(${first} ${b>0?'+':'−'} ${Math.abs(b)})</span>`;
    };
    const arQuadraticFactorHtml=(a,b,c)=>{
      return `<span class="algebra-roots-factor">(${arPolyHtml([a,b,c])})</span>`;
    };
    const arPolyKey=coeffs=>coeffs.join(',');
    const arPolyOption=coeffs=>({key:arPolyKey(coeffs),text:arPolyText(coeffs),html:arPolyHtml(coeffs)});

    const generateARPolyMultiply=()=>{
      const family=arRand(0,4);
      let leftHtml,rightHtml,coeffs,tip='';

      if(family===0){
        // (x+a)(x+b)
        const a=arRand(-9,9),b=arRand(-9,9);
        leftHtml=arLinearFactorHtml(1,a);rightHtml=arLinearFactorHtml(1,b);
        coeffs=[1,a+b,a*b];tip='ทวินาม × ทวินาม';
      }else if(family===1){
        // (x+a)(x-a) ผลต่างกำลังสอง
        let a=arRand(2,12);
        leftHtml=arLinearFactorHtml(1,a);rightHtml=arLinearFactorHtml(1,-a);
        coeffs=[1,0,-a*a];tip='ผลต่างกำลังสอง';
      }else if(family===2){
        // (ax+b)(cx+d)
        const a=arRand(1,5),c=arRand(1,5),b=arRand(-8,8),d=arRand(-8,8);
        leftHtml=arLinearFactorHtml(a,b);rightHtml=arLinearFactorHtml(c,d);
        coeffs=[a*c,a*d+b*c,b*d];tip='ทวินามสัมประสิทธิ์ทั่วไป';
      }else if(family===3){
        // kx(ax²+bx+c) => degree 3
        const k=arRand(1,5),a=arRand(1,4),b=arRand(-7,7),c=arRand(-8,8);
        leftHtml=`<span class="algebra-roots-factor">${k===1?'x':`${k}x`}</span>`;
        rightHtml=arQuadraticFactorHtml(a,b,c);
        coeffs=[k*a,k*b,k*c,0];tip='เอกนาม × พหุนาม';
      }else{
        // (x+a)(x²+bx+c) => degree 3
        const a=arRand(-6,6),b=arRand(-6,6),c=arRand(-8,8);
        leftHtml=arLinearFactorHtml(1,a);rightHtml=arQuadraticFactorHtml(1,b,c);
        coeffs=[1,a+b,c+a*b,a*c];tip='ทวินาม × พหุนามกำลังสอง';
      }

      const correctKey=arPolyKey(coeffs),correctText=arPolyText(coeffs);
      const variants=[
        coeffs,
        coeffs.map((v,i)=>i===Math.max(0,coeffs.length-2)?v+(v>=0?1:-1):v),
        coeffs.map((v,i)=>i===coeffs.length-1?v+(v>=0?1:-1):v),
        coeffs.map((v,i)=>i===1?-v:v)
      ];
      const options=[];const seen=new Set();
      for(const v of variants){
        const o=arPolyOption(v);
        if(!seen.has(o.key)){seen.add(o.key);options.push(o)}
      }
      let guard=0;
      while(options.length<4&&guard++<20){
        const v=[...coeffs],i=arRand(0,v.length-1);v[i]+=arPick([-2,-1,1,2]);
        const o=arPolyOption(v);if(!seen.has(o.key)){seen.add(o.key);options.push(o)}
      }

      const q=arChoiceQuestion({
        mode:'polyMultiply',badge:'✖️ การคูณพหุนาม',prompt:'จงคูณและจัดรูปพหุนาม',
        expressionHtml:`${leftHtml}${rightHtml}`,options,correctKey,revealAnswer:correctText,tip
      });
      q.directValidator='polynomial';q.directCoeffs=[...coeffs];q.directAnswer=correctText;
      if(q.inputKind==='direct')q.hint='พิมพ์คำตอบในรูปพหุนาม • ถูกแล้วไปข้อต่อไปอัตโนมัติ';
      return q;
    };

    const generateARFactor2=()=>{
      let r1=arRand(-9,9),r2=arRand(-9,9);
      if(r1===0)r1=2;if(r2===0)r2=-3;
      const coeff=[1,-(r1+r2),r1*r2],roots=[r1,r2].sort((a,b)=>a-b),key=roots.join(',');
      const candidates=[[r1,r2],[r1+1,r2],[r1-1,r2],[r1,r2+1],[r1,r2-1],[-r1,r2],[r1,-r2],[-r1,-r2]];
      const options=[],seen=new Set();
      for(const pair of candidates){
        const o=arMakeQuadraticFactorOption(pair[0],pair[1]);
        if(!seen.has(o.key)){seen.add(o.key);options.push(o)}
        if(options.length===4)break;
      }
      const q=arChoiceQuestion({mode:'factor2',badge:'🧩 แยกตัวประกอบ',prompt:'แยกตัวประกอบพหุนามกำลังสอง',expressionHtml:arPolyHtml(coeff),options,correctKey:key,revealAnswer:`${arFactorText(roots[0])}${arFactorText(roots[1])}`,tip:'ดีกรี 2 เท่านั้น'});
      q.factorMeta={degree:2,roots:[...roots],coeff:[...coeff]};
      q.directValidator='factor2';
      q.directAnswers=[`${arFactorText(roots[0])}${arFactorText(roots[1])}`,`${arFactorText(roots[1])}${arFactorText(roots[0])}`];
      if(q.inputKind==='direct')q.hint='พิมพ์ตัวประกอบให้ครบ แล้วกด “ตรวจคำตอบ”';
      return q;
    };

    const arCubeLinearHtml=(a,sign,b)=>{
      const ax=a===1?'x':`${a}x`;
      return `<span class="algebra-roots-factor">(${ax} ${sign>0?'+':'−'} ${b})</span>`;
    };
    const arCubeLinearText=(a,sign,b)=>{
      const ax=a===1?'x':`${a}x`;
      return `(${ax} ${sign>0?'+':'−'} ${b})`;
    };
    const arCubeQuadraticHtml=(a,b,middleSign,lastSign=1)=>{
      const a2=a*a,ab=a*b,b2=b*b;
      const first=a2===1?arPowHtml('x',2):`${a2}${arPowHtml('x',2)}`;
      return `<span class="algebra-roots-factor">(${first}${middleSign>0?' + ':' − '}${ab===1?'':ab}x${lastSign>0?' + ':' − '}${b2})</span>`;
    };
    const arCubeQuadraticText=(a,b,middleSign,lastSign=1)=>{
      const a2=a*a,ab=a*b,b2=b*b;
      const first=a2===1?arPowText('x',2):`${a2}${arPowText('x',2)}`;
      return `(${first}${middleSign>0?' + ':' − '}${ab===1?'':ab}x${lastSign>0?' + ':' − '}${b2})`;
    };
    const arCubeFactorOption=(a,b,outerSign,middleSign,lastSign=1)=>({
      key:`${outerSign}|${middleSign}|${lastSign}`,
      text:`${arCubeLinearText(a,outerSign,b)}${arCubeQuadraticText(a,b,middleSign,lastSign)}`,
      html:`${arCubeLinearHtml(a,outerSign,b)}${arCubeQuadraticHtml(a,b,middleSign,lastSign)}`
    });

    const generateARFactor3=()=>{
      const a=arRand(1,5),b=arRand(1,9),isSum=Math.random()<.5,A3=a*a*a,B3=b*b*b;
      const first=A3===1?arPowHtml('x',3):`${A3}${arPowHtml('x',3)}`;
      const expressionHtml=`${first} ${isSum?'+':'−'} ${B3}`;
      const correctOuter=isSum?1:-1,correctMiddle=isSum?-1:1,correctKey=`${correctOuter}|${correctMiddle}|1`;
      const patterns=isSum?[[1,-1,1],[1,1,1],[-1,-1,1],[1,-1,-1]]:[[-1,1,1],[-1,-1,1],[1,1,1],[-1,1,-1]];
      const options=patterns.map(p=>arCubeFactorOption(a,b,p[0],p[1],p[2]));
      const correct=arCubeFactorOption(a,b,correctOuter,correctMiddle,1);
      const q=arChoiceQuestion({mode:'factor3',badge:isSum?'🧩 A³ + B³':'🧩 A³ − B³',prompt:isSum?'แยกตัวประกอบผลบวกกำลังสาม':'แยกตัวประกอบผลต่างกำลังสาม',expressionHtml,options,correctKey,revealAnswer:correct.text,tip:'ดีกรี 3 • สูตรผลบวก/ผลต่างกำลังสาม'});
      q.factorMeta={degree:3,identity:isSum?'sumCubes':'diffCubes',a,b,A3,B3,correctOuter,correctMiddle};
      q.directValidator='factor3';q.directAnswers=[correct.text];
      if(q.inputKind==='direct')q.hint='พิมพ์สูตรแยกตัวประกอบให้ครบ แล้วกด “ตรวจคำตอบ”';
      return q;
    };

    const generateARQuadratic=()=>{
      let r1=arRand(-9,9),r2=arRand(-9,9);
      if(r1===0)r1=2;if(r2===0)r2=-4;
      const coeff=[1,-(r1+r2),r1*r2];
      const roots=[r1,r2].sort((a,b)=>a-b),key=roots.join(',');
      const make=(a,b)=>{
        const rr=[a,b].sort((x,y)=>x-y);
        return {key:rr.join(','),text:arRootListText(rr),html:`<span>${arRootListText(rr)}</span>`};
      };
      const options=[make(r1,r2),make(-r1,-r2),make(r1+1,r2),make(r1,r2-1)];
      const q=arChoiceQuestion({
        mode:'quadratic',badge:'⚖️ สมการกำลังสอง',prompt:'จงหาค่า x',
        expressionHtml:`${arPolyHtml(coeff)} = 0`,options,correctKey:key,
        revealAnswer:arRootListText(roots),tip:r1===r2?'รากซ้ำ':'2 ราก'
      });
      q.directValidator='quadraticRoots';q.directRoots=[...roots];return q;
    };

    const generateARExponent=()=>{
      const family=arRand(0,5);
      const a=arRand(2,7);
      let expressionHtml,correctText,correctHtml,wrongTexts=[];
      if(family===0){
        const m=arRand(2,6),n=arRand(2,6),e=m+n;
        expressionHtml=`${arPowHtml(a,m)} × ${arPowHtml(a,n)}`;
        correctText=arPowText(a,e);correctHtml=arPowHtml(a,e);
        wrongTexts=[arPowText(a,m*n),arPowText(a,Math.abs(m-n)),arPowText(a,e+1)];
      }else if(family===1){
        const n=arRand(1,5),m=arRand(n,8),e=m-n;
        expressionHtml=`${arPowHtml(a,m)} ÷ ${arPowHtml(a,n)}`;
        correctText=e===0?'1':arPowText(a,e);correctHtml=e===0?'1':arPowHtml(a,e);
        wrongTexts=[arPowText(a,m+n),arPowText(a,n),arPowText(a,Math.max(1,e+1))];
      }else if(family===2){
        const m=arRand(2,5),n=arRand(2,4),e=m*n;
        expressionHtml=`(${arPowHtml(a,m)})${arSuper(n)}`;
        correctText=arPowText(a,e);correctHtml=arPowHtml(a,e);
        wrongTexts=[arPowText(a,m+n),arPowText(a,m**n),arPowText(a,e-1)];
      }else if(family===3){
        const n=arRand(1,5);
        expressionHtml=arPowHtml(a,-n);
        correctText=`1/${arPowText(a,n)}`;correctHtml=arFractionHtml(1,`${arPowHtml(a,n)}`);
        wrongTexts=[arPowText(a,n),`−${arPowText(a,n)}`,`1/${arPowText(a,n+1)}`];
      }else if(family===4){
        expressionHtml=arPowHtml(a,0);
        correctText='1';correctHtml='1';
        wrongTexts=['0',String(a),arPowText(a,1)];
      }else{
        const m=arRand(2,5),n=arRand(2,5),e=m+n;
        expressionHtml=`${arPowHtml('x',m)} × ${arPowHtml('x',n)}`;
        correctText=arPowText('x',e);correctHtml=arPowHtml('x',e);
        wrongTexts=[arPowText('x',m*n),arPowText('x',Math.abs(m-n)),arPowText('x',e+1)];
      }
      const correctKey=correctText;
      const options=[{key:correctKey,text:correctText,html:correctHtml}];
      for(const t of wrongTexts){
        let html=t;
        const mm=t.match(/^([2-9x])([⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+)$/);
        if(mm)html=`<span>${t}</span>`;
        options.push({key:t,text:t,html});
      }
      const q=arChoiceQuestion({
        mode:'exponent',badge:'xⁿ เลขยกกำลัง',prompt:'หาผลลัพธ์หรือรูปอย่างง่าย',
        expressionHtml,options,correctKey,revealAnswer:correctText,tip:'กฎเลขยกกำลัง'
      });
      q.directValidator='mathText';q.directAnswer=correctText;return q;
    };

    const generateARRoots=()=>{
      const n=arRand(2,25),value=n*n;
      const roots=[-n,n],correctKey=roots.join(',');
      const make=(a,b)=>{
        const rr=[a,b].sort((x,y)=>x-y);
        return {key:rr.join(','),text:`${rr[0]} และ ${rr[1]}`,html:`<span>${rr[0]} และ ${rr[1]}</span>`};
      };
      const options=[make(-n,n),make(n,n),make(-(n+1),n+1),make(-(n-1),n-1)];
      const q=arChoiceQuestion({
        mode:'roots',badge:'± รากที่สอง',prompt:`รากที่สองของ ${value} คืออะไร?`,
        expressionHtml:`x${arSuper(2)} = ${value}`,options,correctKey,revealAnswer:`${-n} และ ${n}`,tip:'มี 2 ค่า'
      });
      q.directValidator='quadraticRoots';q.directRoots=roots;return q;
    };

    const AR_SQUAREFREE=[2,3,5,6,7];
    const AR_CUBEFREE=[2,3,4,5,6,7,9,10,11,12,13,14,15,17,19];
    const arRadicalText=(coef,rad,index=2)=>{
      if(rad===1)return String(coef);
      const root=index===2?'√':'∛';
      if(coef===0)return'0';
      if(coef===1)return`${root}${rad}`;
      return`${coef}${root}${rad}`;
    };
    const arRadicalHtml=(coef,rad,index=2)=>`<span>${arRadicalText(coef,rad,index)}</span>`;

    const generateARSqrtRadical=()=>{
      const k=arRand(2,6),r=arPick(AR_SQUAREFREE),inside=k*k*r;
      const correct=arRadicalText(k,r,2);
      const options=[
        {key:correct,text:correct,html:arRadicalHtml(k,r,2)},
        {key:arRadicalText(Math.max(1,k-1),r,2),text:arRadicalText(Math.max(1,k-1),r,2),html:arRadicalHtml(Math.max(1,k-1),r,2)},
        {key:arRadicalText(k,r===7?5:r+1,2),text:arRadicalText(k,r===7?5:r+1,2),html:arRadicalHtml(k,r===7?5:r+1,2)},
        {key:arRadicalText(k+1,r,2),text:arRadicalText(k+1,r,2),html:arRadicalHtml(k+1,r,2)}
      ];
      const q=arChoiceQuestion({
        mode:'sqrtRadical',badge:'√ กรณฑ์ที่สอง',prompt:'ทำให้อยู่ในรูปอย่างง่าย',
        expressionHtml:`√${inside}`,options,correctKey:correct,revealAnswer:correct,tip:`มองหากำลังสองสมบูรณ์ที่เป็นตัวประกอบของ ${inside}`
      });q.directValidator='mathText';q.directAnswer=correct;return q;
    };

    const generateARCubeRadical=()=>{
      if(Math.random()<.5){
        let n=arRand(-10,10);if(n>=-1&&n<=1)n=n<0?-2:2;
        const value=n*n*n,correct=String(n);
        const vals=[n,n+1,n-1,-n];
        const options=vals.map(v=>({key:String(v),text:String(v),html:String(v)}));
        const q=arChoiceQuestion({
          mode:'cubeRadical',badge:'∛ รากที่สาม / กรณฑ์ที่สาม',prompt:'หาค่ารากที่สาม',
          expressionHtml:`∛(${value})`,options,correctKey:correct,revealAnswer:correct,tip:'มีค่าเดียวในจำนวนจริง'
        });q.directValidator='number';q.directAnswer=correct;return q;
      }
      const k=arRand(2,6),r=arPick(AR_CUBEFREE),negative=Math.random()<.25,inside=(negative?-1:1)*k*k*k*r;
      const coef=negative?-k:k,correct=arRadicalText(coef,r,3);
      const options=[
        {key:correct,text:correct,html:arRadicalHtml(coef,r,3)},
        {key:arRadicalText(coef+(coef>0?-1:1),r,3),text:arRadicalText(coef+(coef>0?-1:1),r,3),html:arRadicalHtml(coef+(coef>0?-1:1),r,3)},
        {key:arRadicalText(coef,r+1,3),text:arRadicalText(coef,r+1,3),html:arRadicalHtml(coef,r+1,3)},
        {key:arRadicalText(coef+(coef>0?1:-1),r,3),text:arRadicalText(coef+(coef>0?1:-1),r,3),html:arRadicalHtml(coef+(coef>0?1:-1),r,3)}
      ];
      const q=arChoiceQuestion({
        mode:'cubeRadical',badge:'∛ รากที่สาม / กรณฑ์ที่สาม',prompt:'ทำให้อยู่ในรูปอย่างง่าย',
        expressionHtml:`∛(${inside})`,options,correctKey:correct,revealAnswer:correct,tip:`แยก ${k**3} ออกจากกรณฑ์`
      });q.directValidator='mathText';q.directAnswer=correct;return q;
    };

    const arSimplifySqrt=n=>{
      let k=1,rad=Math.abs(Math.trunc(n));
      for(let d=Math.floor(Math.sqrt(rad));d>=2;d--){
        const sq=d*d;
        if(rad%sq===0){k=d;rad=Math.trunc(rad/sq);break}
      }
      return [k,rad];
    };

    const arMakeRadicalOptions=(correct,coef,rad,index=2)=>{
      const pool=[correct];
      if(rad===1){
        const n=Number(correct);
        if(Number.isFinite(n))pool.push(String(n+1),String(n-1),arRadicalText(Math.max(1,Math.abs(n)),index===2?2:3,index));
      }else{
        pool.push(
          arRadicalText(coef+1,rad,index),
          arRadicalText(coef===1?2:coef-1,rad,index),
          arRadicalText(coef,rad+1,index)
        );
      }
      return pool.map(t=>({key:t,text:t,html:`<span>${t}</span>`}));
    };

    const generateARSqrtAdd=()=>{
      const r=arPick([2,3,5]);
      let a=arRand(1,4),b=arRand(1,4),c1=1,c2=1;
      if(Math.random()<.22)c1=2;
      if(Math.random()<.18)c2=2;
      if(a===1&&b===1&&c1===1&&c2===1)b=2;
      const n1=a*a*r,n2=b*b*r,coef=c1*a+c2*b,correct=arRadicalText(coef,r,2);
      const t1=c1===1?`√${n1}`:`${c1}√${n1}`;
      const t2=c2===1?`√${n2}`:`${c2}√${n2}`;
      const q=arChoiceQuestion({
        mode:'sqrtAdd',badge:'➕ บวกกรณฑ์ที่สอง',prompt:'หาผลลัพธ์ให้อยู่ในรูปอย่างง่าย',
        expressionHtml:`${t1} + ${t2}`,options:arMakeRadicalOptions(correct,coef,r,2),correctKey:correct,revealAnswer:correct,
        tip:'เริ่มจากโจทย์สั้น ๆ • ทำกรณฑ์ให้ง่าย แล้วรวมพจน์ที่คล้ายกัน'
      });q.directValidator='mathText';q.directAnswer=correct;q.radicalMeta={r,n1,n2,coef};return q;
    };

    const generateARSqrtSub=()=>{
      const r=arPick([2,3,5]);
      let a=arRand(2,5),b=arRand(1,a-1),c1=1,c2=1;
      if(Math.random()<.2)c1=2;
      if(c1*a<=c2*b)c1=2;
      const n1=a*a*r,n2=b*b*r,coef=c1*a-c2*b,correct=arRadicalText(coef,r,2);
      const t1=c1===1?`√${n1}`:`${c1}√${n1}`;
      const t2=c2===1?`√${n2}`:`${c2}√${n2}`;
      const q=arChoiceQuestion({
        mode:'sqrtSub',badge:'➖ ลบกรณฑ์ที่สอง',prompt:'หาผลลัพธ์ให้อยู่ในรูปอย่างง่าย',
        expressionHtml:`${t1} − ${t2}`,options:arMakeRadicalOptions(correct,coef,r,2),correctKey:correct,revealAnswer:correct,
        tip:'ทำกรณฑ์ให้ง่ายก่อน แล้วลบเฉพาะสัมประสิทธิ์'
      });q.directValidator='mathText';q.directAnswer=correct;q.radicalMeta={r,n1,n2,coef};return q;
    };

    const generateARSqrtMul=()=>{
      const r=arPick([2,3,5]);
      const k1=arRand(1,3),k2=arRand(1,3);
      const c1=Math.random()<.2?2:1,c2=1;
      const n1=k1*k1*r,n2=k2*k2*r;
      const coef=c1*c2*k1*k2*r,rad=1,correct=String(coef);
      const t1=c1===1?`√${n1}`:`${c1}√${n1}`;
      const t2=`√${n2}`;
      const q=arChoiceQuestion({
        mode:'sqrtMul',badge:'✖️ คูณกรณฑ์ที่สอง',prompt:'หาผลลัพธ์',
        expressionHtml:`${t1} × ${t2}`,options:arMakeRadicalOptions(correct,coef,rad,2),correctKey:correct,revealAnswer:correct,
        tip:'โจทย์นำเข้า • ใช้ √a × √a = a และย่อรูปก่อนคูณ'
      });q.directValidator='number';q.directAnswer=correct;q.radicalMeta={r1:r,r2:r,n1,n2,coef,rad};return q;
    };

    const generateARSqrtDiv=()=>{
      const r=arPick([2,3,5]);
      const family=arRand(0,2);
      let denCoef=1,numCoef=1,numK=arRand(2,4),denK=1;
      if(family===1){
        numCoef=2;numK=arRand(2,4);
      }else if(family===2){
        numCoef=3;numK=arRand(2,4);
      }
      const n1=numK*numK*r,n2=denK*denK*r;
      const result=(numCoef*numK)/(denCoef*denK);
      const correct=String(result);
      const t1=numCoef===1?`√${n1}`:`${numCoef}√${n1}`;
      const t2=`√${n2}`;
      const opts=[correct,String(result+1),String(Math.max(1,result-1)),arRadicalText(Math.max(1,result),r,2)].map(t=>({key:t,text:t,html:`<span>${t}</span>`}));
      const q=arChoiceQuestion({
        mode:'sqrtDiv',badge:'➗ หารกรณฑ์ที่สอง',prompt:'หาผลลัพธ์',
        expressionHtml:`${t1} ÷ ${t2}`,options:opts,correctKey:correct,revealAnswer:correct,
        tip:'โจทย์นำเข้า • ย่อกรณฑ์หรือตัดกรณฑ์ที่เหมือนกันก่อน'
      });q.directValidator='number';q.directAnswer=correct;q.radicalMeta={r,n1,n2,result};return q;
    };

    const generateARCubeRadicalOps=()=>{
      const r=arPick([2,3,5]);
      const family=arRand(0,3);
      let expressionHtml,coefResult,radResult=r,correct;
      if(family===0||family===1){
        let a=arRand(2,5),b=arRand(1,4);
        if(family===1&&b>=a)[a,b]=[b+1,a];
        coefResult=family===0?a+b:a-b;
        expressionHtml=`${arRadicalHtml(a,r,3)} <span>${family===0?'+':'−'}</span> ${arRadicalHtml(b,r,3)}`;
        correct=arRadicalText(coefResult,r,3);
      }else if(family===2){
        const a=arRand(1,3),b=arRand(1,3);
        coefResult=a*b*r;radResult=1;
        expressionHtml=`${arRadicalHtml(a,r,3)} × ${arRadicalHtml(b,r*r,3)}`;
        correct=String(coefResult);
      }else{
        const b=arRand(1,2),qv=arRand(2,4),a=b*qv;
        coefResult=qv;radResult=1;
        expressionHtml=`${arRadicalHtml(a,r,3)} ÷ ${arRadicalHtml(b,r,3)}`;
        correct=String(qv);
      }
      const options=arMakeRadicalOptions(correct,coefResult,radResult,3);
      const q=arChoiceQuestion({
        mode:'cubeRadicalOps',badge:'∛ ➕➖✖️➗ กรณฑ์ที่สาม',prompt:'หาผลลัพธ์ให้อยู่ในรูปอย่างง่าย',
        expressionHtml,options,correctKey:correct,revealAnswer:correct,tip:'กรณฑ์ที่สาม'
      });q.directValidator=radResult===1?'number':'mathText';q.directAnswer=correct;return q;
    };

    const generateAlgebraRootsQuestion=()=>{
      const mode=state.algebraRootsMode==='mixed'
        ? arPick(['polyMultiply','factor2','factor3','quadratic','exponent','sciToNormal','normalToSci','roots','sqrtRadical','cubeRadical','sqrtAdd','sqrtSub','sqrtMul','sqrtDiv','cubeRadicalOps'])
        : state.algebraRootsMode;
      if(mode==='polyMultiply')return generateARPolyMultiply();
      if(mode==='factor2')return generateARFactor2();
      if(mode==='factor3')return generateARFactor3();
      if(mode==='quadratic')return generateARQuadratic();
      if(mode==='exponent')return generateARExponent();
      if(mode==='sciToNormal')return makeScientificQuestion('sciToNormal');
      if(mode==='normalToSci')return makeScientificQuestion('normalToSci');
      if(mode==='roots')return generateARRoots();
      if(mode==='sqrtRadical')return generateARSqrtRadical();
      if(mode==='cubeRadical')return generateARCubeRadical();
      if(mode==='sqrtAdd')return generateARSqrtAdd();
      if(mode==='sqrtSub')return generateARSqrtSub();
      if(mode==='sqrtMul')return generateARSqrtMul();
      if(mode==='sqrtDiv')return generateARSqrtDiv();
      return generateARCubeRadicalOps();
    };

    const generateCurrentQuestion = () => {
      if (state.gameMode === 'math') return generateMathQuestion();
      if (state.gameMode === 'fast') return generateFastQuestion();
      if (state.gameMode === 'base') return generateBaseQuestion();
      if (state.gameMode === 'riddle') return generateRiddleQuestion();
      if (state.gameMode === 'budget') return generateBudgetQuestion();
      if (state.gameMode === 'emojiPuzzle') return generateEmojiPuzzleQuestion();
      if (state.gameMode === 'clock') return generateClockQuestion();
      if (state.gameMode === 'flash') return generateFlashQuestion();
      if (state.gameMode === 'memoryNumbers') return generateMemoryNumbersQuestion();
      if (state.gameMode === 'fraction') return generateFractionQuestion();
      if (state.gameMode === 'operatorGap') return generateOperatorGapQuestion();
      if (state.gameMode === 'sequence') return generateSequenceQuestion();
      if (state.gameMode === 'algebraRoots') return generateAlgebraRootsQuestion();
      return generateRomanQuestion();
    };

    const normalizeDirectMath=s=>{
      let t=String(s??'').trim().replace(/[−–—]/g,'-').replace(/×/g,'*').replace(/÷/g,'/').replace(/\s+/g,'');
      t=t.replace(/([0-9xX)])([⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+)/g,(_,base,sup)=>base+'^'+[...sup].map(ch=>DIRECT_SUP_MAP[ch]||ch).join(''));
      return t.toLowerCase();
    };
    const normalizeFactorAnswer=s=>normalizeDirectMath(s).replace(/\*/g,'');
    const almostEqual=(a,b)=>Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<=Math.max(1e-12,Math.abs(b)*1e-10);

    const parseDirectPolynomial=s=>{
      let t=normalizeDirectMath(s).replace(/\*/g,'');
      if(!t)return null;
      if(t[0]!=='+'&&t[0]!=='-')t='+'+t;
      const terms=t.match(/[+-][^+-]+/g);
      if(!terms||terms.join('')!==t)return null;
      const coeff=[0,0,0,0];
      for(const term of terms){
        const sign=term[0]==='-'?-1:1,body=term.slice(1);
        let power=0,c=0,m;
        if(body.includes('x')){
          m=body.match(/^(\d*(?:\.\d+)?)x(?:\^(\d+))?$/);
          if(!m)return null;
          c=m[1]===''?1:Number(m[1]);power=m[2]?Number(m[2]):1;
          if(!Number.isFinite(c)||power<0||power>3)return null;
        }else{
          c=Number(body);power=0;if(!Number.isFinite(c))return null;
        }
        coeff[3-power]+=sign*c;
      }
      return coeff;
    };
    const normalizePolyCoeffs=(coeffs)=>{
      const c=[0,0,0,0];
      const src=[...coeffs];
      for(let i=0;i<src.length;i++)c[4-src.length+i]=Number(src[i]);
      return c;
    };

    const validateDirectAnswer=(q,input)=>{
      const raw=String(input??'').trim();
      if(!raw)return false;
      if(q.directValidator==='sequence'){
        if(q.nextTerm.kind==='fraction'){
          const s=raw.replace(/,/g,'').replace(/÷/g,'/').replace(/\s+/g,'');
          const m=s.match(/^(-?\d+)\/(\-?\d+)$/);
          if(m&&Number(m[2])!==0)return Number(m[1])*q.nextTerm.d===Number(m[2])*q.nextTerm.n;
          return almostEqual(Number(s),q.nextTerm.n/q.nextTerm.d);
        }
        return almostEqual(Number(raw.replace(/,/g,'')),Number(q.nextTerm.value));
      }
      if(q.directValidator==='sciToNormal'){
        return almostEqual(Number(raw.replace(/,/g,'')),Number(q.normal));
      }
      if(q.directValidator==='normalToSci'){
        const s=normalizeDirectMath(raw);
        let m=s.match(/^([+-]?\d+(?:\.\d+)?)\*?10\^([+-]?\d+)$/);
        if(!m)m=s.match(/^([+-]?\d+(?:\.\d+)?)e([+-]?\d+)$/);
        return !!m&&almostEqual(Number(m[1]),Number(q.coefficient))&&Number(m[2])===Number(q.exponent);
      }
      if(q.directValidator==='polynomial'){
        const got=parseDirectPolynomial(raw),expected=normalizePolyCoeffs(q.directCoeffs||[]);
        return !!got&&got.every((v,i)=>almostEqual(v,expected[i]));
      }
      if(q.directValidator==='factor2'||q.directValidator==='factor3'){
        const u=normalizeFactorAnswer(raw);
        return (q.directAnswers||[]).some(a=>normalizeFactorAnswer(a)===u);
      }
      if(q.directValidator==='quadraticRoots'){
        const nums=(raw.replace(/[−–—]/g,'-').match(/-?\d+(?:\.\d+)?/g)||[]).map(Number).sort((a,b)=>a-b);
        const expected=[...(q.directRoots||[])].map(Number).sort((a,b)=>a-b);
        if(expected.length===2&&expected[0]===expected[1])return nums.length>=1&&nums.every(n=>almostEqual(n,expected[0]));
        if(nums.length!==expected.length)return false;
        return nums.every((n,i)=>almostEqual(n,expected[i]));
      }
      if(q.directValidator==='number')return almostEqual(Number(raw.replace(/,/g,'')),Number(q.directAnswer));
      if(q.directValidator==='mathText'){
        return normalizeDirectMath(raw).replace(/\*/g,'')===normalizeDirectMath(q.directAnswer??q.revealAnswer).replace(/\*/g,'');
      }
      return normalizeDirectMath(raw)===normalizeDirectMath(q.revealAnswer??q.answer);
    };


return {generate:settings=>{state=settings;return generateCurrentQuestion();},validateFast:validateFastExpression,parseFast:parseFastExpression,validateDirect:validateDirectAnswer,gapText:operatorGapExprText,fractionText,reduceFraction,convertToRoman};
})();
export { FQ_SOURCE };
