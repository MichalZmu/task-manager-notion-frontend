import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TasksListDashComponent } from './tasks-list-dash.component';

describe('TasksListDashComponent', () => {
  let component: TasksListDashComponent;
  let fixture: ComponentFixture<TasksListDashComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TasksListDashComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(TasksListDashComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
