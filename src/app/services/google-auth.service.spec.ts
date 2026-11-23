import { DOCUMENT } from '@angular/common';
import { PLATFORM_ID } from '@angular/core';
import { TestBed, fakeAsync, tick } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { GoogleAuthService, GoogleAttempt } from './google-auth.service';
import { AuthService } from './auth.service';
import { environment } from '../../environments/environment';

describe('Google authentication transport and SDK', () => {
  const clientId = environment.googleClientId;
  function setup(platform = 'browser', token: string | null = 'owner') {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: DOCUMENT,
          useValue: {
            head: document.createElement('head'),
            createElement: document.createElement.bind(document),
            defaultView: {},
          },
        },
        { provide: PLATFORM_ID, useValue: platform },
        { provide: AuthService, useValue: { getToken: () => token } },
      ],
    });
    return TestBed.inject(GoogleAuthService);
  }
  afterEach(() => {
    environment.googleClientId = clientId;
    delete (window as any).google;
  });

  it('does not load an SDK during SSR or without a client ID', async () => {
    await expectAsync(setup('server').loadSdk()).toBeRejectedWithError('unavailable');
    TestBed.resetTestingModule();
    environment.googleClientId = '';
    await expectAsync(setup().loadSdk()).toBeRejectedWithError('unavailable');
  });

  it('shares a successful SDK load between callers', fakeAsync(() => {
    const service = setup();
    let script: HTMLScriptElement;
    spyOn(TestBed.inject(DOCUMENT).head, 'appendChild').and.callFake((node: any) => {
      script = node;
      return node;
    });
    const api = { initialize() {}, renderButton() {} };
    (TestBed.inject(DOCUMENT).defaultView as any).google = { accounts: { id: api } };
    let result: unknown;
    const pending = service.loadSdk();
    expect(service.loadSdk()).toBe(pending);
    pending.then((value) => (result = value));
    script!.dispatchEvent(new Event('load'));
    tick();
    expect(result).toBe(api);
    tick(15000);
  }));

  it('rejects missing APIs, network errors and timeouts and permits another SDK attempt', fakeAsync(() => {
    const service = setup();
    const scripts: HTMLScriptElement[] = [];
    spyOn(TestBed.inject(DOCUMENT).head, 'appendChild').and.callFake((node: any) => {
      scripts.push(node);
      return node;
    });
    for (const event of ['load', 'error', 'timeout']) {
      let failed = '';
      service.loadSdk().catch((error) => (failed = error.message));
      if (event === 'timeout') tick(15000);
      else {
        scripts.at(-1)!.dispatchEvent(new Event(event));
        tick();
      }
      expect(failed).toBe('sdk');
    }
    expect(scripts.length).toBe(3);
  }));

  it('renders explicit nonce-bound callbacks with safe button widths for login and linking', () => {
    const service = setup();
    const api: any = {
      initialize: jasmine.createSpy('initialize'),
      renderButton: jasmine.createSpy('renderButton'),
    };
    const element = document.createElement('div');
    const parent = document.createElement('div');
    parent.append(element);
    const callback = jasmine.createSpy('credential');
    const clicked = jasmine.createSpy('clicked');
    const attempt = { nonce: 'nonce' } as GoogleAttempt;
    const parentWidth = spyOnProperty(parent, 'clientWidth', 'get');
    for (const [width, expected, linking] of [
      [100, 200, false],
      [300, 300, true],
      [500, 400, false],
    ] as const) {
      parentWidth.and.returnValue(width);
      service.render(api, element, attempt, callback, clicked, linking);
      const initialization = api.initialize.calls.mostRecent().args[0];
      expect(initialization.nonce).toBe('nonce');
      expect(initialization.auto_select).toBeFalse();
      expect(initialization.context).toBe(linking ? 'use' : 'signin');
      initialization.callback({ credential: 'verified' });
      const options = api.renderButton.calls.mostRecent().args[1];
      expect(options.width).toBe(expected);
      options.click_listener();
    }
    parent.removeChild(element);
    spyOnProperty(element, 'clientWidth').and.returnValue(250);
    service.render(api, element, attempt, callback, clicked, false);
    expect(api.renderButton.calls.mostRecent().args[1].width).toBe(250);
    expect(callback).toHaveBeenCalledWith('verified');
    expect(clicked).toHaveBeenCalledTimes(3);
  });

  it('separates anonymous login proofs from authenticated account linking', () => {
    const service = setup('browser', null);
    const http = TestBed.inject(HttpTestingController);
    const attempt: GoogleAttempt = {
      attemptId: 'attempt',
      browserKey: 'browser-key',
      nonce: 'nonce',
      expiresAt: 'later',
    };
    for (const linking of [false, true]) {
      const prefix = environment.apiUrl + '/api/google/' + (linking ? 'link/' : '');
      service.begin('browser-key', linking, 'password').subscribe();
      const begin = http.expectOne(prefix + 'attempt');
      expect(begin.request.body).toEqual({
        browserKey: 'browser-key',
        ...(linking ? { password: 'password' } : {}),
      });
      expect(begin.request.headers.get('Authorization')).toBe(linking ? 'Bearer ' : null);
      begin.flush(attempt);
      service.verify(attempt, 'credential', linking).subscribe();
      const verify = http.expectOne(prefix + 'verify');
      expect(verify.request.body).toEqual({
        attemptId: 'attempt',
        browserKey: 'browser-key',
        credential: 'credential',
      });
      verify.flush({});
      service.complete(attempt, linking, 'password', true).subscribe();
      const complete = http.expectOne(prefix + 'complete');
      expect(complete.request.body).toEqual({
        attemptId: 'attempt',
        browserKey: 'browser-key',
        ...(linking ? { password: 'password', confirm: true } : { acceptTerms: true }),
      });
      complete.flush({});
    }
    service.status().subscribe();
    http
      .expectOne(environment.apiUrl + '/api/google/status')
      .flush({ connected: false, hasPassword: true });
    http.verify();
  });
});
