(function () {
  try {
    var raw = window.localStorage.getItem('thaichess-site-theme');
    if (!raw) return;
    var stored = JSON.parse(raw);
    if (!stored || typeof stored.id !== 'string' || stored.id === 'cloth') return;

    var presets = {
      paper: '#f4ebd8',
      mint: '#dff1e6',
      sky: '#e0edfb',
      lavender: '#e9e3fb',
      sakura: '#fbe4ec',
      sand: '#f3e4cb',
      sage: '#e6eedc',
    };

    function parseHex(value) {
      var hex = String(value || '').trim().replace(/^#/, '');
      if (hex.length === 3) {
        hex = hex.split('').map(function (c) { return c + c; }).join('');
      }
      if (!/^[0-9a-f]{6}$/i.test(hex)) return null;
      return {
        r: parseInt(hex.slice(0, 2), 16),
        g: parseInt(hex.slice(2, 4), 16),
        b: parseInt(hex.slice(4, 6), 16),
      };
    }

    function toHex(rgb) {
      function channel(v) {
        return Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
      }
      return '#' + channel(rgb.r) + channel(rgb.g) + channel(rgb.b);
    }

    function mix(from, to, amount) {
      return {
        r: from.r + (to.r - from.r) * amount,
        g: from.g + (to.g - from.g) * amount,
        b: from.b + (to.b - from.b) * amount,
      };
    }

    function rgbToHsl(rgb) {
      var r = rgb.r / 255;
      var g = rgb.g / 255;
      var b = rgb.b / 255;
      var max = Math.max(r, g, b);
      var min = Math.min(r, g, b);
      var d = max - min;
      if (d === 0) return { h: 0, s: 0, l: (max + min) / 2 };
      var h;
      if (max === r) h = ((g - b) / d) % 6;
      else if (max === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      return {
        h: (h * 60 + 360) % 360,
        s: d / (1 - Math.abs(max + min - 1)),
        l: (max + min) / 2,
      };
    }

    function hslToRgb(h, s, l) {
      var chroma = (1 - Math.abs(2 * l - 1)) * s;
      var segment = ((h % 360) + 360) % 360 / 60;
      var x = chroma * (1 - Math.abs((segment % 2) - 1));
      var match = l - chroma / 2;
      var rgb;
      if (segment < 1) rgb = [chroma, x, 0];
      else if (segment < 2) rgb = [x, chroma, 0];
      else if (segment < 3) rgb = [0, chroma, x];
      else if (segment < 4) rgb = [0, x, chroma];
      else if (segment < 5) rgb = [x, 0, chroma];
      else rgb = [chroma, 0, x];
      return {
        r: (rgb[0] + match) * 255,
        g: (rgb[1] + match) * 255,
        b: (rgb[2] + match) * 255,
      };
    }

    function surfaceColor() {
      if (stored.id !== 'custom') return presets[stored.id] || null;
      var picked = parseHex(stored.customColor) || parseHex('#f6eedd');
      var hsl = rgbToHsl(picked);
      return toHex(hslToRgb(
        hsl.h,
        Math.min(hsl.s, 0.85) * 0.92,
        Math.min(Math.max(hsl.l, 0.86), 0.94),
      ));
    }

    var surfaceHex = surfaceColor();
    if (!surfaceHex) return;
    var base = parseHex(surfaceHex);
    var white = { r: 255, g: 255, b: 255 };
    var ink = { r: 27, g: 20, b: 13 };
    var borderInk = { r: 51, g: 41, b: 31 };
    var root = document.documentElement;
    var vars = {
      '--color-surface': toHex(base),
      '--color-surface-alt': toHex(mix(base, white, 0.55)),
      '--color-surface-hover': toHex(mix(base, borderInk, 0.16)),
      '--color-text': toHex(mix(base, ink, 0.82)),
      '--color-text-bright': toHex(mix(base, ink, 0.9)),
      '--color-text-dim': toHex(mix(base, ink, 0.66)),
      '--color-accent': '#b4761c',
      '--color-accent-text': '#8b5a11',
      '--color-primary': '#2f7a3e',
      '--color-primary-light': '#1f5c2c',
      '--color-gold': '#8c6a1f',
      '--color-gold-soft': 'rgba(140, 106, 31, 0.55)',
      '--surface-base': toHex(base),
      '--accent-action': '#b4761c',
      '--accent-gold': '#8c6a1f',
      '--accent-gold-soft': 'rgba(140, 106, 31, 0.55)',
    };
    root.dataset.siteTheme = stored.id;
    root.dataset.siteTone = 'light';
    Object.keys(vars).forEach(function (name) {
      root.style.setProperty(name, vars[name]);
    });
  } catch {
    // Storage or malformed data: keep the default dark theme.
  }
})();
