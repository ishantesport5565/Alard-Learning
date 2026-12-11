import { WeakTopicsClient } from "@/components/WeakTopicsClient";
import { getAllQuestions } from "@/lib/questions";

export default function WeakTopicsPage() {
  const topics = getAllQuestions().map((q) => ({
    id: q.id,
    subject: q.subject,
    section: q.section,
    topic: q.topic,
  }));

  return <WeakTopicsClient topics={topics} />;
}
