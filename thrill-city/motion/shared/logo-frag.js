// The logo's shader, shared by logo.js (three.js) and logo2d.js (plain canvas). See logo.js for what the maps hold.
export const LOGO = { w: 1322, h: 1076, aspect: 1322 / 1076 };
export const LOGO_FRAG = /* glsl */`
  uniform sampler2D uMap, uParts, uFlow;
  uniform float uTrack, uScript, uCity, uPower, uOff, uBoost, uTrain, uTrainLen, uTrainGain, uEdge;
  uniform vec3 uFlick;                // per part: track, script, city (1 = steady)
  varying vec2 vUv;
  vec4 logoColor(vec2 uv) {
    vec4 c = texture2D(uMap, uv);
    vec3 p = texture2D(uParts, uv).rgb, f = texture2D(uFlow, uv).rgb;
    float tOn = smoothstep(0.0, uEdge, uTrack * (1.0 + uEdge) - f.r);
    float sOn = smoothstep(0.0, uEdge, uScript * (1.0 + uEdge) - f.g);
    float cOn = step(f.b, uCity * 1.001) * step(0.001, uCity);
    float w = p.r + p.g + p.b;
    float lit = (p.r * tOn * uFlick.x + p.g * sOn * uFlick.y + p.b * cOn * uFlick.z) / max(w, 1e-3);
    lit = mix(max(max(tOn * uFlick.x, sOn * uFlick.y), cOn * uFlick.z), lit, clamp(w * 4.0, 0.0, 1.0)) * uPower;
    float l = dot(c.rgb, vec3(0.2126, 0.7152, 0.0722));
    vec3 dead = mix(vec3(l), c.rgb, 0.45) * uOff;                       // glass with the power off
    vec3 live = c.rgb * mix(1.0, uBoost, smoothstep(0.55, 1.0, l));     // boost > 1 only pushes the cores, for bloom
    vec3 col = mix(dead, live, clamp(lit, 0.0, 1.0));
    float d = (f.r - uTrain) / uTrainLen;                               // a hot spot riding the track
    col += vec3(1.0, 0.84, 0.52) * p.r * exp(-d * d) * uTrainGain * step(-0.5, uTrain);
    return vec4(col, c.a);
  }`;

