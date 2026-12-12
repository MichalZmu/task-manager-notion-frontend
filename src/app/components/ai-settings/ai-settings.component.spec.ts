import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ConfirmationService } from 'primeng/api';
import { AiSettingsComponent } from './ai-settings.component';
import { AiSettingsStore } from '../../services/ai-settings.store';
import { AiSettings } from '../../models/ai-resumption.model';
import { APP_ROUTE_PREFIX } from '../../config/app-route-prefix';

describe('OpenAI settings UI', () => {
  let fixture: ComponentFixture<AiSettingsComponent>;
  let store: ReturnType<typeof fakeStore>;
  function fakeStore() {
    return {
      settings: signal<AiSettings | null>(null),
      keyDraft: signal(''),
      loading: signal(false),
      pending: signal(false),
      unavailable: signal(false),
      error: signal(''),
      notice: signal(''),
      load: jasmine.createSpy('load'),
      save: jasmine.createSpy('save'),
      remove: jasmine.createSpy('remove'),
    };
  }
  async function setup(prefix = '') {
    store = fakeStore();
    TestBed.configureTestingModule({
      imports: [AiSettingsComponent],
      providers: [{ provide: APP_ROUTE_PREFIX, useValue: prefix }],
    });
    TestBed.overrideComponent(AiSettingsComponent, {
      set: { providers: [{ provide: AiSettingsStore, useValue: store }, ConfirmationService] },
    });
    await TestBed.compileComponents();
    fixture = TestBed.createComponent(AiSettingsComponent);
    fixture.detectChanges();
    await fixture.whenStable();
  }
  it('explains costs/data transfer, masks a new key and uses the existing form and action primitives', async () => {
    await setup();
    expect(store.load).toHaveBeenCalled();
    const input = fixture.nativeElement.querySelector('#openai-api-key') as HTMLInputElement;
    expect(input.type).toBe('password');
    expect(input.labels?.[0].textContent).toContain('Nowy klucz');
    expect(input.value).toBe('');
    expect(fixture.nativeElement.textContent).toContain('naliczyć koszt');
    const submit = fixture.nativeElement.querySelector(
      'button[type="submit"]',
    ) as HTMLButtonElement;
    expect(submit.disabled).toBeTrue();
    input.value = 'unit-key-1234567890';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(store.keyDraft()).toBe('unit-key-1234567890');
    expect(submit.disabled).toBeFalse();
    fixture.nativeElement
      .querySelector('form')
      .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    expect(store.save).toHaveBeenCalled();
    store.loading.set(true);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(input.disabled).toBeTrue();
    expect(fixture.nativeElement.textContent).toContain('Wczytywanie');
    store.loading.set(false);
    store.pending.set(true);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Zapisywanie');
    store.pending.set(false);
    store.error.set('<script>plain error</script>');
    store.notice.set('Zapisano');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="alert"]').textContent).toContain(
      'plain error',
    );
    expect(fixture.nativeElement.querySelector('script')).toBeNull();
    (Array.from(fixture.nativeElement.querySelectorAll('button')) as HTMLButtonElement[])
      .find((button) => button.textContent?.includes('Spróbuj'))!
      .click();
    expect(store.load.calls.count()).toBe(2);
    store.unavailable.set(true);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('form')).toBeNull();
  });
  it('removes a saved key only after confirmation and preserves the explanation about saved analyses', async () => {
    await setup();
    store.settings.set({ configured: true, updatedAt: null, generationEnabled: false });
    fixture.detectChanges();
    const confirmation = spyOn(fixture.debugElement.injector.get(ConfirmationService), 'confirm');
    const button = (
      Array.from(fixture.nativeElement.querySelectorAll('button')) as HTMLButtonElement[]
    ).find((element) => element.textContent?.trim() === 'Usuń klucz')!;
    const event = new Event('click');
    button.dispatchEvent(event);
    expect(store.remove).not.toHaveBeenCalled();
    const request = confirmation.calls.mostRecent().args[0];
    expect(request.message).toContain('pozostaną');
    request.accept?.();
    expect(store.remove).toHaveBeenCalled();
    fixture.componentInstance.confirmRemove(event);
    expect(confirmation.calls.mostRecent().args[0].target).toBe(button);
    fixture.componentInstance.confirmRemove(new Event('click'));
    expect(confirmation.calls.mostRecent().args[0].target).toBeUndefined();
    expect(fixture.nativeElement.textContent).toContain(
      'Generowanie analiz jest obecnie wyłączone',
    );
  });
  it('never asks for a real key inside the local demo', async () => {
    await setup('/demo');
    expect(fixture.nativeElement.textContent).toContain('Nie podawaj prawdziwego klucza');
    expect(fixture.nativeElement.querySelector('input')).toBeNull();
  });
});
