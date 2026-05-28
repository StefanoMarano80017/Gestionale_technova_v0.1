import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter }  from '@angular/router';
import { providePrimeNG } from 'primeng/config';
import { definePreset }   from '@primeuix/themes';
import Material           from '@primeuix/themes/Material';
import { routes }         from './app.routes';

// Importa la localizzazione italiana
import localeIt from '@angular/common/locales/it';
import { registerLocaleData } from '@angular/common';
registerLocaleData(localeIt);

const MyPreset = definePreset(Material, {
    components: {
        root: {
          colorScheme: {
            light: {
               
            },  
            dark: {
              background: '{surface.100}',
            }
          }
        },
        tabs: {
          colorScheme: {
            light: {
               
            },
            dark: {
              tab:{
                background:         '{grey.950}',
                activeBackground:   '{surface.800}',
                color:              '{grey.100}',
                borderColor:        '{grey.100}',
                // HOVER
                hoverBackground:    '{surface.800}',
                hoverBorderColor:   '{grey.100}',
                // ACTIVE
                activeBorderColor:  '{grey.100}',
              },
              activeBar:{
                height: '0px',
                background: '{grey.950}'
              },
              tablist: {
                background:   '{grey.900}',
                borderColor:  '{grey.100}',
                borderWidth:  '0 0 1px 0',
              },
              tabpanel: {
                background: '{grey.950}',
              }
            }
          }
        },
        tree: {
          colorScheme: {
            light: {
               
            },
            dark: {
              root: {
                background: '{grey.950}',
              }
            }
          }
        }
    }
});


export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    providePrimeNG({
      theme: {
          preset: MyPreset
      },
      // OPZIONALE MA CONSIGLIATO: Converte anche i testi interni di PrimeNG (es. nei calendari o overlay)
      translation: {
        dayNames:         ["Domenica", "Lunedì", "Martedì", "Mercoledì", "Giovedì", "Venerdì", "Sabato"],
        dayNamesShort:    ["Dom", "Lun", "Mar", "Mer", "Gio", "Ven", "Sab"],
        dayNamesMin:      ["Do","Lu","Ma","Me","Gi","Ve","Sa"],
        monthNames:       ["Gennaio","Febbraio","Marzo","Aprile","Maggio","Giugno","Luglio","Agosto","Settembre","Ottobre","Novembre","Dicembre"],
        monthNamesShort:  ["Gen", "Feb", "Mar", "Apr", "Mag", "Giu","Lug", "Ago", "Set", "Ott", "Nov", "Dic"],
        today: 'Oggi',
        clear: 'Svuota'
      }
    }),
    
    // CORRETTO: Adesso passiamo il token corretto LOCALE_ID a cui associamo la stringa 'it-IT'
    { provide: localeIt, useValue: 'it-IT' }
  ]
};