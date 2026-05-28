import { Component, OnInit  } from '@angular/core';
import { TabsModule } from 'primeng/tabs';
import { ChipModule } from 'primeng/chip';
import { ButtonModule } from 'primeng/button';

@Component({
    templateUrl: './tab-bar.html',
    standalone: true,
    selector: 'app-tab-bar',
    imports: [TabsModule, ChipModule, ButtonModule]
})
export class TabBar implements OnInit{
    scrollableTabs: any[] | undefined;

    ngOnInit() {
        this.scrollableTabs = [
            { title: 'Tab 1', value: '0', content: 'Tab 1 Content' },
            { title: 'Tab 2', value: '1', content: 'Tab 2 Content' },
            { title: 'Tab 3', value: '2', content: 'Tab 3 Content' }
        ];
  }
}