import { TimeUntilLastEditPipe } from './time-until-last-edit.pipe';

describe('TimeUntilLastEditPipe', () => {
  it('create an instance', () => {
    const pipe = new TimeUntilLastEditPipe();
    expect(pipe).toBeTruthy();
  });
});
