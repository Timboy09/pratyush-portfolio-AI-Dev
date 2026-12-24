// Offline film renderer. Each frame is the average of many sub-frames, taken at slightly different
// moments and from slightly different points on the lens. That gives real motion blur, depth of field
// and anti-aliasing at once. Then bloom, anamorphic streaks, tone curve, grain and letterbox.
import * as THREE from 'three';

const HF = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false };
const VS = 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const pass = (fs, uniforms, extra = {}) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms, depthTest: false, depthWrite: false, ...extra });

export class Engine {
  constructor(canvas, W, H) {
    this.W = W; this.H = H;
    this.r = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
    this.r.setPixelRatio(1); this.r.setSize(W, H, false);
    this.r.outputColorSpace = THREE.LinearSRGBColorSpace; this.r.autoClear = false;
    this.sub = new THREE.WebGLRenderTarget(W, H, { ...HF, depthBuffer: true });
    this.mirror = new THREE.WebGLRenderTarget(W >> 1, H >> 1, { ...HF, depthBuffer: true });
    this.acc = new THREE.WebGLRenderTarget(W, H, HF);
    this.down = []; this.up = [];
    for (let i = 1; i <= 6; i++) {
      this.down.push(new THREE.WebGLRenderTarget(Math.max(2, W >> i), Math.max(2, H >> i), HF));
      this.up.push(new THREE.WebGLRenderTarget(Math.max(2, W >> i), Math.max(2, H >> i), HF));
    }
    this.streak = [0, 1].map(() => new THREE.WebGLRenderTarget(W >> 3, H >> 3, HF));
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false;
    this.qs = new THREE.Scene(); this.qs.add(this.quad); this.qc = new THREE.Camera();
    this.overlay = document.createElement('canvas'); this.overlay.width = W; this.overlay.height = H;
    this.octx = this.overlay.getContext('2d');
    this.otex = new THREE.CanvasTexture(this.overlay); this.otex.colorSpace = THREE.NoColorSpace; this.otex.generateMipmaps = false; this.otex.premultiplyAlpha = true; this.otex.minFilter = THREE.LinearFilter;

    this.mAdd = pass('uniform sampler2D t; uniform float w; varying vec2 v; void main(){ gl_FragColor = vec4(min(texture2D(t, v).rgb, vec3(24.)) * w, 1.); }',
      { t: { value: null }, w: { value: 1 } }, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor });
    this.mDown = pass(`uniform sampler2D t; uniform vec2 px; uniform float cut; varying vec2 v;
      vec3 s(vec2 o){ return texture2D(t, v + o * px).rgb; }
      void main(){
        vec3 c = s(vec2(0.)) * .125 + (s(vec2(-1.,-1.)) + s(vec2(1.,-1.)) + s(vec2(-1.,1.)) + s(vec2(1.,1.))) * .125
          + (s(vec2(-2.,0.)) + s(vec2(2.,0.)) + s(vec2(0.,-2.)) + s(vec2(0.,2.))) * .0625 + (s(vec2(-2.,-2.)) + s(vec2(2.,-2.)) + s(vec2(-2.,2.)) + s(vec2(2.,2.))) * .03125;
        if (cut > 0.) { float l = max(c.r, max(c.g, c.b)); c *= smoothstep(cut * .6, cut * 1.6, l); }
        gl_FragColor = vec4(c, 1.); }`, { t: { value: null }, px: { value: new THREE.Vector2() }, cut: { value: 0 } });
    this.mUp = pass(`uniform sampler2D t, b; uniform vec2 px; uniform float k; varying vec2 v;
      vec3 s(float x, float y){ return texture2D(t, v + vec2(x, y) * px).rgb; }
      void main(){ vec3 c = s(0.,0.) * .25 + (s(-1.,0.) + s(1.,0.) + s(0.,-1.) + s(0.,1.)) * .125 + (s(-1.,-1.) + s(1.,-1.) + s(-1.,1.) + s(1.,1.)) * .0625;
        gl_FragColor = vec4(texture2D(b, v).rgb + c * k, 1.); }`, { t: { value: null }, b: { value: null }, px: { value: new THREE.Vector2() }, k: { value: 1 } });
    this.mStreak = pass(`uniform sampler2D t; uniform float st, cut; varying vec2 v;
      void main(){ vec3 c = vec3(0.); float w = 0.;
        for (int i = -8; i <= 8; i++) { float k = exp(-abs(float(i)) * .28); vec3 s = texture2D(t, v + vec2(float(i) * st, 0.)).rgb;
          if (cut > 0.) s *= smoothstep(cut, cut * 2.5, max(s.r, max(s.g, s.b))); c += s * k; w += k; }
        gl_FragColor = vec4(c / w, 1.); }`, { t: { value: null }, st: { value: 0 }, cut: { value: 0 } });
    this.mOut = pass(`uniform sampler2D t, bl, sk, ov; uniform float time, bloom, streak, ca, vig, grain, bars, exposure, asp; uniform vec4 flash; uniform float fade; uniform vec3 lift; varying vec2 v;
      float h(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      vec3 enc(vec3 c){ return mix(c * 12.92, 1.055 * pow(max(c, 0.), vec3(1. / 2.4)) - .055, step(.0031308, c)); }
      void main(){
        vec2 d = v - .5; float r2 = dot(d * vec2(asp, 1.), d * vec2(asp, 1.));
        vec2 o = d * r2 * ca * .45;
        vec3 c = vec3(texture2D(t, v + o).r, texture2D(t, v).g, texture2D(t, v - o).b);
        vec3 b = texture2D(bl, v).rgb;
        c += b * bloom * .3 + texture2D(sk, v).rgb * streak * .55 * vec3(1., .62, .42);
        c *= 1.22 * exposure * mix(1., smoothstep(1.15, .15, sqrt(r2)), vig);
        c = mix(c, flash.rgb * 3., flash.a * flash.a);
        float m = max(c.r, max(c.g, c.b)), mm = m < .55 ? m : 1. - exp(-(m - .55) / .45) * .45;   // roll highlights off by brightness, so gold stays gold
        c *= mm / max(m, 1e-4); c = mix(c, vec3(mm), smoothstep(1.6, 9., m) * .7);
        c = enc(clamp(c, 0., 1.)); c = mix(c, c * c * (3. - 2. * c), .42); c = mix(vec3(dot(c, vec3(.3, .59, .11))), c, 1.12); c += lift * (1. - c);
        float g = h(gl_FragCoord.xy + fract(time * 7.13) * 917.) + h(gl_FragCoord.xy * .5 + fract(time * 3.7) * 511.) - 1.;
        float lum = dot(c, vec3(.3, .6, .1));
        c += g * grain * (1. - .6 * lum);
        c *= fade;
        vec4 ovc = texture2D(ov, v);
        float bar = step(abs(v.y - .5), .5 - bars);
        c *= bar;
        c = c * (1. - ovc.a) + ovc.rgb;
        gl_FragColor = vec4(c + (h(gl_FragCoord.xy + time) - .5) / 255., 1.); }`,
    { t: { value: this.acc.texture }, bl: { value: this.up[0].texture }, sk: { value: this.streak[1].texture }, ov: { value: this.otex }, time: { value: 0 }, bloom: { value: .5 }, streak: { value: .3 },
      ca: { value: .012 }, vig: { value: .6 }, grain: { value: .055 }, bars: { value: 0 }, exposure: { value: 1 }, asp: { value: W / H }, flash: { value: new THREE.Vector4() }, fade: { value: 1 }, lift: { value: new THREE.Vector3(.008, .004, .016) } });
  }

  draw(mat, rt) { this.quad.material = mat; this.r.setRenderTarget(rt); this.r.render(this.qs, this.qc); }

  /** shot: { scene, camera, update(t, look), overlay?(ctx, t), floor?, look } ; t is in frames */
  render(shot, frame, samples, scale = 1) {
    const { r, W, H } = this, cam = shot.camera, look = { bloom: .5, streak: .25, ca: W < H ? .007 : .014, vig: .65, grain: .05, bars: 0, exposure: 1, flash: [0, 0, 0, 0], fade: 1, aperture: .03, focus: 8, shutter: .5, samples: 1 };
    const n = Math.max(1, Math.round(samples));
    r.setClearColor(0x000000, 1);
    r.setRenderTarget(this.acc); r.clear();
    const rot = (frame * 2.399963) % 6.28318;
    for (let i = 0; i < n; i++) {
      const order = (i * 7) % n;                       // decorrelate the lens position from the moment in time
      shot.update(frame + look.shutter * ((i + .5) / n - .5), look);
      cam.updateMatrixWorld();
      const rad = Math.sqrt((order + .5) / n) * look.aperture, a = order * 2.399963 + rot;
      const lx = Math.cos(a) * rad, ly = Math.sin(a) * rad, f = (H / 2) / Math.tan(cam.fov * Math.PI / 360);
      const jx = ((i * .7548777) % 1) - .5, jy = ((i * .5698403) % 1) - .5;
      cam.translateX(lx); cam.translateY(ly);
      cam.setViewOffset(W, H, jx - lx * f / look.focus, jy + ly * f / look.focus, W, H);
      cam.updateMatrixWorld();
      if (shot.floor) {
        shot.floor.visible = false; shot.scene.scale.y = -1; shot.scene.updateMatrixWorld();
        r.setRenderTarget(this.mirror); r.clear(); r.render(shot.scene, cam);
        shot.floor.visible = true; shot.scene.scale.y = 1; shot.scene.updateMatrixWorld();
        shot.floor.material.uniforms.refl.value = this.mirror.texture;
        shot.floor.material.uniforms.res.value.set(W, H);
      }
      r.setRenderTarget(this.sub); r.clear(); r.render(shot.scene, cam);
      this.mAdd.uniforms.t.value = this.sub.texture; this.mAdd.uniforms.w.value = 1 / n;
      this.draw(this.mAdd, this.acc);
    }
    const D = this.mDown.uniforms, U = this.mUp.uniforms;
    let src = this.acc;
    this.down.forEach((rt, i) => { D.t.value = src.texture; D.px.value.set(1 / src.width, 1 / src.height); D.cut.value = i ? 0 : 1.0; this.draw(this.mDown, rt); src = rt; });
    for (let i = this.down.length - 2; i >= 0; i--) {
      const s = i === this.down.length - 2 ? this.down[i + 1] : this.up[i + 1];
      U.t.value = s.texture; U.b.value = this.down[i].texture; U.px.value.set(1 / s.width, 1 / s.height); U.k.value = .85; this.draw(this.mUp, this.up[i]);
    }
    const S = this.mStreak.uniforms;
    S.t.value = this.down[2].texture; S.st.value = .004; S.cut.value = .35; this.draw(this.mStreak, this.streak[0]);
    S.t.value = this.streak[0].texture; S.st.value = .03; S.cut.value = 0; this.draw(this.mStreak, this.streak[1]);

    this.octx.setTransform(1, 0, 0, 1, 0, 0); this.octx.clearRect(0, 0, W, H); const q = Math.min(W, H) / 1080; this.octx.scale(q, q);
    shot.overlay?.(this.octx, frame, look);
    this.otex.needsUpdate = true;
    const O = this.mOut.uniforms;
    for (const k of ['bloom', 'streak', 'ca', 'vig', 'grain', 'bars', 'exposure', 'fade']) O[k].value = look[k];
    O.flash.value.fromArray(look.flash); O.time.value = frame / 24;
    this.draw(this.mOut, null);
  }
}
