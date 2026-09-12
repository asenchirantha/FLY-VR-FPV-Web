import * as THREE from 'three';
import { ColorGrade } from '../../types';

export class MotionBlurPass {
  private renderer: THREE.WebGLRenderer;
  private renderTarget: THREE.WebGLRenderTarget;
  private postScene: THREE.Scene;
  private postCamera: THREE.OrthographicCamera;
  private quad: THREE.Mesh;
  private material: THREE.ShaderMaterial;

  constructor(renderer: THREE.WebGLRenderer, width: number, height: number) {
    this.renderer = renderer;

    this.renderTarget = new THREE.WebGLRenderTarget(width, height, {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
      type: THREE.UnsignedByteType,
    });

    this.postScene = new THREE.Scene();
    this.postCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    const vertexShader = `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position.xy, 0.0, 1.0);
      }
    `;

    const fragmentShader = `
      uniform sampler2D tDiffuse;
      uniform vec2 uResolution;
      uniform vec3 uLinearVel; // Camera relative velocity
      uniform vec3 uAngularVel; // Yaw, Pitch, Roll rates
      uniform float uBlurIntensity; // 180 deg shutter simulation
      uniform int uColorGrade; // 0=vivid, 1=teal-orange, 2=golden, 3=neutral
      varying vec2 vUv;

      // Color grading transforms
      vec3 applyColorGrade(vec3 color) {
        if (uColorGrade == 1) {
          // Cinematic Teal & Orange (Hollywood action/drone look)
          vec3 shadows = vec3(0.05, 0.22, 0.30);
          vec3 highlights = vec3(1.08, 0.88, 0.65);
          float lum = dot(color, vec3(0.299, 0.587, 0.114));
          vec3 graded = mix(shadows, highlights, lum);
          return mix(color, graded * color * 1.3, 0.45);
        } else if (uColorGrade == 2) {
          // Golden Hour Sri Lanka Warmth
          color.r *= 1.14;
          color.g *= 1.04;
          color.b *= 0.88;
          return color;
        } else if (uColorGrade == 3) {
          // Neutral Kodak 2383 Print Film
          float lum = dot(color, vec3(0.299, 0.587, 0.114));
          color = mix(vec3(lum), color, 1.12);
          color = pow(color, vec3(1.08));
          return color;
        }
        // Vivid default
        return pow(color, vec3(0.96));
      }

      void main() {
        vec2 p = vUv - 0.5;
        p.x *= (uResolution.x / uResolution.y);

        // 1. Radial forward velocity expansion:
        // Moving fast forward expands outwards from the center (focus point)
        vec2 radialVec = (vUv - 0.5) * (uLinearVel.z * 0.00042);

        // 2. Angular motion: Yaw (X screen shift), Pitch (Y screen shift)
        vec2 panVec = vec2(-uAngularVel.y, uAngularVel.x) * 0.008;

        // 3. Roll motion: vortex rotation around screen center
        vec2 rollVec = vec2(-p.y, p.x) * (uAngularVel.z * 0.006);

        // Combined pixel motion blur vector
        vec2 motionVector = (radialVec + panVec + rollVec) * uBlurIntensity;

        // Clamp maximum blur vector length to avoid ghosting artifacts
        float maxBlur = 0.055;
        float len = length(motionVector);
        if (len > maxBlur) {
          motionVector = (motionVector / len) * maxBlur;
        }

        // If blur is disabled or negligible
        if (len < 0.0002 || uBlurIntensity <= 0.01) {
          vec4 c = texture2D(tDiffuse, vUv);
          gl_FragColor = vec4(applyColorGrade(c.rgb), 1.0);
          return;
        }

        // 14-sample Gaussian directional blur with subtle chromatic aberration
        vec4 accum = vec4(0.0);
        float totalWeight = 0.0;
        const int SAMPLES = 14;

        for (int i = 0; i < SAMPLES; i++) {
          float t = (float(i) / float(SAMPLES - 1)) - 0.5; // -0.5 to +0.5
          float weight = exp(-t * t * 7.0); // Gaussian distribution

          vec2 offset = motionVector * t;

          // Subtle lens chromatic dispersion along motion vector
          vec2 rOffset = offset * 1.025;
          vec2 bOffset = offset * 0.975;

          float r = texture2D(tDiffuse, vUv + rOffset).r;
          float g = texture2D(tDiffuse, vUv + offset).g;
          float b = texture2D(tDiffuse, vUv + bOffset).b;

          accum += vec4(r, g, b, 1.0) * weight;
          totalWeight += weight;
        }

        vec3 finalColor = (accum.rgb / totalWeight);

        // Subtle optical vignette (typical of wide FPV lenses)
        float vignette = 1.0 - smoothstep(0.55, 1.25, length(p));
        finalColor *= mix(0.85, 1.0, vignette);

        gl_FragColor = vec4(applyColorGrade(finalColor), 1.0);
      }
    `;

    this.material = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: {
        tDiffuse: { value: this.renderTarget.texture },
        uResolution: { value: new THREE.Vector2(width, height) },
        uLinearVel: { value: new THREE.Vector3() },
        uAngularVel: { value: new THREE.Vector3() },
        uBlurIntensity: { value: 1.0 },
        uColorGrade: { value: 0 },
      },
      depthWrite: false,
      depthTest: false,
    });

    const quadGeo = new THREE.PlaneGeometry(2, 2);
    this.quad = new THREE.Mesh(quadGeo, this.material);
    this.postScene.add(this.quad);
  }

  public setSize(width: number, height: number) {
    this.renderTarget.setSize(width, height);
    this.material.uniforms.uResolution.value.set(width, height);
  }

  public render(
    scene: THREE.Scene,
    camera: THREE.Camera,
    linearVelocity: THREE.Vector3,
    angularVelocity: THREE.Vector3,
    blurIntensity: number,
    colorGrade: ColorGrade
  ) {
    // 1. Render main 3D world scene into render target
    this.renderer.setRenderTarget(this.renderTarget);
    this.renderer.render(scene, camera);

    // 2. Transform world velocity to camera local space
    const camLocalVel = linearVelocity.clone().applyQuaternion(camera.quaternion.clone().invert());

    // 3. Update post-processing uniforms
    this.material.uniforms.tDiffuse.value = this.renderTarget.texture;
    this.material.uniforms.uLinearVel.value.copy(camLocalVel);
    this.material.uniforms.uAngularVel.value.copy(angularVelocity);
    this.material.uniforms.uBlurIntensity.value = blurIntensity;

    let gradeId = 0;
    if (colorGrade === 'cinematic_teal') gradeId = 1;
    else if (colorGrade === 'golden_amber') gradeId = 2;
    else if (colorGrade === 'neutral_film') gradeId = 3;
    this.material.uniforms.uColorGrade.value = gradeId;

    // 4. Render motion blur quad to screen canvas
    this.renderer.setRenderTarget(null);
    this.renderer.render(this.postScene, this.postCamera);
  }

  public dispose() {
    this.renderTarget.dispose();
    this.material.dispose();
    this.quad.geometry.dispose();
  }
}
