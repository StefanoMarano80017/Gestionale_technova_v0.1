import { Injectable } from '@angular/core';
import { ActivatedRouteSnapshot, NavigationEnd, Router } from '@angular/router';
import { BehaviorSubject, filter } from 'rxjs';
import { MenuItem } from 'primeng/api';

@Injectable({
  providedIn: 'root',
})
export class BreadcrumbService {
  private readonly _breadcrumbs$ = new BehaviorSubject<MenuItem[]>([]);
  readonly breadcrumbs$ = this._breadcrumbs$.asObservable();

  // Nuovo Observable per gestire la visibilità
  private readonly _isVisible$ = new BehaviorSubject<boolean>(true);
  readonly isVisible$ = this._isVisible$.asObservable();

  private overrides: { [key: string]: string } = {};

  constructor(private router: Router) {
    this.router.events
      .pipe(filter((event) => event instanceof NavigationEnd))
      .subscribe(() => {
        const root = this.router.routerState.snapshot.root;
        
        // 1. Controlla se la rotta attiva ha il flag per nascondere il breadcrumb
        const currentActiveRoute = this.getCurrentRoute(root);
        const hide = currentActiveRoute.data['skipBreadcrumb'] === true;
        this._isVisible$.next(!hide);

        // 2. Calcola i breadcrumb normalmente
        const breadcrumbs: MenuItem[] = [];
        this.addBreadcrumb(root, [], breadcrumbs);
        this._breadcrumbs$.next(breadcrumbs);
      });
  }

  // Funzione di supporto per trovare l'ultima rotta attiva in fondo all'albero
  private getCurrentRoute(route: ActivatedRouteSnapshot): ActivatedRouteSnapshot {
    while (route.firstChild) {
      route = route.firstChild;
    }
    return route;
  }

  setLabel(routeUrl: string, label: string) {
    this.overrides[routeUrl] = label;
    const root = this.router.routerState.snapshot.root;
    const breadcrumbs: MenuItem[] = [];
    this.addBreadcrumb(root, [], breadcrumbs);
    this._breadcrumbs$.next(breadcrumbs);
  }

  private addBreadcrumb(route: ActivatedRouteSnapshot, parentUrl: string[], breadcrumbs: MenuItem[]) {
    if (route) {
      const routeUrl = parentUrl.concat(route.url.map((url) => url.path));
      if (route.data['breadcrumb']) {
        const breadcrumbUrl = '/' + routeUrl.join('/');
        const label = this.overrides[breadcrumbUrl] || route.data['breadcrumb'];
        breadcrumbs.push({ label: label, routerLink: breadcrumbUrl });
      }
      if (route.firstChild) {
        this.addBreadcrumb(route.firstChild, routeUrl, breadcrumbs);
      }
    }
  }
}