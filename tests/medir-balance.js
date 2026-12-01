/** Imprime la oleada media de los bots: node tests/medir-balance.js */
import { medir } from './bots.js';

console.log(JSON.stringify(medir(), null, 2));
