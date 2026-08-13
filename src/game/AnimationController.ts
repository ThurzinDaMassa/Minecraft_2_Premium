// Pose state machine + linear blend for character models.
// Frame-rate independent — pass dt from useFrame.
import * as THREE from "three";
import type { PlayerModelHandle } from "./PlayerModel";

export type AnimState =
  | "idle"
  | "walk"
  | "run"
  | "jump"
  | "fall"
  | "mine"
  | "attack"
  | "eat"
  | "fly"
  | "die";

type Pose = {
  armLx: number;
  armLz: number;
  armRx: number;
  armRz: number;
  legLx: number;
  legRx: number;
  bodyTilt: number;
  bodyY: number;
  headPitch: number;
  headYaw: number;
};

const ZERO: Pose = {
  armLx: 0,
  armLz: 0,
  armRx: 0,
  armRz: 0,
  legLx: 0,
  legRx: 0,
  bodyTilt: 0,
  bodyY: 0,
  headPitch: 0,
  headYaw: 0,
};

export type AnimInput = {
  state: AnimState;
  /** continuous walk-cycle phase (radians) */
  phase: number;
  /** -1..1 for camera pitch */
  pitch: number;
  /** swing intensity 0..1 (used for mine/attack) */
  swing: number;
};

export class AnimationController {
  private pose: Pose = { ...ZERO };
  private target: Pose = { ...ZERO };

  /** Update with dt and current high-level input, then write to model bones. */
  apply(model: PlayerModelHandle, input: AnimInput, dt: number) {
    this.computeTarget(input);
    const k = Math.min(1, dt * 12); // smooth blend
    for (const key of Object.keys(this.target) as (keyof Pose)[]) {
      this.pose[key] = THREE.MathUtils.lerp(this.pose[key], this.target[key], k);
    }
    this.writeBones(model);
  }

  private computeTarget(i: AnimInput) {
    const t = i.phase;
    const T = this.target;
    // reset
    Object.assign(T, ZERO);
    T.headPitch = THREE.MathUtils.clamp(i.pitch * 0.6, -1.0, 1.0);

    switch (i.state) {
      case "idle": {
        const sway = Math.sin(t * 0.6) * 0.05;
        T.armLz = sway;
        T.armRz = -sway;
        T.bodyY = Math.sin(t * 0.6) * 0.015;
        break;
      }
      case "walk": {
        const s = Math.sin(t) * 0.9;
        T.legLx = s;
        T.legRx = -s;
        T.armLx = -s * 0.8;
        T.armRx = s * 0.8;
        T.bodyY = Math.abs(Math.sin(t * 2)) * 0.05;
        break;
      }
      case "run": {
        const s = Math.sin(t) * 1.4;
        T.legLx = s;
        T.legRx = -s;
        T.armLx = -s * 1.0;
        T.armRx = s * 1.0;
        T.bodyY = Math.abs(Math.sin(t * 2)) * 0.08;
        T.bodyTilt = 0.18; // lean forward
        break;
      }
      case "jump": {
        T.legLx = -0.4;
        T.legRx = -0.2;
        T.armLx = -1.2;
        T.armRx = -1.2;
        break;
      }
      case "fall": {
        T.legLx = 0.25;
        T.legRx = -0.25;
        T.armLx = -1.8;
        T.armRx = -1.8;
        break;
      }
      case "mine":
      case "attack": {
        const s = Math.sin(t * 4) * 0.5 + 0.5; // 0..1
        T.armRx = -1.4 - s * 0.6 * Math.max(i.swing, 0.4);
        T.armRz = -0.2;
        T.armLx = -0.1;
        break;
      }
      case "eat": {
        T.armRx = -1.6;
        T.armRz = -0.4;
        T.headPitch += -0.15;
        break;
      }
      case "fly": {
        T.armLx = -1.4;
        T.armRx = -1.4;
        T.armLz = -0.3;
        T.armRz = 0.3;
        T.legLx = 0.15;
        T.legRx = -0.15;
        T.bodyTilt = -0.4; // body horizontal-ish
        break;
      }
      case "die": {
        T.bodyTilt = Math.PI / 2 - 0.1;
        break;
      }
    }
  }

  private writeBones(m: PlayerModelHandle) {
    if (m.armL) {
      m.armL.rotation.x = this.pose.armLx;
      m.armL.rotation.z = this.pose.armLz;
    }
    if (m.armR) {
      m.armR.rotation.x = this.pose.armRx;
      m.armR.rotation.z = this.pose.armRz;
    }
    if (m.legL) m.legL.rotation.x = this.pose.legLx;
    if (m.legR) m.legR.rotation.x = this.pose.legRx;
    if (m.body) {
      m.body.rotation.x = this.pose.bodyTilt;
      m.body.position.y = 1.2 + this.pose.bodyY;
    }
    if (m.head) {
      m.head.rotation.x = this.pose.headPitch;
      m.head.rotation.y = this.pose.headYaw;
    }
  }
}
