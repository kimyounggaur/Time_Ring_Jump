export class InputRouter {
  private removeListeners: Array<() => void> = [];

  bind(onJump: () => void) {
    this.unbind();
    const keyHandler = (event: KeyboardEvent) => {
      if (event.repeat) return;
      if (event.code === "Space" || event.code === "Enter") {
        event.preventDefault();
        onJump();
      }
    };

    window.addEventListener("keydown", keyHandler);
    this.removeListeners.push(() => window.removeEventListener("keydown", keyHandler));
  }

  unbind() {
    this.removeListeners.forEach((remove) => remove());
    this.removeListeners = [];
  }
}
