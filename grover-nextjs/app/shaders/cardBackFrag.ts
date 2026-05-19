const cardBackFrag = /* glsl */ `
uniform float uTime;
uniform float uFrequency;
uniform float uFrequencyTime;
uniform float uOffset;
uniform float uAmplitude;
uniform float uGradient;
uniform float uOscFreq;
uniform float uProbability;
uniform float uTurn;

uniform sampler2D uGrayTexture;
uniform sampler2D uBlueTexture;

varying vec2 vUv;

void main() {
    vec4 colorGray = texture2D(uGrayTexture, vUv);
    vec4 colorBlue = texture2D(uBlueTexture, vUv);

    float wave = sin(vUv.x * uFrequency + uTime * uFrequencyTime);
    float waveNorm = wave * 0.5 + 0.5;

    float ampOsc = (uOscFreq == 0.0) ? 1.0 : sin(uTime * uOscFreq);
    float dynamicAmplitude = uAmplitude * ampOsc;

    float top = uOffset + dynamicAmplitude * 0.5;
    float bottom = uOffset - dynamicAmplitude * 0.5;
    float waveMapped = mix(bottom, top, waveNorm);

    float mask = smoothstep(waveMapped - uGradient, waveMapped + uGradient, vUv.y);

    vec4 mixed = mix(colorBlue, colorGray, mask);

    // You could modulate color here using uProbability or uTurn
    gl_FragColor = mixed;
}`

export default cardBackFrag