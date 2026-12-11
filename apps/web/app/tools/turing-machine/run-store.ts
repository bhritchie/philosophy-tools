import { DEFAULT_STEP_LIMIT, type Machine, Run } from "@philosophy-tools/engine-turing-machine";

export interface ConfigurationEntry {
  step: number;
  before: string[];
  state: string;
  after: string[];
}

export type Speed = 1 | 5 | 25 | 200 | "max";
export type StepMode = "row" | "operation";

/** Pause between operations when a compound row is animated. */
export const OP_DELAY_MS = 180;

const LOG_LIMIT = 200;

/**
 * Holds the mutable Run outside React and notifies subscribers, so the page can
 * use useSyncExternalStore and the run loop doesn't re-render per step.
 */
export class RunStore {
  run: Run;
  log: ConfigurationEntry[] = [];
  playing = false;
  speed: Speed = 5;
  mode: StepMode = "row";
  /** Animate the operations of compound rows (off under reduced motion). */
  animate = true;
  notice: string | undefined;
  private version = 0;
  private timer: ReturnType<typeof setInterval> | undefined;
  private opTimer: ReturnType<typeof setInterval> | undefined;
  private playStart = 0;
  private readonly listeners = new Set<() => void>();

  constructor(machine: Machine) {
    this.run = new Run(machine);
    this.log = [this.entry()];
  }

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  getVersion = (): number => this.version;

  load(machine: Machine): void {
    this.stop();
    this.stopOps();
    this.run = new Run(machine);
    this.log = [this.entry()];
    this.notice = undefined;
    this.emit();
  }

  reset(): void {
    this.load(this.run.machine);
  }

  /** True while a compound row is being animated. */
  get animating(): boolean {
    return this.opTimer !== undefined;
  }

  step(): void {
    this.notice = undefined;
    if (this.animating) {
      // A second press finishes the row at once.
      this.stopOps();
      this.run.step();
      this.record();
    } else if (this.mode === "operation") {
      if (this.run.stepOp() && !this.run.midStep) this.record();
    } else {
      const rule = this.run.nextRule();
      const ops = rule ? rule.ops.length - this.run.opsDone : 0;
      if (rule && this.animate && ops > 1) {
        this.run.stepOp();
        this.opTimer = setInterval(() => {
          this.run.stepOp();
          if (!this.run.midStep) {
            this.stopOps();
            this.record();
          }
          this.emit();
        }, OP_DELAY_MS);
      } else if (this.run.step()) this.record();
    }
    this.emit();
  }

  back(): void {
    this.stop();
    this.stopOps();
    this.notice = undefined;
    const wasMid = this.run.midStep;
    if (this.run.back() && !wasMid) {
      while (this.log.length && (this.log[this.log.length - 1] as ConfigurationEntry).step >= this.run.steps) {
        this.log.pop();
      }
      this.record();
    }
    this.emit();
  }

  setMode(mode: StepMode): void {
    this.mode = mode;
    this.stopOps();
    if (mode === "row" && this.run.midStep) {
      this.run.step();
      this.record();
    }
    this.emit();
  }

  setAnimate(animate: boolean): void {
    this.animate = animate;
  }

  toggle(): void {
    if (this.playing) this.stop();
    else this.play();
    this.emit();
  }

  setSpeed(speed: Speed): void {
    this.speed = speed;
    if (this.playing) {
      this.stop();
      this.play();
    }
    this.emit();
  }

  dispose(): void {
    this.stop();
    this.stopOps();
  }

  private play(): void {
    this.stopOps();
    if (this.run.midStep) {
      this.run.step();
      this.record();
    }
    if (!this.run.running) return;
    this.playing = true;
    this.notice = undefined;
    this.playStart = this.run.steps;
    const fast = this.speed === "max" || this.speed >= 50;
    const interval = fast ? 16 : 1000 / (this.speed as number);
    const perTick = this.speed === "max" ? 5000 : fast ? Math.ceil((this.speed as number) / 60) : 1;
    this.timer = setInterval(() => {
      const everyStep = perTick <= 5;
      for (let i = 0; i < perTick; i++) {
        if (!this.run.step()) break;
        if (everyStep) this.record();
        if (this.run.steps - this.playStart >= DEFAULT_STEP_LIMIT) {
          this.notice = `Stopped after ${DEFAULT_STEP_LIMIT.toLocaleString("en")} steps; the machine may not halt.`;
          break;
        }
      }
      if (!everyStep) this.record();
      if (!this.run.running || this.notice) this.stop();
      this.emit();
    }, interval);
  }

  private stop(): void {
    if (this.timer !== undefined) clearInterval(this.timer);
    this.timer = undefined;
    this.playing = false;
  }

  private stopOps(): void {
    if (this.opTimer !== undefined) clearInterval(this.opTimer);
    this.opTimer = undefined;
  }

  private entry(): ConfigurationEntry {
    return { step: this.run.steps, ...this.run.completeConfiguration() };
  }

  private record(): void {
    this.log.push(this.entry());
    if (this.log.length > LOG_LIMIT) this.log.shift();
  }

  private emit(): void {
    this.version++;
    for (const l of this.listeners) l();
  }
}
