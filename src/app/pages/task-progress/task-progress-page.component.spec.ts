import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter, ActivatedRoute, convertToParamMap } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { Subject, of } from 'rxjs';
import { AuthService } from '../../services/auth.service';
import { AuthGuard } from '../../services/auth-guard.service';
import { UserService } from '../../services/user.service';
import { TaskProgressPageComponent } from './task-progress-page.component';

describe('Task progress page routing', () => {
  it('keeps the task empty when its route has no identifier', () => {
    TestBed.configureTestingModule({
      providers: [{ provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({})) } }],
    }).overrideComponent(TaskProgressPageComponent, { set: { template: '' } });
    expect(TestBed.createComponent(TaskProgressPageComponent).componentInstance.taskId()).toBe('');
  });
  it('loads a completed task from a cold URL and reloads when the route task changes', async () => {
    await TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([
          {
            path: 'habitica-tasks/:taskId/progress',
            component: TaskProgressPageComponent,
            canActivate: [AuthGuard],
          },
        ]),
        {
          provide: AuthService,
          useValue: {
            getToken: () => 'token',
            isAuthenticated: () => true,
            authChanges$: new Subject(),
          },
        },
        { provide: UserService, useValue: { integrationChanges$: new Subject() } },
      ],
    }).compileComponents();
    const http = TestBed.inject(HttpTestingController);
    const flushAiReads = () => {
      for (const request of http.match(
        (req) => req.url.endsWith('/openai') || req.url.endsWith('/resumption'),
      )) {
        if (!request.cancelled)
          request.flush(
            request.request.url.endsWith('/openai')
              ? { configured: false, updatedAt: null, generationEnabled: false }
              : { result: null, freshness: 'none', checkedAt: null, generating: false },
          );
      }
    };
    const first = 'e98ef1ab-8f68-4d30-83c5-a0c325a6f843';
    const second = 'e98ef1ab-8f68-4d30-83c5-a0c325a6f844';
    const harness = await RouterTestingHarness.create(`/habitica-tasks/${first}/progress`);
    http
      .expectOne((request) => request.url.endsWith(`/tasks/${first}/progress`))
      .flush({
        task: { id: first, name: 'Ukończone zadanie', completed: true },
        entries: [],
        nextCursor: null,
      });
    harness.detectChanges();
    flushAiReads();
    expect(harness.routeNativeElement?.textContent).toContain('Ukończone zadanie');
    expect(harness.routeNativeElement?.querySelector('.add-progress')).not.toBeNull();
    await harness.navigateByUrl(`/habitica-tasks/${second}/progress`);
    const next = http.expectOne((request) => request.url.endsWith(`/tasks/${second}/progress`));
    expect(harness.routeNativeElement?.textContent).not.toContain('Ukończone zadanie');
    next.flush({
      task: { id: second, name: 'Drugie zadanie', completed: false },
      entries: [],
      nextCursor: null,
    });
    harness.detectChanges();
    flushAiReads();
    expect(harness.routeNativeElement?.textContent).toContain('Drugie zadanie');
    http.verify();
  });
});
