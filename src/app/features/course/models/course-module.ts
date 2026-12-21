export interface CourseModule {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly items?: readonly string[];
  readonly image?: string;
  readonly link?: string;
}
