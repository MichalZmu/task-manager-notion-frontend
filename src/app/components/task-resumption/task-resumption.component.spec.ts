import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ConfirmationService } from 'primeng/api';
import { TaskResumptionComponent } from './task-resumption.component';
import { TaskResumptionStore } from '../../services/task-resumption.store';
import { AiReadResponse, AiSettings } from '../../models/ai-resumption.model';
import { APP_ROUTE_PREFIX } from '../../config/app-route-prefix';

const sample: AiReadResponse = {
  freshness: 'current',
  checkedAt: null,
  generating: false,
  result: {
    schemaVersion: 1,
    summaryId: 'summary',
    generatedAt: '2026-12-11T12:00:00Z',
    model: 'test',
    promptVersion: '1',
    selectorVersion: '1',
    facts: [
      {
        text: 'Skończono pierwszy etap.',
        sourceRefs: [{ type: 'entry', entryId: 'entry' }, { type: 'task' }],
      },
    ],
    openItems: [{ text: 'Do sprawdzenia wynik.', sourceRefs: [{ type: 'task' }] }],
    nextStep: {
      text: 'Uruchom próbę i sprawdź wynik.',
      sourceRefs: [{ type: 'entry', entryId: 'entry' }],
    },
    limitations: ['Tylko ostatnie wpisy.'],
    coverage: {
      selectedCount: 1,
      totalCount: 3,
      fromDate: '2026-12-10',
      toDate: '2026-12-11',
      truncated: true,
    },
  },
};
describe('Task resumption card', () => {
  let fixture: ComponentFixture<TaskResumptionComponent>, store: ReturnType<typeof fakeStore>;
  function fakeStore() {
    return {
      settings: signal<AiSettings | null>(null),
      response: signal<AiReadResponse | null>(null),
      loading: signal(false),
      pending: signal(false),
      unavailable: signal(false),
      error: signal(''),
      source: signal<{ title: string; text: string } | null>(null),
      sourceLoading: signal(false),
      sourceError: signal(''),
      select: jasmine.createSpy('select'),
      load: jasmine.createSpy('load'),
      generate: jasmine.createSpy('generate'),
      remove: jasmine.createSpy('remove'),
      openSource: jasmine.createSpy('openSource'),
      closeSource: jasmine.createSpy('closeSource'),
    };
  }
  async function render() {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }
  async function setup(prefix = '') {
    store = fakeStore();
    store.closeSource.and.callFake(() => {
      store.source.set(null);
      store.sourceLoading.set(false);
      store.sourceError.set('');
    });
    TestBed.configureTestingModule({
      imports: [TaskResumptionComponent],
      providers: [provideRouter([]), { provide: APP_ROUTE_PREFIX, useValue: prefix }],
    });
    TestBed.overrideComponent(TaskResumptionComponent, {
      set: { providers: [{ provide: TaskResumptionStore, useValue: store }, ConfirmationService] },
    });
    await TestBed.compileComponents();
    fixture = TestBed.createComponent(TaskResumptionComponent);
    fixture.componentRef.setInput('taskId', 'task');
    await render();
  }
  function button(label: string) {
    return (
      Array.from(fixture.nativeElement.querySelectorAll('button')) as HTMLButtonElement[]
    ).find((element) => element.textContent?.trim() === label)!;
  }
  it('loads by task/revision and renders no-result, loading, disabled and permission/error states', async () => {
    await setup();
    expect(store.select).toHaveBeenCalledWith('task', 0);
    expect(button('Pomóż mi wrócić').disabled).toBeTrue();
    store.settings.set({ configured: false, updatedAt: null, generationEnabled: false });
    await render();
    expect(fixture.nativeElement.querySelector('a').getAttribute('href')).toBe('/settings');
    store.loading.set(true);
    await render();
    expect(fixture.nativeElement.textContent).toContain('Wczytywanie');
    store.loading.set(false);
    store.settings.set({ configured: true, updatedAt: null, generationEnabled: true });
    await render();
    button('Pomóż mi wrócić').click();
    expect(store.generate).toHaveBeenCalled();
    button('Odśwież analizę').click();
    expect(store.load).toHaveBeenCalled();
    store.pending.set(true);
    await render();
    expect(fixture.nativeElement.textContent).toContain('Przygotowuję');
    store.pending.set(false);
    store.error.set('Zadanie niedostępne');
    store.unavailable.set(true);
    await render();
    expect(fixture.nativeElement.querySelector('[role="alert"]').textContent).toContain(
      'Zadanie niedostępne',
    );
    expect(button('Pomóż mi wrócić')).toBeUndefined();
    fixture.componentRef.setInput('revision', 1);
    await render();
    expect(store.select).toHaveBeenCalledWith('task', 1);
  });
  it('distinguishes facts, sources and suggestions, confirms deletion and restores focus after a source', async () => {
    await setup();
    store.response.set(sample);
    store.settings.set({ configured: true, updatedAt: null, generationEnabled: true });
    await render();
    expect(fixture.nativeElement.textContent).toContain('Skończono pierwszy etap.');
    expect(fixture.nativeElement.textContent).toContain('Proponowany następny krok');
    expect(fixture.nativeElement.textContent).toContain('wybrane ostatnie wpisy');
    expect(fixture.componentInstance.timestamp('2026-12-11T12:00:00Z')).toContain('13:00');
    store.openSource.and.callFake(() => store.sourceLoading.set(true));
    const trigger = button('Zobacz wpis');
    trigger.click();
    await render();
    expect(store.openSource).toHaveBeenCalledWith({ type: 'entry', entryId: 'entry' });
    const pane = fixture.nativeElement.querySelector('[data-ai-source]');
    expect(document.activeElement).toBe(pane);
    store.sourceLoading.set(false);
    store.source.set({ title: 'Źródło', text: '<script>bez wykonania</script>' });
    await render();
    expect(pane.textContent).toContain('<script>');
    expect(pane.querySelector('script')).toBeNull();
    button('Zamknij źródło').click();
    await render();
    expect(document.activeElement).toBe(trigger);
    store.openSource.and.stub();
    fixture.componentInstance.openSource(new Event('click'), { type: 'task' });
    await render();
    fixture.componentInstance.closeSource();
    const confirmation = spyOn(fixture.debugElement.injector.get(ConfirmationService), 'confirm');
    const remove = button('Usuń podsumowanie'),
      event = new Event('click');
    remove.dispatchEvent(event);
    expect(store.remove).not.toHaveBeenCalled();
    confirmation.calls.mostRecent().args[0].accept?.();
    expect(store.remove).toHaveBeenCalled();
    fixture.componentInstance.confirmRemove(event);
    expect(confirmation.calls.mostRecent().args[0].target).toBe(remove);
    fixture.componentInstance.confirmRemove(new Event('click'));
    expect(confirmation.calls.mostRecent().args[0].target).toBeUndefined();
  });
  it('shows incomplete knowledge, stale/unknown results, source errors and an explicit static-demo label', async () => {
    await setup('/demo');
    const result = {
      ...sample.result!,
      facts: [],
      openItems: [],
      nextStep: null,
      coverage: { ...sample.result!.coverage, truncated: false, totalCount: 0 },
    };
    store.response.set({ ...sample, result, freshness: 'stale' });
    await render();
    expect(fixture.nativeElement.textContent).toContain('Przykład demonstracyjny');
    expect(fixture.nativeElement.textContent).toContain('Nieaktualne');
    expect(fixture.nativeElement.textContent).toContain('Za mało informacji');
    expect(fixture.nativeElement.textContent).toContain('Nie oznacza to braku dalszej pracy');
    store.response.set({ ...sample, result, freshness: 'unknown', generating: true });
    store.sourceError.set('Brak źródła');
    await render();
    expect(fixture.nativeElement.textContent).toContain('potwierdzić aktualności');
    expect(fixture.nativeElement.textContent).toContain('Brak źródła');
    store.sourceError.set('');
    store.source.set({ title: 'Opis', text: '' });
    await render();
    expect(fixture.nativeElement.textContent).toContain('Brak dodatkowego opisu');
  });
});
