import { ComponentFixture, TestBed } from '@angular/core/testing';

import { StatisticsPageComponent } from './statistics-page.component';
import { Component } from '@angular/core';
import { of, throwError } from 'rxjs';
import { HabticiaTasksService } from '../../services/habitica-tasks.service';
import { NotionTasksService } from '../../services/notion-tasks.service';
import { HabiticaHistoryService } from '../../services/habitica-history.service';
import { FocusStatisticsComponent } from '../../components/focus-statistics/focus-statistics.component';

@Component({ selector: 'app-focus-statistics', template: '<p>Raport skupienia</p>' })
class FocusStatisticsStub {}

describe('StatisticsPageComponent', () => {
  let component: StatisticsPageComponent;
  let fixture: ComponentFixture<StatisticsPageComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [StatisticsPageComponent],
      providers: [
        {
          provide: HabticiaTasksService,
          useValue: {
            getTasks: () => throwError(() => new Error('offline')),
            getDailys: () => throwError(() => new Error('offline')),
          },
        },
        { provide: NotionTasksService, useValue: { getTasks: () => of([]) } },
        {
          provide: HabiticaHistoryService,
          useValue: {
            updates$: of(undefined),
            watchSummary: () => of({ data: undefined, loading: false, error: 'offline' }),
            refresh: () => {},
          },
        },
      ],
    })
      .overrideComponent(StatisticsPageComponent, {
        remove: { imports: [FocusStatisticsComponent] },
        add: { imports: [FocusStatisticsStub] },
      })
      .compileComponents();

    fixture = TestBed.createComponent(StatisticsPageComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('keeps the focus section visible when other statistics fail', () => {
    expect(component).toBeTruthy();
    expect(fixture.nativeElement.querySelector('app-focus-statistics').textContent).toContain(
      'Raport skupienia',
    );
    expect(component.errors().length).toBeGreaterThan(0);
  });
});
