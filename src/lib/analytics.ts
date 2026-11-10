const events: string[] = [];

export function track(name: string) {
  events.push(name);
}

export function trackedEvents() {
  return events.slice();
}
