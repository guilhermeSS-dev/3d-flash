import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { siteAssets, imageSources } from '../../../../core/config/assets.config';
import { siteConfig } from '../../../../core/config/site.config';
import { CourseInfo } from '../../components/course-info/course-info';
import { CourseAccordion } from '../../components/course-accordion/course-accordion';
import { EnrollmentButton } from '../../components/enrollment-button/enrollment-button';
import { courseCatalog } from '../../data/course.data';

@Component({
  selector: 'app-course-page',
  imports: [RouterLink, CourseInfo, CourseAccordion, EnrollmentButton],
  templateUrl: './course-page.html',
  styleUrl: './course-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CoursePage {
  private readonly route = inject(ActivatedRoute);
  private readonly routeParams = toSignal(this.route.paramMap, {
    initialValue: this.route.snapshot.paramMap,
  });

  private readonly selectedCourseId = computed(() => {
    const courseId = this.routeParams().get('courseId');
    return courseId === 'modelagem' ? 'modelagem' : 'iniciante';
  });
  private readonly selectedCourse = computed(() => courseCatalog[this.selectedCourseId()]);
  protected readonly isBeginnerCourse = computed(() => this.selectedCourseId() === 'iniciante');
  protected readonly enrollmentDestination = computed(() =>
    this.selectedCourseId() === 'modelagem'
      ? siteConfig.links.personalizedEnrollment
      : siteConfig.links.hotmart,
  );

  protected readonly assets = siteAssets;
  protected readonly imageSources = imageSources;
  protected readonly presentation = computed(() => this.selectedCourse().presentation);
  protected readonly modules = computed(() => this.selectedCourse().modules);
}
