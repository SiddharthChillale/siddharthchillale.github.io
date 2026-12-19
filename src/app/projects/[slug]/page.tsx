import { notFound } from 'next/navigation';
import { getProject, getProjects } from '@/lib/content';
import { ProjectLayout } from '@/components/project-layout';

export async function generateStaticParams() {
  const projects = getProjects();
  return projects.map((project) => ({
    slug: project.slug,
  }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const project = getProject(slug);
  
  if (!project) {
    return {
      title: 'Project Not Found',
    };
  }

  return {
    title: project.title,
    description: project.summary,
  };
}

export default async function ProjectPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const project = getProject(slug);

  if (!project) {
    notFound();
  }

  // Newest first, so "next" is the older project.
  const all = getProjects();
  const index = all.findIndex((p) => p.slug === slug);
  const neighbours = {
    previous: index > 0 ? all[index - 1] : null,
    next: index !== -1 ? (all[index + 1] ?? null) : null,
  };

  return <ProjectLayout project={project} neighbours={neighbours} />;
}
