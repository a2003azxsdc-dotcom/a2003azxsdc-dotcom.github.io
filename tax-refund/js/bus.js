let redrawFn = async () => {};

export function setRedraw(fn) {
  redrawFn = fn;
}

export function redraw() {
  return redrawFn();
}
