import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { MessageService } from 'primeng/api';
import { providePrimeNG } from 'primeng/config';
import { definePreset } from '@primeuix/themes';
import Aura from '@primeuix/themes/Aura';
import { routes } from './app.routes';

// Importa la localizzazione italiana
import localeIt from '@angular/common/locales/it';
import { registerLocaleData } from '@angular/common';
registerLocaleData(localeIt);

const baseTabs = {
  tab: {
    activeBackground: '{surface.200}',
    activeBorderColor: '{surface.400}',
    borderColor: '{surface.300}',
    hoverBackground: '{surface.100}',
    hoverBorderColor: '{surface.400}',
  },
  tablist: {
    borderWidth: '0 0 1px 0',
  },
};

const MyPreset = definePreset(Aura, {
  semantic: {
    colorScheme: {
      light: {
        surface: {
          highlight: '{surface.400}', // più scuro rispetto a background
          panel: '{neutral.50}',
          subpanel: '{neutral.100}',
          hover: '{neutral.100}',
          subtlehover: '{neutral.200}',
          border: '{neutral.400}',
        },
        primary: {
          50: '{indigo.50}',
          100: '{indigo.100}',
          200: '{indigo.200}',
          300: '{indigo.300}',
          400: '{indigo.400}',
          500: '{indigo.500}',
          600: '{indigo.600}',
          700: '{indigo.700}',
          800: '{indigo.800}',
          900: '{indigo.900}',
          950: '{indigo.950}',
        },
      },
      dark: {
        surface: {
          highlight: '{surface.600}', // più chiaro rispetto a background dark
          panel: '{surface.950}',
          subpanel: '{surface.900}',
          hover: '{surface.900}',
          subtlehover: '{surface.700}',
          border: '{surface.700}',
        },
        primary: {
          50: '{indigo.50}',
          100: '{indigo.100}',
          200: '{indigo.200}',
          300: '{indigo.300}',
          400: '{indigo.400}',
          500: '{indigo.500}',
          600: '{indigo.600}',
          700: '{indigo.700}',
          800: '{indigo.800}',
          900: '{indigo.900}',
          950: '{indigo.950}',
        },
      },
    },
  },
  components: {
    root: {
      colorScheme: {
        light: {
          background: '{surface.0}',
        },
        dark: {
          background: '{surface.100}',
        },
      },
    },

    tabs: {
      colorScheme: {
        light: {
          tab: {
            ...baseTabs.tab,
            background: '{surface.0}',
            color: '{surface.900}',
          },
          tablist: {
            ...baseTabs.tablist,
            background: '{surface.50}',
            borderColor: '{surface.200}',
          },
          tabpanel: {
            background: '{surface.0}',
          },
          activeBar: {
            height: '2px',
            background: '{primary.500}',
          },
        },

        dark: {
          tab: {
            background: '{surface.950}',
            activeBackground: '{surface.800}',
            color: '{surface.100}',
            borderColor: '{surface.200}',

            hoverBackground: '{surface.800}',
            hoverBorderColor: '{surface.100}',
            activeBorderColor: '{surface.100}',
          },

          tablist: {
            background: '{surface.900}',
            borderColor: '{surface.200}',
            borderWidth: '0 0 1px 0',
          },

          tabpanel: {
            background: '{surface.950}',
          },

          activeBar: {
            height: '0px',
            background: '{surface.900}',
          },
        },
      },
    },

    tree: {
      colorScheme: {
        light: {
          root: {
            background: '{surface.0}',
          },
        },
        dark: {
          root: {
            background: '{surface.950}',
          },
        },
      },
    },

    breadcrumb: {
      colorScheme: {
        light: {
          root: {
            background: '{surface-panel}',
          },
        },
        dark: {
          root: {
            background: '{surface-panel}',
          },
        },
      },
    },

    tooltip: {
      colorScheme: {
        light: {
          root: {
            background: '{surface.panel}',
          },
        },
        dark: {
          root: {
            background: '{surface.panel}',
          },
        },
      },
    },
  },
});

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    // `withComponentInputBinding`: i parametri/data di rotta arrivano ai componenti
    // di pagina come `input()`, abilitando l'inizializzazione dello stato da URL.
    provideRouter(routes, withComponentInputBinding()),
    // Toast globale per le notifiche (vedi `NotificationService`).
    MessageService,
    providePrimeNG({
      theme: {
        preset: MyPreset,
        options: {
          darkModeSelector: '.app-dark',
        },
      },
      // OPZIONALE MA CONSIGLIATO: Converte anche i testi interni di PrimeNG (es. nei calendari o overlay)
      translation: {
        dayNames: ['Domenica', 'Lunedì', 'Martedì', 'Mercoledì', 'Giovedì', 'Venerdì', 'Sabato'],
        dayNamesShort: ['Dom', 'Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab'],
        dayNamesMin: ['Do', 'Lu', 'Ma', 'Me', 'Gi', 'Ve', 'Sa'],
        monthNames: [
          'Gennaio',
          'Febbraio',
          'Marzo',
          'Aprile',
          'Maggio',
          'Giugno',
          'Luglio',
          'Agosto',
          'Settembre',
          'Ottobre',
          'Novembre',
          'Dicembre',
        ],
        monthNamesShort: [
          'Gen',
          'Feb',
          'Mar',
          'Apr',
          'Mag',
          'Giu',
          'Lug',
          'Ago',
          'Set',
          'Ott',
          'Nov',
          'Dic',
        ],
        today: 'Oggi',
        clear: 'Svuota',
      },
    }),

    // CORRETTO: Adesso passiamo il token corretto LOCALE_ID a cui associamo la stringa 'it-IT'
    { provide: localeIt, useValue: 'it-IT' },
  ],
};
