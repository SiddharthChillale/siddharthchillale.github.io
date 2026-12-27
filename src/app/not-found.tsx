import { LabelLink } from '@/components/ui/swiss';

export default function NotFound() {
  return (
    <div className="pt-6">
      <h1 className="font-serif text-[2.44rem] font-normal leading-[1.1]">Not found</h1>
      <p className="mt-4 text-muted-foreground">This page could not be found.</p>
      <LabelLink href="/" className="mt-6">
        &larr; home
      </LabelLink>
    </div>
  );
}
