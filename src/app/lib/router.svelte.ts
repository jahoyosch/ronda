// Router mínimo: "/" es la portada, "/b/:id" un tablero y "/terminos" y "/privacidad" las páginas legales.
class Router {
  path = $state(location.pathname);

  go(url: string) {
    history.pushState(null, '', url);
    this.path = location.pathname;
    window.scrollTo(0, 0);
  }
}

export const router = new Router();
window.addEventListener('popstate', () => (router.path = location.pathname));

/** onclick para enlaces internos: navega sin recargar, pero respeta Ctrl/Cmd+clic y abrir en otra pestaña. */
export function navigate(e: MouseEvent) {
  const a = e.currentTarget as HTMLAnchorElement;
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  router.go(a.getAttribute('href') ?? '/');
}
