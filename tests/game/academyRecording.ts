// Fixed keyboard pulses from the starting grid. The replay never reads the vehicle pose to steer.
function digitalAxis(rise: number, fall: number) {
  let value = 0,
    error = 0;
  return (target: number) => {
    const high = Math.min(1, value + rise),
      low = Math.max(0, value - fall);
    const pressed =
      target > 0 && (target === 1 || error + (high + low) / 2 < target);
    value = pressed ? high : low;
    error = target === 0 || target === 1 ? 0 : error + value - target;
    return pressed;
  };
}
export function* academyRecording() {
  const gas = digitalAxis(1 / 15, 1 / 7.2);
  const right = digitalAxis(1 / 15, 1 / 12);
  function* block(ticks: number, throttle: number, steering: number) {
    for (let i = 0; i < ticks; i++)
      yield {
        forward: gas(throttle),
        right: right(steering),
        left: false,
        reverse: false,
      };
  }
  yield* block(88, 1, 0);
  yield* block(458, 0.02423, 0);
  for (let corner = 0; corner < 8; corner++) {
    yield* block(330, 0.040404, 0.242779);
    yield* block(corner % 2 === 0 ? 420 : 900, 0.02423, 0);
  }
}
