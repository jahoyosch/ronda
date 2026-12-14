// Router mínimo: "/" es la portada y "/b/:id" un tablero.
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
