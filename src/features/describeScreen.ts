/**
 * What an iPhone or iPad says about a copy opened from its icon, for finding out why its top edge is blurred. Nothing
 * anywhere else. No test browser draws that blur, so only a real device can answer.
 */
export function describeScreen(): string {
  if (!('standalone' in navigator) || navigator.standalone !== true) return '';
  const mode = ['fullscreen', 'standalone', 'minimal-ui', 'browser'].find((name) => matchMedia(`(display-mode: ${name})`).matches) ?? 'unknown';
  const ruler = document.createElement('div');
  ruler.style.cssText = 'position:fixed;visibility:hidden;height:env(safe-area-inset-top)';
  document.body.append(ruler);
  const inset = ruler.offsetHeight;
  ruler.remove();
  const strip = document.querySelector<HTMLElement>('.top-edge')?.offsetHeight ?? 0;
  return `Screen: ${mode}, strip ${strip}, top ${inset}, ${innerWidth} × ${innerHeight} of ${screen.width} × ${screen.height}`;
}
