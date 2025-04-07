import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'timeUntilLastEdit'
})
export class TimeUntilLastEditPipe implements PipeTransform {

  transform(value: string, ...args: unknown[]): number {
    const now = new Date().getTime();
    const oneDay = 24 * 60 * 60 * 1000; // hours*minutes*seconds*milliseconds
    const date = new Date(value).getTime();

    return Math.round(Math.abs((now - date) / oneDay));
  }

}
