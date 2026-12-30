import { Badge } from "@vedicneev/ui";
import { isExamPaused } from "@/lib/marketing/examFocus";

const ALL_EXAMS = ["JNVST", "AISSEE (Sainik School)", "RMS", "DPS & Elite Private Schools"];
const EXAMS = ALL_EXAMS.filter((exam) => !isExamPaused(exam.split(" ")[0]));

export function TrustBadges() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-2">
      {EXAMS.map((exam) => (
        <Badge key={exam} variant="outline" className="text-xs font-medium text-muted-foreground">
          {exam}
        </Badge>
      ))}
    </div>
  );
}
