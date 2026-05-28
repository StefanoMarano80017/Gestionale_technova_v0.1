import { Component } from '@angular/core';
import { List } from '../list/list';  

@Component({
  selector: 'app-card',
  imports: [List],
  templateUrl: './card.html',
  styleUrl: './card.css',
})
export class Card {
  title = 'Card Title';
}
