import { DirectoryView } from "@/components/directory/directory-view";

export default function HomePage() {
  return (
    <div className="space-y-8">
      <section className="text-center">
        <h1 className="text-3xl font-bold text-brand sm:text-4xl">Find verified Filipino skilled workers</h1>
        <p className="mx-auto mt-3 max-w-2xl text-gray-600">Browse masons, electricians, plumbers, tutors and more — with credentials verified by our admins.</p>
      </section>
      <DirectoryView />
    </div>
  );
}
