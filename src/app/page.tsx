import { HomeClient } from "@/components/HomeClient";
import { getAllQuestions, getGroupedSubjects } from "@/lib/questions";

export default function HomePage() {
  const subjects = getGroupedSubjects();
  const questions = getAllQuestions();

  return <HomeClient subjects={subjects} questions={questions} />;
}
