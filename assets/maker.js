/*
  The section maker: turns builder choices into one readable HTML file.
  make(choices) -> { html, css, file, filename }
  Every rule it writes starts with .c-<section>[data-author="<username>"],
  so a file can only ever style its own section.
*/
(function (root) {
  'use strict';
  var D = root.DECK;

  var FONTS = [
    { name: 'Creepster', group: 'Spooky', fallback: 'cursive' },
    { name: 'Nosifer', group: 'Spooky', fallback: 'cursive' },
    { name: 'Eater', group: 'Spooky', fallback: 'cursive' },
    { name: 'Metal Mania', group: 'Spooky', fallback: 'cursive' },
    { name: 'Pirata One', group: 'Spooky', fallback: 'serif' },
    { name: 'UnifrakturMaguntia', group: 'Spooky', fallback: 'serif' },
    { name: 'Bungee', group: 'Display', fallback: 'sans-serif' },
    { name: 'Rubik Glitch', group: 'Display', fallback: 'sans-serif' },
    { name: 'Monoton', group: 'Display', fallback: 'sans-serif' },
    { name: 'Abril Fatface', group: 'Display', fallback: 'serif' },
    { name: 'Shrikhand', group: 'Display', fallback: 'serif' },
    { name: 'Archivo Black', group: 'Display', fallback: 'sans-serif' },
    { name: 'Righteous', group: 'Display', fallback: 'sans-serif' },
    { name: 'Press Start 2P', group: 'Display', fallback: 'monospace' },
    { name: 'Playfair Display', group: 'Serif', fallback: 'serif', bold: true },
    { name: 'Fraunces', group: 'Serif', fallback: 'serif', bold: true },
    { name: 'DM Serif Display', group: 'Serif', fallback: 'serif' },
    { name: 'Instrument Serif', group: 'Serif', fallback: 'serif' },
    { name: 'Lora', group: 'Serif', fallback: 'serif', bold: true },
    { name: 'Libre Baskerville', group: 'Serif', fallback: 'serif', bold: true },
    { name: 'Inter', group: 'Sans', fallback: 'sans-serif', bold: true },
    { name: 'Space Grotesk', group: 'Sans', fallback: 'sans-serif', bold: true },
    { name: 'Syne', group: 'Sans', fallback: 'sans-serif', bold: true },
    { name: 'Bricolage Grotesque', group: 'Sans', fallback: 'sans-serif', bold: true },
    { name: 'Work Sans', group: 'Sans', fallback: 'sans-serif', bold: true },
    { name: 'Space Mono', group: 'Mono', fallback: 'monospace', bold: true },
    { name: 'IBM Plex Mono', group: 'Mono', fallback: 'monospace', bold: true },
    { name: 'Special Elite', group: 'Mono', fallback: 'monospace' },
    { name: 'Caveat', group: 'Handwritten', fallback: 'cursive', bold: true },
    { name: 'Comic Neue', group: 'Handwritten', fallback: 'cursive', bold: true }
  ];
  var LAYOUTS = ['stacked', 'split', 'full-bleed', 'off-grid'];

  function font(name) { return FONTS.filter(function (f) { return f.name === name; })[0] || FONTS[20]; }
  function fontFamilyParam(name) {
    var f = font(name);
    return 'family=' + f.name.replace(/ /g, '+') + (f.bold ? ':wght@400;700' : '');
  }
  function fontsUrl(names) {
    var uniq = names.filter(function (n, i) { return names.indexOf(n) === i; });
    return 'https://fonts.googleapis.com/css2?' + uniq.map(fontFamilyParam).join('&') + '&display=swap';
  }
  function stack(name) { var f = font(name); return "'" + f.name + "', " + f.fallback; }

  // ---------- colour helpers ----------
  function hexToRgb(hex) {
    var h = hex.replace('#', '');
    if (h.length === 3) h = h.split('').map(function (c) { return c + c; }).join('');
    var n = parseInt(h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function luminance(hex) {
    return hexToRgb(hex).map(function (v) {
      v /= 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    }).reduce(function (sum, v, i) { return sum + v * [0.2126, 0.7152, 0.0722][i]; }, 0);
  }
  function contrast(a, b) {
    var la = luminance(a), lb = luminance(b);
    return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
  }
  function onColour(hex) { return contrast(hex, '#ffffff') >= contrast(hex, '#111111') ? '#ffffff' : '#111111'; }

  // ---------- markup ----------
  function e(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function link(l, cls) { return '<a' + (cls ? ' class="' + cls + '"' : '') + ' href="#" data-go="' + l.go + '">' + e(l.label) + '</a>'; }
  function head(c, tag, extra) {
    tag = tag || 'h2';
    return '    <header class="head">\n' +
      (c.kicker ? '      <p class="kicker">' + e(c.kicker) + '</p>\n' : '') +
      '      <' + tag + ' class="title">' + e(c.title) + '</' + tag + '>\n' +
      (c.lede ? '      <p class="lede">' + e(c.lede) + '</p>\n' : '') +
      (extra || '') +
      '    </header>\n';
  }
  function body(items, after) {
    return '    <div class="body">\n      <div class="items">\n' + items.join('') + '      </div>\n' + (after || '') + '    </div>\n';
  }
  function product(key, c, tag) {
    var p = D.products[key];
    return '        <article class="item">\n' +
      '          <span class="icon" aria-hidden="true">' + p.icon + '</span>\n' +
      (tag ? '          <span class="tag">' + e(tag) + '</span>\n' : '') +
      '          <h3 class="name">' + e(p.name) + '</h3>\n' +
      '          <p class="line">' + e(p.line) + '</p>\n' +
      '          <p class="price">' + e(p.price) + '</p>\n' +
      '          <button class="btn" type="button">' + e(c.button) + '</button>\n' +
      '        </article>\n';
  }
  function initials(name) { return name.split(' ').map(function (w) { return w[0]; }).join('').slice(0, 2); }

  var TEMPLATES = {
    nav: function (c) {
      return '    <a class="brand" href="#" data-go="home"><span class="mark">' + e(D.brand.mark) + '</span><span class="brand-name">' + e(D.brand.name) + '</span></a>\n' +
        '    <ul class="links">\n' +
        c.links.map(function (l) { return '      <li>' + link(l, 'item') + '</li>\n'; }).join('') +
        '    </ul>\n' +
        '    ' + link(c.cta, 'btn') + '\n';
    },
    hero: function (c) {
      return head(c, 'h1', '      <div class="actions">\n        ' + link(c.primary, 'btn') + '\n        ' + link(c.secondary, 'btn ghost') + '\n      </div>\n') +
        body(['        <div class="item art">\n          <span class="glyph" aria-hidden="true">' + c.art + '</span>\n          <p class="badge">' + e(c.badge) + '</p>\n        </div>\n']);
    },
    'product-cards': function (c) {
      return head(c) + body(c.items.map(function (k) { return product(k, c); }));
    },
    'how-it-works': function (c) {
      return head(c) + body(c.steps.map(function (s, i) {
        return '        <div class="item">\n          <span class="num">0' + (i + 1) + '</span>\n          <h3 class="name">' + e(s.title) + '</h3>\n          <p class="line">' + e(s.text) + '</p>\n        </div>\n';
      }));
    },
    testimonial: function (c) {
      return head(c) + body(c.quotes.map(function (q) {
        return '        <figure class="item">\n          <blockquote class="quote">' + e(q.text) + '</blockquote>\n          <figcaption class="who">' + e(q.who) + ' <span>' + e(q.where) + '</span></figcaption>\n        </figure>\n';
      }));
    },
    'logo-wall': function (c) {
      return head(c) + body(c.logos.map(function (l) {
        return '        <div class="item logo">' + e(l) + '</div>\n';
      }), '      <p class="note">' + e(c.note) + '</p>\n');
    },
    'page-header': function (c) {
      var crumbs = '      <ol class="crumbs">\n' + c.crumbs.map(function (l) { return '        <li>' + link(l) + '</li>\n'; }).join('') + '      </ol>\n';
      return '    <header class="head">\n' + crumbs +
        '      <p class="kicker">' + e(c.kicker) + '</p>\n      <h1 class="title">' + e(c.title) + '</h1>\n      <p class="lede">' + e(c.lede) + '</p>\n    </header>\n' +
        body(c.facts.map(function (f) { return '        <p class="item fact">' + e(f) + '</p>\n'; }));
    },
    'product-grid': function (c) {
      return head(c) + body(c.items.map(function (k) { return product(k, c, c.tags[k]); }));
    },
    'price-table': function (c) {
      return head(c) + body(c.tiers.map(function (t) {
        return '        <article class="item' + (t.featured ? ' featured' : '') + '">\n' +
          (t.featured ? '          <span class="tag">' + e(t.featured) + '</span>\n' : '') +
          '          <h3 class="name">' + e(t.name) + '</h3>\n' +
          '          <p class="amount">' + e(t.price) + ' <span>' + e(t.per) + '</span></p>\n' +
          '          <ul class="features">\n' + t.features.map(function (f) { return '            <li>' + e(f) + '</li>\n'; }).join('') + '          </ul>\n' +
          '          <button class="btn" type="button">' + e(c.button) + '</button>\n' +
          '        </article>\n';
      }));
    },
    'lightning-calculator': function (c) {
      var fields = c.fields.map(function (f, i) {
        return '          <label class="field">' + e(f.label) + '\n            <input type="text" value="' + e(f.value) + '" readonly>\n          </label>\n';
      }).join('');
      return head(c) + body([
        '        <div class="item form">\n' + fields + '        </div>\n',
        '        <div class="item result">\n          <p class="result-label">' + e(c.resultLabel) + '</p>\n          <p class="result-value">' + e(c.result) + '</p>\n          <p class="line">' + e(c.resultNote) + '</p>\n          <button class="btn" type="button">' + e(c.button) + '</button>\n        </div>\n'
      ]);
    },
    basket: function (c) {
      var rows = c.lines.map(function (l) {
        return '            <li><span class="name">' + e(l.name) + '</span><span class="qty">× ' + e(l.qty) + '</span><span class="price">' + e(l.price) + '</span></li>\n';
      }).join('');
      return head(c) + body([
        '        <div class="item lines">\n          <ul class="rows">\n' + rows + '          </ul>\n        </div>\n',
        '        <div class="item summary">\n          <p class="sum"><span>' + e(c.delivery[0]) + '</span><span>' + e(c.delivery[1]) + '</span></p>\n' +
        '          <p class="sum total"><span>' + e(c.total[0]) + '</span><span>' + e(c.total[1]) + '</span></p>\n' +
        '          <button class="btn" type="button">' + e(c.button) + '</button>\n          <p class="small">' + e(c.small) + '</p>\n        </div>\n'
      ]);
    },
    'map-and-hours': function (c) {
      return head(c) + body([
        '        <div class="item map" role="img" aria-label="Map of the lab">\n          <span class="road one"></span>\n          <span class="road two"></span>\n          <span class="pin">' + e(c.pin) + '</span>\n        </div>\n',
        '        <div class="item hours">\n          <address>' + c.address.map(e).join('<br>') + '</address>\n          <dl>\n' +
        c.hours.map(function (h) { return '            <div class="row"><dt>' + e(h[0]) + '</dt><dd>' + e(h[1]) + '</dd></div>\n'; }).join('') +
        '          </dl>\n        </div>\n'
      ]);
    },
    team: function (c) {
      return head(c) + body(c.people.map(function (p) {
        return '        <article class="item">\n          <span class="avatar" aria-hidden="true">' + e(initials(p.name)) + '</span>\n          <h3 class="name">' + e(p.name) + '</h3>\n          <p class="role">' + e(p.role) + '</p>\n          <p class="line">' + e(p.bio) + '</p>\n        </article>\n';
      }));
    },
    faq: function (c) {
      return head(c) + body(c.items.map(function (q, i) {
        return '        <details class="item"' + (i === 0 ? ' open' : '') + '>\n          <summary>' + e(q.q) + '</summary>\n          <p class="line">' + e(q.a) + '</p>\n        </details>\n';
      }));
    },
    'contact-form': function (c) {
      return head(c) + body([
        '        <div class="item form">\n' +
        '          <label class="field">' + e(c.name.label) + '\n            <input type="text" placeholder="' + e(c.name.placeholder) + '">\n          </label>\n' +
        '          <label class="field">' + e(c.email.label) + '\n            <input type="email" placeholder="' + e(c.email.placeholder) + '">\n          </label>\n' +
        '          <label class="field wide">' + e(c.topic.label) + '\n            <select>\n' + c.topic.options.map(function (o) { return '              <option>' + e(o) + '</option>\n'; }).join('') + '            </select>\n          </label>\n' +
        '          <label class="field wide">' + e(c.message.label) + '\n            <textarea rows="4" placeholder="' + e(c.message.placeholder) + '"></textarea>\n          </label>\n' +
        '          <button class="btn" type="button">' + e(c.button) + '</button>\n        </div>\n'
      ]);
    },
    newsletter: function (c) {
      return head(c) + body([
        '        <div class="item signup">\n          <label class="field">' + e(c.label) + '\n            <input type="email" placeholder="' + e(c.placeholder) + '">\n          </label>\n          <button class="btn" type="button">' + e(c.button) + '</button>\n          <p class="small">' + e(c.small) + '</p>\n        </div>\n'
      ]);
    },
    footer: function (c) {
      return '    <header class="head">\n      <p class="title">' + e(D.brand.name) + '</p>\n      <p class="lede">' + e(D.brand.tagline) + '</p>\n      <address class="small">' + c.address.map(e).join('<br>') + '</address>\n    </header>\n' +
        body(c.columns.map(function (col) {
          return '        <nav class="item col">\n          <p class="col-title">' + e(col.title) + '</p>\n          <ul>\n' + col.links.map(function (l) { return '            <li>' + link(l) + '</li>\n'; }).join('') + '          </ul>\n        </nav>\n';
        })) +
        '    <div class="base">\n      <p class="small">' + e(c.small) + '</p>\n      <a class="btn" href="#">' + e(c.top) + '</a>\n    </div>\n';
    }
  };

  // ---------- styles ----------
  function Css(scope) {
    var out = [];
    function sel(s) {
      return (Array.isArray(s) ? s : [s]).map(function (x) {
        if (!x) return scope;
        return /^[:\[]/.test(x) ? scope + x : scope + ' ' + x;
      }).join(',\n');
    }
    function block(s, decls, indent) {
      indent = indent || '';
      var lines = decls.split(';').map(function (d) { return d.trim(); }).filter(Boolean);
      return indent + sel(s).split('\n').join('\n' + indent) + ' {\n' + lines.map(function (l) { return indent + '  ' + l + ';'; }).join('\n') + '\n' + indent + '}';
    }
    return {
      note: function (text) { out.push('\n/* ' + text + ' */'); },
      rule: function (s, decls) { out.push(block(s, decls)); },
      at: function (query, rules) {
        out.push(query + ' {\n' + rules.map(function (r) { return block(r[0], r[1], '  '); }).join('\n') + '\n}');
      },
      raw: function (text) { out.push(text); },
      text: function () { return out.join('\n'); }
    };
  }

  var NARROW = '@container (max-width: 640px)';
  var WIDE = '@container (min-width: 760px)';

  function sectionCss(s, css) {
    var id = s.section;
    var r = css.rule, at = css.at;

    // Shared pieces used by several sections
    function productCard() {
      r('.item', 'display: flex; flex-direction: column; align-items: flex-start; gap: .6em');
      r('.icon', 'font-size: 2.2em; line-height: 1; width: 1.8em; height: 1.8em; display: grid; place-items: center; background: color-mix(in srgb, var(--accent) 18%, transparent); border-radius: calc(var(--radius) * .8)');
      r('.name', 'font-family: var(--head-font); font-size: 1.35em; line-height: 1.1');
      r('.line', 'color: var(--muted)');
      r('.price', 'font-weight: 700; font-size: 1.15em; margin-top: auto; padding-top: .4em');
      r('.tag', 'font-size: .72em; font-weight: 700; text-transform: uppercase; letter-spacing: .08em; background: var(--accent); color: var(--on-accent); padding: .25em .7em; border-radius: 999px');
    }
    function fields() {
      r('.field', 'display: grid; gap: .4em; font-size: .9em; font-weight: 700');
      r(['input', 'select', 'textarea'], 'font: inherit; font-weight: 400; font-size: 1rem; color: var(--text); background: var(--bg); border: 1px solid color-mix(in srgb, var(--text) 30%, transparent); border-radius: calc(var(--radius) * .6); padding: .65em .8em; width: 100%');
    }

    switch (id) {
      case 'nav':
        css.note('Nav: brand, links and a button');
        r('.wrap', 'display: flex; flex-wrap: wrap; align-items: center; gap: calc(12px * var(--space)) calc(20px * var(--space)); padding-block: calc(16px * var(--space))');
        r('.brand', 'display: inline-flex; align-items: center; gap: .5em; color: inherit; text-decoration: none; font-family: var(--head-font); font-size: 1.4em; line-height: 1');
        r('.mark', 'background: var(--accent); color: var(--on-accent); padding: .3em .45em; border-radius: calc(var(--radius) * .5); font-size: .75em');
        r('.links', 'display: flex; flex-wrap: wrap; gap: .4em; list-style: none; padding: 0');
        r('.links .item', 'display: block; padding: .5em .95em; color: inherit; text-decoration: none; font-weight: 700');
        if (s.layout === 'stacked') {
          r('.wrap', 'flex-direction: column; text-align: center');
          r('.brand', 'font-size: 2em');
        } else if (s.layout === 'split') {
          r('.links', 'margin-left: auto');
        } else if (s.layout === 'full-bleed') {
          r('.wrap', 'max-width: none; padding: 0; gap: 0; display: grid; grid-template-columns: 1fr auto');
          r('.brand', 'grid-column: 1 / -1; background: var(--accent); color: var(--on-accent); padding: .5em calc(24px * var(--space)); font-size: clamp(1.8em, 7cqi, 4.4em); text-transform: uppercase; justify-content: space-between');
          r('.mark', 'background: var(--on-accent); color: var(--accent)');
          r('.links', 'padding: calc(12px * var(--space)) calc(24px * var(--space))');
          r('.btn', 'margin: calc(12px * var(--space)) calc(24px * var(--space))');
        } else {
          r('.wrap', 'justify-content: space-between; padding-block: calc(28px * var(--space))');
          r('.brand', 'translate: 1.5em .3em; font-size: 1.8em');
          r('.links li:nth-child(odd) .item', 'translate: 0 .7em');
          r('.links li:nth-child(even) .item', 'translate: 0 -.5em');
          r('.btn', 'translate: -1em .9em');
        }
        at(NARROW, [['.wrap', 'justify-content: center; text-align: center'], ['.links', 'margin: 0; justify-content: center']]);
        break;

      case 'hero':
        css.note('Hero: a big title and a big lightning bolt');
        r('.title', 'font-size: clamp(2.4em, 7.5cqi, 5.2em); line-height: .98');
        r('.actions', 'display: flex; flex-wrap: wrap; gap: .75em; margin-top: .5em');
        r('.art', 'position: relative; min-height: 16em; display: grid; place-items: center; overflow: hidden; background: radial-gradient(circle at 35% 30%, color-mix(in srgb, var(--accent) 45%, var(--card)), var(--card) 70%)');
        r('.glyph', 'font-size: 8em; line-height: 1');
        r('.badge', 'position: absolute; left: 1em; bottom: 1em; background: var(--accent); color: var(--on-accent); font-weight: 700; font-size: .85em; padding: .4em .9em; border-radius: 999px');
        if (s.layout === 'stacked') { r('.actions', 'justify-content: center'); r('.items', 'max-width: 40em; margin-inline: auto'); }
        if (s.layout === 'split') at(WIDE, [['.wrap', 'grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); align-items: center']]);
        if (s.layout === 'full-bleed') r('.title', 'font-size: clamp(3em, 11cqi, 8em)');
        break;

      case 'product-cards':
      case 'product-grid':
        css.note('Product cards');
        productCard();
        break;

      case 'how-it-works':
        css.note('Steps');
        r('.num', 'font-family: var(--head-font); font-size: 3em; line-height: 1; color: var(--accent)');
        r('.name', 'font-family: var(--head-font); font-size: 1.3em; margin-top: .4em');
        r('.line', 'color: var(--muted); margin-top: .3em');
        break;

      case 'testimonial':
        css.note('Quotes');
        r('.quote', 'font-family: var(--head-font); font-size: 1.35em; line-height: 1.25');
        r('.quote::before', 'content: "“"; display: block; font-size: 2.4em; line-height: .8; color: var(--accent)');
        r('.who', 'margin-top: 1em; font-weight: 700');
        r('.who span', 'font-weight: 400; color: var(--muted)');
        break;

      case 'logo-wall':
        css.note('Logos');
        r('.items', 'grid-template-columns: repeat(auto-fit, minmax(min(100%, 11em), 1fr))');
        r('.logo', 'display: grid; place-items: center; min-height: 5em; text-align: center; font-family: var(--head-font); font-size: 1.2em; text-transform: uppercase; letter-spacing: .04em');
        r('.note', 'margin-top: 1.2em; color: var(--muted); text-align: center');
        break;

      case 'page-header':
        css.note('Breadcrumbs and facts');
        r('.title', 'font-size: clamp(2.2em, 6.5cqi, 4.4em)');
        r('.crumbs', 'display: flex; gap: .5em; list-style: none; padding: 0; font-size: .9em; color: var(--muted)');
        r('.crumbs li + li::before', 'content: "/"; margin-right: .5em');
        r('.crumbs a', 'color: inherit');
        r('.fact', 'font-weight: 700; display: flex; gap: .6em; align-items: center');
        r('.fact::before', 'content: ""; flex: none; width: .7em; height: .7em; border-radius: 50%; background: var(--accent)');
        break;

      case 'price-table':
        css.note('Plans');
        r('.item', 'display: flex; flex-direction: column; align-items: flex-start; gap: .7em');
        r('.name', 'font-family: var(--head-font); font-size: 1.4em');
        r('.amount', 'font-family: var(--head-font); font-size: 2.6em; line-height: 1');
        r('.amount span', 'font-family: var(--body-font); font-size: .35em; color: var(--muted)');
        r('.features', 'list-style: none; padding: 0; display: grid; gap: .45em; margin-bottom: .6em');
        r('.features li::before', 'content: "✓"; color: var(--accent); font-weight: 700; margin-right: .5em');
        r('.item .btn', 'margin-top: auto');
        r('.featured', 'background: var(--accent); color: var(--on-accent)');
        r(['.featured .amount span', '.featured .features li::before'], 'color: inherit');
        r('.featured .btn', 'background: var(--on-accent); color: var(--accent)');
        r('.tag', 'font-size: .72em; font-weight: 700; text-transform: uppercase; letter-spacing: .08em; border: 1px solid currentColor; padding: .2em .7em; border-radius: 999px');
        break;

      case 'lightning-calculator':
        css.note('Calculator');
        fields();
        r('.form', 'display: grid; gap: 1em; align-content: start');
        r('.result', 'display: grid; gap: .5em; align-content: start; justify-items: start');
        r('.result-label', 'font-weight: 700; text-transform: uppercase; letter-spacing: .1em; font-size: .8em; color: var(--muted)');
        r('.result-value', 'font-family: var(--head-font); font-size: 3.4em; line-height: 1; color: var(--accent)');
        r('.line', 'color: var(--muted)');
        break;

      case 'basket':
        css.note('Basket');
        r('.items', 'grid-template-columns: repeat(auto-fit, minmax(min(100%, 18em), 1fr))');
        r('.rows', 'list-style: none; padding: 0');
        r('.rows li', 'display: grid; grid-template-columns: 1fr auto 5em; gap: 1em; padding: .8em 0');
        r('.rows li + li', 'border-top: 1px solid color-mix(in srgb, var(--text) 18%, transparent)');
        r('.rows .name', 'font-weight: 700');
        r('.qty', 'color: var(--muted)');
        r('.rows .price', 'text-align: right');
        r('.summary', 'display: grid; gap: .8em; align-content: start');
        r('.sum', 'display: flex; justify-content: space-between; gap: 1em');
        r('.total', 'font-family: var(--head-font); font-size: 1.6em');
        r('.summary .btn', 'justify-content: center');
        r('.small', 'font-size: .85em; color: var(--muted)');
        break;

      case 'map-and-hours':
        css.note('Map and opening hours');
        r('.map', 'position: relative; min-height: 18em; overflow: hidden; padding: 0; background-color: var(--card); background-image: repeating-linear-gradient(0deg, color-mix(in srgb, var(--text) 10%, transparent) 0 1px, transparent 1px 32px), repeating-linear-gradient(90deg, color-mix(in srgb, var(--text) 10%, transparent) 0 1px, transparent 1px 32px)');
        r('.road', 'position: absolute; background: color-mix(in srgb, var(--text) 22%, transparent)');
        r('.one', 'left: -10%; right: -10%; top: 58%; height: 14px; rotate: -12deg');
        r('.two', 'top: -10%; bottom: -10%; left: 38%; width: 12px; rotate: 18deg');
        r('.pin', 'position: absolute; left: 44%; top: 30%; background: var(--accent); color: var(--on-accent); font-weight: 700; font-size: .85em; padding: .45em .8em; border-radius: 999px; white-space: nowrap');
        r('.pin::after', 'content: ""; position: absolute; left: 1em; top: 100%; border: 8px solid transparent; border-top-color: var(--accent)');
        r('.hours', 'display: grid; gap: 1.2em; align-content: start');
        r('address', 'font-style: normal; font-weight: 700; line-height: 1.6');
        r('.row', 'display: flex; justify-content: space-between; gap: 1em; padding: .7em 0');
        r('.row + .row', 'border-top: 1px solid color-mix(in srgb, var(--text) 18%, transparent)');
        r('dd', 'color: var(--muted); text-align: right');
        break;

      case 'team':
        css.note('People');
        r('.avatar', 'display: grid; place-items: center; width: 3.4em; height: 3.4em; border-radius: 50%; background: var(--accent); color: var(--on-accent); font-family: var(--head-font); font-size: 1.2em; margin-bottom: .6em');
        r('.name', 'font-family: var(--head-font); font-size: 1.25em');
        r('.role', 'color: var(--accent); font-weight: 700; font-size: .9em; margin-top: .2em');
        r('.line', 'color: var(--muted); margin-top: .5em');
        break;

      case 'faq':
        css.note('Questions');
        r('.items', 'grid-template-columns: 1fr');
        r('summary', 'cursor: pointer; list-style: none; display: flex; justify-content: space-between; gap: 1em; font-weight: 700; font-size: 1.1em');
        r('summary::-webkit-details-marker', 'display: none');
        r('summary::after', 'content: "+"; color: var(--accent); font-family: var(--head-font); font-size: 1.4em; line-height: 1');
        r('details[open] summary::after', 'content: "–"');
        r('.line', 'color: var(--muted); margin-top: .6em');
        break;

      case 'contact-form':
        css.note('The form');
        fields();
        r('.items', 'grid-template-columns: 1fr');
        r('.form', 'display: grid; gap: 1em; grid-template-columns: repeat(auto-fit, minmax(min(100%, 14em), 1fr))');
        r('.wide', 'grid-column: 1 / -1');
        r('.form .btn', 'justify-self: start');
        break;

      case 'newsletter':
        css.note('Sign-up');
        fields();
        r('.items', 'grid-template-columns: 1fr');
        r('.signup', 'display: flex; flex-wrap: wrap; align-items: end; gap: .8em');
        r('.signup .field', 'flex: 1 1 16em');
        r('.small', 'flex-basis: 100%; font-size: .85em; color: var(--muted)');
        break;

      case 'footer':
        css.note('Footer');
        r('.title', 'font-size: 1.8em');
        r('address', 'font-style: normal; margin-top: .4em');
        r('.small', 'font-size: .85em; color: var(--muted)');
        r('.col-title', 'font-weight: 700; margin-bottom: .6em');
        r('.col ul', 'list-style: none; padding: 0; display: grid; gap: .4em');
        r('.col a', 'color: inherit');
        r('.base', 'grid-column: 1 / -1; display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 1em');
        if (s.layout === 'full-bleed') { r('.title', 'font-size: clamp(2.2em, 9cqi, 6em); line-height: .9'); r('.base', 'padding: 0 calc(24px + 16px * var(--space)) calc(32px * var(--space))'); }
        break;
    }
  }

  function make(s) {
    var id = s.section;
    var author = s.author || 'you';
    var scope = '.c-' + id + '[data-author="' + author + '"]';
    var css = Css(scope);
    var r = css.rule, at = css.at;
    var onAccent = onColour(s.accent);

    css.raw('/* Every rule starts with ' + scope + ', so it only styles this one section. */');
    css.note('Your colours, fonts and sizes');
    r('', [
      '--bg: ' + s.bg, '--text: ' + s.text, '--accent: ' + s.accent, '--on-accent: ' + onAccent,
      '--muted: color-mix(in srgb, var(--text) 68%, var(--bg))',
      '--card: color-mix(in srgb, var(--text) 7%, var(--bg))',
      '--head-font: ' + stack(s.headFont), '--body-font: ' + stack(s.bodyFont),
      '--radius: ' + s.corners + 'px', '--space: ' + (s.spacing / 100), '--size: ' + (s.size / 100),
      'position: relative', 'overflow: hidden', 'background: var(--bg)', 'color: var(--text)',
      'font-family: var(--body-font)', 'font-size: calc(16px * var(--size))', 'line-height: 1.5'
    ].join(';'));
    r(['*', '*::before', '*::after'], 'box-sizing: border-box; margin: 0');
    r(['.title', 'h1', 'h2', 'h3'], 'font-family: var(--head-font); font-weight: 700; line-height: 1.05');
    r('.wrap', 'position: relative; z-index: 1; display: grid; gap: calc(32px * var(--space)); max-width: 1120px; margin: 0 auto; padding: calc(64px * var(--space)) calc(24px + 16px * var(--space))');
    r('.head', 'display: grid; gap: .7em; align-content: start');
    r('.kicker', 'font-size: .8em; font-weight: 700; letter-spacing: .14em; text-transform: uppercase; color: var(--accent)');
    r('.title', 'font-size: clamp(1.9em, 5cqi, 3.2em)');
    r('.lede', 'color: var(--muted); font-size: 1.1em; max-width: 36em');
    r('.items', 'display: grid; gap: calc(16px * var(--space)); grid-template-columns: repeat(auto-fit, minmax(min(100%, 14em), 1fr))');
    r('.item', 'background: var(--card); color: var(--text); border-radius: var(--radius); padding: calc(22px * var(--space))');
    r('.btn', 'display: inline-flex; align-items: center; gap: .4em; font: inherit; font-weight: 700; cursor: pointer; text-decoration: none; border: 0; background: var(--accent); color: var(--on-accent); padding: .75em 1.3em; border-radius: calc(var(--radius) * .7)');
    r('.btn.ghost', 'background: transparent; color: var(--text); box-shadow: inset 0 0 0 2px currentColor');

    css.note('Layout: ' + s.layout);
    if (s.layout === 'stacked') {
      r('.head', 'justify-items: center; text-align: center; max-width: 46em; margin-inline: auto');
    } else if (s.layout === 'split') {
      r('.wrap', 'max-width: 1240px');
      at(WIDE, [['.wrap', 'grid-template-columns: minmax(0, 2fr) minmax(0, 3fr); align-items: start; gap: calc(48px * var(--space))']]);
    } else if (s.layout === 'full-bleed') {
      r('.wrap', 'max-width: none; padding: 0; gap: 0');
      r('.head', 'background: var(--accent); color: var(--on-accent); padding: calc(56px * var(--space)) calc(24px + 16px * var(--space))');
      r(['.head .kicker', '.head .lede', '.head .small', '.head a'], 'color: inherit');
      r('.head .btn', 'background: var(--on-accent); color: var(--accent)');
      r('.head .btn.ghost', 'background: transparent; color: inherit');
      r('.title', 'font-size: clamp(2.6em, 8cqi, 6em); line-height: .92; text-transform: uppercase');
      r('.body', 'padding: calc(40px * var(--space)) calc(24px + 16px * var(--space))');
    } else {
      r('.wrap', 'max-width: 1240px; padding-bottom: calc(96px * var(--space))');
      r('.head', 'margin-left: 6cqi; max-width: 34em');
      r('.title', 'font-size: clamp(2.4em, 7cqi, 4.8em); margin-left: -.06em');
      r('.body', 'position: relative; isolation: isolate');
      r('.body::before', 'content: ""; position: absolute; z-index: -1; inset: 8% -3% -6% 28%; background: var(--accent); opacity: .22; border-radius: 42% 58% 61% 39% / 45% 40% 60% 55%');
      r('.items', 'align-items: start; margin-bottom: 2.6em');
      r('.item:nth-child(3n+1)', 'translate: 0 1.6em');
      r('.item:nth-child(3n+2)', 'translate: 1.2em -1em');
      r('.item:nth-child(3n)', 'translate: -.6em 2.6em');
    }

    sectionCss(s, css);

    var fx = [];
    if (s.gradient) {
      css.note('Gradient');
      r('', 'background: linear-gradient(135deg, var(--bg) 15%, color-mix(in srgb, var(--accent) 50%, var(--bg)) 100%)');
      r('.btn:not(.ghost)', 'background: linear-gradient(135deg, var(--accent), color-mix(in srgb, var(--accent) 55%, var(--text)))');
      fx.push('gradient');
    }
    if (s.shadow) {
      css.note('Shadow');
      r(['.item', '.btn'], 'box-shadow: 0 1px 2px rgb(0 0 0 / .14), 0 14px 32px -10px color-mix(in srgb, var(--text) 45%, transparent)');
      fx.push('shadow');
    }
    if (s.outline) {
      css.note('Outline');
      r(['.item', '.btn'], 'outline: 2px solid var(--text); outline-offset: -2px');
      fx.push('outline');
    }
    if (s.grain) {
      css.note('Grain');
      r('::before', 'content: ""; position: absolute; inset: 0; z-index: 2; pointer-events: none; opacity: .55; background-image: radial-gradient(color-mix(in srgb, var(--text) 45%, transparent) .7px, transparent 1px), radial-gradient(color-mix(in srgb, var(--bg) 70%, transparent) .7px, transparent 1px); background-size: 3px 3px, 5px 5px; background-position: 0 0, 1px 2px');
      fx.push('grain');
    }
    if (s.tilt) {
      css.note('Tilt');
      r('.title', 'rotate: -2deg');
      r('.item:nth-child(odd)', 'rotate: -2.5deg');
      r('.item:nth-child(even)', 'rotate: 2deg');
      r('.btn', 'rotate: 3deg');
      fx.push('tilt');
    }
    if (s.wobble) {
      var kf = id + '-' + author + '-wobble';
      css.note('Wobble (gentle, and off for people who prefer less motion)');
      css.raw('@keyframes ' + kf + ' {\n  0%, 100% { transform: rotate(-1.2deg) translateY(0); }\n  50% { transform: rotate(1.2deg) translateY(-3px); }\n}');
      r(['.item', '.title', '.brand'], 'animation: ' + kf + ' 2.8s ease-in-out infinite');
      r('.item:nth-child(even)', 'animation-delay: -1.4s');
      at('@media (prefers-reduced-motion: reduce)', [['*', 'animation: none !important']]);
      fx.push('wobble');
    }

    css.note('Small screens');
    at(NARROW, s.layout === 'full-bleed'
      ? [['.head', 'padding-inline: calc(16px + 8px * var(--space))'], ['.body', 'padding-inline: calc(16px + 8px * var(--space))']]
      : [['.wrap', 'padding-inline: calc(16px + 8px * var(--space))'], ['.items > .item:nth-child(n)', 'translate: none']]);

    var cssText = css.text();
    var attrs = [
      ['class', 'c-' + id], ['data-author', author], ['data-name', s.name || ''], ['data-section', id],
      ['data-heading-font', s.headFont], ['data-body-font', s.bodyFont],
      ['data-background', s.bg], ['data-text', s.text], ['data-accent', s.accent],
      ['data-layout', s.layout], ['data-corners', s.corners + 'px'], ['data-spacing', s.spacing + '%'], ['data-text-size', s.size + '%'],
      ['data-effects', fx.join(' ') || 'none']
    ];
    var open = '<section\n' + attrs.map(function (a) { return '  ' + a[0] + '="' + e(a[1]) + '"'; }).join('\n') + '>';
    var html = open + '\n  <div class="wrap">\n' + TEMPLATES[id](D.copy[id] || {}) + '  </div>\n</section>';

    var when = s.when || new Date();
    var stamp = when.toISOString().replace('T', ' ').slice(0, 16) + ' UTC';
    var importLine = '@import "' + fontsUrl([s.headFont, s.bodyFont]) + '";';
    var section = D.sections.filter(function (x) { return x.id === id; })[0];
    var part = '<' + '!-- It\'s alive! Section: ' + section.name + ' (' + id + ') | Built by: ' + (s.name || 'someone') + ' | Saved: ' + stamp + ' --' + '>\n' +
      '<style>\n' + importLine + '\n\n' + cssText + '\n</style>\n' + html;

    return { html: html, css: cssText, part: part, fontsUrl: fontsUrl([s.headFont, s.bodyFont]), scope: scope };
  }

  root.Maker = { make: make, FONTS: FONTS, LAYOUTS: LAYOUTS, contrast: contrast, onColour: onColour, fontsUrl: fontsUrl };
})(this);
