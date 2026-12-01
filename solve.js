'use strict';
/* Problem-solving widgets: step-by-step worked problems and the practice drill.
   Loaded before app.js; app.js calls mountWorked(section) and mountDrill(el) when a chapter is first shown. */

const MATH_OPTS = {
  delimiters: [{ left: '$$', right: '$$', display: true }, { left: '$', right: '$', display: false }],
  throwOnError: false
};
function typeset(el) { if (window.renderMathInElement) try { renderMathInElement(el, MATH_OPTS); } catch (e) { console.error(e); } }

/* ---------- worked problems: reveal one step at a time ---------- */
function mountWorked(root) {
  root.querySelectorAll('.wp').forEach(w => {
    if (w._m) return; w._m = 1;
    const steps = [...w.querySelectorAll(':scope>.wp-steps>li')];
    const ans = w.querySelector(':scope>.wp-ans');
    const items = ans ? [...steps, ans] : steps;
    if (!items.length) return;
    w.classList.add('js');
    let k = 0;
    const bar = document.createElement('div');
    bar.className = 'wp-bar';
    bar.innerHTML = '<button type="button" data-a="next"></button><button type="button" data-a="all">Show full solution</button>' +
      '<button type="button" data-a="reset">Hide solution</button><span class="wp-count"></span>';
    w.appendChild(bar);
    const [next, all, reset] = bar.querySelectorAll('button'), count = bar.querySelector('.wp-count');
    const list = w.querySelector(':scope>.wp-steps');
    const sync = () => {
      items.forEach((el, i) => el.classList.toggle('hid', i >= k));
      if (list) list.classList.toggle('hid', k === 0);
      const done = k >= items.length;
      next.hidden = all.hidden = done;
      reset.hidden = k === 0;
      next.textContent = k < steps.length ? (k ? 'Next step' : 'Show first step') : 'Show answer';
      count.textContent = k === 0 ? 'Try it on paper first.' : `Step ${Math.min(k, steps.length)} of ${steps.length}`;
    };
    bar.addEventListener('click', e => {
      const a = e.target.closest('button'); if (!a) return;
      k = a.dataset.a === 'next' ? k + 1 : a.dataset.a === 'all' ? items.length : 0;
      sync();
    });
    sync();
  });
}

/* ---------- practice drill: randomised problems with worked steps ---------- */
const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const nz = (a, b) => { let v; do v = ri(a, b); while (!v); return v; };
const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; };
function fr(p, q) { // reduced fraction as TeX
  if (q < 0) { p = -p; q = -q; }
  const g = gcd(p, q); p /= g; q /= g;
  if (q === 1) return String(p);
  return (p < 0 ? '-' : '') + `\\tfrac{${Math.abs(p)}}{${q}}`;
}
function poly(cs, v = 'x') { // cs: [[coef, power], ...] -> TeX
  let out = '';
  cs.forEach(([c, p]) => {
    if (!c) return;
    const sign = c < 0 ? '-' : (out ? '+' : '');
    const a = Math.abs(c);
    const coef = (a === 1 && p) ? '' : String(a);
    const pw = p === 0 ? '' : p === 1 ? v : `${v}^{${p}}`;
    out += `${sign}${coef}${pw}`;
  });
  return out || '0';
}

const DRILLS = {
  seq: {
    name: 'Limit of a sequence',
    make() {
      const a = nz(-6, 9), b = ri(-5, 5), c = ri(-6, 6), d = nz(1, 7), e = ri(-5, 5);
      const top = ri(0, 2) ? 2 : 1; // degree of numerator
      const num = top === 2 ? poly([[a, 2], [b, 1], [c, 0]], 'n') : poly([[a, 1], [c, 0]], 'n');
      const den = poly([[d, 2], [e, 1], [ri(1, 4), 0]], 'n');
      const ans = top === 2 ? a / d : 0;
      return {
        q: `Find $\\displaystyle\\lim_{n\\to\\infty}\\frac{${num}}{${den}}$.`,
        ans,
        steps: [
          `<b>Spot the type:</b> a ratio of polynomials in $n$, so $\\infty/\\infty$. Divide top and bottom by the highest power in the <i>denominator</i>, $n^2$.`,
          top === 2
            ? `Numerator becomes $${a}${b ? (b > 0 ? '+' : '') + b + '/n' : ''}${c ? (c > 0 ? '+' : '') + c + '/n^2' : ''}\\to${a}$; denominator tends to $${d}$, since every $1/n^k\\to0$.`
            : `Numerator becomes $${a}/n${c ? (c > 0 ? '+' : '') + c + '/n^2' : ''}\\to0$; denominator tends to $${d}$.`,
          `By the algebra of limits the quotient tends to $${top === 2 ? fr(a, d) : '0/' + d + '=0'}$.`
        ]
      };
    }
  },
  geo: {
    name: 'Sum of a geometric series',
    make() {
      let q = ri(2, 7), p = nz(-(q - 1), q - 1);
      const a = nz(-5, 8), start = ri(0, 1);
      const r = p / q, first = start ? a * r : a;
      const ans = first / (1 - r);
      return {
        q: `Find $\\displaystyle\\sum_{n=${start}}^{\\infty}${a === 1 ? '' : a === -1 ? '-' : a}\\left(${fr(p, q)}\\right)^n$.`,
        ans,
        steps: [
          `<b>Spot the type:</b> geometric, ratio $r=${fr(p, q)}$. Since $|r|\\lt1$ it converges.`,
          `First term (at $n=${start}$): $${start ? `${a}\\cdot${fr(p, q)}=${fr(a * p, q)}` : a}$.`,
          `Use $\\text{sum}=\\dfrac{\\text{first term}}{1-r}=\\dfrac{${fr(start ? a * p : a, start ? q : 1)}}{1-(${fr(p, q)})}=\\dfrac{${fr(start ? a * p : a, start ? q : 1)}}{${fr(q - p, q)}}=${fr(start ? a * p : a * q, q - p)}$.`
        ]
      };
    }
  },
  der: {
    name: 'Derivative at a point',
    make() {
      const a = nz(-4, 4), b = ri(-6, 6), c = ri(-8, 8), x0 = ri(-3, 3), k = nz(1, 3);
      const kind = ri(0, 1);
      if (kind === 0) {
        const ans = 3 * a * x0 * x0 + 2 * b * x0 + c;
        return {
          q: `Let $f(x)=${poly([[a, 3], [b, 2], [c, 1], [ri(-9, 9), 0]])}$. Find $f'(${x0})$.`,
          ans,
          steps: [
            `<b>Power rule</b> term by term: $\\frac{d}{dx}x^n=nx^{n-1}$, constants vanish.`,
            `$f'(x)=${poly([[3 * a, 2], [2 * b, 1], [c, 0]])}$.`,
            `Substitute $x=${x0}$: $f'(${x0})=${3 * a}(${x0})^2+(${2 * b})(${x0})+(${c})=${ans}$.`
          ]
        };
      }
      const inner = poly([[a, 2], [b, 1], [1, 0]]);
      const g = a * x0 * x0 + b * x0 + 1, gp = 2 * a * x0 + b;
      return {
        q: `Let $f(x)=\\left(${inner}\\right)^{${k + 1}}$. Find $f'(${x0})$.`,
        ans: (k + 1) * Math.pow(g, k) * gp,
        steps: [
          `<b>Chain rule:</b> outer $u^{${k + 1}}$, inner $u=${inner}$. So $f'(x)=${k + 1}u^{${k}}\\cdot u'(x)$.`,
          `$u'(x)=${poly([[2 * a, 1], [b, 0]])}$. At $x=${x0}$: $u=${g}$, $u'=${gp}$.`,
          `$f'(${x0})=${k + 1}\\cdot(${g})^{${k}}\\cdot(${gp})=${(k + 1) * Math.pow(g, k) * gp}$.`
        ]
      };
    }
  },
  int: {
    name: 'Definite integral',
    make() {
      const a = nz(-3, 4) * 3, b = ri(-3, 3) * 2, c = ri(-5, 5), L = ri(1, 3);
      const F = x => (a / 3) * x ** 3 + (b / 2) * x ** 2 + c * x;
      const ans = F(L) - F(0);
      return {
        q: `Evaluate $\\displaystyle\\int_0^{${L}}\\left(${poly([[a, 2], [b, 1], [c, 0]])}\\right)dx$.`,
        ans,
        steps: [
          `<b>Antiderivative</b> term by term with $\\int x^n\\,dx=\\frac{x^{n+1}}{n+1}$: $F(x)=${poly([[a / 3, 3], [b / 2, 2], [c, 1]])}$.`,
          `<b>Fundamental theorem:</b> $\\int_0^{${L}}f=F(${L})-F(0)$.`,
          `$F(${L})=${F(L)}$ and $F(0)=0$, so the integral is $${ans}$.`
        ]
      };
    }
  },
  roc: {
    name: 'Radius of convergence',
    make() {
      const k = ri(2, 9), p = ri(0, 3), c = ri(-3, 3);
      const xs = c === 0 ? 'x' : `(x${c > 0 ? '-' : '+'}${Math.abs(c)})`;
      const np = p === 0 ? '' : p === 1 ? 'n' : `n^{${p}}`;
      return {
        q: `Find the radius of convergence $R$ of $\\displaystyle\\sum_{n\\ge1}\\frac{${np || '1'}\\,${xs}^n}{${k}^n}$.`,
        ans: k,
        steps: [
          `<b>Ratio test</b> on $a_n=\\frac{${np || '1'}}{${k}^n}$: $\\left|\\frac{a_{n+1}}{a_n}\\right|=${p ? `\\left(\\frac{n+1}{n}\\right)^{${p}}` : ''}\\frac{1}{${k}}$.`,
          `As $n\\to\\infty$ this tends to $L=\\frac1{${k}}$ ${p ? '(the polynomial factor tends to 1)' : ''}.`,
          `$R=1/L=${k}$. The series converges for $|${xs.replace(/[()]/g, '')}|\\lt${k}$${c ? `, i.e. on an interval centred at $${c}$` : ''}; the endpoints must be checked separately.`
        ]
      };
    }
  },
  newton: {
    name: "One Newton step",
    make() {
      const a = ri(2, 30), x0 = ri(1, 6);
      const x1 = (x0 + a / x0) / 2;
      return {
        q: `Apply one step of Newton's method to $f(x)=x^2-${a}$ from $x_0=${x0}$. Give $x_1$.`,
        ans: x1,
        steps: [
          `<b>Formula:</b> $x_{1}=x_0-\\dfrac{f(x_0)}{f'(x_0)}$ with $f'(x)=2x$.`,
          `$f(${x0})=${x0 * x0 - a}$, $f'(${x0})=${2 * x0}$.`,
          `$x_1=${x0}-\\dfrac{${x0 * x0 - a}}{${2 * x0}}=${fr(x0 * x0 + a, 2 * x0)}\\approx${x1.toFixed(4)}$.`
        ]
      };
    }
  },
  hess: {
    name: 'Classify a critical point (enter D)',
    make() {
      const a = nz(-4, 4), b = ri(-5, 5), c = nz(-4, 4);
      const fxx = 2 * a, fyy = 2 * c, fxy = b, D = fxx * fyy - fxy * fxy;
      const kind = D > 0 ? (fxx > 0 ? 'a local minimum' : 'a local maximum') : D < 0 ? 'a saddle point' : 'inconclusive (D = 0)';
      return {
        q: `$f(x,y)=${poly([[a, 2]])}${b ? (b > 0 ? '+' : '-') + (Math.abs(b) === 1 ? '' : Math.abs(b)) + 'xy' : ''}${c > 0 ? '+' : '-'}${Math.abs(c) === 1 ? '' : Math.abs(c)}y^2$ has a critical point at the origin. Compute $D=f_{xx}f_{yy}-f_{xy}^2$ there.`,
        ans: D,
        steps: [
          `<b>Second partials:</b> $f_{xx}=${fxx}$, $f_{yy}=${fyy}$, $f_{xy}=${fxy}$.`,
          `$D=(${fxx})(${fyy})-(${fxy})^2=${D}$.`,
          `${D > 0 ? `$D\\gt0$ and $f_{xx}${fxx > 0 ? '\\gt' : '\\lt'}0$` : D < 0 ? '$D\\lt0$' : '$D=0$'}, so the origin is <b>${kind}</b>.`
        ]
      };
    }
  }
};

function parseAnswer(s) {
  s = String(s).trim().replace(/\s+/g, '').replace(/−/g, '-');
  if (!s) return NaN;
  const m = s.match(/^(-?\d+(?:\.\d+)?)\/(-?\d+(?:\.\d+)?)$/);
  if (m) return +m[1] / +m[2];
  return /^-?\d*\.?\d+(e-?\d+)?$/i.test(s) ? +s : NaN;
}

function mountDrill(el) {
  if (el._m) return; el._m = 1;
  el.innerHTML = `<h4>Practice drill</h4>
    <p style="font-size:14.5px;color:var(--mute);margin:0 0 10px">A fresh random problem each time. Work it on paper, type the answer (fractions like <code>3/5</code> are fine), then check it or reveal the worked steps.</p>
    <div class="drow"><label for="drill-kind" style="font-size:13px;color:var(--mute)">Topic</label>
      <select id="drill-kind"><option value="any">Mixed</option>${Object.entries(DRILLS).map(([k, d]) => `<option value="${k}">${d.name}</option>`).join('')}</select>
      <button type="button" data-a="new">New problem</button><span class="dstat"></span></div>
    <div class="dq"></div>
    <div class="drow"><input type="text" inputmode="decimal" aria-label="Your answer" placeholder="Your answer">
      <button type="button" data-a="check">Check</button><button type="button" data-a="show">Show steps</button></div>
    <div class="dfb" aria-live="polite"></div><ol class="dsteps" hidden></ol>`;
  const sel = el.querySelector('select'), qEl = el.querySelector('.dq'), inp = el.querySelector('input'),
    fb = el.querySelector('.dfb'), st = el.querySelector('.dsteps'), stat = el.querySelector('.dstat');
  let cur = null, right = 0, tried = 0, counted = false;
  const fresh = () => {
    const keys = Object.keys(DRILLS), k = sel.value === 'any' ? keys[ri(0, keys.length - 1)] : sel.value;
    cur = DRILLS[k].make(); counted = false;
    qEl.innerHTML = cur.q; typeset(qEl);
    st.innerHTML = cur.steps.map(s => `<li>${s}</li>`).join(''); st.hidden = true; typeset(st);
    inp.value = ''; fb.textContent = ''; fb.className = 'dfb';
  };
  const check = () => {
    const v = parseAnswer(inp.value);
    if (Number.isNaN(v)) { fb.textContent = 'Enter a number or a fraction such as 3/5.'; fb.className = 'dfb no'; return; }
    const ok = Math.abs(v - cur.ans) <= 1e-3 * Math.max(1, Math.abs(cur.ans));
    if (!counted) { tried++; if (ok) right++; counted = true; stat.textContent = `${right} / ${tried} correct`; }
    fb.textContent = ok ? 'Correct.' : 'Not quite. Check your working, or reveal the steps.';
    fb.className = 'dfb ' + (ok ? 'ok' : 'no');
  };
  el.addEventListener('click', e => {
    const a = e.target.closest('button'); if (!a) return;
    if (a.dataset.a === 'new') fresh();
    else if (a.dataset.a === 'check') check();
    else if (a.dataset.a === 'show') { st.hidden = false; }
  });
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') check(); });
  sel.addEventListener('change', fresh);
  fresh();
}
