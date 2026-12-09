import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ReportForm } from "../../components/ReportForm";

export default function ReportPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="space-y-2">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 min-h-[36px]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Public Map
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Report a Civic Issue
        </h1>
        <p className="text-sm text-slate-600">
          Snap a photo, confirm GPS coordinates, and describe the issue. AI automatically detects the
          municipal department and severity.
        </p>
      </div>

      <ReportForm />
    </div>
  );
}
